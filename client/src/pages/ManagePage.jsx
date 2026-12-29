import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  Database,
  RefreshCw,
  ExternalLink,
  Play,
  Youtube,
} from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import './ManagePage.css';

export default function ManagePage() {
  const { movies, backendHealth, openAddMovie, refreshCatalog, showToast } = useApp();
  const [seeding, setSeeding] = useState(false);

  const handleDelete = async (movie) => {
    if (!window.confirm(`Delete "${movie.title}" from the catalog?`)) return;
    try {
      await api.deleteMovie(movie.id);
      await refreshCatalog();
      showToast(`Deleted "${movie.title}"`, 'info');
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await api.seedCatalog();
      await refreshCatalog();
      showToast('Synced default 17-title catalog', 'success');
    } catch (err) {
      showToast(err.message || 'Seed failed', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="manage-page page-container">
      <div className="manage-header">
        <div>
          <span className="editorial-label">
            <span className="editorial-dot" />
            CATALOG STUDIO
          </span>
          <h1 className="browse-heading">Manage YouTube Movies</h1>
          <p className="browse-subtitle">
            Store movies and TV episodes from YouTube links, connected directly to your Node.js + Firebase backend.
          </p>
        </div>

        <div className="manage-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleSeed}
            disabled={seeding}
          >
            <RefreshCw size={14} className={seeding ? 'spin' : ''} />
            <span>Sync Default Catalog</span>
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => openAddMovie(null)}
          >
            <Plus size={15} />
            <span>Add Movie via YouTube</span>
          </button>
        </div>
      </div>

      <div className="manage-status-bar">
        <div className="status-item">
          <Database size={16} color={backendHealth.firebaseConnected ? '#5ee2a0' : '#F8CD77'} />
          <div>
            <div className="status-label">Storage Backend</div>
            <div className="status-val">
              {backendHealth.firebaseConnected
                ? `Firebase Firestore (${backendHealth.firebaseProjectId || 'connected'})`
                : 'Local JSON fallback (add server/serviceAccountKey.json for Firestore)'}
            </div>
          </div>
        </div>
        <div className="status-item">
          <Youtube size={16} color="#FF504D" />
          <div>
            <div className="status-label">Video Source</div>
            <div className="status-val">{movies.length} titles streamed from YouTube links</div>
          </div>
        </div>
      </div>

      <div className="manage-table-wrap">
        <table className="manage-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Year / Rating</th>
              <th>YouTube Link</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {movies.map((movie) => (
              <tr key={movie.id}>
                <td>
                  <div className="manage-title-cell">
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      className="manage-poster-thumb"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <Link to={`/title/${movie.id}`} className="manage-movie-name">
                        {movie.title}
                      </Link>
                      <div className="manage-movie-genres">
                        {(movie.genres || []).join(' · ')}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="meta-pill">
                    {movie.type === 'tv'
                      ? `TV (${movie.episodes?.length || 0} ep)`
                      : 'MOVIE'}
                  </span>
                </td>
                <td>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    {movie.year}
                  </span>
                  <span style={{ color: 'var(--color-rating)', marginLeft: 10, fontWeight: 700 }}>
                    ★ {Number(movie.rating || 0).toFixed(1)}
                  </span>
                </td>
                <td>
                  <a
                    href={movie.youtubeUrl || `https://www.youtube.com/watch?v=${movie.youtubeId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="manage-yt-link"
                  >
                    <span>youtu.be/{movie.youtubeId}</span>
                    <ExternalLink size={12} />
                  </a>
                </td>
                <td>
                  <div className="manage-actions-cell">
                    <Link
                      to={`/watch/${movie.id}`}
                      className="table-icon-btn"
                      title="Play in TOSMERL"
                    >
                      <Play size={14} />
                    </Link>
                    <button
                      type="button"
                      className="table-icon-btn"
                      onClick={() => openAddMovie(movie)}
                      title="Edit title"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="table-icon-btn danger"
                      onClick={() => handleDelete(movie)}
                      title="Delete title"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
