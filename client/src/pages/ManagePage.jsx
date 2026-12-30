import React, { useEffect, useState } from 'react';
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
  Shield,
  Users,
  Film,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import './ManagePage.css';

export default function ManagePage() {
  const { user: currentUser, movies, backendHealth, openAddMovie, refreshCatalog, showToast } =
    useApp();
  const [tab, setTab] = useState('catalog');
  const [seeding, setSeeding] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingUid, setUpdatingUid] = useState(null);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await api.listUsers();
      setUsers(res.users || []);
    } catch (err) {
      showToast(err.message || 'Could not load users', 'error');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (tab === 'users') {
      fetchUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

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

  const handleRoleToggle = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    setUpdatingUid(targetUser.uid);
    try {
      const res = await api.updateUserRole(targetUser.uid, nextRole);
      setUsers((prev) => prev.map((u) => (u.uid === targetUser.uid ? res.user : u)));
      showToast(`${targetUser.displayName} is now ${nextRole === 'admin' ? 'Admin' : 'Member'}`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not update role', 'error');
    } finally {
      setUpdatingUid(null);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '—';
    }
  };

  return (
    <div className="manage-page page-container">
      <div className="manage-header">
        <div>
          <span className="editorial-label">
            <span className="editorial-dot" />
            ADMIN STUDIO
          </span>
          <h1 className="browse-heading">
            {tab === 'catalog' ? 'Manage YouTube Movies' : 'Users & Roles'}
          </h1>
          <p className="browse-subtitle">
            {tab === 'catalog'
              ? 'Store movies and TV episodes from YouTube links, connected directly to your Node.js + Firebase backend.'
              : 'Control who can browse as a member or manage the catalog as an admin.'}
          </p>
        </div>

        <div className="manage-header-actions">
          {tab === 'catalog' ? (
            <>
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
            </>
          ) : (
            <button
              type="button"
              className="btn-secondary"
              onClick={fetchUsers}
              disabled={loadingUsers}
            >
              <RefreshCw size={14} className={loadingUsers ? 'spin' : ''} />
              <span>Refresh Users</span>
            </button>
          )}
        </div>
      </div>

      <div className="manage-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'catalog'}
          className={`manage-tab ${tab === 'catalog' ? 'active' : ''}`}
          onClick={() => setTab('catalog')}
        >
          <Film size={15} />
          <span>Catalog ({movies.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'users'}
          className={`manage-tab ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          <Users size={15} />
          <span>Users & Roles{users.length ? ` (${users.length})` : ''}</span>
        </button>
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

      {tab === 'catalog' ? (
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
      ) : (
        <div className="manage-table-wrap">
          <table className="manage-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Last Sign-In</th>
                <th>Role</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loadingUsers && users.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 36 }}>
                    Loading users…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 36 }}>
                    No signed-in users recorded yet.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.uid === currentUser.uid;
                  const initials = (u.displayName || 'U')
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <tr key={u.uid}>
                      <td>
                        <div className="manage-title-cell">
                          <span className="manage-user-avatar">
                            {u.photoURL ? (
                              <img src={u.photoURL} alt={u.displayName} referrerPolicy="no-referrer" />
                            ) : (
                              initials
                            )}
                          </span>
                          <div>
                            <div className="manage-movie-name">
                              {u.displayName} {isSelf && <span className="you-tag">(You)</span>}
                            </div>
                            <div className="manage-movie-genres">
                              {u.provider ? u.provider.replace('.com', '') : 'firebase'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{u.email || '—'}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatDate(u.lastLoginAt)}</td>
                      <td>
                        <span className={`dropdown-role-badge role-${u.role}`}>
                          {u.role === 'admin' ? <Shield size={10} /> : <UserIcon size={10} />}
                          {u.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-secondary role-toggle-btn"
                          disabled={isSelf || updatingUid === u.uid}
                          onClick={() => handleRoleToggle(u)}
                          title={isSelf ? 'You cannot remove your own admin access' : ''}
                        >
                          {updatingUid === u.uid
                            ? 'Updating…'
                            : u.role === 'admin'
                              ? 'Set as User'
                              : 'Make Admin'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
