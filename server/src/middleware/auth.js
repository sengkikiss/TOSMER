import { admin, isFirebaseEnabled } from '../config/firebase.js';
import { getAdminEmails, getUserProfile } from '../services/movieStore.js';

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(base64, 'base64').toString('utf-8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

async function resolveIdentity(req) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (bearerToken && isFirebaseEnabled) {
    try {
      const decoded = await admin.auth().verifyIdToken(bearerToken);
      return {
        uid: decoded.uid,
        email: decoded.email || '',
        displayName: decoded.name || '',
        photoURL: decoded.picture || '',
      };
    } catch {
      return null;
    }
  }

  // Local fallback mode (when Firebase Admin service account is not configured)
  if (bearerToken) {
    const payload = decodeJwtPayload(bearerToken);
    if (payload?.user_id || payload?.sub) {
      return {
        uid: payload.user_id || payload.sub,
        email: payload.email || '',
        displayName: payload.name || '',
        photoURL: payload.picture || '',
      };
    }
  }

  const headerUid = req.headers['x-user-uid'];
  if (headerUid && typeof headerUid === 'string' && headerUid.trim() && headerUid !== 'guest-user') {
    return {
      uid: headerUid.trim(),
      email: String(req.headers['x-user-email'] || '').trim(),
      displayName: '',
      photoURL: '',
    };
  }

  return null;
}

export async function attachUser(req, _res, next) {
  try {
    const identity = await resolveIdentity(req);
    if (!identity) {
      req.user = null;
      return next();
    }

    const stored = await getUserProfile(identity.uid);
    const adminEmails = getAdminEmails();
    const emailLower = (identity.email || stored?.email || '').toLowerCase();

    let role = stored?.role || 'user';
    if (emailLower && adminEmails.includes(emailLower)) {
      role = 'admin';
    }

    req.user = {
      uid: identity.uid,
      email: identity.email || stored?.email || '',
      displayName: identity.displayName || stored?.displayName || '',
      photoURL: identity.photoURL || stored?.photoURL || '',
      role,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireAuth(req, res, next) {
  await attachUser(req, res, (err) => {
    if (err) return next(err);
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    return next();
  });
}

export async function requireAdmin(req, res, next) {
  await attachUser(req, res, (err) => {
    if (err) return next(err);
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please sign in as an admin.' });
    }
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required for this action.' });
    }
    return next();
  });
}
