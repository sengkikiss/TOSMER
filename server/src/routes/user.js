import express from 'express';
import {
  getUserMyList,
  addToUserMyList,
  removeFromUserMyList,
  getUserProgress,
  saveUserProgress,
  syncUserProfile,
  getAllUsers,
  updateUserRole,
} from '../services/movieStore.js';
import { attachUser, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function sanitizeUserId(raw) {
  return String(raw || 'guest-user').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest-user';
}

// POST /api/user/sync — sync signed-in profile & return role (admin | user)
router.post('/sync', attachUser, async (req, res, next) => {
  try {
    const uid = sanitizeUserId(req.user?.uid || req.body?.uid);
    if (!uid || uid === 'guest-user') {
      return res.status(400).json({ error: 'Valid signed-in user uid is required.' });
    }
    const profile = await syncUserProfile({
      uid,
      email: req.user?.email || req.body?.email || '',
      displayName: req.body?.displayName || req.user?.displayName || '',
      photoURL: req.body?.photoURL || req.user?.photoURL || '',
      provider: req.body?.provider || '',
    });
    res.json({ user: profile });
  } catch (err) {
    next(err);
  }
});

// GET /api/user/list — Admin only: list all registered users and their roles
router.get('/list', requireAdmin, async (_req, res, next) => {
  try {
    const users = await getAllUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/user/:targetUid/role — Admin only: change a user's role
router.patch('/:targetUid/role', requireAdmin, async (req, res, next) => {
  try {
    const targetUid = sanitizeUserId(req.params.targetUid);
    const { role } = req.body || {};
    if (!['admin', 'user'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Use "admin" or "user".' });
    }
    if (targetUid === req.user.uid && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin access.' });
    }
    const updated = await updateUserRole(targetUid, role);
    if (!updated) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// GET /api/user/:userId/mylist
router.get('/:userId/mylist', async (req, res, next) => {
  try {
    const userId = sanitizeUserId(req.params.userId);
    const ids = await getUserMyList(userId);
    res.json({ userId, ids });
  } catch (err) {
    next(err);
  }
});

// POST /api/user/:userId/mylist
router.post('/:userId/mylist', async (req, res, next) => {
  try {
    const userId = sanitizeUserId(req.params.userId);
    const { movieId } = req.body || {};
    if (!movieId) return res.status(400).json({ error: 'movieId is required' });
    const ids = await addToUserMyList(userId, String(movieId));
    res.json({ userId, ids });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/user/:userId/mylist/:movieId
router.delete('/:userId/mylist/:movieId', async (req, res, next) => {
  try {
    const userId = sanitizeUserId(req.params.userId);
    const ids = await removeFromUserMyList(userId, req.params.movieId);
    res.json({ userId, ids });
  } catch (err) {
    next(err);
  }
});

// GET /api/user/:userId/progress
router.get('/:userId/progress', async (req, res, next) => {
  try {
    const userId = sanitizeUserId(req.params.userId);
    const progress = await getUserProgress(userId);
    res.json({ userId, progress });
  } catch (err) {
    next(err);
  }
});

// POST /api/user/:userId/progress
router.post('/:userId/progress', async (req, res, next) => {
  try {
    const userId = sanitizeUserId(req.params.userId);
    if (!req.body?.movieId) return res.status(400).json({ error: 'movieId is required' });
    const progress = await saveUserProgress(userId, req.body);
    res.json({ userId, progress });
  } catch (err) {
    next(err);
  }
});

export default router;
