import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useMusicData } from '../context/MusicDataContext';
import {
  User,
  Mail,
  Shield,
  Palette,
  CheckCircle,
  LogOut,
  Sparkles,
  ListMusic,
  Star,
  RefreshCw,
  Save,
  Globe,
  AlertCircle,
} from 'lucide-react';

export const ProfileView = () => {
  const {
    user,
    role,
    isCreator,
    creatorProfile,
    creatorProfileLoading,
    logout,
    refreshProfile,
    updateUserProfile,
    saveCreatorProfile,
    openAuthModal,
  } = useAuth();
  const { playlists, favorites } = useMusicData();

  const [refreshing, setRefreshing] = useState(false);

  // User profile form state
  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [savingUser, setSavingUser] = useState(false);
  const [userMsg, setUserMsg] = useState(null);
  const [userError, setUserError] = useState(null);

  // Creator profile form state
  const [artistName, setArtistName] = useState('');
  const [bio, setBio] = useState('');
  const [website, setWebsite] = useState('');
  const [savingCreator, setSavingCreator] = useState(false);
  const [creatorMsg, setCreatorMsg] = useState(null);
  const [creatorError, setCreatorError] = useState(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setAvatarUrl(user.avatar_url || '');
      setAvatarLoadError(false);
    }
  }, [user]);

  useEffect(() => {
    if (creatorProfile) {
      setArtistName(creatorProfile.artist_name || '');
      setBio(creatorProfile.bio || '');
      setWebsite(creatorProfile.website || '');
    } else {
      setArtistName('');
      setBio('');
      setWebsite('');
    }
  }, [creatorProfile]);

  if (!user) {
    return (
      <div className="view-container profile-view">
        <div className="empty-results-box">
          <User size={48} color="#6b7280" />
          <h2>You are not signed in</h2>
          <p>Sign in to view your profile and manage account details.</p>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() => openAuthModal('login')}
          >
            Sign In Now
          </button>
        </div>
      </div>
    );
  }

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  };

  const handleSaveUserProfile = async (e) => {
    e.preventDefault();
    setUserMsg(null);
    setUserError(null);

    const trimmedName = fullName.trim();
    if (trimmedName && (trimmedName.length < 2 || trimmedName.length > 100)) {
      setUserError('Full name must be between 2 and 100 characters.');
      return;
    }

    const trimmedAvatar = avatarUrl.trim();
    if (trimmedAvatar.length > 500) {
      setUserError('Avatar URL must be 500 characters or fewer.');
      return;
    }

    setSavingUser(true);
    try {
      await updateUserProfile({
        full_name: trimmedName || null,
        avatar_url: trimmedAvatar || null,
      });
      setAvatarLoadError(false);
      setUserMsg('Profile updated successfully.');
    } catch (err) {
      setUserError(err.message || 'Failed to update profile.');
    } finally {
      setSavingUser(false);
    }
  };

  const handleSaveCreatorProfile = async (e) => {
    e.preventDefault();
    setCreatorMsg(null);
    setCreatorError(null);

    const trimmedArtist = artistName.trim();
    if (trimmedArtist.length < 2 || trimmedArtist.length > 100) {
      setCreatorError('Artist name must be between 2 and 100 characters.');
      return;
    }

    const trimmedWebsite = website.trim();
    if (trimmedWebsite.length > 255) {
      setCreatorError('Website URL must be 255 characters or fewer.');
      return;
    }

    setSavingCreator(true);
    try {
      await saveCreatorProfile({
        artist_name: trimmedArtist,
        bio: bio.trim() || null,
        website: trimmedWebsite || null,
      });
      setCreatorMsg(creatorProfile ? 'Creator profile updated.' : 'Creator profile created.');
    } catch (err) {
      setCreatorError(err.message || 'Failed to save creator profile.');
    } finally {
      setSavingCreator(false);
    }
  };

  const rolePill = () => {
    switch (user.role) {
      case 'ADMIN':
        return {
          title: 'System Administrator',
          color: '#10b981',
          icon: <Shield size={16} />,
          desc: 'Full administrative access, moderation tools, content removal, and system health.',
        };
      case 'CREATOR':
        return {
          title: 'Music Creator',
          color: '#a855f7',
          icon: <Palette size={16} />,
          desc: 'Access to Creator Studio, artist profile, album & song publishing, and MP3 uploads.',
        };
      default:
        return {
          title: 'Standard Listener',
          color: '#38bdf8',
          icon: <User size={16} />,
          desc: 'Stream music, create playlists, rate tracks, and read multi-language lyrics.',
        };
    }
  };

  const pillInfo = rolePill();
  const displayAvatar = user.avatar_url && !avatarLoadError;

  return (
    <div className="view-container profile-view">
      <div className="profile-hero-card">
        <div className="profile-avatar-big">
          {displayAvatar ? (
            <img
              src={user.avatar_url}
              alt={user.username}
              className="profile-avatar-img"
              onError={() => setAvatarLoadError(true)}
            />
          ) : (
            user.username.slice(0, 2).toUpperCase()
          )}
        </div>

        <div className="profile-hero-meta">
          <div className="profile-role-badge" style={{ borderColor: pillInfo.color, color: pillInfo.color }}>
            {pillInfo.icon}
            <span>{pillInfo.title}</span>
          </div>
          <h1 className="profile-username">{user.full_name || user.username}</h1>
          {user.full_name && <p className="profile-handle">@{user.username}</p>}
          <p className="profile-email">
            <Mail size={15} /> {user.email}
          </p>
          <div className="profile-status-tag">
            <CheckCircle size={14} color="#10b981" />
            <span>Account Active (ID: #{user.id})</span>
          </div>
        </div>

        <div className="profile-hero-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Fetch latest from /api/v1/auth/me and /api/v1/users/profile"
          >
            <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
            <span>Sync Profile</span>
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={logout}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* User metrics / stats */}
      <div className="stats-kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrap blue">
            <ListMusic size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Playlists Created</span>
            <strong className="kpi-value">{playlists.length}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap red">
            <Sparkles size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Favorite Tracks</span>
            <strong className="kpi-value">{favorites.length}</strong>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap amber">
            <Star size={24} />
          </div>
          <div className="kpi-meta">
            <span className="kpi-label">Account Role</span>
            <strong className="kpi-value">{user.role}</strong>
          </div>
        </div>
      </div>

      {/* Profile Forms Grid */}
      <div className="profile-forms-grid">
        {/* User Profile Form (/api/v1/users/profile) */}
        <section className="profile-details-section">
          <h3>Personal Profile</h3>
          <p className="section-subtitle">Update your display name and avatar via <code>/api/v1/users/profile</code></p>

          {userError && (
            <div className="auth-alert error mt-4">
              <AlertCircle size={16} />
              <span>{userError}</span>
            </div>
          )}
          {userMsg && (
            <div className="auth-alert success mt-4">
              <CheckCircle size={16} />
              <span>{userMsg}</span>
            </div>
          )}

          <form onSubmit={handleSaveUserProfile} className="modal-form mt-4">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                maxLength={100}
                placeholder="Enter your full name (2-100 chars)"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Avatar Image URL</label>
              <input
                type="url"
                maxLength={500}
                placeholder="https://example.com/avatar.jpg"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
            </div>

            <div className="form-actions-end">
              <button type="submit" className="btn-primary" disabled={savingUser}>
                <Save size={16} />
                <span>{savingUser ? 'Saving...' : 'Save Personal Profile'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Creator Profile Form (/api/v1/creators/profile) */}
        {isCreator && (
          <section className="profile-details-section">
            <div className="flex-title-row">
              <h3>Creator Artist Profile</h3>
              <span className="creator-role-tag">
                {creatorProfile ? 'ACTIVE' : 'NOT SET UP'}
              </span>
            </div>
            <p className="section-subtitle">
              Manage your artist identity via <code>/api/v1/creators/profile</code>
            </p>

            {creatorError && (
              <div className="auth-alert error mt-4">
                <AlertCircle size={16} />
                <span>{creatorError}</span>
              </div>
            )}
            {creatorMsg && (
              <div className="auth-alert success mt-4">
                <CheckCircle size={16} />
                <span>{creatorMsg}</span>
              </div>
            )}

            {creatorProfileLoading ? (
              <p className="section-subtitle mt-4">Loading creator profile...</p>
            ) : (
              <form onSubmit={handleSaveCreatorProfile} className="modal-form mt-4">
                <div className="form-group">
                  <label>Artist Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="Your stage or artist name"
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Bio</label>
                  <textarea
                    rows={3}
                    placeholder="Tell listeners about your music and sound..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Website</label>
                  <div className="input-with-icon">
                    <Globe size={16} />
                    <input
                      type="url"
                      maxLength={255}
                      placeholder="https://yourartistpage.com"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-actions-end">
                  <button type="submit" className="btn-primary" disabled={savingCreator}>
                    <Save size={16} />
                    <span>
                      {savingCreator
                        ? 'Saving...'
                        : creatorProfile
                        ? 'Update Creator Profile'
                        : 'Create Creator Profile'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </section>
        )}
      </div>

      {/* Permissions Breakdown */}
      <div className="profile-details-section mt-4">
        <h3>Role Privileges & Permissions</h3>
        <p className="section-subtitle">{pillInfo.desc}</p>

        <div className="permissions-grid">
          <div className="perm-item">
            <CheckCircle size={18} color="#10b981" />
            <div>
              <strong>High-Fidelity Audio Streaming</strong>
              <p>Stream uploaded MP3 tracks using signed playback URLs, lyrics, and playlists.</p>
            </div>
          </div>

          <div className="perm-item">
            <CheckCircle size={18} color="#10b981" />
            <div>
              <strong>Ratings & Feedback</strong>
              <p>Rate tracks 1-5 stars and submit reports for inappropriate content.</p>
            </div>
          </div>

          <div className={`perm-item ${role === 'CREATOR' ? '' : 'disabled'}`}>
            <CheckCircle size={18} color={role === 'CREATOR' ? '#10b981' : '#6b7280'} />
            <div>
              <strong>Creator Studio Publishing</strong>
              <p>Create artist profile, publish albums & songs, upload MP3 audio, and edit lyrics.</p>
            </div>
          </div>

          <div className={`perm-item ${role === 'ADMIN' ? '' : 'disabled'}`}>
            <CheckCircle size={18} color={role === 'ADMIN' ? '#10b981' : '#6b7280'} />
            <div>
              <strong>Administrator Governance</strong>
              <p>Content moderation queue, delete any violating songs/albums, and monitor backend health.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
