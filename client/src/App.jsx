import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AddMovieModal from './components/AddMovieModal';
import AuthModal from './components/AuthModal';
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import DetailPage from './pages/DetailPage';
import PlayerPage from './pages/PlayerPage';
import SearchPage from './pages/SearchPage';
import ManagePage from './pages/ManagePage';

export default function App() {
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const isPlayer = location.pathname.startsWith('/watch/');
  const showChrome = !isLanding && !isPlayer;

  return (
    <div className={`app-shell ${showChrome ? 'with-bottom-nav' : ''}`}>
      {showChrome && <Navbar />}
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/movies" element={<BrowsePage mode="movies" />} />
          <Route path="/tv" element={<BrowsePage mode="tv" />} />
          <Route path="/my-list" element={<BrowsePage mode="mylist" />} />
          <Route path="/title/:id" element={<DetailPage />} />
          <Route path="/watch/:id" element={<PlayerPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/manage" element={<ManagePage />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>
      {showChrome && <Footer />}
      <AddMovieModal />
      <AuthModal />
    </div>
  );
}
