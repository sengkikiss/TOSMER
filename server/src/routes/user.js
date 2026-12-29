import express from 'express';
import {
  getUserMyList,
  addToUserMyList,
  removeFromUserMyList,
  getUserProgress,
  saveUserProgress,
} from '../services/movieStore.js';

const router = express.Router();

function sanitizeUserId(raw) {
  return String(raw || 'guest-user').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest-user';
}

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
