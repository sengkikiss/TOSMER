import React, { useEffect, useState } from 'react';
import { X, Link2, Plus, Trash2, Loader2, CheckCircle2 } from 'lucide-react';
import { api, extractYoutubeId } from '../services/api';
import { useApp } from '../context/AppContext';
import './AddMovieModal.css';

const EMPTY_FORM = {
  title: '',
  type: 'movie',
  youtubeUrl: '',
  trailerYoutubeUrl: '',
  poster: '',
  backdrop: '',
  year: new Date().getFullYear(),
  rating: 8.0,
  duration: '2h 0m',
  maturityRating: 'PG-13',
  quality: '4K',
  language: 'English',
  genres: 'Sci-fi, Adventure',
  director: '',
  description: '',
  featured: false,
  episodes: [],
};

export default function AddMovieModal() {
  const { addMovieOpen, editingMovie, closeAddMovie, refreshCatalog, showToast } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ytStatus, setYtStatus] = useState('');

  useEffect(() => {
    if (!addMovieOpen) return;
    setError('');
    setYtStatus('');
    if (editingMovie) {
      setForm({
        title: editingMovie.title || '',
        type: editingMovie.type || 'movie',
        youtubeUrl: editingMovie.youtubeUrl || (editingMovie.youtubeId ? `https://www.youtube.com/watch?v=${editingMovie.youtubeId}` : ''),
        trailerYoutubeUrl: editingMovie.trailerYoutubeUrl || '',
        poster: editingMovie.poster || '',
        backdrop: editingMovie.backdrop || '',
        year: editingMovie.year || new Date().getFullYear(),
        rating: editingMovie.rating ?? 8.0,
        duration: editingMovie.duration || '2h 0m',
        maturityRating: editingMovie.maturityRating || 'PG-13',
        quality: editingMovie.quality || '4K',
        language: editingMovie.language || 'English',
        genres: (editingMovie.genres || []).join(', '),
        director: editingMovie.director || '',
        description: editingMovie.description || '',
        featured: Boolean(editingMovie.featured),
        episodes: Array.isArray(editingMovie.episodes)
          ? editingMovie.episodes.map((ep) => ({
              number: ep.number,
              season: ep.season || 1,
              title: ep.title || '',
              duration: ep.duration || '45 min',
              youtubeUrl: ep.youtubeUrl || (ep.youtubeId ? `https://www.youtube.com/watch?v=${ep.youtubeId}` : ''),
              thumbnail: ep.thumbnail || '',
            }))
          : [],
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [addMovieOpen, editingMovie]);

  if (!addMovieOpen) return null;

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFetchYoutube = async () => {
    setError('');
    setYtStatus('');
    if (!form.youtubeUrl.trim()) {
      setError('Paste a YouTube link first (e.g. https://www.youtube.com/watch?v=...)');
      return;
    }
    setResolving(true);
    try {
      const info = await api.resolveYoutube(form.youtubeUrl.trim());
      setForm((prev) => ({
        ...prev,
        title: prev.title || info.title || '',
        youtubeUrl: info.watchUrl,
        trailerYoutubeUrl: prev.trailerYoutubeUrl || info.watchUrl,
        poster: prev.poster || info.thumbnail || '',
        backdrop: prev.backdrop || info.backdrop || info.thumbnail || '',
      }));
      setYtStatus(
        info.title
          ? `Fetched "${info.title}" (ID: ${info.youtubeId})`
          : `Detected YouTube ID: ${info.youtubeId}`
      );
    } catch (err) {
      setError(err.message || 'Could not resolve YouTube URL');
    } finally {
      setResolving(false);
    }
  };

  const addEpisodeRow = () => {
    setForm((prev) => ({
      ...prev,
      episodes: [
        ...prev.episodes,
        {
          number: prev.episodes.length + 1,
          season: 1,
          title: `Episode ${prev.episodes.length + 1}`,
          duration: '45 min',
          youtubeUrl: '',
          thumbnail: '',
        },
      ],
    }));
  };

  const updateEpisode = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      episodes: prev.episodes.map((ep, idx) => (idx === index ? { ...ep, [key]: value } : ep)),
    }));
  };

  const removeEpisode = (index) => {
    setForm((prev) => ({
      ...prev,
      episodes: prev.episodes.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Movie/Series title is required.');
      return;
    }
    if (!extractYoutubeId(form.youtubeUrl) && !form.episodes.some((ep) => extractYoutubeId(ep.youtubeUrl))) {
      setError('Please enter a valid YouTube URL (e.g. youtube.com/watch?v=... or youtu.be/...).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        year: Number(form.year) || new Date().getFullYear(),
        rating: Number(form.rating) || 7.5,
        genres: form.genres
          .split(/[,/]/)
          .map((g) => g.trim())
          .filter(Boolean),
      };

      if (editingMovie) {
        await api.updateMovie(editingMovie.id, payload);
        showToast(`Updated "${payload.title}"`, 'success');
      } else {
        await api.createMovie(payload);
        showToast(`Added "${payload.title}" from YouTube`, 'success');
      }
      await refreshCatalog();
      closeAddMovie();
    } catch (err) {
      setError(err.message || 'Failed to save title');
    } finally {
      setSaving(false);
    }
  };

  const detectedYtId = extractYoutubeId(form.youtubeUrl);

  return (
    <div className="modal-backdrop" onClick={closeAddMovie} role="dialog" aria-modal="true">
      <div className="modal-card add-movie-modal" onClick={(e) => e.stopPropagation()}>
        <div className="add-modal-header">
          <div>
            <span className="editorial-label">
              <span className="editorial-dot" />
              YOUTUBE LINK STORAGE
            </span>
            <h2>{editingMovie ? `Edit "${editingMovie.title}"` : 'Add Movie or Series'}</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={closeAddMovie} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="add-modal-form" onSubmit={handleSubmit}>
          <div className="yt-link-box">
            <label className="form-label">
              <Link2 size={14} />
              YouTube Video Link *
            </label>
            <div className="yt-fetch-row">
              <input
                type="text"
                className="form-input"
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                value={form.youtubeUrl}
                onChange={(e) => updateField('youtubeUrl', e.target.value)}
              />
              <button
                type="button"
                className="btn-secondary yt-fetch-btn"
                onClick={handleFetchYoutube}
                disabled={resolving}
              >
                {resolving ? <Loader2 size={15} className="spin" /> : 'Fetch from YouTube'}
              </button>
            </div>
            {ytStatus && (
              <div className="yt-status-ok">
                <CheckCircle2 size={14} />
                <span>{ytStatus}</span>
              </div>
            )}
            {detectedYtId && (
              <div className="yt-preview-strip">
                <img
                  src={`https://i.ytimg.com/vi/${detectedYtId}/hqdefault.jpg`}
                  alt="YouTube preview"
                />
                <div>
                  <div className="yt-preview-id">YouTube ID: {detectedYtId}</div>
                  <div className="yt-preview-sub">
                    Streamed via YouTube IFrame Player & stored in database
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="form-grid-2">
            <div>
              <label className="form-label">Title *</label>
              <input
                type="text"
                className="form-input"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g. Dune: Part Two"
              />
            </div>
            <div>
              <label className="form-label">Type</label>
              <select
                className="form-input"
                value={form.type}
                onChange={(e) => updateField('type', e.target.value)}
              >
                <option value="movie">Movie</option>
                <option value="tv">TV Show / Series</option>
              </select>
            </div>
          </div>

          <div className="form-grid-4">
            <div>
              <label className="form-label">Year</label>
              <input
                type="number"
                className="form-input"
                value={form.year}
                onChange={(e) => updateField('year', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">Rating</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                className="form-input"
                value={form.rating}
                onChange={(e) => updateField('rating', e.target.value)}
              />
            </div>
            <div>
              <label className="form-label">Duration</label>
              <input
                type="text"
                className="form-input"
                value={form.duration}
                onChange={(e) => updateField('duration', e.target.value)}
                placeholder="2h 15m"
              />
            </div>
            <div>
              <label className="form-label">Quality</label>
              <select
                className="form-input"
                value={form.quality}
                onChange={(e) => updateField('quality', e.target.value)}
              >
                <option value="4K">4K</option>
                <option value="HD">HD</option>
                <option value="1080p">1080p</option>
              </select>
            </div>
          </div>

          <div className="form-grid-3">
            <div>
              <label className="form-label">Genres (comma separated)</label>
              <input
                type="text"
                className="form-input"
                value={form.genres}
                onChange={(e) => updateField('genres', e.target.value)}
                placeholder="Sci-fi, Adventure"
              />
            </div>
            <div>
              <label className="form-label">Language</label>
              <input
                type="text"
                className="form-input"
                value={form.language}
                onChange={(e) => updateField('language', e.target.value)}
                placeholder="English"
              />
            </div>
            <div>
              <label className="form-label">Director</label>
              <input
                type="text"
                className="form-input"
                value={form.director}
                onChange={(e) => updateField('director', e.target.value)}
                placeholder="Director name"
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="form-label">Poster URL (auto-filled from YouTube if empty)</label>
              <input
                type="text"
                className="form-input"
                value={form.poster}
                onChange={(e) => updateField('poster', e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="form-label">Trailer YouTube URL (optional)</label>
              <input
                type="text"
                className="form-input"
                value={form.trailerYoutubeUrl}
                onChange={(e) => updateField('trailerYoutubeUrl', e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>
          </div>

          <div>
            <label className="form-label">Description</label>
            <textarea
              className="form-input form-textarea"
              rows={3}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Write a concise synopsis..."
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => updateField('featured', e.target.checked)}
            />
            <span>Feature in Home Hero Spotlight</span>
          </label>

          {form.type === 'tv' && (
            <div className="episodes-editor">
              <div className="episodes-editor-header">
                <span className="form-label" style={{ marginBottom: 0 }}>
                  Episodes (YouTube Links)
                </span>
                <button type="button" className="btn-secondary" style={{ height: 32, padding: '0 12px', fontSize: 12 }} onClick={addEpisodeRow}>
                  <Plus size={14} /> Add Episode
                </button>
              </div>
              {form.episodes.map((ep, idx) => (
                <div key={idx} className="episode-edit-row">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Title"
                    value={ep.title}
                    onChange={(e) => updateEpisode(idx, 'title', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Duration (e.g. 54 min)"
                    value={ep.duration}
                    onChange={(e) => updateEpisode(idx, 'duration', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="YouTube URL"
                    value={ep.youtubeUrl}
                    onChange={(e) => updateEpisode(idx, 'youtubeUrl', e.target.value)}
                  />
                  <button
                    type="button"
                    className="ep-remove-btn"
                    onClick={() => removeEpisode(idx)}
                    aria-label="Remove episode"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && <div className="form-error">{error}</div>}

          <div className="add-modal-actions">
            <button type="button" className="btn-secondary" onClick={closeAddMovie}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingMovie ? 'Save Changes' : 'Save Movie to Catalog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
