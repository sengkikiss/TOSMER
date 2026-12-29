import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Play, Film, Plus, Check, Star, User } from 'lucide-react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import MovieShelf from '../components/MovieShelf';
import PosterCard from '../components/PosterCard';
import TrailerModal from '../components/TrailerModal';
import './DetailPage.css';

function CastAvatar({ person }) {
  const [imgErr, setImgErr] = useState(false);
  return (
    <div className="cast-item">
      <div className="cast-avatar">
        {person.photo && !imgErr ? (
          <img
            src={person.photo}
            alt={person.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
          />
        ) : (
          <User size={28} color="#ADAAB9" />
        )}
      </div>
      <div className="cast-name">{person.name}</div>
      <div className="cast-role">{person.role}</div>
    </div>
  );
}

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { myList, toggleMyList } = useApp();
  const [movie, setMovie] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trailerOpen, setTrailerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    window.scrollTo(0, 0);
    api
      .getMovie(id)
      .then((res) => {
        if (!active) return;
        setMovie(res.movie);
        setSimilar(res.similar || []);
      })
      .catch(() => {
        if (!active) return;
        setMovie(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="detail-page page-container" style={{ paddingTop: 140 }}>
        <div className="skeleton-block" style={{ height: 320, width: '100%' }} />
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="detail-page page-container" style={{ paddingTop: 150, textAlign: 'center' }}>
        <h1 className="shelf-heading">Title not found</h1>
        <p className="shelf-subtitle" style={{ marginTop: 8 }}>
          This movie may have been removed from the catalog.
        </p>
        <Link to="/movies" className="btn-primary" style={{ marginTop: 20 }}>
          Browse movies
        </Link>
      </div>
    );
  }

  const inMyList = myList.includes(movie.id);

  return (
    <div className="detail-page">
      <section className="detail-hero">
        <div className="detail-backdrop-wrap">
          <img
            src={movie.backdrop || movie.poster}
            alt=""
            className="detail-backdrop-img"
            referrerPolicy="no-referrer"
          />
          <div className="detail-gradient-left" />
          <div className="detail-gradient-bottom" />
        </div>

        <div className="page-container detail-inner">
          <button
            type="button"
            className="detail-back-link"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft size={16} />
            <span>Back to browse</span>
          </button>

          <div className="detail-grid">
            <div className="detail-poster-card">
              <img src={movie.poster} alt={movie.title} referrerPolicy="no-referrer" />
            </div>

            <div className="detail-info">
              <span className="editorial-label">
                <span className="editorial-dot" />
                {movie.type === 'tv' ? 'TV SERIES' : 'FEATURE FILM'}
              </span>

              <h1 className="detail-title">{movie.title}</h1>

              <div className="detail-meta">
                <span className="detail-rating">
                  <Star size={14} fill="#F8CD77" color="#F8CD77" />
                  IMDb {Number(movie.rating || 0).toFixed(1)}
                </span>
                <span>{movie.year}</span>
                <span>·</span>
                <span>{movie.duration}</span>
                <span>·</span>
                <span>{(movie.genres || []).join(' / ')}</span>
                <span className="meta-pill">{movie.maturityRating || 'PG-13'}</span>
                <span className="meta-pill">{movie.quality || '4K'}</span>
              </div>

              <p className="detail-description">{movie.description}</p>

              <div className="detail-actions">
                <Link to={`/watch/${movie.id}`} className="btn-primary">
                  <Play size={15} fill="#0A0A0F" color="#0A0A0F" />
                  <span>Watch Now</span>
                </Link>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setTrailerOpen(true)}
                >
                  <Film size={15} />
                  <span>Play Trailer</span>
                </button>
                <button
                  type="button"
                  className={`btn-secondary ${inMyList ? 'active' : ''}`}
                  onClick={() => toggleMyList(movie.id)}
                >
                  {inMyList ? <Check size={15} /> : <Plus size={15} />}
                  <span>{inMyList ? 'Saved' : 'My List'}</span>
                </button>
              </div>

              <div className="detail-director">
                <span className="director-label">DIRECTED BY</span>
                <span className="director-name">{movie.director || 'Independent'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="page-container detail-body">
        {/* Episodes section for TV series */}
        {movie.type === 'tv' && movie.episodes?.length > 0 && (
          <section className="detail-section">
            <h2 className="shelf-heading">Episodes</h2>
            <p className="shelf-subtitle">
              Season 1 · {movie.episodes.length} episodes available on YouTube
            </p>
            <div className="detail-episodes-grid">
              {movie.episodes.map((ep) => (
                <Link
                  key={ep.number}
                  to={`/watch/${movie.id}?ep=${ep.number}`}
                  className="detail-ep-card"
                >
                  <div className="detail-ep-thumb">
                    <img
                      src={
                        ep.thumbnail ||
                        (ep.youtubeId ? `https://i.ytimg.com/vi/${ep.youtubeId}/hqdefault.jpg` : movie.backdrop)
                      }
                      alt={ep.title}
                      referrerPolicy="no-referrer"
                    />
                    <span className="detail-ep-play">
                      <Play size={14} fill="#0A0A0F" color="#0A0A0F" style={{ marginLeft: 1 }} />
                    </span>
                  </div>
                  <div className="detail-ep-info">
                    <div className="detail-ep-title">
                      {String(ep.number).padStart(2, '0')} {ep.title}
                    </div>
                    <div className="detail-ep-dur">{ep.duration}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Cast row matching 03 · Film detail.png */}
        {movie.cast?.length > 0 && (
          <section className="detail-section">
            <h2 className="shelf-heading">Cast</h2>
            <p className="shelf-subtitle">Starring in {movie.title}</p>
            <div className="cast-row">
              {movie.cast.map((person) => (
                <CastAvatar key={person.name} person={person} />
              ))}
            </div>
          </section>
        )}

        {/* Similar movies shelf */}
        {similar.length > 0 && (
          <MovieShelf
            title={movie.type === 'tv' ? 'Similar titles' : 'Similar movies'}
            subtitle="More worlds to get lost in."
          >
            {similar.map((item) => (
              <PosterCard key={item.id} movie={item} />
            ))}
          </MovieShelf>
        )}
      </div>

      <TrailerModal
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title={movie.title}
        youtubeUrl={movie.trailerYoutubeUrl || movie.youtubeUrl}
        youtubeId={movie.trailerYoutubeId || movie.youtubeId}
      />
    </div>
  );
}
