import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, isFirebaseEnabled } from '../config/firebase.js';
import { seedMovies, seedGuestProgress, seedGuestMyList } from '../data/seedCatalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function ensureLocalDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      movies: seedMovies.map((m) => ({ ...m })),
      userLists: {
        'guest-user': [...seedGuestMyList],
      },
      watchProgress: {
        'guest-user': { ...seedGuestProgress },
      },
      users: {},
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    if (!Array.isArray(parsed.movies) || parsed.movies.length === 0) {
      parsed.movies = seedMovies.map((m) => ({ ...m }));
    }
    parsed.userLists = parsed.userLists || { 'guest-user': [...seedGuestMyList] };
    parsed.watchProgress = parsed.watchProgress || { 'guest-user': { ...seedGuestProgress } };
    parsed.users = parsed.users || {};
    return parsed;
  } catch {
    const initial = {
      movies: seedMovies.map((m) => ({ ...m })),
      userLists: { 'guest-user': [...seedGuestMyList] },
      watchProgress: { 'guest-user': { ...seedGuestProgress } },
      users: {},
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function writeLocalDb(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function ensureSeeded(force = false) {
  if (isFirebaseEnabled && db) {
    const col = db.collection('movies');
    const snap = await col.limit(1).get();
    if (snap.empty || force) {
      const batch = db.batch();
      for (const movie of seedMovies) {
        batch.set(col.doc(movie.id), movie, { merge: true });
      }
      await batch.commit();

      const progressRef = db.collection('watchProgress').doc('guest-user');
      const progressSnap = await progressRef.get();
      if (!progressSnap.exists || force) {
        await progressRef.set(seedGuestProgress, { merge: true });
      }

      const listRef = db.collection('userLists').doc('guest-user');
      const listSnap = await listRef.get();
      if (!listSnap.exists || force) {
        await listRef.set({ ids: seedGuestMyList }, { merge: true });
      }
      console.log(`[Seed] Synced ${seedMovies.length} titles to Firebase Firestore.`);
    }
    return { seeded: seedMovies.length, storage: 'firebase-firestore' };
  }

  const data = ensureLocalDb();
  if (force) {
    const existingById = new Map(data.movies.map((m) => [m.id, m]));
    for (const m of seedMovies) {
      existingById.set(m.id, { ...m });
    }
    data.movies = Array.from(existingById.values());
    data.watchProgress['guest-user'] = {
      ...seedGuestProgress,
      ...(data.watchProgress['guest-user'] || {}),
    };
    if (!data.userLists['guest-user']) {
      data.userLists['guest-user'] = [...seedGuestMyList];
    }
    writeLocalDb(data);
  }
  return { seeded: seedMovies.length, storage: 'local-json' };
}

export async function getAllMovies() {
  if (isFirebaseEnabled && db) {
    const snap = await db.collection('movies').get();
    if (snap.empty) {
      await ensureSeeded(true);
      const retry = await db.collection('movies').get();
      return retry.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  const data = ensureLocalDb();
  return data.movies;
}

export function filterAndSortMovies(movies, query = {}) {
  let result = [...movies];
  const { type, genre, year, minRating, language, q, sort, shelf } = query;

  if (type && type !== 'all') {
    result = result.filter((m) => m.type === type);
  }

  if (genre && genre !== 'all') {
    const g = genre.toLowerCase();
    result = result.filter((m) => (m.genres || []).some((item) => item.toLowerCase() === g));
  }

  if (year && year !== 'all') {
    if (year === 'older') {
      result = result.filter((m) => Number(m.year) < 2015);
    } else if (year.includes('-')) {
      const [start, end] = year.split('-').map(Number);
      result = result.filter((m) => Number(m.year) >= start && Number(m.year) <= end);
    } else {
      result = result.filter((m) => String(m.year) === String(year));
    }
  }

  if (minRating && minRating !== 'all') {
    const min = Number(minRating);
    if (!Number.isNaN(min)) {
      result = result.filter((m) => Number(m.rating) >= min);
    }
  }

  if (language && language !== 'all') {
    const lang = language.toLowerCase();
    result = result.filter((m) => (m.language || 'English').toLowerCase().includes(lang));
  }

  if (shelf) {
    const s = shelf.toLowerCase();
    if (s === 'featured') {
      result = result
        .filter((m) => m.featured)
        .sort((a, b) => (a.featuredOrder || 99) - (b.featuredOrder || 99));
    } else {
      result = result.filter((m) => (m.shelves || []).includes(s));
    }
  }

  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    result = result.filter((m) => {
      const hay = [
        m.title,
        m.description,
        m.director,
        m.language,
        m.year,
        ...(m.genres || []),
        ...(m.cast || []).map((c) => `${c.name} ${c.role || ''}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(term);
    });
  }

  switch (sort) {
    case 'rating':
      result.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
      break;
    case 'newest':
      result.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
      break;
    case 'oldest':
      result.sort((a, b) => (Number(a.year) || 0) - (Number(b.year) || 0));
      break;
    case 'title':
      result.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'popular':
    default:
      result.sort((a, b) => (a.catalogOrder || 999) - (b.catalogOrder || 999));
      break;
  }

  return result;
}

export async function getMovieById(id) {
  if (isFirebaseEnabled && db) {
    const doc = await db.collection('movies').doc(id).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }
  const data = ensureLocalDb();
  return data.movies.find((m) => m.id === id) || null;
}

export async function getSimilarMovies(movie, limit = 6) {
  const all = await getAllMovies();
  const targetGenres = new Set((movie.genres || []).map((g) => g.toLowerCase()));
  return all
    .filter((m) => m.id !== movie.id)
    .map((m) => {
      let score = 0;
      for (const g of m.genres || []) {
        if (targetGenres.has(g.toLowerCase())) score += 3;
      }
      if (m.director && movie.director && m.director === movie.director) score += 2;
      if (m.type === movie.type) score += 1;
      score += (Number(m.rating) || 0) * 0.1;
      return { movie: m, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.movie);
}

export async function createMovie(movie) {
  if (isFirebaseEnabled && db) {
    await db.collection('movies').doc(movie.id).set(movie);
    return movie;
  }
  const data = ensureLocalDb();
  const existingIdx = data.movies.findIndex((m) => m.id === movie.id);
  if (existingIdx !== -1) {
    data.movies[existingIdx] = movie;
  } else {
    data.movies.unshift(movie);
  }
  writeLocalDb(data);
  return movie;
}

export async function updateMovie(id, patch) {
  if (isFirebaseEnabled && db) {
    const ref = db.collection('movies').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;
    const updated = { ...snap.data(), ...patch, id, updatedAt: new Date().toISOString() };
    await ref.set(updated, { merge: true });
    return updated;
  }
  const data = ensureLocalDb();
  const idx = data.movies.findIndex((m) => m.id === id);
  if (idx === -1) return null;
  data.movies[idx] = { ...data.movies[idx], ...patch, id, updatedAt: new Date().toISOString() };
  writeLocalDb(data);
  return data.movies[idx];
}

export async function deleteMovie(id) {
  if (isFirebaseEnabled && db) {
    const ref = db.collection('movies').doc(id);
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
  }
  const data = ensureLocalDb();
  const before = data.movies.length;
  data.movies = data.movies.filter((m) => m.id !== id);
  if (data.movies.length === before) return false;
  writeLocalDb(data);
  return true;
}

export async function getUserMyList(userId) {
  if (isFirebaseEnabled && db) {
    const snap = await db.collection('userLists').doc(userId).get();
    if (!snap.exists) return [];
    const data = snap.data();
    return Array.isArray(data.ids) ? data.ids : [];
  }
  const data = ensureLocalDb();
  return data.userLists[userId] || [];
}

export async function addToUserMyList(userId, movieId) {
  const current = await getUserMyList(userId);
  const next = current.includes(movieId) ? current : [movieId, ...current];
  if (isFirebaseEnabled && db) {
    await db.collection('userLists').doc(userId).set({ ids: next, updatedAt: new Date().toISOString() });
    return next;
  }
  const data = ensureLocalDb();
  data.userLists[userId] = next;
  writeLocalDb(data);
  return next;
}

export async function removeFromUserMyList(userId, movieId) {
  const current = await getUserMyList(userId);
  const next = current.filter((id) => id !== movieId);
  if (isFirebaseEnabled && db) {
    await db.collection('userLists').doc(userId).set({ ids: next, updatedAt: new Date().toISOString() });
    return next;
  }
  const data = ensureLocalDb();
  data.userLists[userId] = next;
  writeLocalDb(data);
  return next;
}

export async function getUserProgress(userId) {
  if (isFirebaseEnabled && db) {
    const snap = await db.collection('watchProgress').doc(userId).get();
    return snap.exists ? snap.data() : {};
  }
  const data = ensureLocalDb();
  return data.watchProgress[userId] || {};
}

export async function saveUserProgress(userId, entry) {
  const { movieId, currentTime = 0, duration = 0, episodeNumber = null, season = 1, label = '' } = entry;
  const percent = duration > 0 ? Math.min(100, Math.max(0, Math.round((currentTime / duration) * 100))) : 0;
  const remainingSec = Math.max(0, duration - currentTime);
  const hours = Math.floor(remainingSec / 3600);
  const mins = Math.max(1, Math.round((remainingSec % 3600) / 60));
  const timeLeft =
    duration > 0
      ? hours > 0
        ? `${hours}h ${mins}m left`
        : `${mins}m left`
      : label || 'Resume';

  const record = {
    movieId,
    currentTime: Math.round(currentTime),
    duration: Math.round(duration),
    percent: entry.percent != null ? entry.percent : percent,
    episodeNumber,
    season,
    subtitle: episodeNumber ? `S${season} E${episodeNumber} · ${timeLeft}` : timeLeft,
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseEnabled && db) {
    await db.collection('watchProgress').doc(userId).set({ [movieId]: record }, { merge: true });
    return await getUserProgress(userId);
  }
  const data = ensureLocalDb();
  data.watchProgress[userId] = {
    ...(data.watchProgress[userId] || {}),
    [movieId]: record,
  };
  writeLocalDb(data);
  return data.watchProgress[userId];
}

// ---------- User Profiles & Roles (admin | user) ----------

export function getAdminEmails() {
  const raw = process.env.ADMIN_EMAILS;
  if (raw && raw.trim()) {
    return raw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
  }
  return ['bonkuryseng@gmail.com'];
}

export async function getUserProfile(uid) {
  if (!uid) return null;
  if (isFirebaseEnabled && db) {
    const snap = await db.collection('users').doc(uid).get();
    return snap.exists ? { uid: snap.id, ...snap.data() } : null;
  }
  const data = ensureLocalDb();
  return data.users[uid] || null;
}

export async function getAllUsers() {
  let list = [];
  if (isFirebaseEnabled && db) {
    const snap = await db.collection('users').get();
    list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
  } else {
    const data = ensureLocalDb();
    list = Object.values(data.users || {});
  }
  return list.sort((a, b) => {
    if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
    return new Date(b.lastLoginAt || 0) - new Date(a.lastLoginAt || 0);
  });
}

export async function syncUserProfile({ uid, email = '', displayName = '', photoURL = '', provider = '' }) {
  if (!uid) throw new Error('uid is required');
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const adminEmails = getAdminEmails();
  const existing = await getUserProfile(uid);
  const allUsers = await getAllUsers();
  const hasAnyAdmin = allUsers.some((u) => u.role === 'admin');

  let role = existing?.role || 'user';
  if (normalizedEmail && adminEmails.includes(normalizedEmail)) {
    role = 'admin';
  } else if (!existing && !hasAnyAdmin) {
    role = 'admin';
  }

  const now = new Date().toISOString();
  const profile = {
    uid,
    email: email || existing?.email || '',
    displayName: displayName || existing?.displayName || normalizedEmail.split('@')[0] || 'Member',
    photoURL: photoURL || existing?.photoURL || '',
    provider: provider || existing?.provider || '',
    role,
    createdAt: existing?.createdAt || now,
    lastLoginAt: now,
  };

  if (isFirebaseEnabled && db) {
    await db.collection('users').doc(uid).set(profile, { merge: true });
    return profile;
  }
  const data = ensureLocalDb();
  data.users[uid] = profile;
  writeLocalDb(data);
  return profile;
}

export async function updateUserRole(uid, role) {
  if (!['admin', 'user'].includes(role)) {
    throw new Error('Role must be "admin" or "user"');
  }
  const existing = await getUserProfile(uid);
  if (!existing) return null;
  const updated = { ...existing, role, updatedAt: new Date().toISOString() };

  if (isFirebaseEnabled && db) {
    await db.collection('users').doc(uid).set({ role, updatedAt: updated.updatedAt }, { merge: true });
    return updated;
  }
  const data = ensureLocalDb();
  data.users[uid] = updated;
  writeLocalDb(data);
  return updated;
}
