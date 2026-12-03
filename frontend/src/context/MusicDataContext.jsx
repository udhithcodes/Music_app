import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { albumsAPI, songsAPI } from '../services/api';
import { useAuth } from './AuthContext';

const MusicDataContext = createContext(null);

export const DEFAULT_ALBUM_COVER =
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=60';
export const DEFAULT_SONG_COVER =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=60';
export const DEFAULT_PLAYLIST_COVER =
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=60';

const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

export const MusicDataProvider = ({ children }) => {
  const { user, isCreator, creatorProfile, backendHealth } = useAuth();

  const [rawAlbums, setRawAlbums] = useState([]);
  const [rawSongs, setRawSongs] = useState([]);
  const [rawMyAlbums, setRawMyAlbums] = useState([]);
  const [rawMySongs, setRawMySongs] = useState([]);

  const [catalogLoading, setCatalogLoading] = useState(true);
  const [myCatalogLoading, setMyCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState(null);

  // Client-side user library & engagement data (not yet in backend OpenAPI)
  const [playlists, setPlaylists] = useState(() => readStorage('music_playlists_v2', []));
  const [userRatings, setUserRatings] = useState(() => readStorage('music_user_ratings_v2', {}));
  const [songStats, setSongStats] = useState(() => readStorage('music_song_stats_v2', {}));
  const [favorites, setFavorites] = useState(() => readStorage('music_favorites_v2', []));
  const [flags, setFlags] = useState(() => readStorage('music_flags_v2', []));

  useEffect(() => {
    localStorage.setItem('music_playlists_v2', JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem('music_user_ratings_v2', JSON.stringify(userRatings));
  }, [userRatings]);

  useEffect(() => {
    localStorage.setItem('music_song_stats_v2', JSON.stringify(songStats));
  }, [songStats]);

  useEffect(() => {
    localStorage.setItem('music_favorites_v2', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('music_flags_v2', JSON.stringify(flags));
  }, [flags]);

  const refreshPublicCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [albumsRes, songsRes] = await Promise.allSettled([
        albumsAPI.getAll(0, 100),
        songsAPI.getAll(0, 100),
      ]);

      const errors = [];
      if (albumsRes.status === 'fulfilled') {
        setRawAlbums(Array.isArray(albumsRes.value) ? albumsRes.value : []);
      } else {
        console.error('Failed to load albums:', albumsRes.reason);
        errors.push(`Albums: ${albumsRes.reason?.message || 'Error'}`);
      }

      if (songsRes.status === 'fulfilled') {
        setRawSongs(Array.isArray(songsRes.value) ? songsRes.value : []);
      } else {
        console.error('Failed to load songs:', songsRes.reason);
        errors.push(`Songs: ${songsRes.reason?.message || 'Error'}`);
      }

      if (errors.length > 0) {
        setCatalogError(errors.join(' | '));
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshMyCatalog = useCallback(async () => {
    if (!isCreator) {
      setRawMyAlbums([]);
      setRawMySongs([]);
      return;
    }
    setMyCatalogLoading(true);
    try {
      const [myAlbumsRes, mySongsRes] = await Promise.allSettled([
        albumsAPI.getMyAlbums(),
        songsAPI.getMySongs(0, 100),
      ]);
      if (myAlbumsRes.status === 'fulfilled') {
        setRawMyAlbums(Array.isArray(myAlbumsRes.value) ? myAlbumsRes.value : []);
      }
      if (mySongsRes.status === 'fulfilled') {
        setRawMySongs(Array.isArray(mySongsRes.value) ? mySongsRes.value : []);
      }
    } finally {
      setMyCatalogLoading(false);
    }
  }, [isCreator]);

  const refreshCatalog = useCallback(async () => {
    await Promise.all([refreshPublicCatalog(), refreshMyCatalog()]);
  }, [refreshPublicCatalog, refreshMyCatalog]);

  useEffect(() => {
    refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  useEffect(() => {
    refreshMyCatalog();
  }, [refreshMyCatalog]);

  // Retry automatically when backend comes back online after being offline
  useEffect(() => {
    if (backendHealth === 'online' && catalogError) {
      refreshCatalog();
    }
  }, [backendHealth, catalogError, refreshCatalog]);

  const normalizeAlbum = useCallback((a) => {
    const releaseYear = a.release_date
      ? new Date(a.release_date).getFullYear()
      : a.created_at
      ? new Date(a.created_at).getFullYear()
      : new Date().getFullYear();

    return {
      ...a,
      coverUrl: a.cover_image_url || DEFAULT_ALBUM_COVER,
      releaseYear,
    };
  }, []);

  const albums = useMemo(() => rawAlbums.map(normalizeAlbum), [rawAlbums, normalizeAlbum]);
  const myAlbums = useMemo(() => rawMyAlbums.map(normalizeAlbum), [rawMyAlbums, normalizeAlbum]);

  const albumLookup = useMemo(() => {
    const map = new Map();
    albums.forEach((a) => map.set(a.id, a));
    myAlbums.forEach((a) => map.set(a.id, a));
    return map;
  }, [albums, myAlbums]);

  const flaggedSongIds = useMemo(
    () => new Set(flags.filter((f) => f.songId).map((f) => f.songId)),
    [flags]
  );

  const normalizeSong = useCallback(
    (s) => {
      const linkedAlbum = s.album_id ? albumLookup.get(s.album_id) : null;
      const stats = songStats[s.id] || {};
      const ownArtistName =
        user && s.creator_id === user.id
          ? creatorProfile?.artist_name || user.full_name || user.username
          : null;

      return {
        ...s,
        name: s.title,
        albumId: s.album_id,
        albumName: linkedAlbum?.name || 'Single',
        artist: linkedAlbum?.artist || ownArtistName || `Creator #${s.creator_id}`,
        duration: s.duration_seconds,
        coverUrl: linkedAlbum?.cover_image_url || DEFAULT_SONG_COVER,
        hasAudio: Boolean(s.audio_storage_path),
        dateCreated: s.created_at ? s.created_at.split('T')[0] : '',
        rating: typeof stats.rating === 'number' ? stats.rating : 0,
        ratingCount: typeof stats.ratingCount === 'number' ? stats.ratingCount : 0,
        plays: typeof stats.plays === 'number' ? stats.plays : 0,
        flagged: flaggedSongIds.has(s.id),
      };
    },
    [albumLookup, songStats, user, creatorProfile, flaggedSongIds]
  );

  const songs = useMemo(() => rawSongs.map(normalizeSong), [rawSongs, normalizeSong]);
  const mySongs = useMemo(() => rawMySongs.map(normalizeSong), [rawMySongs, normalizeSong]);

  // Backend CRUD: Songs
  const addSong = async (songData, audioFile = null) => {
    let created = await songsAPI.create({
      title: songData.title ?? songData.name,
      lyrics: songData.lyrics,
      genre: songData.genre,
      duration_seconds: songData.duration_seconds ?? songData.duration,
      album_id: songData.album_id ?? songData.albumId ?? null,
    });

    if (audioFile) {
      created = await songsAPI.uploadAudio(created.id, audioFile);
    }

    await refreshCatalog();
    return created;
  };

  const editSong = async (id, updatedData, audioFile = null) => {
    let updated = await songsAPI.update(id, {
      title: updatedData.title ?? updatedData.name,
      lyrics: updatedData.lyrics,
      genre: updatedData.genre,
      duration_seconds: updatedData.duration_seconds ?? updatedData.duration,
      album_id:
        updatedData.album_id !== undefined
          ? updatedData.album_id
          : updatedData.albumId !== undefined
          ? updatedData.albumId
          : undefined,
    });

    if (audioFile) {
      updated = await songsAPI.uploadAudio(id, audioFile);
    }

    await refreshCatalog();
    return updated;
  };

  const uploadSongAudio = async (songId, audioFile) => {
    const updated = await songsAPI.uploadAudio(songId, audioFile);
    await refreshCatalog();
    return updated;
  };

  const deleteSong = async (id) => {
    await songsAPI.delete(id);
    setFavorites((prev) => prev.filter((favId) => favId !== id));
    setPlaylists((prev) =>
      prev.map((p) => ({
        ...p,
        songIds: p.songIds.filter((sId) => sId !== id),
      }))
    );
    setFlags((prev) => prev.filter((f) => f.songId !== id));
    await refreshCatalog();
  };

  // Backend CRUD: Albums
  const addAlbum = async (albumData) => {
    const created = await albumsAPI.create({
      name: albumData.name,
      artist: albumData.artist,
      description: albumData.description,
      cover_image_url: albumData.cover_image_url ?? albumData.coverUrl,
      release_date: albumData.release_date ?? albumData.releaseDate,
    });
    await refreshCatalog();
    return created;
  };

  const editAlbum = async (albumId, albumData) => {
    const updated = await albumsAPI.update(albumId, {
      name: albumData.name,
      artist: albumData.artist,
      description: albumData.description,
      cover_image_url: albumData.cover_image_url ?? albumData.coverUrl,
      release_date: albumData.release_date ?? albumData.releaseDate,
    });
    await refreshCatalog();
    return updated;
  };

  const deleteAlbum = async (id) => {
    await albumsAPI.delete(id);
    await refreshCatalog();
  };

  // Local Engagement Helpers
  const rateSong = (songId, rating) => {
    const prevUserRating = userRatings[songId];
    setUserRatings((prev) => ({ ...prev, [songId]: rating }));

    setSongStats((prev) => {
      const current = prev[songId] || { rating: 0, ratingCount: 0, plays: 0 };
      const count = prevUserRating ? current.ratingCount : current.ratingCount + 1;
      const currentTotal = current.rating * current.ratingCount;
      const newTotal = prevUserRating
        ? currentTotal - prevUserRating + rating
        : currentTotal + rating;
      const newRating = count > 0 ? Number((newTotal / count).toFixed(1)) : rating;
      return {
        ...prev,
        [songId]: { ...current, rating: newRating, ratingCount: count },
      };
    });
  };

  const incrementSongPlays = useCallback((songId) => {
    setSongStats((prev) => {
      const current = prev[songId] || { rating: 0, ratingCount: 0, plays: 0 };
      return {
        ...prev,
        [songId]: { ...current, plays: (current.plays || 0) + 1 },
      };
    });
  }, []);

  const flagContent = ({ songId, albumId, reason, user: reportingUser }) => {
    const flagItem = {
      id: Date.now(),
      songId: songId || null,
      albumId: albumId || null,
      reason,
      reportedBy: reportingUser?.username || 'Anonymous',
      date: new Date().toISOString().split('T')[0],
    };
    setFlags((prev) => [flagItem, ...prev]);
  };

  const resolveFlag = async (flagId, action = 'dismiss') => {
    const flag = flags.find((f) => f.id === flagId);
    if (!flag) return;

    if (action === 'remove_content' && flag.songId) {
      await deleteSong(flag.songId);
    }
    setFlags((prev) => prev.filter((f) => f.id !== flagId));
  };

  const toggleFavorite = (songId) => {
    setFavorites((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId]
    );
  };

  const createPlaylist = (name, description = '', coverUrl = '') => {
    const newPlaylist = {
      id: Date.now(),
      name: name.trim() || 'My Playlist',
      description,
      coverUrl: coverUrl || DEFAULT_PLAYLIST_COVER,
      songIds: [],
      createdBy: user?.username || 'user',
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
    return newPlaylist;
  };

  const deletePlaylist = (id) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  };

  const addSongToPlaylist = (playlistId, songId) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id === playlistId && !p.songIds.includes(songId)) {
          return { ...p, songIds: [...p.songIds, songId] };
        }
        return p;
      })
    );
  };

  const removeSongFromPlaylist = (playlistId, songId) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id === playlistId) {
          return { ...p, songIds: p.songIds.filter((id) => id !== songId) };
        }
        return p;
      })
    );
  };

  const value = {
    songs,
    albums,
    mySongs,
    myAlbums,
    catalogLoading,
    myCatalogLoading,
    catalogError,
    refreshCatalog,
    playlists,
    userRatings,
    favorites,
    flags,
    rateSong,
    flagContent,
    resolveFlag,
    toggleFavorite,
    addSong,
    editSong,
    uploadSongAudio,
    deleteSong,
    addAlbum,
    editAlbum,
    deleteAlbum,
    createPlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
    incrementSongPlays,
  };

  return <MusicDataContext.Provider value={value}>{children}</MusicDataContext.Provider>;
};

export const useMusicData = () => {
  const ctx = useContext(MusicDataContext);
  if (!ctx) throw new Error('useMusicData must be used within a MusicDataProvider');
  return ctx;
};
