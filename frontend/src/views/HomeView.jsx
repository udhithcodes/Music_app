import { useMemo } from 'react';
import { useMusicData } from '../context/MusicDataContext';
import { usePlayer } from '../context/PlayerContext';
import { useAuth } from '../context/AuthContext';
import {
  Play,
  Pause,
  Star,
  Clock,
  Mic2,
  PlusCircle,
  Flag,
  Sparkles,
  Flame,
  Radio,
  Music2,
  Disc,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export const HomeView = ({ setCurrentView, setSearchQuery }) => {
  const { songs, albums, catalogLoading, catalogError, refreshCatalog } = useMusicData();
  const { isCreator, isAuthenticated, openAuthModal } = useAuth();
  const {
    currentSong,
    isPlaying,
    playSong,
    togglePlay,
    setRateModalSong,
    setFlagModalSong,
    setPlaylistModalSong,
    setAlbumModalId,
    toggleLyrics,
  } = usePlayer();

  const featuredSong = songs.find((s) => s.hasAudio) || songs[0] || null;
  const topRatedSongs = [...songs]
    .sort((a, b) => b.rating - a.rating || b.id - a.id)
    .slice(0, 8);
  const recentSongs = [...songs].slice(0, 6);

  const genres = useMemo(() => {
    const unique = new Set(songs.map((s) => s.genre).filter(Boolean));
    return ['All', ...Array.from(unique).slice(0, 8)];
  }, [songs]);

  const formatTime = (secs) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="view-container home-view">
      {catalogError && (
        <div className="auth-alert error mb-4">
          <AlertCircle size={18} />
          <span>Unable to reach music catalog: {catalogError}</span>
          <button type="button" className="btn-secondary" onClick={refreshCatalog}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* Hero Featured Banner */}
      {featuredSong ? (
        <section className="hero-banner">
          <div className="hero-glow-backdrop"></div>
          <div className="hero-content">
            <span className="featured-badge">
              <Sparkles size={14} /> Featured Track
            </span>
            <h1 className="hero-title">{featuredSong.name}</h1>
            <p className="hero-artist">
              By <strong>{featuredSong.artist}</strong> • Album: <em>{featuredSong.albumName}</em>
            </p>
            <p className="hero-description">
              Genre: <strong>{featuredSong.genre}</strong> •{' '}
              {featuredSong.hasAudio
                ? 'High-fidelity MP3 stream ready with synchronized lyrics.'
                : 'Metadata published — creator MP3 upload pending.'}
            </p>

            <div className="hero-actions-row">
              <button
                type="button"
                className="btn-hero-play"
                onClick={() => {
                  if (currentSong?.id === featuredSong.id) {
                    togglePlay();
                  } else {
                    playSong(featuredSong, songs);
                  }
                }}
              >
                {currentSong?.id === featuredSong.id && isPlaying ? (
                  <>
                    <Pause size={20} fill="currentColor" /> Pause
                  </>
                ) : (
                  <>
                    <Play size={20} fill="currentColor" /> Play Now
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn-hero-secondary"
                onClick={() => {
                  if (currentSong?.id !== featuredSong.id) {
                    playSong(featuredSong, songs);
                  }
                  toggleLyrics();
                }}
              >
                <Mic2 size={18} /> View Lyrics
              </button>
            </div>
          </div>

          <div className="hero-cover-wrapper">
            <img src={featuredSong.coverUrl} alt={featuredSong.name} className="hero-cover-img" />
          </div>
        </section>
      ) : (
        <section className="hero-banner">
          <div className="hero-glow-backdrop"></div>
          <div className="hero-content">
            <span className="featured-badge">
              <Sparkles size={14} /> BeatStream Music V2
            </span>
            <h1 className="hero-title">
              {catalogLoading ? 'Loading Music Catalog...' : 'Welcome to BeatStream'}
            </h1>
            <p className="hero-description">
              {catalogLoading
                ? 'Fetching songs and albums from the FastAPI backend...'
                : 'No songs have been published yet. Creators can upload albums and MP3 tracks in Creator Studio.'}
            </p>
            {!catalogLoading && (
              <div className="hero-actions-row">
                {isCreator ? (
                  <button
                    type="button"
                    className="btn-hero-play"
                    onClick={() => setCurrentView('creator')}
                  >
                    <Music2 size={18} /> Open Creator Studio
                  </button>
                ) : !isAuthenticated ? (
                  <button
                    type="button"
                    className="btn-hero-play"
                    onClick={() => openAuthModal('register')}
                  >
                    Create Account
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Genre Pills Quick Filter */}
      {genres.length > 1 && (
        <section className="genre-strip-section">
          <div className="genre-strip">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                className="genre-chip"
                onClick={() => {
                  setSearchQuery(g === 'All' ? '' : g);
                  setCurrentView('search');
                }}
              >
                <Radio size={14} />
                <span>{g}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Latest Releases Grid */}
      <section className="content-section">
        <div className="section-header-row">
          <div>
            <h2 className="section-title">
              <Flame size={22} color="#f97316" /> Latest Releases
            </h2>
            <p className="section-subtitle">Newly added tracks from the BeatStream catalog</p>
          </div>
          <button
            type="button"
            className="view-all-link"
            onClick={() => setCurrentView('search')}
          >
            View all ({songs.length})
          </button>
        </div>

        {recentSongs.length === 0 ? (
          <div className="empty-results-box">
            <Music2 size={36} color="#6b7280" />
            <h4>{catalogLoading ? 'Loading tracks...' : 'No tracks available yet'}</h4>
          </div>
        ) : (
          <div className="cards-grid">
            {recentSongs.map((song) => {
              const isThisPlaying = currentSong?.id === song.id && isPlaying;
              return (
                <div
                  key={song.id}
                  className={`song-card ${currentSong?.id === song.id ? 'active-track' : ''}`}
                  onClick={() => playSong(song, songs)}
                >
                  <div className="card-cover-container">
                    <img src={song.coverUrl} alt={song.name} className="card-cover-img" />
                    <button
                      type="button"
                      className={`card-play-fab ${isThisPlaying ? 'playing' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (currentSong?.id === song.id) {
                          togglePlay();
                        } else {
                          playSong(song, songs);
                        }
                      }}
                    >
                      {isThisPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                    </button>
                  </div>

                  <div className="card-meta">
                    <h4 className="card-title" title={song.name}>{song.name}</h4>
                    <p className="card-artist">{song.artist}</p>
                    <div className="card-footer-row">
                      <span className="card-genre">{song.genre}</span>
                      <span className="card-rating">
                        {song.hasAudio ? (
                          <span className="audio-badge-pill">MP3</span>
                        ) : (
                          <span className="audio-badge-pill muted">No Audio</span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Featured Albums Section */}
      <section className="content-section">
        <div className="section-header-row">
          <div>
            <h2 className="section-title">Featured Albums</h2>
            <p className="section-subtitle">Click an album to view its tracklist and details</p>
          </div>
        </div>

        {albums.length === 0 ? (
          <div className="empty-results-box">
            <Disc size={36} color="#6b7280" />
            <h4>{catalogLoading ? 'Loading albums...' : 'No albums published yet'}</h4>
          </div>
        ) : (
          <div className="albums-grid">
            {albums.map((album) => {
              const albumSongs = songs.filter((s) => s.albumId === album.id);
              return (
                <div
                  key={album.id}
                  className="album-card"
                  onClick={() => setAlbumModalId(album.id)}
                >
                  <div className="album-cover-wrap">
                    <img src={album.coverUrl} alt={album.name} />
                    <button
                      type="button"
                      className="card-play-fab"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (albumSongs.length > 0) {
                          playSong(albumSongs[0], albumSongs);
                        } else {
                          setAlbumModalId(album.id);
                        }
                      }}
                    >
                      <Play size={20} fill="currentColor" />
                    </button>
                  </div>
                  <div className="album-info">
                    <h4 className="album-name">{album.name}</h4>
                    <p className="album-artist">
                      {album.artist} • {album.releaseYear}
                    </p>
                    <span className="album-track-count">{albumSongs.length} Tracks</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Songs Table */}
      {topRatedSongs.length > 0 && (
        <section className="content-section">
          <div className="section-header-row">
            <div>
              <h2 className="section-title">Catalog Tracks</h2>
              <p className="section-subtitle">Stream audio, view lyrics, rate tracks, or save to playlists</p>
            </div>
          </div>

          <div className="songs-table-container">
            <table className="songs-table responsive-track-table">
              <thead>
                <tr>
                  <th className="col-index" style={{ width: '40px' }}>#</th>
                  <th className="col-title">Title</th>
                  <th className="col-album">Album</th>
                  <th className="col-rating">Rating</th>
                  <th className="col-duration"><Clock size={16} /></th>
                  <th className="col-actions" style={{ width: '120px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {topRatedSongs.map((song, idx) => {
                  const isThisPlaying = currentSong?.id === song.id && isPlaying;
                  return (
                    <tr
                      key={song.id}
                      className={`song-table-row ${currentSong?.id === song.id ? 'active' : ''}`}
                      onClick={() => playSong(song, songs)}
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
                              playSong(song, songs);
                            }
                          }}
                        >
                          {isThisPlaying ? <Pause size={14} /> : <Play size={14} />}
                        </button>
                      </td>

                      <td className="row-title-cell col-title">
                        <img src={song.coverUrl} alt={song.name} className="table-row-thumb" />
                        <div className="row-title-text-wrap">
                          <div className="song-name-text">{song.name}</div>
                          <div className="song-artist-text">{song.artist}</div>
                        </div>
                      </td>

                      <td className="row-album-cell col-album">{song.albumName}</td>

                      <td className="row-rating-cell col-rating">
                        <button
                          type="button"
                          className="table-rate-pill"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRateModalSong(song);
                          }}
                          title="Rate this track"
                        >
                          <Star size={14} fill="#fbbf24" color="#fbbf24" />
                          <span>{song.rating > 0 ? song.rating.toFixed(1) : 'Rate'}</span>
                          {song.ratingCount > 0 && <span className="count-sub">({song.ratingCount})</span>}
                        </button>
                      </td>

                      <td className="row-duration-cell col-duration">{formatTime(song.duration)}</td>

                      <td className="row-actions-cell col-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="row-action-icon"
                          title="View Lyrics"
                          onClick={() => {
                            playSong(song, songs);
                            toggleLyrics();
                          }}
                        >
                          <Mic2 size={16} />
                        </button>

                        <button
                          type="button"
                          className="row-action-icon"
                          title="Add to Playlist"
                          onClick={() => setPlaylistModalSong(song)}
                        >
                          <PlusCircle size={16} />
                        </button>

                        <button
                          type="button"
                          className="row-action-icon flag-icon"
                          title="Report Content"
                          onClick={() => setFlagModalSong(song)}
                        >
                          <Flag size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
