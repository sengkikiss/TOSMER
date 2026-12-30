import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  List,
  X,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';
import { api, extractYoutubeId } from '../services/api';
import { useApp } from '../context/AppContext';
import './PlayerPage.css';

// Singleton YouTube IFrame API loader to avoid race conditions
let ytApiPromise = null;
function loadYoutubeApi() {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve) => {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevCallback === 'function') prevCallback();
        resolve(window.YT);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    });
  }
  return ytApiPromise;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function PlayerPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { movies, isAdmin, saveWatchProgress } = useApp();

  const [movie, setMovie] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [season, setSeason] = useState(1);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [quality, setQuality] = useState('4K');
  const [ccEnabled, setCcEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [embedError, setEmbedError] = useState(false);
  const [showChrome, setShowChrome] = useState(true);

  const playerRef = useRef(null);
  const mountRef = useRef(null);
  const stageRef = useRef(null);
  const hideTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setEmbedError(false);
    api
      .getMovie(id)
      .then((res) => {
        if (!active) return;
        setMovie(res.movie);
        setSimilar(res.similar || []);
      })
      .catch(() => {
        if (!active) return;
        setMovie(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const epParam = Number(searchParams.get('ep')) || 1;
  const isSeries = movie?.type === 'tv' && movie?.episodes?.length > 0;

  const activeEpisode = useMemo(() => {
    if (!isSeries) return null;
    return movie.episodes.find((e) => e.number === epParam) || movie.episodes[0];
  }, [isSeries, movie, epParam]);

  const activeYoutubeId = useMemo(() => {
    if (activeEpisode) {
      return activeEpisode.youtubeId || extractYoutubeId(activeEpisode.youtubeUrl);
    }
    return movie?.youtubeId || extractYoutubeId(movie?.youtubeUrl);
  }, [activeEpisode, movie]);

  // Initialize or swap YouTube IFrame Player
  useEffect(() => {
    if (!activeYoutubeId || !mountRef.current) return undefined;

    let cancelled = false;
    setEmbedError(false);
    setCurrentTime(0);

    loadYoutubeApi().then((YT) => {
      if (cancelled || !mountRef.current) return;

      if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
        try {
          playerRef.current.loadVideoById(activeYoutubeId);
          return;
        } catch {
          // recreate player below
        }
      }

      playerRef.current = new YT.Player(mountRef.current, {
        videoId: activeYoutubeId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          iv_load_policy: 3,
          cc_load_policy: 1,
        },
        events: {
          onReady: (ev) => {
            if (cancelled) return;
            const d = ev.target.getDuration?.() || 0;
            if (d > 0) setDuration(d);
            ev.target.setVolume?.(volume);
            ev.target.playVideo?.();
          },
          onStateChange: (ev) => {
            if (cancelled) return;
            const state = ev.data;
            if (state === YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              const d = ev.target.getDuration?.() || 0;
              if (d > 0) setDuration(d);
            } else if (state === YT.PlayerState.PAUSED || state === YT.PlayerState.ENDED) {
              setIsPlaying(false);
            }
          },
          onError: () => {
            if (!cancelled) setEmbedError(true);
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [activeYoutubeId]);

  // Destroy player on unmount
  useEffect(() => {
    return () => {
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, []);

  // Poll playback progress & periodically persist to backend
  useEffect(() => {
    if (!movie) return undefined;
    let tick = 0;
    const interval = setInterval(() => {
      const p = playerRef.current;
      if (p && typeof p.getCurrentTime === 'function') {
        try {
          const t = p.getCurrentTime() || 0;
          const d = p.getDuration() || movie.durationSeconds || 0;
          setCurrentTime(t);
          if (d > 0) setDuration(d);
          tick += 1;
          if (tick % 10 === 0 && t > 2 && d > 0) {
            saveWatchProgress({
              movieId: movie.id,
              currentTime: t,
              duration: d,
              episodeNumber: activeEpisode?.number || null,
              season,
            });
          }
        } catch {
          // player not ready
        }
      }
    }, 500);
    return () => clearInterval(interval);
  }, [movie, activeEpisode, season, saveWatchProgress]);

  const handleMouseMove = () => {
    setShowChrome(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (isPlaying) setShowChrome(false);
    }, 3200);
  };

  const togglePlay = () => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) p.pauseVideo?.();
    else p.playVideo?.();
  };

  const toggleMute = () => {
    const p = playerRef.current;
    if (!p) return;
    if (isMuted) {
      p.unMute?.();
      setIsMuted(false);
    } else {
      p.mute?.();
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (val) => {
    const num = Number(val);
    setVolume(num);
    if (playerRef.current) {
      playerRef.current.setVolume?.(num);
      if (num === 0) {
        playerRef.current.mute?.();
        setIsMuted(true);
      } else if (isMuted) {
        playerRef.current.unMute?.();
        setIsMuted(false);
      }
    }
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const target = ratio * (duration || 1);
    setCurrentTime(target);
    playerRef.current?.seekTo?.(target, true);
  };

  const handleNext = () => {
    if (isSeries) {
      const idx = movie.episodes.findIndex((e) => e.number === activeEpisode?.number);
      const next = movie.episodes[idx + 1] || movie.episodes[0];
      if (next) setSearchParams({ ep: String(next.number) });
    } else if (similar[0]) {
      navigate(`/watch/${similar[0].id}`);
    }
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await stageRef.current?.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleCycleQuality = () => {
    const order = ['4K', '1080p', '720p'];
    const next = order[(order.indexOf(quality) + 1) % order.length];
    setQuality(next);
  };

  if (loading) {
    return (
      <div className="player-shell player-loading">
        <div className="skeleton-block" style={{ width: 220, height: 18 }} />
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="player-shell player-loading">
        <h2 className="shelf-heading">Title not found</h2>
        <Link to="/home" className="btn-primary" style={{ marginTop: 16 }}>
          Back to Home
        </Link>
      </div>
    );
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const upNextList = similar.length ? similar : movies.filter((m) => m.id !== movie.id).slice(0, 6);
  const captionText =
    movie.id === 'shogun'
      ? 'The sea has brought us a stranger.'
      : movie.description?.split('.')[0] + '.';

  return (
    <div
      ref={stageRef}
      className={`player-shell ${drawerOpen ? 'drawer-open' : ''}`}
      onMouseMove={handleMouseMove}
    >
      <div className="player-stage">
        {/* YouTube IFrame Player */}
        <div className="player-iframe-wrap">
          <div ref={mountRef} className="player-yt-mount" />
        </div>

        {/* Fallback notice if a YouTube video blocks embedding */}
        {embedError && (
          <div className="player-embed-fallback">
            <h3>Video playback restricted inside embed</h3>
            <p>
              This YouTube video has embedding disabled by the uploader. You can watch it directly
              on YouTube or replace the link in Manage Catalog.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <a
                href={`https://www.youtube.com/watch?v=${activeYoutubeId}`}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                <ExternalLink size={15} />
                Watch on YouTube
              </a>
              {isAdmin && (
                <Link to="/manage" className="btn-secondary">
                  Edit YouTube Link
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Click layer to toggle play/pause cleanly */}
        {!embedError && (
          <div
            className="player-click-layer"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
          />
        )}

        {/* Top chrome matching 04 · Player.png */}
        <div className={`player-top-bar ${showChrome || !isPlaying ? 'visible' : ''}`}>
          <button
            type="button"
            className="player-back-btn"
            onClick={() => navigate(`/title/${movie.id}`)}
            aria-label="Back to title details"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="player-now-label">
              NOW PLAYING /{' '}
              {activeEpisode
                ? `S${activeEpisode.season || 1} E${activeEpisode.number}`
                : 'FEATURE FILM'}
            </div>
            <h1 className="player-now-title">
              {activeEpisode ? `${movie.title}: ${activeEpisode.title}` : movie.title}
            </h1>
          </div>
        </div>

        {/* Subtitle pill when CC active */}
        {ccEnabled && !embedError && (
          <div className={`player-caption-pill ${showChrome || !isPlaying ? 'lifted' : ''}`}>
            {captionText}
          </div>
        )}

        {/* Bottom control bar matching 04 · Player.png */}
        <div className={`player-bottom-bar ${showChrome || !isPlaying ? 'visible' : ''}`}>
          <div className="player-scrubber" onClick={handleSeek} role="slider" aria-label="Seek">
            <div className="player-scrubber-buffered" style={{ width: `${Math.min(100, progressPct + 18)}%` }} />
            <div className="player-scrubber-fill" style={{ width: `${progressPct}%` }} />
            <span className="player-scrubber-knob" style={{ left: `${progressPct}%` }} />
          </div>

          <div className="player-controls-row">
            <div className="player-controls-left">
              <button
                type="button"
                className="player-icon-btn"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause size={19} fill="#F8F6FC" color="#F8F6FC" />
                ) : (
                  <Play size={19} fill="#F8F6FC" color="#F8F6FC" />
                )}
              </button>
              <button
                type="button"
                className="player-icon-btn"
                onClick={handleNext}
                aria-label="Next"
              >
                <SkipForward size={18} fill="#F8F6FC" color="#F8F6FC" />
              </button>
              <button
                type="button"
                className="player-icon-btn"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(e.target.value)}
                className="player-volume-slider"
                aria-label="Volume"
              />
              <span className="player-time">
                {formatTime(currentTime)} / {formatTime(duration || movie.durationSeconds)}
              </span>
            </div>

            <div className="player-controls-right">
              <button
                type="button"
                className="player-pill-btn"
                onClick={handleCycleQuality}
                title="Switch quality badge"
              >
                <span>{quality}</span>
                <ChevronDown size={13} />
              </button>
              <button
                type="button"
                className={`player-pill-btn ${ccEnabled ? 'active' : ''}`}
                onClick={() => setCcEnabled((v) => !v)}
              >
                CC
              </button>
              <button
                type="button"
                className={`player-icon-btn ${drawerOpen ? 'active' : ''}`}
                onClick={() => setDrawerOpen((v) => !v)}
                aria-label="Toggle episodes sidebar"
              >
                <List size={19} />
              </button>
              <button
                type="button"
                className="player-icon-btn"
                onClick={toggleFullscreen}
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Episodes / Up Next sidebar matching 04 · Player.png */}
      {drawerOpen && (
        <aside className="player-drawer">
          <div className="drawer-header">
            <h2>{isSeries ? 'Episodes' : 'Up Next'}</h2>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close drawer"
            >
              <X size={18} />
            </button>
          </div>

          {isSeries ? (
            <>
              <div className="drawer-season-wrap">
                <select
                  className="drawer-season-select"
                  value={season}
                  onChange={(e) => setSeason(Number(e.target.value))}
                >
                  <option value={1}>Season 1</option>
                </select>
              </div>

              <div className="drawer-list">
                {movie.episodes.map((ep) => {
                  const active = ep.number === activeEpisode?.number;
                  return (
                    <button
                      key={ep.number}
                      type="button"
                      className={`drawer-ep-item ${active ? 'active' : ''}`}
                      onClick={() => setSearchParams({ ep: String(ep.number) })}
                    >
                      <div className="drawer-ep-thumb">
                        <img
                          src={
                            ep.thumbnail ||
                            (ep.youtubeId
                              ? `https://i.ytimg.com/vi/${ep.youtubeId}/hqdefault.jpg`
                              : movie.backdrop)
                          }
                          alt={ep.title}
                          referrerPolicy="no-referrer"
                        />
                        {active && (
                          <span className="drawer-ep-playing-icon">
                            <Play size={13} fill="#0A0A0F" color="#0A0A0F" style={{ marginLeft: 1 }} />
                          </span>
                        )}
                      </div>
                      <div className="drawer-ep-meta">
                        <div className="drawer-ep-title">
                          {String(ep.number).padStart(2, '0')} {ep.title}
                        </div>
                        <div className={`drawer-ep-sub ${active ? 'playing' : ''}`}>
                          {active ? `Now playing · ${ep.duration}` : ep.duration}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="drawer-footer">
                <div className="drawer-footer-title">
                  {movie.title.toUpperCase()} / SEASON {season}
                </div>
                <div className="drawer-footer-sub">
                  {movie.year} · {movie.totalEpisodes || movie.episodes.length} episodes
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="drawer-list">
                {upNextList.map((item) => (
                  <Link
                    key={item.id}
                    to={`/watch/${item.id}`}
                    className="drawer-ep-item"
                  >
                    <div className="drawer-ep-thumb">
                      <img
                        src={
                          item.backdrop ||
                          (item.youtubeId
                            ? `https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`
                            : item.poster)
                        }
                        alt={item.title}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="drawer-ep-meta">
                      <div className="drawer-ep-title">{item.title}</div>
                      <div className="drawer-ep-sub">
                        {item.year} · {item.duration}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="drawer-footer">
                <div className="drawer-footer-title">{movie.title.toUpperCase()}</div>
                <div className="drawer-footer-sub">
                  Streamed via YouTube · ID: {activeYoutubeId}
                </div>
              </div>
            </>
          )}
        </aside>
      )}
    </div>
  );
}
