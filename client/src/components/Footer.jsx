import React from 'react';
import { Link } from 'react-router-dom';
import { AppLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';
import './Footer.css';

export default function Footer() {
  const { isAdmin, isAuthenticated } = useApp();

  return (
    <footer className="app-footer">
      <div className="page-container footer-inner">
        <Link to="/home" aria-label="TOSMERL Home">
          <AppLogo size={17} />
        </Link>
        <div className="footer-links">
          {isAdmin && <Link to="/manage">Manage Catalog</Link>}
          <Link to="/movies">Movies</Link>
          <Link to="/tv">TV Shows</Link>
          <Link to="/my-list">My List</Link>
          {!isAuthenticated && <Link to="/">Welcome</Link>}
        </div>
        <div className="footer-copy">© 2026 Tosmerl</div>
      </div>
    </footer>
  );
}
