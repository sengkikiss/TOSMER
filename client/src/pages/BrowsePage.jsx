import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PosterCard, { PosterCardSkeleton } from '../components/PosterCard';
import './BrowsePage.css';

export default function BrowsePage({ mode = 'movies' }) {
  const { movies, loadingMovies, myList, isAdmin, openAddMovie } = useApp();
  const [genre, setGenre] = useState('all');
  const [year, setYear] = useState('all');
  const [minRating, setMinRating] = useState('all');
  const [language, setLanguage] = useState('all');
  const [sort, setSort] = useState('popular');

  const baseList = useMemo(() => {
    if (mode === 'mylist') return movies.filter((m) => myList.includes(m.id));
    if (mode === 'tv') return movies.filter((m) => m.type === 'tv');
    return movies.filter((m) => m.type === 'movie');
  }, [movies, mode, myList]);

  const genres = useMemo(() => {
    const set = new Set();
    movies.forEach((m) => (m.genres || []).forEach((g) => set.add(g)));
    return Array.from(set).sort();
  }, [movies]);

  const languages = useMemo(() => {
    const set = new Set();
    movies.forEach((m) => {
      if (m.language) set.add(m.language);
    });
    return Array.from(set).sort();
  }, [movies]);

  const filtered = useMemo(() => {
    let list = [...baseList];
    if (genre !== 'all') {
      list = list.filter((m) =>
        (m.genres || []).some((g) => g.toLowerCase() === genre.toLowerCase())
      );
    }
    if (year !== 'all') {
      if (year === 'older') list = list.filter((m) => Number(m.year) < 2015);
      else list = list.filter((m) => String(m.year) === year);
    }
    if (minRating !== 'all') {
      list = list.filter((m) => Number(m.rating) >= Number(minRating));
    }
    if (language !== 'all') {
      list = list.filter((m) => (m.language || '').toLowerCase() === language.toLowerCase());
    }
    switch (sort) {
      case 'rating':
        list.sort((a, b) => Number(b.rating) - Number(a.rating));
        break;
      case 'newest':
        list.sort((a, b) => Number(b.year) - Number(a.year));
        break;
      case 'title':
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        list.sort((a, b) => (a.catalogOrder || 999) - (b.catalogOrder || 999));
    }
    return list;
  }, [baseList, genre, year, minRating, language, sort]);

  const resetFilters = () => {
    setGenre('all');
    setYear('all');
    setMinRating('all');
    setLanguage('all');
  };

  const isFiltered = genre !== 'all' || year !== 'all' || minRating !== 'all' || language !== 'all';

  const meta =
    mode === 'tv'
      ? {
          eyebrow: 'THE TOSMERL CATALOG',
          heading: 'Browse TV shows',
          subtitle: 'Critically acclaimed series streaming directly via YouTube.',
          unit: filtered.length === 1 ? 'SERIES' : 'SERIES',
        }
      : mode === 'mylist'
        ? {
            eyebrow: 'YOUR COLLECTION',
            heading: 'My List',
            subtitle: 'Movies and shows you saved for later.',
            unit: filtered.length === 1 ? 'TITLE' : 'TITLES',
          }
        : {
            eyebrow: 'THE TOSMERL CATALOG',
            heading: 'Browse movies',
            subtitle: 'From modern classics to new favorites, find your next film.',
            unit: filtered.length === 1 ? 'FILM' : 'FILMS',
          };

  return (
    <div className="browse-page page-container">
      <header className="browse-header">
        <div>
          <span className="editorial-label">{meta.eyebrow}</span>
          <h1 className="browse-heading">{meta.heading}</h1>
          <p className="browse-subtitle">{meta.subtitle}</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn-secondary browse-add-btn"
            onClick={() => openAddMovie(null)}
          >
            <Plus size={15} />
            <span>Add YouTube Movie</span>
          </button>
        )}
      </header>

      <div className="filter-bar">
        <div className="filter-pills">
          <button
            type="button"
            className={`filter-chip ${!isFiltered ? 'active' : ''}`}
            onClick={resetFilters}
          >
            {mode === 'tv' ? 'All series' : mode === 'mylist' ? 'All saved' : 'All films'}
          </button>

          <select
            className={`filter-select ${genre !== 'all' ? 'active' : ''}`}
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            aria-label="Filter by genre"
          >
            <option value="all">Genre</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            className={`filter-select ${year !== 'all' ? 'active' : ''}`}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label="Filter by year"
          >
            <option value="all">Year</option>
            <option value="2024">2024</option>
            <option value="2023">2023</option>
            <option value="2022">2022</option>
            <option value="2021">2021</option>
            <option value="2019">2019</option>
            <option value="2017">2017</option>
            <option value="older">Before 2015</option>
          </select>

          <select
            className={`filter-select ${minRating !== 'all' ? 'active' : ''}`}
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            aria-label="Filter by rating"
          >
            <option value="all">Rating</option>
            <option value="8.5">8.5+ ★</option>
            <option value="8">8.0+ ★</option>
            <option value="7.5">7.5+ ★</option>
            <option value="7">7.0+ ★</option>
          </select>

          <select
            className={`filter-select ${language !== 'all' ? 'active' : ''}`}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Filter by language"
          >
            <option value="all">Language</option>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <label className="sort-control">
          <SlidersHorizontal size={14} />
          <span>Sort:</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort titles">
            <option value="popular">Popular</option>
            <option value="rating">Top Rated</option>
            <option value="newest">Newest</option>
            <option value="title">A – Z</option>
          </select>
        </label>
      </div>

      <div className="browse-count">
        {filtered.length} {meta.unit}
      </div>

      {loadingMovies ? (
        <div className="poster-grid-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <PosterCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="browse-empty">
          <h3>No titles found</h3>
          <p>
            {mode === 'mylist'
              ? 'Save movies or TV shows to see them here.'
              : 'Try adjusting your filters or add a new movie from a YouTube link.'}
          </p>
          {isFiltered && (
            <button type="button" className="btn-primary" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="poster-grid-5">
          {filtered.map((movie) => (
            <PosterCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
}
