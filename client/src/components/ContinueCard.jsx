import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import './ContinueCard.css';

export default function ContinueCard({ item }) {
  const { movie, percent = 0, subtitle = 'Resume', episodeNumber } = item;
  const [imgError, setImgError] = useState(false);

  const watchUrl = episodeNumber
    ? `/watch/${movie.id}?ep=${episodeNumber}`
    : `/watch/${movie.id}`;

  const thumb =
    movie.backdrop ||
    (movie.youtubeId ? `https://i.ytimg.com/vi/${movie.youtubeId}/hqdefault.jpg` : movie.poster);

  const fallbackThumb = movie.youtubeId
    ? `https://i.ytimg.com/vi/${movie.youtubeId}/hqdefault.jpg`
    : movie.poster;

  return (
    <Link to={watchUrl} className="continue-card" aria-label={`Continue watching ${movie.title}`}>
      <div className="continue-card-frame">
        <img
          src={imgError ? fallbackThumb : thumb}
          alt={movie.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
        <div className="continue-card-shade" />
        <span className="continue-play-btn" aria-hidden="true">
          <Play size={15} fill="#F8F6FC" color="#F8F6FC" style={{ marginLeft: 2 }} />
        </span>
        <div className="continue-progress-track">
          <div
            className="continue-progress-fill"
            style={{ width: `${Math.min(100, Math.max(4, percent))}%` }}
          />
        </div>
      </div>
      <div className="continue-card-meta">
        <div className="continue-card-title">{movie.title}</div>
        <div className="continue-card-sub">{subtitle}</div>
      </div>
    </Link>
  );
}
