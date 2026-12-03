import { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { useMusicData } from './MusicDataContext';
import { useAuth } from './AuthContext';
import { songsAPI } from '../services/api';

const PlayerContext = createContext(null);

export const PlayerProvider = ({ children }) => {
  const { songs, incrementSongPlays } = useMusicData();
  const { isAuthenticated, openAuthModal } = useAuth();

  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackLoading, setPlaybackLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);

  // UI Drawer / Modal states
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [rateModalSong, setRateModalSong] = useState(null);
  const [flagModalSong, setFlagModalSong] = useState(null);
  const [playlistModalSong, setPlaylistModalSong] = useState(null);
  const [albumModalId, setAlbumModalId] = useState(null);

  const audioRef = useRef(null);
  const handleEndedRef = useRef(null);
  const playRequestIdRef = useRef(0);

  const seek = useCallback((time) => {
    setCurrentTime(time);
    if (audioRef.current && !Number.isNaN(audioRef.current.duration)) {
      audioRef.current.currentTime = time;
    }
  }, []);

  const playSong = useCallback(
    async (song, customQueue = null) => {
      if (!song) return;

      const requestId = ++playRequestIdRef.current;
      const activeQueue = customQueue || (queue.length > 0 ? queue : songs);
      setQueue(activeQueue);
      const index = activeQueue.findIndex((s) => s.id === song.id);
      setQueueIndex(index >= 0 ? index : 0);

      setCurrentSong(song);
      setCurrentTime(0);
      setDuration(song.duration_seconds || song.duration || 0);
      setPlaybackError(null);

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      }
      setIsPlaying(false);

      if (!isAuthenticated) {
        setPlaybackError('Sign in to stream audio tracks.');
        openAuthModal('login');
        return;
      }

      if (!song.audio_storage_path) {
        setPlaybackError('No MP3 audio file has been uploaded for this song yet.');
        return;
      }

      setPlaybackLoading(true);
      try {
        const res = await songsAPI.getPlaybackUrl(song.id);
        if (requestId !== playRequestIdRef.current) return;

        if (!res?.playback_url) {
          throw new Error('Playback URL was not returned by the server');
        }

        if (audioRef.current) {
          audioRef.current.src = res.playback_url;
          audioRef.current.volume = isMuted ? 0 : volume;
          await audioRef.current.play();
          if (requestId !== playRequestIdRef.current) return;
          setIsPlaying(true);
          incrementSongPlays(song.id);
        }
      } catch (err) {
        if (requestId !== playRequestIdRef.current) return;
        console.error('Playback failed:', err);
        setIsPlaying(false);
        setPlaybackError(err.message || 'Unable to stream this track.');
      } finally {
        if (requestId === playRequestIdRef.current) {
          setPlaybackLoading(false);
        }
      }
    },
    [queue, songs, isAuthenticated, openAuthModal, isMuted, volume, incrementSongPlays]
  );

  const handleNext = useCallback(() => {
    if (queue.length === 0) return;

    if (isShuffle) {
      const randomIndex = Math.floor(Math.random() * queue.length);
      playSong(queue[randomIndex], queue);
      return;
    }

    const nextIndex = (queueIndex + 1) % queue.length;
    playSong(queue[nextIndex], queue);
  }, [queue, queueIndex, isShuffle, playSong]);

  const handleTrackEnded = useCallback(() => {
    if (isRepeat && audioRef.current && audioRef.current.src) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => setIsPlaying(false));
      return;
    }
    handleNext();
  }, [isRepeat, handleNext]);

  useEffect(() => {
    handleEndedRef.current = handleTrackEnded;
  }, [handleTrackEnded]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 0.8;
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      if (audio.duration && !Number.isNaN(audio.duration) && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => {
      if (handleEndedRef.current) {
        handleEndedRef.current();
      }
    };

    const handleError = () => {
      setIsPlaying(false);
      setPlaybackLoading(false);
      if (audio.getAttribute('src')) {
        setPlaybackError('Audio stream failed to load or expired.');
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.pause();
    };
  }, []);

  const handlePrev = useCallback(() => {
    if (queue.length === 0) return;

    if (currentTime > 3) {
      seek(0);
      return;
    }

    const prevIndex = queueIndex - 1 < 0 ? queue.length - 1 : queueIndex - 1;
    playSong(queue[prevIndex], queue);
  }, [queue, queueIndex, currentTime, seek, playSong]);

  const togglePlay = () => {
    if (!currentSong) {
      if (songs.length > 0) {
        playSong(songs[0]);
      }
      return;
    }

    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    if (audioRef.current && audioRef.current.getAttribute('src')) {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setPlaybackError(null);
        })
        .catch(() => {
          playSong(currentSong, queue);
        });
    } else {
      playSong(currentSong, queue);
    }
  };

  const changeVolume = (val) => {
    const newVol = Math.max(0, Math.min(1, val));
    setVolumeState(newVol);
    setIsMuted(newVol === 0);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      if (audioRef.current) audioRef.current.volume = volume;
    } else {
      setIsMuted(true);
      if (audioRef.current) audioRef.current.volume = 0;
    }
  };

  const toggleShuffle = () => setIsShuffle((prev) => !prev);
  const toggleRepeat = () => setIsRepeat((prev) => !prev);
  const toggleLyrics = () => setLyricsOpen((prev) => !prev);

  const value = {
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
    queue,
    playSong,
    togglePlay,
    nextSong: handleNext,
    prevSong: handlePrev,
    seek,
    setVolume: changeVolume,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    lyricsOpen,
    setLyricsOpen,
    toggleLyrics,
    rateModalSong,
    setRateModalSong,
    flagModalSong,
    setFlagModalSong,
    playlistModalSong,
    setPlaylistModalSong,
    albumModalId,
    setAlbumModalId,
  };

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within a PlayerProvider');
  return ctx;
};
