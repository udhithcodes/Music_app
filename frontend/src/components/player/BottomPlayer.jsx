import { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { useMusicData } from '../../context/MusicDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  Heart,
  Mic2,
  Star,
  Flag,
  PlusCircle,
  Loader2,
  AlertCircle,
  X,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

export const BottomPlayer = () => {
  const {
    currentSong,
    isPlaying,
    playbackLoading,
    playbackError,
    setPlaybackError,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    isRepeat,
    togglePlay,
    nextSong,
    prevSong,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    lyricsOpen,
    toggleLyrics,
    setRateModalSong,
    setFlagModalSong,
    setPlaylistModalSong,
  } = usePlayer();

  const { favorites, toggleFavorite, userRatings } = useMusicData();
  const { isAuthenticated, openAuthModal } = useAuth();
  const [expandedSongId, setExpandedSongId] = useState(null);
  const mobileExpanded = Boolean(currentSong && expandedSongId === currentSong.id);

  useEffect(() => {
    if (!mobileExpanded) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setExpandedSongId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileExpanded]);

  if (!currentSong) return null;

  const isFavorited = favorites.includes(currentSong.id);
  const userRate = userRatings[currentSong.id];

  const formatTime = (secs) => {
    if (!secs || Number.isNaN(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const effectiveDuration = duration || currentSong.duration || 180;
  const progressPercent = effectiveDuration
    ? Math.min(100, (currentTime / effectiveDuration) * 100)
    : 0;

  const handleScrub = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    if (typeof clientX !== 'number' || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seek(ratio * effectiveDuration);
  };

  return (
    <>
      {playbackError && (
        <div className="player-error-toast">
          <AlertCircle size={15} />
          <span>{playbackError}</span>
          {!isAuthenticated && (
            <button
              type="button"
              className="toast-action-btn"
              onClick={() => openAuthModal('login')}
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            className="toast-dismiss-btn"
            onClick={() => setPlaybackError(null)}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Mobile Expanded Now Playing Sheet */}
      {mobileExpanded && (
        <div className="mobile-now-playing-sheet" role="dialog" aria-label="Now Playing">
          <div className="sheet-header">
            <button
              type="button"
              className="sheet-collapse-btn"
              onClick={() => setExpandedSongId(null)}
              aria-label="Collapse player"
            >
              <ChevronDown size={24} />
            </button>
            <div className="sheet-header-label">
              <span>NOW PLAYING</span>
              {currentSong.albumName && <small>{currentSong.albumName}</small>}
            </div>
            <button
              type="button"
              className={`sheet-lyrics-btn ${lyricsOpen ? 'active' : ''}`}
              onClick={() => {
                setExpandedSongId(null);
                toggleLyrics();
              }}
              aria-label="Toggle Lyrics"
            >
              <Mic2 size={18} />
            </button>
          </div>

          <div className="sheet-body">
            <div className="sheet-cover-wrapper">
              <img
                src={currentSong.coverUrl}
                alt={currentSong.name}
                className="sheet-cover-art"
              />
            </div>

            <div className="sheet-track-details">
              <div className="sheet-title-row">
                <h3>{currentSong.name}</h3>
                {isPlaying && (
                  <div className="mini-equalizer">
                    <span className="eq-bar bar1"></span>
                    <span className="eq-bar bar2"></span>
                    <span className="eq-bar bar3"></span>
                  </div>
                )}
              </div>
              <p>{currentSong.artist}</p>
              {currentSong.genre && <span className="meta-pill">{currentSong.genre}</span>}
            </div>

            {/* Scrub Bar */}
            <div className="sheet-progress-section">
              <div
                className="scrub-track-wrapper"
                onClick={handleScrub}
                onTouchMove={handleScrub}
              >
                <div className="scrub-track-bg">
                  <div
                    className="scrub-track-fill"
                    style={{ width: `${progressPercent}%` }}
                  >
                    <div className="scrub-thumb"></div>
                  </div>
                </div>
              </div>
              <div className="sheet-time-row">
                <span className="time-display current">{formatTime(currentTime)}</span>
                <span className="time-display total">{formatTime(duration || currentSong.duration)}</span>
              </div>
            </div>

            {/* Main Playback Controls */}
            <div className="sheet-playback-controls">
              <button
                type="button"
                className={`control-btn sub-btn ${isShuffle ? 'active-glow' : ''}`}
                onClick={toggleShuffle}
                aria-label="Toggle Shuffle"
              >
                <Shuffle size={20} />
              </button>

              <button
                type="button"
                className="control-btn"
                onClick={prevSong}
                aria-label="Previous Track"
              >
                <SkipBack size={26} />
              </button>

              <button
                type="button"
                className="play-main-button sheet-play-btn"
                onClick={togglePlay}
                disabled={playbackLoading}
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {playbackLoading ? (
                  <Loader2 size={24} className="spin" />
                ) : isPlaying ? (
                  <Pause size={26} fill="currentColor" />
                ) : (
                  <Play size={26} fill="currentColor" className="offset-play" />
                )}
              </button>

              <button
                type="button"
                className="control-btn"
                onClick={nextSong}
                aria-label="Next Track"
              >
                <SkipForward size={26} />
              </button>

              <button
                type="button"
                className={`control-btn sub-btn ${isRepeat ? 'active-glow' : ''}`}
                onClick={toggleRepeat}
                aria-label="Toggle Repeat"
              >
                <Repeat size={20} />
              </button>
            </div>

            {/* Action Pills Row */}
            <div className="sheet-actions-row">
              <button
                type="button"
                className={`sheet-action-btn ${isFavorited ? 'favorited' : ''}`}
                onClick={() => toggleFavorite(currentSong.id)}
              >
                <Heart size={18} fill={isFavorited ? '#ef4444' : 'none'} color={isFavorited ? '#ef4444' : 'currentColor'} />
                <span>{isFavorited ? 'Liked' : 'Like'}</span>
              </button>

              <button
                type="button"
                className="sheet-action-btn"
                onClick={() => setPlaylistModalSong(currentSong)}
              >
                <PlusCircle size={18} />
                <span>Playlist</span>
              </button>

              <button
                type="button"
                className={`sheet-action-btn ${userRate ? 'rated' : ''}`}
                onClick={() => setRateModalSong(currentSong)}
              >
                <Star size={18} fill={userRate ? '#fbbf24' : 'none'} color={userRate ? '#fbbf24' : 'currentColor'} />
                <span>{userRate ? `${userRate}★` : 'Rate'}</span>
              </button>

              <button
                type="button"
                className="sheet-action-btn"
                onClick={() => setFlagModalSong(currentSong)}
              >
                <Flag size={17} />
                <span>Report</span>
              </button>
            </div>

            {/* Volume Control */}
            <div className="sheet-volume-row">
              <button
                type="button"
                className="control-btn"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="volume-slider sheet-volume-slider"
                aria-label="Volume"
              />
            </div>
          </div>
        </div>
      )}

      <div className="bottom-player-container">
        {/* Top thin progress indicator for mobile mini-player */}
        <div
          className="mobile-mini-progress"
          onClick={handleScrub}
          aria-hidden="true"
        >
          <div
            className="mobile-mini-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Track info & quick actions */}
        <div className="player-track-info">
          <div
            className="player-track-identity"
            onClick={() => {
              if (window.innerWidth <= 768) {
                setExpandedSongId(currentSong.id);
              }
            }}
          >
            <img
              src={currentSong.coverUrl}
              alt={currentSong.name}
              className="player-track-cover"
            />
            <div className="player-track-meta">
              <div className="track-title-row">
                <h4 className="player-track-title">{currentSong.name}</h4>
                {isPlaying && (
                  <div className="mini-equalizer">
                    <span className="eq-bar bar1"></span>
                    <span className="eq-bar bar2"></span>
                    <span className="eq-bar bar3"></span>
                  </div>
                )}
              </div>
              <p className="player-track-artist">{currentSong.artist}</p>
            </div>
          </div>

          <div className="player-quick-actions">
            <button
              type="button"
              className={`icon-action-btn ${isFavorited ? 'favorited' : ''}`}
              onClick={() => toggleFavorite(currentSong.id)}
              title={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
            >
              <Heart size={18} fill={isFavorited ? '#ef4444' : 'none'} color={isFavorited ? '#ef4444' : 'currentColor'} />
            </button>

            <button
              type="button"
              className="icon-action-btn"
              onClick={() => setPlaylistModalSong(currentSong)}
              title="Add to Playlist"
            >
              <PlusCircle size={18} />
            </button>

            <button
              type="button"
              className={`icon-action-btn ${userRate ? 'rated' : ''}`}
              onClick={() => setRateModalSong(currentSong)}
              title={userRate ? `Your Rating: ${userRate} Stars` : 'Rate Track'}
            >
              <Star size={18} fill={userRate ? '#fbbf24' : 'none'} color={userRate ? '#fbbf24' : 'currentColor'} />
            </button>

            <button
              type="button"
              className="icon-action-btn flag-btn"
              onClick={() => setFlagModalSong(currentSong)}
              title="Report / Flag Content"
            >
              <Flag size={16} />
            </button>
          </div>
        </div>

        {/* Mobile Mini-Player Quick Controls (shown <= 768px) */}
        <div className="mobile-mini-actions">
          <button
            type="button"
            className={`icon-action-btn ${isFavorited ? 'favorited' : ''}`}
            onClick={() => toggleFavorite(currentSong.id)}
            aria-label={isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
          >
            <Heart size={18} fill={isFavorited ? '#ef4444' : 'none'} color={isFavorited ? '#ef4444' : 'currentColor'} />
          </button>

          <button
            type="button"
            className={`icon-action-btn mobile-mini-lyrics ${lyricsOpen ? 'active' : ''}`}
            onClick={toggleLyrics}
            aria-label="Toggle Lyrics"
          >
            <Mic2 size={18} />
          </button>

          <button
            type="button"
            className="play-main-button mobile-play-btn"
            onClick={togglePlay}
            disabled={playbackLoading}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {playbackLoading ? (
              <Loader2 size={18} className="spin" />
            ) : isPlaying ? (
              <Pause size={18} fill="currentColor" />
            ) : (
              <Play size={18} fill="currentColor" className="offset-play" />
            )}
          </button>

          <button
            type="button"
            className="control-btn"
            onClick={nextSong}
            aria-label="Next Track"
          >
            <SkipForward size={19} />
          </button>

          <button
            type="button"
            className="control-btn mobile-expand-btn"
            onClick={() => setExpandedSongId(currentSong.id)}
            aria-label="Expand Now Playing"
          >
            <ChevronUp size={20} />
          </button>
        </div>

        {/* Main playback controls & progress scrub (Desktop & Tablet) */}
        <div className="player-center-controls">
          <div className="playback-buttons-row">
            <button
              type="button"
              className={`control-btn sub-btn ${isShuffle ? 'active-glow' : ''}`}
              onClick={toggleShuffle}
              title={isShuffle ? 'Shuffle On' : 'Shuffle Off'}
            >
              <Shuffle size={17} />
            </button>

            <button
              type="button"
              className="control-btn"
              onClick={prevSong}
              title="Previous Track"
            >
              <SkipBack size={20} />
            </button>

            <button
              type="button"
              className="play-main-button"
              onClick={togglePlay}
              disabled={playbackLoading}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {playbackLoading ? (
                <Loader2 size={20} className="spin" />
              ) : isPlaying ? (
                <Pause size={22} fill="currentColor" />
              ) : (
                <Play size={22} fill="currentColor" className="offset-play" />
              )}
            </button>

            <button
              type="button"
              className="control-btn"
              onClick={nextSong}
              title="Next Track"
            >
              <SkipForward size={20} />
            </button>

            <button
              type="button"
              className={`control-btn sub-btn ${isRepeat ? 'active-glow' : ''}`}
              onClick={toggleRepeat}
              title={isRepeat ? 'Repeat On' : 'Repeat Off'}
            >
              <Repeat size={17} />
            </button>
          </div>

          <div className="player-progress-bar-group">
            <span className="time-display current">{formatTime(currentTime)}</span>
            <div
              className="scrub-track-wrapper"
              onClick={handleScrub}
            >
              <div className="scrub-track-bg">
                <div
                  className="scrub-track-fill"
                  style={{ width: `${progressPercent}%` }}
                >
                  <div className="scrub-thumb"></div>
                </div>
              </div>
            </div>
            <span className="time-display total">{formatTime(duration || currentSong.duration)}</span>
          </div>
        </div>

        {/* Right side: Lyrics, Volume (Desktop & Tablet) */}
        <div className="player-extra-controls">
          <button
            type="button"
            className={`control-btn lyrics-pill-btn ${lyricsOpen ? 'active' : ''}`}
            onClick={toggleLyrics}
            title="Toggle Lyrics"
          >
            <Mic2 size={18} />
            <span>Lyrics</span>
          </button>

          <div className="volume-control-group">
            <button
              type="button"
              className="control-btn"
              onClick={toggleMute}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="volume-slider"
            />
          </div>
        </div>
      </div>
    </>
  );
};
