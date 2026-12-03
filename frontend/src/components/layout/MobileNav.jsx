import { useAuth } from '../../context/AuthContext';
import {
  Home,
  Compass,
  Library,
  Heart,
  Palette,
  Shield,
  User,
  LogIn,
} from 'lucide-react';

export const MobileNav = ({ currentView, setCurrentView }) => {
  const { role, isAuthenticated, openAuthModal } = useAuth();

  const handleAccountOrRoleTab = () => {
    if (role === 'CREATOR') {
      setCurrentView('creator');
    } else if (role === 'ADMIN') {
      setCurrentView('admin');
    } else if (isAuthenticated) {
      setCurrentView('profile');
    } else {
      openAuthModal('login');
    }
  };

  const fifthTab = (() => {
    if (role === 'CREATOR') {
      return {
        label: 'Studio',
        active: currentView === 'creator',
        icon: <Palette size={20} />,
        className: 'creator-tab',
      };
    }
    if (role === 'ADMIN') {
      return {
        label: 'Admin',
        active: currentView === 'admin',
        icon: <Shield size={20} />,
        className: 'admin-tab',
      };
    }
    if (isAuthenticated) {
      return {
        label: 'Profile',
        active: currentView === 'profile',
        icon: <User size={20} />,
        className: '',
      };
    }
    return {
      label: 'Sign In',
      active: false,
      icon: <LogIn size={20} />,
      className: '',
    };
  })();

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <button
        type="button"
        className={`mobile-nav-item ${currentView === 'home' ? 'active' : ''}`}
        onClick={() => setCurrentView('home')}
      >
        <Home size={20} />
        <span>Home</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${currentView === 'search' ? 'active' : ''}`}
        onClick={() => setCurrentView('search')}
      >
        <Compass size={20} />
        <span>Explore</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${currentView === 'playlists' ? 'active' : ''}`}
        onClick={() => setCurrentView('playlists')}
      >
        <Library size={20} />
        <span>Library</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${currentView === 'favorites' ? 'active' : ''}`}
        onClick={() => setCurrentView('favorites')}
      >
        <Heart size={20} />
        <span>Liked</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${fifthTab.className} ${fifthTab.active ? 'active' : ''}`}
        onClick={handleAccountOrRoleTab}
      >
        {fifthTab.icon}
        <span>{fifthTab.label}</span>
      </button>
    </nav>
  );
};
