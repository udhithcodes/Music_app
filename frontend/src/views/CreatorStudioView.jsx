import { useState } from 'react';
import { useMusicData } from '../context/MusicDataContext';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import {
  Plus,
  Edit3,
  Trash2,
  Music,
  Disc,
  Play,
  Pause,
  Upload,
  TrendingUp,
  X,
  Languages,
  CheckCircle2,
  AlertCircle,
  Globe,
  Palette,
  FileAudio,
} from 'lucide-react';

const GENRE_OPTIONS = [
  'Synthwave',
  'Lo-Fi',
  'Electronic',
  'World Fusion',
  'Pop',
  'Rock',
  'Jazz',
  'Acoustic',
  'Hip-Hop',
  'Classical',
];

export const CreatorStudioView = () => {
  const { user, isCreator, creatorProfile, creatorProfileLoading, saveCreatorProfile } = useAuth();
  const {
    mySongs,
    myAlbums,
    myCatalogLoading,
    addSong,
    editSong,
    uploadSongAudio,
    deleteSong,
    addAlbum,
    editAlbum,
    deleteAlbum,
  } = useMusicData();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();

  // Modals
  const [showAddSongModal, setShowAddSongModal] = useState(false);
  const [showAddAlbumModal, setShowAddAlbumModal] = useState(false);
  const [editingSong, setEditingSong] = useState(null);
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [audioUploadSong, setAudioUploadSong] = useState(null);
  const [showCreatorProfileModal, setShowCreatorProfileModal] = useState(false);

  // Action feedback
  const [studioError, setStudioError] = useState(null);
  const [studioSuccess, setStudioSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Song form
  const [songTitle, setSongTitle] = useState('');
  const [songAlbumId, setSongAlbumId] = useState('');
  const [songGenre, setSongGenre] = useState('Synthwave');
  const [songDuration, setSongDuration] = useState('180');
  const [songLyrics, setSongLyrics] = useState('');
  const [songAudioFile, setSongAudioFile] = useState(null);

  // Edit Song extra MP3 state
  const [editSongAudioFile, setEditSongAudioFile] = useState(null);

  // Standalone audio upload modal state
  const [standaloneAudioFile, setStandaloneAudioFile] = useState(null);

  // Add Album form
  const [albumName, setAlbumName] = useState('');
  const [albumArtist, setAlbumArtist] = useState('');
  const [albumReleaseDate, setAlbumReleaseDate] = useState('');
  const [albumCoverUrl, setAlbumCoverUrl] = useState('');
  const [albumDesc, setAlbumDesc] = useState('');

  // Creator Profile modal form
  const [cpArtistName, setCpArtistName] = useState('');
  const [cpBio, setCpBio] = useState('');
  const [cpWebsite, setCpWebsite] = useState('');

  if (!isCreator) {
    return (
      <div className="view-container creator-studio-view">
        <div className="empty-results-box">
          <Palette size={44} color="#a855f7" />
          <h2>Creator Access Required</h2>
          <p>
            Only accounts with the <strong>CREATOR</strong> role can publish songs, create albums, and upload MP3 audio.
          </p>
        </div>
      </div>
    );
  }

  const totalPlays = mySongs.reduce((sum, s) => sum + (s.plays || 0), 0);
  const mp3ReadyCount = mySongs.filter((s) => s.hasAudio).length;

  const formatTime = (secs) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const detectAudioDuration = (file, onDetected) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
        onDetected(Math.max(1, Math.round(audio.duration)));
      }
      URL.revokeObjectURL(objectUrl);
    };
    audio.onerror = () => URL.revokeObjectURL(objectUrl);
    audio.src = objectUrl;
  };

  const validateMp3File = (file) => {
    if (!file) return null;
    if (!file.name.toLowerCase().endsWith('.mp3')) {
      return 'Only .mp3 audio files are allowed.';
    }
    if (file.size > 20 * 1024 * 1024) {
      return 'MP3 file exceeds the 20 MB maximum size.';
    }
    return null;
  };

  const openCreatorProfileModal = () => {
    setStudioError(null);
    setCpArtistName(creatorProfile?.artist_name || user?.full_name || user?.username || '');
    setCpBio(creatorProfile?.bio || '');
    setCpWebsite(creatorProfile?.website || '');
    setShowCreatorProfileModal(true);
  };

  const handleSaveCreatorProfile = async (e) => {
    e.preventDefault();
    setStudioError(null);
    setSubmitting(true);
    try {
      await saveCreatorProfile({
        artist_name: cpArtistName.trim(),
        bio: cpBio.trim() || null,
        website: cpWebsite.trim() || null,
      });
      setShowCreatorProfileModal(false);
      setStudioSuccess('Creator profile saved!');
    } catch (err) {
      setStudioError(err.message || 'Failed to save creator profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const openAddSongModal = () => {
    setStudioError(null);
    setSongTitle('');
    setSongAlbumId('');
    setSongGenre('Synthwave');
    setSongDuration('180');
    setSongLyrics('');
    setSongAudioFile(null);
    setShowAddSongModal(true);
  };

  const handleCreateSong = async (e) => {
    e.preventDefault();
    setStudioError(null);

    if (songTitle.trim().length < 2) {
      setStudioError('Song title must be at least 2 characters.');
      return;
    }

    const fileErr = validateMp3File(songAudioFile);
    if (fileErr) {
      setStudioError(fileErr);
      return;
    }

    setSubmitting(true);
    try {
      await addSong(
        {
          title: songTitle.trim(),
          genre: songGenre.trim(),
          duration_seconds: Number(songDuration) || 180,
          album_id: songAlbumId ? Number(songAlbumId) : null,
          lyrics: songLyrics,
        },
        songAudioFile
      );
      setShowAddSongModal(false);
      setStudioSuccess(
        songAudioFile
          ? `Track "${songTitle.trim()}" created and MP3 uploaded!`
          : `Track "${songTitle.trim()}" created! Upload an MP3 whenever ready.`
      );
    } catch (err) {
      setStudioError(err.message || 'Failed to create song.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditSong = async (e) => {
    e.preventDefault();
    if (!editingSong) return;
    setStudioError(null);

    if (editingSong.title.trim().length < 2) {
      setStudioError('Song title must be at least 2 characters.');
      return;
    }

    const fileErr = validateMp3File(editSongAudioFile);
    if (fileErr) {
      setStudioError(fileErr);
      return;
    }

    setSubmitting(true);
    try {
      await editSong(
        editingSong.id,
        {
          title: editingSong.title.trim(),
          genre: editingSong.genre.trim(),
          duration_seconds: Number(editingSong.duration) || 180,
          album_id: editingSong.albumId ? Number(editingSong.albumId) : null,
          lyrics: editingSong.lyrics,
        },
        editSongAudioFile
      );
      setEditingSong(null);
      setEditSongAudioFile(null);
      setStudioSuccess(`Updated "${editingSong.title.trim()}".`);
    } catch (err) {
      setStudioError(err.message || 'Failed to update song.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStandaloneAudioUpload = async (e) => {
    e.preventDefault();
    if (!audioUploadSong || !standaloneAudioFile) return;
    setStudioError(null);

    const fileErr = validateMp3File(standaloneAudioFile);
    if (fileErr) {
      setStudioError(fileErr);
      return;
    }

    setSubmitting(true);
    try {
      await uploadSongAudio(audioUploadSong.id, standaloneAudioFile);
      setStudioSuccess(`MP3 audio uploaded for "${audioUploadSong.name}".`);
      setAudioUploadSong(null);
      setStandaloneAudioFile(null);
    } catch (err) {
      setStudioError(err.message || 'MP3 upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSong = async (song) => {
    if (!confirm(`Remove song "${song.name}"?`)) return;
    setStudioError(null);
    try {
      await deleteSong(song.id);
      setStudioSuccess(`Removed song "${song.name}".`);
    } catch (err) {
      setStudioError(err.message || 'Failed to delete song.');
    }
  };

  const openAddAlbumModal = () => {
    setStudioError(null);
    setAlbumName('');
    setAlbumArtist(creatorProfile?.artist_name || user?.full_name || user?.username || '');
    setAlbumReleaseDate(new Date().toISOString().split('T')[0]);
    setAlbumCoverUrl('');
    setAlbumDesc('');
    setShowAddAlbumModal(true);
  };

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    setStudioError(null);
    if (albumName.trim().length < 2 || albumArtist.trim().length < 2) {
      setStudioError('Album title and artist name must each be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await addAlbum({
        name: albumName.trim(),
        artist: albumArtist.trim(),
        description: albumDesc.trim(),
        cover_image_url: albumCoverUrl.trim(),
        release_date: albumReleaseDate || null,
      });
      setShowAddAlbumModal(false);
      setStudioSuccess(`Album "${albumName.trim()}" created!`);
    } catch (err) {
      setStudioError(err.message || 'Failed to create album.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditAlbum = async (e) => {
    e.preventDefault();
    if (!editingAlbum) return;
    setStudioError(null);

    if (editingAlbum.name.trim().length < 2 || editingAlbum.artist.trim().length < 2) {
      setStudioError('Album title and artist name must each be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await editAlbum(editingAlbum.id, {
        name: editingAlbum.name.trim(),
        artist: editingAlbum.artist.trim(),
        description: editingAlbum.description || '',
        cover_image_url: editingAlbum.cover_image_url || '',
        release_date: editingAlbum.release_date || null,
      });
      setEditingAlbum(null);
      setStudioSuccess(`Updated album "${editingAlbum.name.trim()}".`);
    } catch (err) {
      setStudioError(err.message || 'Failed to update album.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAlbum = async (album) => {
    if (!confirm(`Delete album "${album.name}"?`)) return;
    setStudioError(null);
    try {
      await deleteAlbum(album.id);
      setStudioSuccess(`Deleted album "${album.name}".`);
    } catch (err) {
      setStudioError(err.message || 'Failed to delete album.');
    }
  };

  return (
    <div className="view-container creator-studio-view">
      {/* Studio Header */}
      <div className="view-header-row">
        <div>
          <div className="flex-title-row">
            <h1 className="view-title">Creator Studio</h1>
            <span className="creator-role-tag">CREATOR HUB</span>
          </div>
          <p className="view-subtitle">
            Publish albums, create songs with UTF-8 lyrics, and upload MP3 audio files to cloud storage.
          </p>
        </div>

        <div className="studio-top-actions">
          <button type="button" className="btn-secondary" onClick={openAddAlbumModal}>
            <Disc size={18} /> New Album
          </button>
          <button type="button" className="btn-primary" onClick={openAddSongModal}>
            <Plus size={18} /> Upload Track
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {studioSuccess && (
        <div className="auth-alert success mb-4">
          <CheckCircle2 size={18} />
          <span>{studioSuccess}</span>
          <button type="button" className="alert-dismiss-btn" onClick={() => setStudioSuccess(null)}>
            <X size={14} />
          </button>
        </div>
      )}
      {studioError && !showAddSongModal && !editingSong && !showAddAlbumModal && !editingAlbum && !audioUploadSong && !showCreatorProfileModal && (
        <div className="auth-alert error mb-4">
          <AlertCircle size={18} />
          <span>{studioError}</span>
          <button type="button" className="alert-dismiss-btn" onClick={() => setStudioError(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Creator Artist Profile Banner */}
      <div className="creator-profile-banner">
        <div className="creator-banner-info">
          <span className="playlist-tag">ARTIST IDENTITY</span>
          {creatorProfileLoading ? (
            <p className="section-subtitle">Loading creator profile...</p>
          ) : creatorProfile ? (
            <>
              <h3>{creatorProfile.artist_name}</h3>
              <p className="section-subtitle">
                {creatorProfile.bio || 'No artist bio added yet.'}
                {creatorProfile.website && (
                  <>
                    {' • '}
                    <a
                      href={creatorProfile.website}
                      target="_blank"
                      rel="noreferrer"
                      className="creator-website-link"
                    >
                      <Globe size={13} /> {creatorProfile.website}
                    </a>
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <h3>Complete Your Creator Profile</h3>
              <p className="section-subtitle">
                Set up your artist name, bio, and website so listeners know who created your tracks.
              </p>
            </>
          )}
        </div>
        <button type="button" className="btn-secondary" onClick={openCreatorProfileModal}>
          <Edit3 size={16} />
          <span>{creatorProfile ? 'Edit Artist Profile' : 'Set Up Creator Profile'}</span>
        </button>
      </div>

      {/* Analytics KPI cards */}
      <div className="stats-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrap purple">
            <Music size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">My Uploaded Tracks</span>
            <strong className="kpi-value">{mySongs.length}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap emerald">
            <FileAudio size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">MP3 Audio Ready</span>
            <strong className="kpi-value">
              {mp3ReadyCount} / {mySongs.length}
            </strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap blue">
            <TrendingUp size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Session Stream Plays</span>
            <strong className="kpi-value">{totalPlays.toLocaleString()}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap amber">
            <Disc size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">My Albums</span>
            <strong className="kpi-value">{myAlbums.length}</strong>
          </div>
        </div>
      </div>

      {/* Song Management Section */}
      <section className="studio-section">
        <div className="section-header-row">
          <div>
            <h2 className="section-title">My Track Catalog</h2>
            <p className="section-subtitle">Manage your songs, upload MP3 files, and edit multi-language lyrics</p>
          </div>
        </div>

        {myCatalogLoading && mySongs.length === 0 ? (
          <div className="empty-results-box">
            <p>Loading your tracks...</p>
          </div>
        ) : mySongs.length === 0 ? (
          <div className="empty-results-box">
            <Music size={40} color="#6b7280" />
            <h4>You haven't uploaded any tracks yet</h4>
            <p>Click "Upload Track" above to create your first song and upload its MP3 audio.</p>
          </div>
        ) : (
          <div className="songs-table-container">
            <table className="songs-table responsive-track-table studio-songs-table">
              <thead>
                <tr>
                  <th className="col-play-action" style={{ width: '40px' }}>Play</th>
                  <th className="col-title">Track</th>
                  <th className="col-album">Album</th>
                  <th className="col-genre">Genre</th>
                  <th className="col-duration">Duration</th>
                  <th className="col-audio">Audio File</th>
                  <th className="col-actions" style={{ width: '150px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {mySongs.map((song) => {
                  const isThisPlaying = currentSong?.id === song.id && isPlaying;
                  return (
                    <tr key={song.id} className="song-table-row">
                      <td className="col-play-action">
                        <button
                          type="button"
                          className="row-play-btn inline-btn"
                          onClick={() => {
                            if (currentSong?.id === song.id) {
                              togglePlay();
                            } else {
                              playSong(song, mySongs);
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
                      <td className="row-duration-cell col-duration">{formatTime(song.duration)}</td>
                      <td className="col-audio">
                        {song.hasAudio ? (
                          <span className="status-ok-pill">MP3 Ready</span>
                        ) : (
                          <button
                            type="button"
                            className="status-pending-btn"
                            onClick={() => {
                              setStudioError(null);
                              setStandaloneAudioFile(null);
                              setAudioUploadSong(song);
                            }}
                          >
                            <Upload size={12} /> Upload MP3
                          </button>
                        )}
                      </td>

                      <td className="row-actions-cell col-actions">
                        <button
                          type="button"
                          className="row-action-icon"
                          title="Upload / Replace MP3 Audio"
                          onClick={() => {
                            setStudioError(null);
                            setStandaloneAudioFile(null);
                            setAudioUploadSong(song);
                          }}
                        >
                          <Upload size={16} />
                        </button>

                        <button
                          type="button"
                          className="row-action-icon"
                          title="Edit Song & Lyrics"
                          onClick={() => {
                            setStudioError(null);
                            setEditSongAudioFile(null);
                            setEditingSong({ ...song });
                          }}
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          className="row-action-icon text-red"
                          title="Remove Song"
                          onClick={() => handleDeleteSong(song)}
                        >
                          <Trash2 size={16} />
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

      {/* Albums Management Section */}
      <section className="studio-section">
        <div className="section-header-row">
          <div>
            <h2 className="section-title">My Albums & Discography</h2>
            <p className="section-subtitle">Create, edit, and organize your album collections</p>
          </div>
        </div>

        {myAlbums.length === 0 ? (
          <div className="empty-results-box">
            <Disc size={40} color="#6b7280" />
            <h4>No albums created yet</h4>
            <p>Create an album to group your tracks and display custom cover artwork.</p>
          </div>
        ) : (
          <div className="albums-grid">
            {myAlbums.map((album) => {
              const albumSongs = mySongs.filter((s) => s.albumId === album.id);
              return (
                <div key={album.id} className="album-card studio-album-card">
                  <div className="album-cover-wrap">
                    <img src={album.coverUrl} alt={album.name} />
                    <div className="album-card-overlay-actions">
                      <button
                        type="button"
                        className="album-overlay-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStudioError(null);
                          setEditingAlbum({ ...album });
                        }}
                        title="Edit Album"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="album-overlay-btn danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAlbum(album);
                        }}
                        title="Delete Album"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="album-info">
                    <h4 className="album-name">{album.name}</h4>
                    <p className="album-artist">
                      {album.artist}
                      {album.release_date ? ` • ${album.release_date}` : ''}
                    </p>
                    <span className="album-track-count">{albumSongs.length} Tracks Assigned</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Upload Track Modal */}
      {showAddSongModal && (
        <div className="modal-overlay" onClick={() => !submitting && setShowAddSongModal(false)}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => !submitting && setShowAddSongModal(false)}
            >
              <X size={18} />
            </button>
            <div className="modal-header">
              <Plus size={20} color="#38bdf8" />
              <h3>Create & Upload New Song</h3>
            </div>

            {studioError && (
              <div className="auth-alert error">
                <AlertCircle size={16} />
                <span>{studioError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSong} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Song Title *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="e.g. Neon Horizon"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Assign to My Album</label>
                  <select
                    value={songAlbumId}
                    onChange={(e) => setSongAlbumId(e.target.value)}
                    className="select-input"
                  >
                    <option value="">No Album (Standalone Single)</option>
                    {myAlbums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Genre *</label>
                  <input
                    type="text"
                    list="genre-presets"
                    required
                    minLength={2}
                    maxLength={100}
                    value={songGenre}
                    onChange={(e) => setSongGenre(e.target.value)}
                    placeholder="e.g. Synthwave"
                  />
                  <datalist id="genre-presets">
                    {GENRE_OPTIONS.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>

                <div className="form-group">
                  <label>Duration (Seconds) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="7200"
                    value={songDuration}
                    onChange={(e) => setSongDuration(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>MP3 Audio File (Optional now, required for streaming)</label>
                <div className="file-upload-box">
                  <input
                    type="file"
                    accept=".mp3,audio/mpeg"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setSongAudioFile(file);
                      if (file) {
                        detectAudioDuration(file, (secs) => setSongDuration(String(secs)));
                      }
                    }}
                  />
                  {songAudioFile && (
                    <span className="file-selected-hint">
                      Selected: {songAudioFile.name} ({(songAudioFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <div className="label-with-badge">
                  <label>Lyrics (Multi-Language UTF-8 Supported)</label>
                  <span className="lang-pill">
                    <Languages size={13} /> English, Español, हिन्दी, 日本語, etc.
                  </span>
                </div>
                <textarea
                  rows={4}
                  placeholder="Paste or write lyrics with timestamps [00:15] or plain text..."
                  value={songLyrics}
                  onChange={(e) => setSongLyrics(e.target.value)}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={submitting}
                  onClick={() => setShowAddSongModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Publishing...' : 'Publish Track'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Track Modal */}
      {editingSong && (
        <div className="modal-overlay" onClick={() => !submitting && setEditingSong(null)}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => !submitting && setEditingSong(null)}
            >
              <X size={18} />
            </button>
            <div className="modal-header">
              <Edit3 size={20} color="#a855f7" />
              <h3>Edit Song & Lyrics: {editingSong.name}</h3>
            </div>

            {studioError && (
              <div className="auth-alert error">
                <AlertCircle size={16} />
                <span>{studioError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEditSong} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Song Title *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={editingSong.title}
                    onChange={(e) => setEditingSong({ ...editingSong, title: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Album Assignment</label>
                  <select
                    value={editingSong.albumId || ''}
                    onChange={(e) => setEditingSong({ ...editingSong, albumId: e.target.value })}
                    className="select-input"
                  >
                    <option value="">No Album (Single)</option>
                    {myAlbums.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Genre *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={editingSong.genre}
                    onChange={(e) => setEditingSong({ ...editingSong, genre: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Duration (secs) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editingSong.duration}
                    onChange={(e) => setEditingSong({ ...editingSong, duration: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Replace MP3 Audio File (Optional)</label>
                <div className="file-upload-box">
                  <input
                    type="file"
                    accept=".mp3,audio/mpeg"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setEditSongAudioFile(file);
                      if (file) {
                        detectAudioDuration(file, (secs) =>
                          setEditingSong((prev) => (prev ? { ...prev, duration: secs } : prev))
                        );
                      }
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <div className="label-with-badge">
                  <label>Lyrics (UTF-8 Multi-language supported)</label>
                  <span className="lang-pill"><Languages size={13} /> UTF-8</span>
                </div>
                <textarea
                  rows={5}
                  value={editingSong.lyrics || ''}
                  onChange={(e) => setEditingSong({ ...editingSong, lyrics: e.target.value })}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={submitting}
                  onClick={() => setEditingSong(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standalone Upload MP3 Modal */}
      {audioUploadSong && (
        <div className="modal-overlay" onClick={() => !submitting && setAudioUploadSong(null)}>
          <div className="modal-content medium-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => !submitting && setAudioUploadSong(null)}
            >
              <X size={18} />
            </button>
            <div className="modal-header">
              <Upload size={20} color="#10b981" />
              <h3>Upload MP3 Audio</h3>
            </div>
            <p className="modal-subtitle">
              Track: <strong>{audioUploadSong.name}</strong> (MP3 format only, max 20 MB)
            </p>

            {studioError && (
              <div className="auth-alert error mt-4">
                <AlertCircle size={16} />
                <span>{studioError}</span>
              </div>
            )}

            <form onSubmit={handleStandaloneAudioUpload} className="modal-form mt-4">
              <div className="form-group">
                <label>Select MP3 File *</label>
                <div className="file-upload-box">
                  <input
                    type="file"
                    required
                    accept=".mp3,audio/mpeg"
                    onChange={(e) => setStandaloneAudioFile(e.target.files?.[0] || null)}
                  />
                  {standaloneAudioFile && (
                    <span className="file-selected-hint">
                      {standaloneAudioFile.name} ({(standaloneAudioFile.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  )}
                </div>
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={submitting}
                  onClick={() => setAudioUploadSong(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting || !standaloneAudioFile}>
                  {submitting ? 'Uploading MP3...' : 'Upload Audio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Album Modal */}
      {showAddAlbumModal && (
        <div className="modal-overlay" onClick={() => !submitting && setShowAddAlbumModal(false)}>
          <div className="modal-content medium-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => !submitting && setShowAddAlbumModal(false)}
            >
              <X size={18} />
            </button>
            <div className="modal-header">
              <Disc size={20} color="#a855f7" />
              <h3>Create New Album</h3>
            </div>

            {studioError && (
              <div className="auth-alert error">
                <AlertCircle size={16} />
                <span>{studioError}</span>
              </div>
            )}

            <form onSubmit={handleCreateAlbum} className="modal-form">
              <div className="form-group">
                <label>Album Title *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  placeholder="e.g. Neon Horizons Vol. 1"
                  value={albumName}
                  onChange={(e) => setAlbumName(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Artist Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={albumArtist}
                    onChange={(e) => setAlbumArtist(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Release Date</label>
                  <input
                    type="date"
                    value={albumReleaseDate}
                    onChange={(e) => setAlbumReleaseDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Cover Artwork URL</label>
                <input
                  type="url"
                  maxLength={500}
                  placeholder="https://..."
                  value={albumCoverUrl}
                  onChange={(e) => setAlbumCoverUrl(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Album Description</label>
                <textarea
                  rows={2}
                  placeholder="Theme or background story..."
                  value={albumDesc}
                  onChange={(e) => setAlbumDesc(e.target.value)}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={submitting}
                  onClick={() => setShowAddAlbumModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Album Modal */}
      {editingAlbum && (
        <div className="modal-overlay" onClick={() => !submitting && setEditingAlbum(null)}>
          <div className="modal-content medium-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => !submitting && setEditingAlbum(null)}
            >
              <X size={18} />
            </button>
            <div className="modal-header">
              <Edit3 size={20} color="#a855f7" />
              <h3>Edit Album: {editingAlbum.name}</h3>
            </div>

            {studioError && (
              <div className="auth-alert error">
                <AlertCircle size={16} />
                <span>{studioError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEditAlbum} className="modal-form">
              <div className="form-group">
                <label>Album Title *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={150}
                  value={editingAlbum.name}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, name: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Artist Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={editingAlbum.artist}
                    onChange={(e) => setEditingAlbum({ ...editingAlbum, artist: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Release Date</label>
                  <input
                    type="date"
                    value={editingAlbum.release_date || ''}
                    onChange={(e) => setEditingAlbum({ ...editingAlbum, release_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Cover Artwork URL</label>
                <input
                  type="url"
                  maxLength={500}
                  value={editingAlbum.cover_image_url || ''}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, cover_image_url: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Album Description</label>
                <textarea
                  rows={2}
                  value={editingAlbum.description || ''}
                  onChange={(e) => setEditingAlbum({ ...editingAlbum, description: e.target.value })}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={submitting}
                  onClick={() => setEditingAlbum(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Album'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Creator Profile Modal */}
      {showCreatorProfileModal && (
        <div className="modal-overlay" onClick={() => !submitting && setShowCreatorProfileModal(false)}>
          <div className="modal-content medium-modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => !submitting && setShowCreatorProfileModal(false)}
            >
              <X size={18} />
            </button>
            <div className="modal-header">
              <Palette size={20} color="#a855f7" />
              <h3>{creatorProfile ? 'Update Creator Profile' : 'Create Creator Profile'}</h3>
            </div>

            {studioError && (
              <div className="auth-alert error">
                <AlertCircle size={16} />
                <span>{studioError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCreatorProfile} className="modal-form">
              <div className="form-group">
                <label>Artist Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Your stage name"
                  value={cpArtistName}
                  onChange={(e) => setCpArtistName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Bio</label>
                <textarea
                  rows={3}
                  placeholder="Describe your musical style..."
                  value={cpBio}
                  onChange={(e) => setCpBio(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Website</label>
                <input
                  type="url"
                  maxLength={255}
                  placeholder="https://..."
                  value={cpWebsite}
                  onChange={(e) => setCpWebsite(e.target.value)}
                />
              </div>

              <div className="modal-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={submitting}
                  onClick={() => setShowCreatorProfileModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Creator Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
