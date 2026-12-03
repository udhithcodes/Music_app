import { useState, useEffect, useCallback } from 'react';
import { useMusicData } from '../context/MusicDataContext';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import {
  Disc,
  Music,
  AlertTriangle,
  CheckCircle,
  Activity,
  Trash2,
  RefreshCw,
  Server,
  Check,
  Radio,
  Shield,
  AlertCircle,
} from 'lucide-react';

export const AdminDashboardView = () => {
  const { songs, albums, flags, resolveFlag, deleteSong, deleteAlbum, refreshCatalog } = useMusicData();
  const { backendHealth, checkHealth, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'songs' | 'system'
  const [rootData, setRootData] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(false);
  const [actionError, setActionError] = useState(null);

  const fetchSystemData = useCallback(async () => {
    setLoadingHealth(true);
    try {
      const [, rootRes] = await Promise.all([
        authAPI.getHealth(),
        authAPI.getHome(),
      ]);
      setRootData(rootRes);
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!active) return;
      await fetchSystemData();
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchSystemData]);

  if (!isAdmin) {
    return (
      <div className="view-container admin-dashboard-view">
        <div className="empty-results-box">
          <Shield size={44} color="#10b981" />
          <h2>Administrator Access Required</h2>
          <p>Sign in with an ADMIN account to moderate content and inspect platform status.</p>
        </div>
      </div>
    );
  }

  const totalStreams = songs.reduce((sum, s) => sum + (s.plays || 0), 0);
  const songsWithAudio = songs.filter((s) => s.hasAudio).length;
  const uniqueCreators = new Set([
    ...songs.map((s) => s.creator_id),
    ...albums.map((a) => a.creator_id),
  ]).size;
  const flaggedSongsCount = songs.filter((s) => s.flagged).length;

  const handleDeleteSong = async (song) => {
    if (!confirm(`Admin action: Permanently deactivate track "${song.name}"?`)) return;
    setActionError(null);
    try {
      await deleteSong(song.id);
    } catch (err) {
      setActionError(err.message || 'Failed to delete song.');
    }
  };

  const handleDeleteAlbum = async (album) => {
    if (!confirm(`Admin action: Permanently delete album "${album.name}"?`)) return;
    setActionError(null);
    try {
      await deleteAlbum(album.id);
    } catch (err) {
      setActionError(err.message || 'Failed to delete album.');
    }
  };

  const handleResolveFlag = async (flagId, action) => {
    setActionError(null);
    try {
      await resolveFlag(flagId, action);
    } catch (err) {
      setActionError(err.message || 'Failed to resolve flag.');
    }
  };

  return (
    <div className="view-container admin-dashboard-view">
      {/* Header */}
      <div className="view-header-row">
        <div>
          <div className="flex-title-row">
            <h1 className="view-title">Admin Dashboard</h1>
            <span className="admin-role-tag">SYSTEM ADMINISTRATOR</span>
          </div>
          <p className="view-subtitle">
            Platform governance, catalog management, flagged content moderation queue, and backend health.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            checkHealth();
            fetchSystemData();
            refreshCatalog();
          }}
          disabled={loadingHealth}
        >
          <RefreshCw size={16} className={loadingHealth ? 'spin' : ''} />
          <span>Refresh Data</span>
        </button>
      </div>

      {actionError && (
        <div className="auth-alert error mb-4">
          <AlertCircle size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="stats-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrap blue">
            <Music size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Active Catalog Tracks</span>
            <strong className="kpi-value">{songs.length}</strong>
            <span className="kpi-sub">{songsWithAudio} with MP3 audio</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap emerald">
            <Disc size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Published Albums</span>
            <strong className="kpi-value">{albums.length}</strong>
            <span className="kpi-sub">{uniqueCreators} active creators</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap purple">
            <Radio size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Session Streams</span>
            <strong className="kpi-value">{totalStreams.toLocaleString()}</strong>
            <span className="kpi-sub">API: {backendHealth}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap red">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Flagged Moderation</span>
            <strong className="kpi-value">{flags.length}</strong>
            <span className="kpi-sub">{flaggedSongsCount} tracks flagged</span>
          </div>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="admin-tabs-row">
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Moderation Queue ({flags.length})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'songs' ? 'active' : ''}`}
          onClick={() => setActiveTab('songs')}
        >
          All Content ({songs.length} tracks, {albums.length} albums)
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          FastAPI & Infrastructure Health
        </button>
      </div>

      {/* Moderation Queue Tab */}
      {activeTab === 'overview' && (
        <section className="admin-section">
          <div className="section-header-row">
            <div>
              <h3 className="section-title">Flagged Content Moderation Queue</h3>
              <p className="section-subtitle">
                Reports submitted by listeners. Dismiss reports or permanently deactivate violating tracks.
              </p>
            </div>
          </div>

          {flags.length === 0 ? (
            <div className="moderation-empty-box">
              <CheckCircle size={44} color="#10b981" />
              <h4>Moderation Queue is Clear</h4>
              <p>No songs or albums have active community flags.</p>
            </div>
          ) : (
            <div className="flags-list">
              {flags.map((flag) => {
                const flaggedSong = songs.find((s) => s.id === flag.songId);
                return (
                  <div key={flag.id} className="flag-item-card">
                    <div className="flag-item-header">
                      <div className="flag-type-badge">
                        <AlertTriangle size={15} /> Content Flag
                      </div>
                      <span className="flag-date">{flag.date}</span>
                    </div>

                    <div className="flag-item-content">
                      {flaggedSong ? (
                        <div className="flag-song-preview">
                          <img src={flaggedSong.coverUrl} alt={flaggedSong.name} />
                          <div>
                            <h4>{flaggedSong.name}</h4>
                            <p>{flaggedSong.artist} • {flaggedSong.albumName}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="flag-song-preview">
                          <p>Removed or unavailable content (ID: {flag.songId})</p>
                        </div>
                      )}

                      <div className="flag-reason-box">
                        <strong>Reason reported:</strong>
                        <p>{flag.reason}</p>
                        <span className="reported-by-tag">Reported by: @{flag.reportedBy}</span>
                      </div>
                    </div>

                    <div className="flag-actions-row">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleResolveFlag(flag.id, 'dismiss')}
                      >
                        <Check size={16} /> Dismiss Flag (Keep Content)
                      </button>

                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => {
                          if (confirm('Permanently remove this content from BeatStream?')) {
                            handleResolveFlag(flag.id, 'remove_content');
                          }
                        }}
                      >
                        <Trash2 size={16} /> Delete Violating Content
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Content Management Tab */}
      {activeTab === 'songs' && (
        <section className="admin-section">
          <div className="section-header-row">
            <div>
              <h3 className="section-title">All Catalog Tracks ({songs.length})</h3>
              <p className="section-subtitle">Deactivate or remove any track on the platform</p>
            </div>
          </div>

          <div className="songs-table-container mb-4">
            <table className="songs-table responsive-track-table admin-responsive-table">
              <thead>
                <tr>
                  <th className="col-id">ID</th>
                  <th className="col-title">Track Title</th>
                  <th className="col-artist">Artist</th>
                  <th className="col-album">Album</th>
                  <th className="col-audio">Audio</th>
                  <th className="col-flag">Flagged</th>
                  <th className="col-actions" style={{ width: '90px' }}>Remove</th>
                </tr>
              </thead>
              <tbody>
                {songs.map((song) => (
                  <tr key={song.id} className="song-table-row">
                    <td className="col-id">#{song.id}</td>
                    <td className="row-title-cell col-title">
                      <img src={song.coverUrl} alt={song.name} className="table-row-thumb" />
                      <div className="row-title-text-wrap">
                        <strong className="song-name-text">{song.name}</strong>
                        <span className="song-artist-text mobile-only-artist">{song.artist}</span>
                      </div>
                    </td>
                    <td className="col-artist">{song.artist}</td>
                    <td className="row-album-cell col-album">{song.albumName}</td>
                    <td className="col-audio">
                      {song.hasAudio ? (
                        <span className="status-ok-pill">MP3</span>
                      ) : (
                        <span className="meta-pill">None</span>
                      )}
                    </td>
                    <td className="col-flag">
                      {song.flagged ? (
                        <span className="status-flag-pill">Flagged</span>
                      ) : (
                        <span className="status-ok-pill">Clean</span>
                      )}
                    </td>
                    <td className="row-actions-cell col-actions">
                      <button
                        type="button"
                        className="row-action-icon text-red"
                        title="Delete track"
                        onClick={() => handleDeleteSong(song)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="section-header-row mt-4">
            <div>
              <h3 className="section-title">All Published Albums ({albums.length})</h3>
              <p className="section-subtitle">Manage or delete albums across all creators</p>
            </div>
          </div>

          <div className="songs-table-container">
            <table className="songs-table responsive-track-table admin-responsive-table">
              <thead>
                <tr>
                  <th className="col-id">ID</th>
                  <th className="col-title">Album Name</th>
                  <th className="col-artist">Artist</th>
                  <th className="col-date">Release Date</th>
                  <th className="col-creator">Creator ID</th>
                  <th className="col-actions" style={{ width: '90px' }}>Remove</th>
                </tr>
              </thead>
              <tbody>
                {albums.map((album) => (
                  <tr key={album.id} className="song-table-row">
                    <td className="col-id">#{album.id}</td>
                    <td className="row-title-cell col-title">
                      <img src={album.coverUrl} alt={album.name} className="table-row-thumb" />
                      <div className="row-title-text-wrap">
                        <strong className="song-name-text">{album.name}</strong>
                        <span className="song-artist-text mobile-only-artist">{album.artist}</span>
                      </div>
                    </td>
                    <td className="col-artist">{album.artist}</td>
                    <td className="col-date">{album.release_date || '—'}</td>
                    <td className="col-creator">#{album.creator_id}</td>
                    <td className="row-actions-cell col-actions">
                      <button
                        type="button"
                        className="row-action-icon text-red"
                        title="Delete album"
                        onClick={() => handleDeleteAlbum(album)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* System Health Tab */}
      {activeTab === 'system' && (
        <section className="admin-section">
          <div className="section-header-row">
            <div>
              <h3 className="section-title">API Server & Infrastructure Health</h3>
              <p className="section-subtitle">Real-time status of FastAPI endpoints</p>
            </div>
          </div>

          <div className="system-health-grid">
            <div className="health-card">
              <div className="health-card-header">
                <Server size={22} color="#38bdf8" />
                <h4>FastAPI Service</h4>
                <span className={`status-badge ${backendHealth}`}>{backendHealth.toUpperCase()}</span>
              </div>
              <ul className="health-specs">
                <li>Proxy Target: <code>http://127.0.0.1:8000</code></li>
                <li>Health Endpoint: <code>/health</code></li>
                <li>Status: <strong>{backendHealth === 'online' ? 'healthy' : 'offline'}</strong></li>
                <li>Root Message: <strong>{rootData?.message || 'Music Streaming API'}</strong></li>
              </ul>
            </div>

            <div className="health-card">
              <div className="health-card-header">
                <Shield size={22} color="#10b981" />
                <h4>JWT Security & RBAC</h4>
                <span className="status-badge online">ACTIVE</span>
              </div>
              <ul className="health-specs">
                <li>Scheme: <code>HTTPBearer</code></li>
                <li>Auth Routes: <code>/api/v1/auth/*</code></li>
                <li>Profile Routes: <code>/api/v1/users/profile</code>, <code>/api/v1/creators/profile</code></li>
                <li>Roles: <code>ADMIN, CREATOR, USER</code></li>
              </ul>
            </div>

            <div className="health-card">
              <div className="health-card-header">
                <Activity size={22} color="#a855f7" />
                <h4>Media & Catalog APIs</h4>
                <span className={`status-badge ${backendHealth}`}>
                  {backendHealth === 'online' ? 'CONNECTED' : 'UNREACHABLE'}
                </span>
              </div>
              <ul className="health-specs">
                <li>Albums: <code>/api/v1/albums</code></li>
                <li>Songs: <code>/api/v1/songs</code></li>
                <li>Audio Upload: <code>POST /api/v1/songs/{'{id}'}/audio</code></li>
                <li>Signed Playback: <code>GET /api/v1/songs/{'{id}'}/playback-url</code></li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
