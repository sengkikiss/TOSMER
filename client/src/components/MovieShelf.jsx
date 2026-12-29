import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './MovieShelf.css';

export default function MovieShelf({ title, subtitle, children, variant = 'poster' }) {
  const trackRef = useRef(null);

  const scrollBy = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const amount = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  return (
    <section className="movie-shelf">
      <div className="movie-shelf-header">
        <div>
          <h2 className="shelf-heading">{title}</h2>
          {subtitle && <p className="shelf-subtitle">{subtitle}</p>}
        </div>
        <div className="shelf-controls">
          <button
            type="button"
            className="shelf-arrow-btn shelf-arrow-prev"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="shelf-arrow-btn"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div ref={trackRef} className={`movie-shelf-track variant-${variant}`}>
        {children}
      </div>
    </section>
  );
}
