import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  Home,
  Film,
  Bookmark,
  PlusCircle,
  Settings,
  LogIn,
  LogOut,
  Database,
  Sparkles,
} from 'lucide-react';
import { AppLogo } from './BrandLogo';
import { useApp } from '../context/AppContext';
import './Navbar.css';

export default function Navbar() {
  const { user, backendHealth, openAddMovie, setAuthModalOpen, signOutUser } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const menuRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        if (location.pathname !== '/search') {
          navigate('/search');
        } else {
          inputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [location.pathname, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchValue.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const navItems = [
    { to: '/home', label: 'Home' },
    { to: '/movies', label: 'Movies' },
    { to: '/tv', label: 'TV Shows' },
    { to: '/my-list', label: 'My List' },
  ];

  const isOverlayHero = location.pathname === '/home' || location.pathname.startsWith('/title/');
  const initials = (user.displayName || 'G')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header
        className={`navbar ${scrolled ? 'navbar-scrolled' : ''} ${
          isOverlayHero && !scrolled ? 'navbar-overlay' : 'navbar-solid'
        }`}
      >
        <div className="navbar-inner page-container">
          <div className="navbar-left">
            <Link to="/home" className="navbar-brand" aria-label="TOSMERL Home">
              <AppLogo size={20} />
            </Link>
            <nav className="navbar-links" aria-label="Primary">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-active-dot" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="navbar-right">
            <form className="navbar-search-pill" onSubmit={handleSearchSubmit}>
              <Search size={15} className="navbar-search-icon" />
              <input
                ref={inputRef}
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search titles"
                aria-label="Search titles"
              />
              <span className="navbar-search-kbd" aria-hidden="true">
                /
              </span>
            </form>

            <Link to="/search" className="navbar-mobile-search" aria-label="Search">
              <Search size={20} />
            </Link>

            <div className="navbar-avatar-wrap" ref={menuRef}>
              <button
                type="button"
                className="navbar-avatar-btn"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Account menu"
                aria-expanded={menuOpen}
              >
                <span className="navbar-avatar-circle">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName} referrerPolicy="no-referrer" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </span>
                <ChevronDown size={14} className={`navbar-chevron ${menuOpen ? 'open' : ''}`} />
              </button>

              {menuOpen && (
                <div className="navbar-dropdown">
                  <div className="dropdown-header">
                    <div className="dropdown-name">{user.displayName}</div>
                    <div className="dropdown-sub">
                      {user.email || (user.isGuest ? 'Guest Mode' : 'Signed In')}
                    </div>
                    <div className="dropdown-storage-badge">
                      <Database size={12} />
                      <span>
                        {backendHealth.firebaseConnected
                          ? 'Firebase Firestore'
                          : 'Local JSON (Firebase Ready)'}
                      </span>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item accent"
                    onClick={() => {
                      setMenuOpen(false);
                      openAddMovie(null);
                    }}
                  >
                    <PlusCircle size={15} />
                    <span>Add Movie via YouTube</span>
                  </button>
                  <Link
                    to="/manage"
                    className="dropdown-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Settings size={15} />
                    <span>Manage Catalog</span>
                  </Link>
                  <Link to="/" className="dropdown-item" onClick={() => setMenuOpen(false)}>
                    <Sparkles size={15} />
                    <span>Welcome Page</span>
                  </Link>
                  <div className="dropdown-divider" />
                  {user.isGuest ? (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setMenuOpen(false);
                        setAuthModalOpen(true);
                      }}
                    >
                      <LogIn size={15} />
                      <span>Sign In with Firebase</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setMenuOpen(false);
                        signOutUser();
                      }}
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/home" className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}>
          <Home size={20} />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/movies"
          className={({ isActive }) =>
            `mobile-tab ${isActive || location.pathname.startsWith('/title/') ? 'active' : ''}`
          }
        >
          <Film size={20} />
          <span>Movies</span>
        </NavLink>
        <NavLink
          to="/search"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <Search size={20} />
          <span>Search</span>
        </NavLink>
        <NavLink
          to="/my-list"
          className={({ isActive }) => `mobile-tab ${isActive ? 'active' : ''}`}
        >
          <Bookmark size={20} />
          <span>My List</span>
        </NavLink>
      </nav>
    </>
  );
}
