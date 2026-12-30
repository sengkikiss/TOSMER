import express from 'express';
import {
  getAllMovies,
  filterAndSortMovies,
  getMovieById,
  getSimilarMovies,
  createMovie,
  updateMovie,
  deleteMovie,
  ensureSeeded,
} from '../services/movieStore.js';
import { extractYoutubeId, getYoutubeThumbnails } from '../utils/youtube.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

function slugify(text) {
  return String(text || 'movie')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function normalizeMoviePayload(body, existingId = null) {
  const youtubeInput = body.youtubeUrl || body.youtubeId || '';
  const youtubeId = extractYoutubeId(youtubeInput);

  const trailerInput = body.trailerYoutubeUrl || body.trailerYoutubeId || youtubeInput;
  const trailerYoutubeId = extractYoutubeId(trailerInput) || youtubeId;

  const episodes = Array.isArray(body.episodes)
    ? body.episodes
        .map((ep, idx) => {
          const epYtId = extractYoutubeId(ep.youtubeUrl || ep.youtubeId || '') || youtubeId;
          const epThumbs = getYoutubeThumbnails(epYtId);
          return {
            number: Number(ep.number) || idx + 1,
            season: Number(ep.season) || 1,
            title: String(ep.title || `Episode ${idx + 1}`).trim(),
            duration: ep.duration || '45 min',
            durationSeconds: Number(ep.durationSeconds) || 2700,
            youtubeUrl: epYtId ? epThumbs.watchUrl : '',
            youtubeId: epYtId || '',
            thumbnail: ep.thumbnail || epThumbs.thumbnail,
          };
        })
        .filter((ep) => ep.title)
    : [];

  const primaryYtId = youtubeId || (episodes[0]?.youtubeId ?? '');
  if (!primaryYtId) {
    throw new Error('Please provide a valid YouTube link or video ID for the movie or first episode.');
  }

  const thumbs = getYoutubeThumbnails(primaryYtId);
  const id = existingId || (body.id ? slugify(body.id) : `${slugify(body.title)}-${Date.now().toString(36).slice(-4)}`);

  const genres = Array.isArray(body.genres)
    ? body.genres.map((g) => String(g).trim()).filter(Boolean)
    : String(body.genres || 'Drama')
        .split(/[,/]/)
        .map((g) => g.trim())
        .filter(Boolean);

  const cast = Array.isArray(body.cast)
    ? body.cast
        .filter((c) => c && c.name)
        .map((c) => ({
          name: String(c.name).trim(),
          role: String(c.role || 'Cast').trim(),
          photo: c.photo || '',
        }))
    : [];

  const type = body.type === 'tv' ? 'tv' : 'movie';
  const shelves = Array.isArray(body.shelves)
    ? body.shelves
    : ['trending', 'new-releases'];

  return {
    id,
    title: String(body.title || '').trim(),
    type,
    year: Number(body.year) || new Date().getFullYear(),
    rating: Number(Number(body.rating || 7.5).toFixed(1)),
    duration: String(body.duration || (type === 'tv' ? '1 Season' : '1h 55m')).trim(),
    durationSeconds: Number(body.durationSeconds) || 6900,
    maturityRating: String(body.maturityRating || 'PG-13').trim(),
    quality: String(body.quality || 'HD').trim(),
    language: String(body.language || 'English').trim(),
    genres: genres.length ? genres : ['Drama'],
    director: String(body.director || 'Independent').trim(),
    description: String(body.description || 'Stream directly from YouTube on TOSMERL.').trim(),
    poster: String(body.poster || thumbs.thumbnail).trim(),
    backdrop: String(body.backdrop || thumbs.backdrop).trim(),
    youtubeUrl: thumbs.watchUrl,
    youtubeId: primaryYtId,
    trailerYoutubeUrl: trailerYoutubeId ? `https://www.youtube.com/watch?v=${trailerYoutubeId}` : thumbs.watchUrl,
    trailerYoutubeId: trailerYoutubeId || primaryYtId,
    featured: Boolean(body.featured),
    featuredOrder: Number(body.featuredOrder) || 99,
    shelves,
    totalEpisodes: type === 'tv' ? Number(body.totalEpisodes) || episodes.length : 0,
    episodes,
    cast,
    catalogOrder: Number(body.catalogOrder) || 0,
    createdAt: body.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// GET /api/movies
router.get('/', async (req, res, next) => {
  try {
    const all = await getAllMovies();
    const filtered = filterAndSortMovies(all, req.query);
    res.json({ movies: filtered, total: filtered.length });
  } catch (err) {
    next(err);
  }
});

// POST /api/movies/seed (Admin only)
router.post('/seed', requireAdmin, async (req, res, next) => {
  try {
    const result = await ensureSeeded(true);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

// GET /api/movies/:id
router.get('/:id', async (req, res, next) => {
  try {
    const movie = await getMovieById(req.params.id);
    if (!movie) return res.status(404).json({ error: 'Title not found' });
    const similar = await getSimilarMovies(movie, 6);
    res.json({ movie, similar });
  } catch (err) {
    next(err);
  }
});

// POST /api/movies (Admin only)
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    if (!req.body?.title || !String(req.body.title).trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const movie = normalizeMoviePayload(req.body);
    const saved = await createMovie(movie);
    res.status(201).json({ movie: saved });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/movies/:id (Admin only)
router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const existing = await getMovieById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Title not found' });

    const merged = normalizeMoviePayload({ ...existing, ...req.body }, existing.id);
    merged.createdAt = existing.createdAt;
    const saved = await updateMovie(existing.id, merged);
    res.json({ movie: saved });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/movies/:id (Admin only)
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const deleted = await deleteMovie(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Title not found' });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
