import React, { useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { extractYoutubeId } from '../services/api';

export default function TrailerModal({ open, onClose, title, youtubeUrl, youtubeId }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const id = youtubeId || extractYoutubeId(youtubeUrl);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-card"
        style={{ maxWidth: 960, overflow: 'hidden' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <span className="editorial-label">
              <span className="editorial-dot" />
              OFFICIAL TRAILER
            </span>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{title}</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {id && (
              <a
                href={`https://www.youtube.com/watch?v=${id}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
                style={{ height: 34, padding: '0 12px', fontSize: 12 }}
              >
                <ExternalLink size={13} />
                YouTube
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trailer"
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--bg-raised)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000' }}>
          {id ? (
            <iframe
              title={`${title} Trailer`}
              src={`https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{ width: '100%', height: '100%', border: 0 }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
              }}
            >
              No valid YouTube trailer link found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
