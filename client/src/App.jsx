import React from 'react';
import { Routes, Route, Navigate, useLocation, useMatch } from 'react-router-dom';
import { useApp } from './context/AppContext';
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

function AuthBlankScreen() {
  return <div style={{ minHeight: '100vh', background: '#0A0A0F' }} />;
}

export default function App() {
  const { authModalOpen, authReady, isAuthenticated, isAdmin } = useApp();
  const location = useLocation();
  const isLogin = Boolean(useMatch('/login'));
  const isLanding = location.pathname === '/';
  const isPlayer = location.pathname.startsWith('/watch/');
  const showChrome = !isLanding && !isLogin && !isPlayer;

  const renderWelcomeOrRedirect = () => {
    if (!authReady) return <AuthBlankScreen />;
    if (isAuthenticated) return <Navigate to="/home" replace />;
    return <LandingPage />;
  };

  const renderAdminRoute = (element) => {
    if (!authReady) return <AuthBlankScreen />;
    if (!isAdmin) return <Navigate to="/home" replace />;
    return element;
  };

  return (
    <div className={`app-shell ${showChrome ? 'with-bottom-nav' : ''}`}>
      {showChrome && <Navbar />}
      <main className="app-main">
        <Routes>
          <Route path="/" element={renderWelcomeOrRedirect()} />
          <Route path="/login" element={renderWelcomeOrRedirect()} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/movies" element={<BrowsePage mode="movies" />} />
          <Route path="/tv" element={<BrowsePage mode="tv" />} />
          <Route path="/my-list" element={<BrowsePage mode="mylist" />} />
          <Route path="/title/:id" element={<DetailPage />} />
          <Route path="/watch/:id" element={<PlayerPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/manage" element={renderAdminRoute(<ManagePage />)} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>
      {showChrome && <Footer />}
      {isAdmin && <AddMovieModal />}
      {(authModalOpen || (isLogin && authReady && !isAuthenticated)) && (
        <AuthModal isLoginPage={isLogin} />
      )}
    </div>
  );
}
