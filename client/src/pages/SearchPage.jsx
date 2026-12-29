import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import PosterCard from '../components/PosterCard';
import './SearchPage.css';

export default function SearchPage() {
  const { movies } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQ);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    if (paramQ !== query) {
      setQuery(paramQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setSearchParams({ q: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return movies;
    return movies.filter((m) => {
      const hay = [
        m.title,
        m.description,
        m.director,
        m.language,
        m.year,
        ...(m.genres || []),
        ...(m.cast || []).map((c) => `${c.name} ${c.role || ''}`),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(term);
    });
  }, [movies, query]);

  const trimmed = query.trim();

  return (
    <div className="search-page page-container">
      <span className="editorial-label">FIND SOMETHING TO WATCH</span>
      <h1 className="search-heading">Search</h1>

      <div className="search-hero-input-wrap">
        <Search size={20} className="search-hero-icon" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search movies, series, genres, or actors..."
          aria-label="Search catalog"
        />
        {query && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => {
              handleChange('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {trimmed && results.length === 0 ? (
        /* Empty state matching 06 · Search empty.png */
        <div className="search-empty-card">
          <div className="search-empty-icon">
            <Search size={24} color="#FF504D" />
          </div>
          <h2>No results found</h2>
          <p>
            No titles match “{trimmed}”. Check your spelling or try a different genre.
          </p>
          <Link to="/movies" className="btn-primary">
            <span>Browse movies</span>
            <ChevronRight size={15} />
          </Link>
        </div>
      ) : (
        /* Results grid matching 05 · Search results.png */
        <div className="search-results-section">
          <div className="search-results-header">
            {trimmed ? (
              <h2>
                Results for “{trimmed}” <span>{results.length} titles</span>
              </h2>
            ) : (
              <h2>
                Popular titles <span>{results.length} titles</span>
              </h2>
            )}
          </div>
          <div className="poster-grid-5">
            {results.map((movie) => (
              <PosterCard key={movie.id} movie={movie} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
