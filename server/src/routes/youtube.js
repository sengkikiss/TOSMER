import express from 'express';
import { resolveYoutubeUrl } from '../utils/youtube.js';

const router = express.Router();

// GET /api/youtube/resolve?url=...
router.get('/resolve', async (req, res) => {
  const { url } = req.query;
  if (!url) {
    return res.status(400).json({ error: 'Query parameter "url" is required.' });
  }
  try {
    const metadata = await resolveYoutubeUrl(String(url));
    res.json(metadata);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
