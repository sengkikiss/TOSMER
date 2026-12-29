import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Plus, Check, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import MovieShelf from '../components/MovieShelf';
import PosterCard, { PosterCardSkeleton } from '../components/PosterCard';
import ContinueCard from '../components/ContinueCard';
import './HomePage.css';

export default function HomePage() {
  const { movies, loadingMovies, myList, toggleMyList, continueWatching } = useApp();
  const [heroIndex, setHeroIndex] = useState(0);

  const featuredList = useMemo(() => {
    const f = movies
      .filter((m) => m.featured)
      .sort((a, b) => (a.featuredOrder || 99) - (b.featuredOrder || 99));
    return f.length >= 3 ? f.slice(0, 3) : movies.slice(0, 3);
  }, [movies]);

  const activeHero = featuredList[heroIndex] || movies[0] || null;
  const inMyList = activeHero ? myList.includes(activeHero.id) : false;

  const trending = useMemo(
    () => movies.filter((m) => (m.shelves || []).includes('trending')),
    [movies]
  );

  const newReleases = useMemo(
    () =>
      movies
        .filter((m) => (m.shelves || []).includes('new-releases'))
        .sort((a, b) => Number(b.year) - Number(a.year)),
    [movies]
  );

  const topRated = useMemo(
    () =>
      [...movies]
        .filter((m) => (m.shelves || []).includes('top-rated') || Number(m.rating) >= 8.3)
        .sort((a, b) => Number(b.rating) - Number(a.rating)),
    [movies]
  );

  return (
    <div className="home-page">
      {/* Hero Spotlight matching 01 · Home.png & 07 · Home mobile.png */}
      {activeHero ? (
        <section className="hero-spotlight">
          <div className="hero-backdrop-wrap">
            <img
              key={activeHero.id}
              src={activeHero.backdrop || activeHero.poster}
              alt=""
              className="hero-backdrop-img"
              referrerPolicy="no-referrer"
            />
            <div className="hero-gradient-left" />
            <div className="hero-gradient-bottom" />
          </div>

          <div className="page-container hero-content-grid">
            <div className="hero-copy">
              <span className="editorial-label">
                <span className="editorial-dot" />
                IN THE SPOTLIGHT
              </span>

              <h1 className="hero-title">{activeHero.title.toUpperCase()}</h1>

              <div className="hero-meta-row">
                <span className="hero-rating">
                  <Star size={14} fill="#F8CD77" color="#F8CD77" />
                  {Number(activeHero.rating || 0).toFixed(1)}
                </span>
                <span>{activeHero.year}</span>
                <span className="meta-sep">·</span>
                <span>{activeHero.duration}</span>
                <span className="meta-sep hide-mobile">·</span>
                <span className="hide-mobile">{(activeHero.genres || []).join(' / ')}</span>
                <span className="meta-pill hide-mobile">{activeHero.maturityRating || 'PG-13'}</span>
                <span className="meta-pill hide-mobile">{activeHero.quality || '4K'}</span>
              </div>

              <p className="hero-description">{activeHero.description}</p>

              <div className="hero-actions">
                <Link to={`/watch/${activeHero.id}`} className="btn-primary">
                  <Play size={15} fill="#0A0A0F" color="#0A0A0F" />
                  <span>Watch Now</span>
                </Link>
                <button
                  type="button"
                  className={`btn-secondary ${inMyList ? 'active' : ''}`}
                  onClick={() => toggleMyList(activeHero.id)}
                >
                  {inMyList ? <Check size={15} /> : <Plus size={15} />}
                  <span>{inMyList ? 'In My List' : 'My List'}</span>
                </button>
              </div>
            </div>

            {/* 3 interactive featured poster previews on the right side matching 01 · Home.png */}
            <div className="hero-preview-stack" aria-label="Featured titles">
              {featuredList.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`hero-preview-card ${idx === heroIndex ? 'active' : ''}`}
                  onClick={() => setHeroIndex(idx)}
                  aria-label={`Spotlight ${item.title}`}
                >
                  <img src={item.poster} alt={item.title} referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          </div>

          <div className="page-container hero-footer-bar">
            <div className="hero-dots" role="tablist" aria-label="Featured slides">
              {featuredList.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === heroIndex}
                  aria-label={`Show ${item.title}`}
                  className={`hero-dot ${idx === heroIndex ? 'active' : ''}`}
                  onClick={() => setHeroIndex(idx)}
                />
              ))}
            </div>
            <div className="hero-counter">
              <strong>{String(heroIndex + 1).padStart(2, '0')}</strong> /{' '}
              {String(featuredList.length).padStart(2, '0')} FEATURED
            </div>
          </div>
        </section>
      ) : (
        <section className="hero-skeleton">
          <div className="page-container" style={{ paddingTop: 180 }}>
            <div className="skeleton-block" style={{ width: 140, height: 14 }} />
            <div className="skeleton-block" style={{ width: '52%', height: 72, marginTop: 18 }} />
            <div className="skeleton-block" style={{ width: '36%', height: 20, marginTop: 16 }} />
          </div>
        </section>
      )}

      <div className="page-container home-shelves">
        {/* Trending Now */}
        <MovieShelf title="Trending Now" subtitle="The films everyone's talking about.">
          {loadingMovies
            ? Array.from({ length: 5 }).map((_, i) => <PosterCardSkeleton key={i} />)
            : (trending.length ? trending : movies)
                .slice(0, 8)
                .map((movie) => <PosterCard key={movie.id} movie={movie} />)}
        </MovieShelf>

        {/* Continue Watching */}
        {continueWatching.length > 0 && (
          <MovieShelf
            title="Continue Watching"
            subtitle="Pick up where you left off."
            variant="continue"
          >
            {continueWatching.slice(0, 6).map((item) => (
              <ContinueCard key={item.movieId} item={item} />
            ))}
          </MovieShelf>
        )}

        {/* New Releases */}
        <MovieShelf title="New Releases" subtitle="Recent arrivals worth a night in.">
          {loadingMovies
            ? Array.from({ length: 5 }).map((_, i) => <PosterCardSkeleton key={i} />)
            : newReleases.slice(0, 8).map((movie) => <PosterCard key={movie.id} movie={movie} />)}
        </MovieShelf>

        {/* Top Rated */}
        <MovieShelf title="Top Rated" subtitle="Acclaimed by audiences, critics, and us.">
          {loadingMovies
            ? Array.from({ length: 5 }).map((_, i) => <PosterCardSkeleton key={i} />)
            : topRated.slice(0, 8).map((movie) => <PosterCard key={movie.id} movie={movie} />)}
        </MovieShelf>
      </div>
    </div>
  );
}
