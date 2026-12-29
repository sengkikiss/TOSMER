import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { LandingLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import './LandingPage.css';

export default function LandingPage() {
  const { movies, setAuthModalOpen } = useApp();

  const pick = (id) => movies.find((m) => m.id === id);

  // Match the 3-column staggered poster wall from Desktop - 1.png
  const col1 = [
    pick('dune-part-two') || movies[0],
    pick('past-lives') || movies[4],
    pick('blade-runner-2049') || movies[2],
  ].filter(Boolean);

  const col2 = [
    pick('dune') || movies[13],
    pick('interstellar') || movies[6],
    pick('oppenheimer') || movies[1],
  ].filter(Boolean);

  const col3 = [
    pick('civil-war') || movies[14],
    pick('mad-max-fury-road') || movies[9],
    pick('poor-things') || movies[3],
  ].filter(Boolean);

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
            <div className="mosaic-col col-1">
              {col1.map((movie, i) => (
                <Link to={`/title/${movie.id}`} key={`${movie.id}-${i}`} className="mosaic-card">
                  <img src={movie.poster} alt={movie.title} referrerPolicy="no-referrer" />
                  {i > 0 && (
                    <span className="mosaic-rating">★ {Number(movie.rating).toFixed(1)}</span>
                  )}
                </Link>
              ))}
            </div>
            <div className="mosaic-col col-2">
              {col2.map((movie, i) => (
                <Link to={`/title/${movie.id}`} key={`${movie.id}-${i}`} className="mosaic-card">
                  <img src={movie.poster} alt={movie.title} referrerPolicy="no-referrer" />
                  <span className="mosaic-rating">★ {Number(movie.rating).toFixed(1)}</span>
                </Link>
              ))}
            </div>
            <div className="mosaic-col col-3">
              {col3.map((movie, i) => (
                <Link to={`/title/${movie.id}`} key={`${movie.id}-${i}`} className="mosaic-card">
                  <img src={movie.poster} alt={movie.title} referrerPolicy="no-referrer" />
                  <span className="mosaic-rating">★ {Number(movie.rating).toFixed(1)}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="landing-mosaic-fade" />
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
