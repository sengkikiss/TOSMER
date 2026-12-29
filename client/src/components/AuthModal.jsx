import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import './AuthModal.css';

export default function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    isFirebaseClientConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
  } = useApp();

  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, name);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => setAuthModalOpen(false)} role="dialog" aria-modal="true">
      <div className="modal-card auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-header">
          <div>
            <span className="editorial-label">
              <span className="editorial-dot" />
              FIREBASE AUTH
            </span>
            <h2>{mode === 'signin' ? 'Sign in to TOSMERL' : 'Create your account'}</h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {!isFirebaseClientConfigured && (
          <div className="auth-notice">
            <AlertCircle size={16} />
            <div>
              <strong>Firebase keys not configured yet.</strong> You can keep exploring in Guest Mode, or add your <code>VITE_FIREBASE_*</code> keys to <code>client/.env</code> (see README.md).
            </div>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div>
              <label className="form-label">Display Name</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </div>
          )}
          <div>
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading || !isFirebaseClientConfigured}>
            {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            disabled={!isFirebaseClientConfigured}
            onClick={async () => {
              setError('');
              try {
                await signInWithGoogle();
              } catch (err) {
                setError(err.message);
              }
            }}
          >
            Continue with Google
          </button>

          <button
            type="button"
            className="auth-guest-btn"
            onClick={() => setAuthModalOpen(false)}
          >
            Continue as Guest
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signin' ? (
            <>
              New to TOSMERL?{' '}
              <button type="button" onClick={() => setMode('signup')}>
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button type="button" onClick={() => setMode('signin')}>
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
