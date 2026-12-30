import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, facebookProvider, isFirebaseClientConfigured } from '../config/firebase';
import { api } from '../services/api';

const AppContext = createContext(null);

const GUEST_USER = {
  uid: 'guest-user',
  displayName: 'Guest Viewer',
  email: '',
  photoURL: '',
  role: 'guest',
  isGuest: true,
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(GUEST_USER);
  const [authReady, setAuthReady] = useState(!isFirebaseClientConfigured || !auth);
  const [movies, setMovies] = useState([]);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [myList, setMyList] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [backendHealth, setBackendHealth] = useState({
    storage: 'local-json',
    firebaseConnected: false,
    loaded: false,
  });

  const [addMovieOpen, setAddMovieOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  // Listen to Firebase Auth state and sync user profile + role (admin | user)
  useEffect(() => {
    if (!isFirebaseClientConfigured || !auth) {
      setAuthReady(true);
      return undefined;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const provider = fbUser.providerData?.[0]?.providerId || '';
        const baseUser = {
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Member',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || '',
          provider,
          role: 'user',
          isGuest: false,
        };
        setUser(baseUser);
        try {
          const res = await api.syncUser(baseUser);
          if (res?.user) {
            setUser((prev) =>
              prev.uid === fbUser.uid
                ? { ...prev, ...res.user, isGuest: false }
                : prev
            );
          }
        } catch (err) {
          console.warn('Could not sync user role:', err.message);
        }
      } else {
        setUser(GUEST_USER);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isAuthenticated = !user.isGuest;
  const isAdmin = user.role === 'admin';

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await api.getMovies();
      setMovies(res.movies || []);
    } catch (err) {
      console.error('Failed to fetch movies:', err);
    } finally {
      setLoadingMovies(false);
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await api.health();
      setBackendHealth({ ...h, loaded: true });
    } catch {
      setBackendHealth({ storage: 'offline', firebaseConnected: false, loaded: true });
    }
  }, []);

  const refreshUserData = useCallback(async (uid) => {
    try {
      const [listRes, progRes] = await Promise.all([api.getMyList(uid), api.getProgress(uid)]);
      setMyList(listRes.ids || []);
      setProgressMap(progRes.progress || {});
    } catch (err) {
      console.error('Failed to fetch user data:', err);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    refreshCatalog();
  }, [refreshHealth, refreshCatalog]);

  useEffect(() => {
    refreshUserData(user.uid);
  }, [user.uid, refreshUserData]);

  const toggleMyList = useCallback(
    async (movieId) => {
      const exists = myList.includes(movieId);
      setMyList((prev) => (exists ? prev.filter((id) => id !== movieId) : [movieId, ...prev]));
      try {
        const res = exists
          ? await api.removeFromMyList(user.uid, movieId)
          : await api.addToMyList(user.uid, movieId);
        setMyList(res.ids || []);
        showToast(exists ? 'Removed from My List' : 'Added to My List', 'success');
      } catch (err) {
        setMyList((prev) => (exists ? [movieId, ...prev] : prev.filter((id) => id !== movieId)));
        showToast(err.message || 'Could not update My List', 'error');
      }
    },
    [myList, user.uid, showToast]
  );

  const saveWatchProgress = useCallback(
    async (payload) => {
      try {
        const res = await api.saveProgress(user.uid, payload);
        setProgressMap(res.progress || {});
      } catch {
        // silent failure during periodic autosave
      }
    },
    [user.uid]
  );

  const openAddMovie = useCallback(
    (movie = null) => {
      if (!isAdmin) {
        showToast('Admin access required to manage movies.', 'error');
        return;
      }
      setEditingMovie(movie);
      setAddMovieOpen(true);
    },
    [isAdmin, showToast]
  );

  const closeAddMovie = useCallback(() => {
    setAddMovieOpen(false);
    setEditingMovie(null);
  }, []);

  // Firebase Auth actions
  const signInWithEmail = async (email, password) => {
    if (!auth) throw new Error('Firebase Auth is not configured yet. Add VITE_FIREBASE_* keys in client/.env.');
    await signInWithEmailAndPassword(auth, email, password);
    showToast('Signed in successfully', 'success');
  };

  const signUpWithEmail = async (email, password, displayName) => {
    if (!auth) throw new Error('Firebase Auth is not configured yet. Add VITE_FIREBASE_* keys in client/.env.');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName) {
      await updateProfile(cred.user, { displayName });
    }
    showToast('Account created!', 'success');
  };

  const signInWithProvider = async (provider, name) => {
    if (!auth || !provider) {
      throw new Error('Firebase Auth is not configured yet. Add VITE_FIREBASE_* keys in client/.env.');
    }
    await signInWithPopup(auth, provider);
    showToast('Signed in with ' + name, 'success');
  };

  const signOutUser = async () => {
    if (auth && !user.isGuest) {
      await signOut(auth);
      showToast('Signed out', 'info');
      return true;
    }
    return false;
  };

  // Derive Continue Watching cards sorted by latest updatedAt
  const continueWatching = Object.values(progressMap)
    .map((entry) => {
      const movie = movies.find((m) => m.id === entry.movieId);
      if (!movie) return null;
      return { ...entry, movie };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        isAuthenticated,
        isAdmin,
        movies,
        loadingMovies,
        myList,
        progressMap,
        continueWatching,
        backendHealth,
        isFirebaseClientConfigured,
        addMovieOpen,
        editingMovie,
        authModalOpen,
        setAuthModalOpen,
        openAddMovie,
        closeAddMovie,
        refreshCatalog,
        toggleMyList,
        saveWatchProgress,
        signInWithEmail,
        signUpWithEmail,
        socialSignInEnabled: Boolean(googleProvider && facebookProvider),
        signInWithGoogle: () => signInWithProvider(googleProvider, 'Google'),
        signInWithFacebook: () => signInWithProvider(facebookProvider, 'Facebook'),
        signOutUser,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 500,
            padding: '12px 18px',
            borderRadius: 12,
            background: toast.type === 'error' ? '#3a1618' : '#21212D',
            border: `1px solid ${toast.type === 'error' ? '#FF504D' : '#343442'}`,
            color: '#F8F6FC',
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 12px 32px rgba(0,0,0,0.55)',
          }}
        >
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
