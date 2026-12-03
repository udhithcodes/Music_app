import { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { useMusicData, DEFAULT_ALBUM_COVER } from '../../context/MusicDataContext';
import { albumsAPI } from '../../services/api';
import { X, Play, Pause, Clock, Disc, Music2, Mic2, PlusCircle } from 'lucide-react';

export const AlbumDetailModal = () => {
  const {
    albumModalId,
    setAlbumModalId,
    currentSong,
    isPlaying,
    playSong,
    togglePlay,
    toggleLyrics,
    setPlaylistModalSong,
  } = usePlayer();
  const { albums, songs } = useMusicData();

  const [fetchedAlbum, setFetchedAlbum] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!albumModalId) {
      setFetchedAlbum(null);
      return;
    }

    let active = true;
    const loadAlbum = async () => {
      setLoading(true);
      try {
        const data = await albumsAPI.getById(albumModalId);
        if (active) setFetchedAlbum(data);
      } catch {
        // Fallback to cached album if fetch fails
      } finally {
        if (active) setLoading(false);
      }
    };
    loadAlbum();
    return () => {
      active = false;
    };
  }, [albumModalId]);

  if (!albumModalId) return null;

  const cachedAlbum = albums.find((a) => a.id === albumModalId);
  const album = fetchedAlbum
    ? {
        ...cachedAlbum,
        ...fetchedAlbum,
        coverUrl: fetchedAlbum.cover_image_url || cachedAlbum?.coverUrl || DEFAULT_ALBUM_COVER,
      }
    : cachedAlbum;

  const albumSongs = songs.filter((s) => s.albumId === albumModalId);

  const formatTime = (secs) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="modal-overlay" onClick={() => setAlbumModalId(null)}>
      <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close-btn"
          onClick={() => setAlbumModalId(null)}
          aria-label="Close"
        >
          <X size={18} />
        </button>

        {!album ? (
          <div className="empty-results-box">
            <Disc size={40} color="#a855f7" />
            <p>{loading ? 'Loading album details...' : 'Album not found.'}</p>
          </div>
        ) : (
          <>
            <div className="album-detail-hero">
              <img src={album.coverUrl} alt={album.name} className="album-detail-cover" />
              <div className="album-detail-meta">
                <span className="playlist-tag">ALBUM</span>
                <h2>{album.name}</h2>
                <p className="album-detail-artist">
                  By <strong>{album.artist}</strong>
                  {album.release_date ? ` • Released ${album.release_date}` : ''}
                </p>
                {album.description && (
                  <p className="album-detail-desc">{album.description}</p>
                )}
                <div className="album-detail-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={albumSongs.length === 0}
                    onClick={() => {
                      if (albumSongs.length > 0) {
                        playSong(albumSongs[0], albumSongs);
                      }
                    }}
                  >
                    <Play size={16} fill="currentColor" /> Play Album ({albumSongs.length})
                  </button>
                </div>
              </div>
            </div>

            <div className="album-detail-tracks">
              {albumSongs.length === 0 ? (
                <div className="empty-playlist-notice">
                  <Music2 size={32} color="#6b7280" />
                  <p>No tracks have been assigned to this album yet.</p>
                </div>
              ) : (
                <div className="songs-table-container">
                  <table className="songs-table responsive-track-table">
                    <thead>
                      <tr>
                        <th className="col-index" style={{ width: '40px' }}>#</th>
                        <th className="col-title">Title</th>
                        <th className="col-genre">Genre</th>
                        <th className="col-audio">Audio</th>
                        <th className="col-duration"><Clock size={15} /></th>
                        <th className="col-actions" style={{ width: '90px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {albumSongs.map((song, idx) => {
                        const isThisPlaying = currentSong?.id === song.id && isPlaying;
                        return (
                          <tr
                            key={song.id}
                            className={`song-table-row ${currentSong?.id === song.id ? 'active' : ''}`}
                            onClick={() => playSong(song, albumSongs)}
                          >
                            <td className="row-index col-index">
                              <span className="index-num">{idx + 1}</span>
                              <button
                                type="button"
                                className="row-play-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (currentSong?.id === song.id) {
                                    togglePlay();
                                  } else {
                                    playSong(song, albumSongs);
                                  }
                                }}
                              >
                                {isThisPlaying ? <Pause size={14} /> : <Play size={14} />}
                              </button>
                            </td>
                            <td className="row-title-cell col-title">
                              <div className="row-title-text-wrap">
                                <div className="song-name-text">{song.name}</div>
                              </div>
                            </td>
                            <td className="row-genre-cell col-genre"><span className="meta-pill">{song.genre}</span></td>
                            <td className="col-audio">
                              {song.hasAudio ? (
                                <span className="status-ok-pill">MP3</span>
                              ) : (
                                <span className="meta-pill">No MP3</span>
                              )}
                            </td>
                            <td className="row-duration-cell col-duration">{formatTime(song.duration)}</td>
                            <td className="row-actions-cell col-actions" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="row-action-icon"
                                title="View Lyrics"
                                onClick={() => {
                                  playSong(song, albumSongs);
                                  toggleLyrics();
                                }}
                              >
                                <Mic2 size={15} />
                              </button>
                              <button
                                type="button"
                                className="row-action-icon"
                                title="Add to Playlist"
                                onClick={() => setPlaylistModalSong(song)}
                              >
                                <PlusCircle size={15} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
