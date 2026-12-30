import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { LandingLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import './LandingPage.css';

function buildColumn(movies, preferredIds, targetLength = 5) {
  if (!movies.length) return [];
  const chosen = preferredIds
    .map((id) => movies.find((m) => m.id === id))
    .filter(Boolean);

  for (const movie of movies) {
    if (chosen.length >= targetLength) break;
    if (!chosen.some((m) => m.id === movie.id)) {
      chosen.push(movie);
    }
  }

  let i = 0;
  while (chosen.length < targetLength) {
    chosen.push(movies[i % movies.length]);
    i += 1;
  }

  return chosen.slice(0, targetLength);
}

function MosaicColumn({ items, className }) {
  return (
    <div className={`mosaic-col ${className}`}>
      <div className="mosaic-track">
        <div className="mosaic-group">
          {items.map((movie, i) => (
            <Link
              to={`/title/${movie.id}`}
              key={`a-${movie.id}-${i}`}
              className="mosaic-card"
            >
              <img src={movie.poster} alt={movie.title} referrerPolicy="no-referrer" />
              <span className="mosaic-rating">★ {Number(movie.rating || 0).toFixed(1)}</span>
            </Link>
          ))}
        </div>
        <div className="mosaic-group" aria-hidden="true">
          {items.map((movie, i) => (
            <Link
              to={`/title/${movie.id}`}
              key={`b-${movie.id}-${i}`}
              className="mosaic-card"
              tabIndex={-1}
            >
              <img src={movie.poster} alt="" referrerPolicy="no-referrer" />
              <span className="mosaic-rating">★ {Number(movie.rating || 0).toFixed(1)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { movies, setAuthModalOpen } = useApp();

  const col1 = buildColumn(movies, [
    'dune-part-two',
    'past-lives',
    'blade-runner-2049',
    'inception',
    'whiplash',
  ]);

  const col2 = buildColumn(movies, [
    'dune',
    'interstellar',
    'oppenheimer',
    'the-batman',
    'arrival',
  ]);

  const col3 = buildColumn(movies, [
    'civil-war',
    'mad-max-fury-road',
    'poor-things',
    'parasite',
    'the-prestige',
  ]);

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link to="/home" aria-label="TOSMERL Home">
          <LandingLogo />
        </Link>
        <button
          type="button"
          className="landing-access-btn"
          onClick={() => setAuthModalOpen(true)}
        >
          GET ACCESS
        </button>
      </header>

      <section className="landing-hero">
        <div className="landing-mosaic-wrap">
          <div className="landing-mosaic">
            <MosaicColumn items={col1} className="col-1" />
            <MosaicColumn items={col2} className="col-2" />
            <MosaicColumn items={col3} className="col-3" />
          </div>
          <div className="landing-mosaic-fade-top" />
          <div className="landing-mosaic-fade-bottom" />
        </div>

        <div className="landing-copy">
          <h1 className="landing-headline">
            Unlimited Movies,
            <br />
            Anime and more.
          </h1>
          <div className="landing-cta-row">
            <Link to="/home" className="btn-pink">
              <span>Watch now</span>
              <Play size={18} fill="#ffffff" color="#ffffff" />
            </Link>
            <Link to="/movies" className="btn-pink-outline">
              <span>Explore</span>
              <span className="explore-dot" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
