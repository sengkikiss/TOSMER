import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Star, Film } from 'lucide-react';
import './PosterCard.css';

export default function PosterCard({ movie, showRatingMeta = false }) {
  const [imgError, setImgError] = useState(false);

  return (
    <Link to={`/title/${movie.id}`} className="poster-card" aria-label={movie.title}>
      <div className="poster-card-frame">
        {movie.poster && !imgError ? (
          <img
            src={movie.poster}
            alt={movie.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="poster-card-fallback">
            <Film size={28} />
            <span>{movie.title}</span>
          </div>
        )}

        <div className="poster-rating-badge">
          <Star size={11} fill="#F8CD77" color="#F8CD77" />
          <span>{Number(movie.rating || 0).toFixed(1)}</span>
        </div>

        <div className="poster-hover-overlay">
          <span className="poster-play-btn" aria-hidden="true">
            <Play size={20} fill="#0A0A0F" color="#0A0A0F" style={{ marginLeft: 2 }} />
          </span>
        </div>
      </div>

      <div className="poster-card-meta">
        <div className="poster-card-title">{movie.title}</div>
        <div className="poster-card-year">
          {movie.year}
          {showRatingMeta && (
            <>
              {' · '}
              <Star
                size={11}
                fill="#F8CD77"
                color="#F8CD77"
                style={{ display: 'inline', verticalAlign: '-1px', marginRight: 2 }}
              />
              {Number(movie.rating || 0).toFixed(1)}
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

export function PosterCardSkeleton() {
  return (
    <div className="poster-card skeleton-card" aria-hidden="true">
      <div className="poster-card-frame skeleton-block" />
      <div className="poster-card-meta">
        <div className="skeleton-block" style={{ height: 14, width: '78%', marginTop: 4 }} />
        <div className="skeleton-block" style={{ height: 11, width: '40%', marginTop: 6 }} />
      </div>
    </div>
  );
}
