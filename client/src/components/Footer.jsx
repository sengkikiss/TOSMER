import React from 'react';
import { Link } from 'react-router-dom';
import { AppLogo } from './BrandLogo';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="page-container footer-inner">
        <Link to="/home" aria-label="TOSMERL Home">
          <AppLogo size={17} />
        </Link>
        <div className="footer-links">
          <Link to="/manage">Manage Catalog</Link>
          <Link to="/movies">Movies</Link>
          <Link to="/tv">TV Shows</Link>
          <Link to="/">Welcome</Link>
        </div>
        <div className="footer-copy">© 2026 Tosmerl</div>
      </div>
    </footer>
  );
}
