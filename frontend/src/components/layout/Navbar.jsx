import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  Activity,
  LogIn,
  UserPlus,
  LogOut,
  User,
  Shield,
  Palette,
  CheckCircle2,
  AlertCircle,
  Menu,
  Music2,
  X,
} from 'lucide-react';

export const Navbar = ({
  currentView,
  setCurrentView,
  searchQuery,
  setSearchQuery,
  onToggleMobileMenu,
}) => {
  const { user, isAuthenticated, role, logout, openAuthModal, backendHealth, checkHealth } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [healthTooltip, setHealthTooltip] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const healthRef = useRef(null);
  const userMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (healthRef.current && !healthRef.current.contains(e.target)) {
        setHealthTooltip(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  const getRoleBadge = (userRole) => {
    switch (userRole) {
      case 'ADMIN':
        return { label: 'Admin', className: 'badge-admin', icon: <Shield size={12} /> };
      case 'CREATOR':
        return { label: 'Creator', className: 'badge-creator', icon: <Palette size={12} /> };
      default:
        return { label: 'Listener', className: 'badge-user', icon: <User size={12} /> };
    }
  };

  const badge = getRoleBadge(role);
  const showAvatarImg = user?.avatar_url && !avatarFailed;
  const isSearchVisibleMobile = mobileSearchOpen || searchQuery.trim().length > 0;

  return (
    <header className={`app-navbar ${isSearchVisibleMobile ? 'mobile-search-active' : ''}`}>
      <div className="navbar-top-row">
        {/* Left: Hamburger & Mobile Brand */}
        <div className="navbar-left-cluster">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onToggleMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={21} />
          </button>

          <button
            type="button"
            className="navbar-mobile-brand"
            onClick={() => setCurrentView('home')}
            aria-label="Go to BeatStream Home"
          >
            <span className="mobile-brand-icon">
              <Music2 size={17} color="#ffffff" />
            </span>
            <span className="mobile-brand-title">BeatStream</span>
          </button>
        </div>

        {/* Desktop & Tablet Search Bar (plus expandable row on mobile) */}
        <div className={`navbar-search ${isSearchVisibleMobile ? 'mobile-open' : ''}`}>
          <Search size={18} className="search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search songs, artists, albums, or lyrics..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (currentView !== 'search' && e.target.value.trim().length > 0) {
                setCurrentView('search');
              }
            }}
            onFocus={() => {
              if (currentView !== 'search' && searchQuery.trim().length > 0) {
                setCurrentView('search');
              }
            }}
          />
          {searchQuery ? (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          ) : mobileSearchOpen ? (
            <button
              type="button"
              className="clear-search-btn mobile-close-search"
              onClick={() => setMobileSearchOpen(false)}
              aria-label="Close search"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>

        {/* Right controls: Mobile search toggle, Backend health, auth buttons */}
        <div className="navbar-actions">
          <button
            type="button"
            className={`mobile-search-toggle ${isSearchVisibleMobile ? 'active' : ''}`}
            onClick={() => {
              setMobileSearchOpen((v) => {
                const next = !v;
                if (next) {
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }
                return next;
              });
            }}
            aria-label="Toggle search"
          >
            <Search size={18} />
          </button>

          {/* Backend health status badge */}
          <div
            ref={healthRef}
            className="backend-health-pill"
            onClick={() => {
              checkHealth();
              setHealthTooltip((v) => !v);
            }}
            title="Click to check FastAPI status"
          >
            <span className={`status-dot ${backendHealth}`}></span>
            <span className="status-text">
              {backendHealth === 'online' ? 'FastAPI Online' : backendHealth === 'checking' ? 'Connecting...' : 'API Offline'}
            </span>
            <Activity size={14} className="activity-icon" />

            {healthTooltip && (
              <div className="health-popover" onClick={(e) => e.stopPropagation()}>
                <div className="popover-row">
                  {backendHealth === 'online' ? (
                    <CheckCircle2 size={16} color="#10b981" />
                  ) : (
                    <AlertCircle size={16} color="#ef4444" />
                  )}
                  <strong>FastAPI Service: {backendHealth.toUpperCase()}</strong>
                </div>
                <p>
                  Routes: <code>/api/v1/auth</code>, <code>/users</code>, <code>/creators</code>,{' '}
                  <code>/albums</code>, <code>/songs</code>
                </p>
                <button
                  type="button"
                  className="recheck-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    checkHealth();
                  }}
                >
                  Re-check Health
                </button>
              </div>
            )}
          </div>

          {/* User Auth state */}
          {isAuthenticated && user ? (
            <div ref={userMenuRef} className="user-profile-menu-container">
              <button
                type="button"
                className="user-profile-btn"
                onClick={() => setShowUserMenu((v) => !v)}
              >
                <div className="user-avatar-circle">
                  {showAvatarImg ? (
                    <img
                      src={user.avatar_url}
                      alt={user.username}
                      className="user-avatar-img"
                      onError={() => setAvatarFailed(true)}
                    />
                  ) : (
                    user.username.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="user-meta-text">
                  <span className="user-name">{user.full_name || user.username}</span>
                  <span className={`role-pill-badge ${badge.className}`}>
                    {badge.icon} {badge.label}
                  </span>
                </div>
              </button>

              {showUserMenu && (
                <div className="user-dropdown-menu" onClick={() => setShowUserMenu(false)}>
                  <div className="dropdown-user-header">
                    <p className="email-display">{user.email}</p>
                    <span className={`role-pill-badge ${badge.className}`}>
                      {badge.icon} {user.role} Account
                    </span>
                  </div>
                  <hr className="menu-divider" />
                  <button
                    type="button"
                    className="menu-item-btn"
                    onClick={() => setCurrentView('profile')}
                  >
                    <User size={16} /> My Profile & Info
                  </button>
                  {role === 'CREATOR' && (
                    <button
                      type="button"
                      className="menu-item-btn"
                      onClick={() => setCurrentView('creator')}
                    >
                      <Palette size={16} /> Creator Studio
                    </button>
                  )}
                  {role === 'ADMIN' && (
                    <button
                      type="button"
                      className="menu-item-btn"
                      onClick={() => setCurrentView('admin')}
                    >
                      <Shield size={16} /> Admin Dashboard
                    </button>
                  )}
                  <hr className="menu-divider" />
                  <button
                    type="button"
                    className="menu-item-btn logout-btn"
                    onClick={logout}
                  >
                    <LogOut size={16} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-buttons-group">
              <button
                type="button"
                className="btn-signin"
                onClick={() => openAuthModal('login')}
              >
                <LogIn size={16} />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                className="btn-signup"
                onClick={() => openAuthModal('register')}
              >
                <UserPlus size={16} />
                <span>Register</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
