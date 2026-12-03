import { useState, useMemo } from 'react';
import { useMusicData } from '../context/MusicDataContext';
import { usePlayer } from '../context/PlayerContext';
import {
  Search,
  SlidersHorizontal,
  Star,
  Play,
  Pause,
  Clock,
  Mic2,
  PlusCircle,
  Flag,
  Filter,
} from 'lucide-react';

export const SearchView = ({ searchQuery, setSearchQuery }) => {
  const { songs, albums } = useMusicData();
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

  const [selectedGenre, setSelectedGenre] = useState('ALL');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'rating' | 'title' | 'duration'

  const genres = useMemo(() => {
    const set = new Set(songs.map((s) => s.genre).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [songs]);

  const filteredSongs = useMemo(() => {
    return songs
      .filter((song) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !q ||
          song.name.toLowerCase().includes(q) ||
          song.artist.toLowerCase().includes(q) ||
          song.albumName.toLowerCase().includes(q) ||
          song.genre.toLowerCase().includes(q) ||
          (song.lyrics && song.lyrics.toLowerCase().includes(q));

        const matchesGenre =
          selectedGenre === 'ALL' || song.genre.toLowerCase() === selectedGenre.toLowerCase();

        const matchesRating = minRating === 0 || song.rating >= minRating;

        return matchesQuery && matchesGenre && matchesRating;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'newest') return new Date(b.created_at || b.dateCreated) - new Date(a.created_at || a.dateCreated);
        if (sortBy === 'title') return a.name.localeCompare(b.name);
        if (sortBy === 'duration') return b.duration - a.duration;
        return 0;
      });
  }, [songs, searchQuery, selectedGenre, minRating, sortBy]);

  const filteredAlbums = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return albums.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.artist.toLowerCase().includes(q) ||
        (a.description && a.description.toLowerCase().includes(q))
    );
  }, [albums, searchQuery]);

  const formatTime = (secs) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="view-container search-view">
      {/* Search Header & Query Field */}
      <div className="search-header-panel">
        <h1 className="view-title">Search & Explore</h1>
        <p className="view-subtitle">Find songs by title, artist, album, genre, or lyrics</p>

        <div className="big-search-box">
          <Search size={22} className="big-search-icon" />
          <input
            type="text"
            placeholder="Type artist, song, album, genre, or lyrics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus={typeof window !== 'undefined' && window.innerWidth > 768}
          />
          {searchQuery && (
            <button
              type="button"
              className="clear-query-btn"
              onClick={() => setSearchQuery('')}
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter Controls Row */}
        <div className="filters-control-bar">
          <div className="filter-group">
            <span className="filter-label"><Filter size={14} /> Genre:</span>
            <div className="filter-pills-row">
              {genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`filter-pill ${selectedGenre === g ? 'active' : ''}`}
                  onClick={() => setSelectedGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label"><Star size={14} /> Rating:</span>
            <div className="filter-pills-row">
              {[
                { label: 'All', val: 0 },
                { label: '3★+', val: 3.0 },
                { label: '4★+', val: 4.0 },
                { label: '4.5★+', val: 4.5 },
              ].map((r) => (
                <button
                  key={r.val}
                  type="button"
                  className={`filter-pill ${minRating === r.val ? 'active' : ''}`}
                  onClick={() => setMinRating(r.val)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group sort-group">
            <span className="filter-label"><SlidersHorizontal size={14} /> Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="newest">Recently Added</option>
              <option value="rating">Highest Rated</option>
              <option value="title">Title (A-Z)</option>
              <option value="duration">Longest Duration</option>
            </select>
          </div>
        </div>
      </div>

      {/* Matching Albums section */}
      {filteredAlbums.length > 0 && (
        <section className="search-section">
          <h3 className="section-title">Matching Albums ({filteredAlbums.length})</h3>
          <div className="albums-grid">
            {filteredAlbums.map((album) => {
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
                    <p className="album-artist">{album.artist} • {album.releaseYear}</p>
                    <span className="album-track-count">{albumSongs.length} Tracks</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Results Table */}
      <section className="search-section">
        <div className="results-header-row">
          <h3>
            Tracks Found <span className="results-badge">{filteredSongs.length}</span>
          </h3>
          {searchQuery && (
            <span className="query-indicator">
              Showing matches for: <strong>"{searchQuery}"</strong>
            </span>
          )}
        </div>

        {filteredSongs.length === 0 ? (
          <div className="empty-results-box">
            <Search size={40} color="#6b7280" />
            <h4>No tracks match your criteria</h4>
            <p>Try searching for a different keyword, selecting "ALL" genres, or lowering the star filter.</p>
          </div>
        ) : (
          <div className="songs-table-container">
            <table className="songs-table responsive-track-table">
              <thead>
                <tr>
                  <th className="col-index" style={{ width: '40px' }}>#</th>
                  <th className="col-title">Title</th>
                  <th className="col-album">Album</th>
                  <th className="col-genre">Genre</th>
                  <th className="col-rating">Rating</th>
                  <th className="col-duration"><Clock size={16} /></th>
                  <th className="col-actions" style={{ width: '130px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSongs.map((song, idx) => {
                  const isThisPlaying = currentSong?.id === song.id && isPlaying;
                  return (
                    <tr
                      key={song.id}
                      className={`song-table-row ${currentSong?.id === song.id ? 'active' : ''}`}
                      onClick={() => playSong(song, filteredSongs)}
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
                              playSong(song, filteredSongs);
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
                      <td className="row-genre-cell col-genre">
                        <span className="meta-pill">{song.genre}</span>
                      </td>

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
                            playSong(song, filteredSongs);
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
        )}
      </section>
    </div>
  );
};
