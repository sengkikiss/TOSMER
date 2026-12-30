import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppLogo } from './BrandLogo';
import './AuthModal.css';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76c-.99.66-2.25 1.05-3.72 1.05a6.63 6.63 0 0 1-6.22-4.59H2.1v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.78 14.04a6.6 6.6 0 0 1 0-4.08V7.12H2.1a11 11 0 0 0 0 9.76Z" />
      <path fill="#EA4335" d="M12 5.37c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.9 6.12l3.68 2.84A6.63 6.63 0 0 1 12 5.37Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="white" />
      <path fill="#0866ff" d="M13.7 23v-8.5h2.85l.43-3.3H13.7V9.1c0-.96.26-1.62 1.65-1.62h1.77V4.53a20 20 0 0 0-2.58-.16c-2.56 0-4.31 1.56-4.31 4.44v2.39h-2.9v3.3h2.9V23Z" />
    </svg>
  );
}

const messages = {
  'auth/popup-blocked': 'Allow pop-ups for this site and try again.',
  'auth/account-exists-with-different-credential': 'Use the sign-in method you originally used for this email.',
  'auth/operation-not-allowed': 'This sign-in method is unavailable. Try another option.',
  'auth/unauthorized-domain': 'Sign-in is unavailable on this domain.',
  'auth/invalid-credential': 'Check your email and password and try again.',
  'auth/email-already-in-use': 'This email already has an account. Try signing in.',
  'auth/weak-password': 'Choose a stronger password and try again.',
  'auth/network-request-failed': 'Check your connection and try again.',
};

export default function AuthModal({ isLoginPage }) {
  const {
    setAuthModalOpen, isFirebaseClientConfigured, socialSignInEnabled,
    signInWithEmail, signUpWithEmail, signInWithGoogle, signInWithFacebook,
  } = useApp();
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [mode, setMode] = useState('providers');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const signingUp = mode === 'signup';

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const finish = (destination) => {
    setAuthModalOpen(false);
    if (isLoginPage) navigate(destination, { replace: true });
  };

  const switchMode = (next) => {
    setError('');
    setMode(next);
  };

  const authenticate = async (method, action) => {
    if (pending) return;
    setError('');
    setPending(method);
    try {
      await action();
      if (dialog.current?.open) finish('/home');
    } catch (err) {
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(err.code)) {
        setError(messages[err.code] || 'Could not sign in. Please try again.');
      }
    } finally {
      setPending('');
    }
  };

  const submitEmail = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = data.get('email').trim();
    const password = data.get('password');
    authenticate('Email', () => signingUp
      ? signUpWithEmail(email, password, data.get('name').trim())
      : signInWithEmail(email, password));
  };

  return (
    <dialog
      ref={dialog}
      className="modal-card auth-modal"
      aria-labelledby="auth-title"
      onCancel={() => finish('/')}
      onClick={(event) => { if (event.target === event.currentTarget) finish('/'); }}
    >
      <div className="auth-content">
        <header className="auth-modal-header">
          <AppLogo />
          <button type="button" className="modal-close-btn" onClick={() => finish('/')} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <h2 id="auth-title">{signingUp ? 'Create your account' : 'Sign in to TOSMERL'}</h2>
        {mode === 'providers' ? (
          <>
            <p className="auth-subtitle">Save your list and pick up where you left off.</p>
            <div className="auth-options" aria-busy={Boolean(pending)}>
              <button className="auth-option auth-google" disabled={!socialSignInEnabled || !!pending}
                onClick={() => authenticate('Google', signInWithGoogle)}>
                <GoogleIcon />
                {pending === 'Google' ? 'Connecting to Google…' : 'Continue with Google'}
              </button>
              <button className="auth-option auth-facebook" disabled={!socialSignInEnabled || !!pending}
                onClick={() => authenticate('Facebook', signInWithFacebook)}>
                <FacebookIcon />
                {pending === 'Facebook' ? 'Connecting to Facebook…' : 'Continue with Facebook'}
              </button>
              <button className="auth-option auth-email" disabled={!isFirebaseClientConfigured || !!pending}
                onClick={() => switchMode('signin')}>
                <Mail size={19} /> Continue with email
              </button>
            </div>
            {!socialSignInEnabled && (
              <p className="auth-notice" role="status">
                {isFirebaseClientConfigured
                  ? 'Google and Facebook sign-in are unavailable. You can use email instead.'
                  : 'Sign-in isn’t set up yet. You can still watch as a guest.'}
              </p>
            )}
          </>
        ) : (
          <form className="auth-form" onSubmit={submitEmail}>
            {signingUp && (
              <label>
                <span className="form-label">Display name</span>
                <input className="form-input" name="name" autoComplete="name" required />
              </label>
            )}
            <label>
              <span className="form-label">Email</span>
              <input className="form-input" name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              <span className="form-label">Password</span>
              <input className="form-input" name="password" type="password"
                autoComplete={signingUp ? 'new-password' : 'current-password'} required />
            </label>
            <button className="btn-primary" disabled={!!pending}>
              {pending ? 'Please wait…' : signingUp ? 'Create account' : 'Sign in'}
            </button>
            <button type="button" className="auth-switch" disabled={!!pending}
              onClick={() => switchMode(signingUp ? 'signin' : 'signup')}>
              {signingUp ? 'Sign in with an existing account' : 'Create an account'}
            </button>
          </form>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="auth-guest-btn" disabled={!!pending}
          onClick={() => mode === 'providers' ? finish('/home') : switchMode('providers')}>
          {mode === 'providers' ? 'Continue as Guest' : 'Other sign-in options'}
        </button>
      </div>
    </dialog>
  );
}
