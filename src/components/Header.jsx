import React from 'react';
import { Music, Pause, Share2, Sparkles, Users } from 'lucide-react';

export function Header({
  currentScreen,
  onNavigate,
  hasBoard,
  musicPlaying,
  onToggleMusic,
  onOpenShare,
}) {
  return (
    <header className="top-header">
      <div className="top-header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('home')}
          aria-label="Go to Manifest 2027 home"
        >
          <img src="/favicon.svg" alt="Manifest 2027 icon" />
          <span className="brand-name">Manifest 2027</span>
        </button>

        <nav className="nav-pills" aria-label="Primary navigation">
          <button
            type="button"
            className={`btn-ghost ${currentScreen === 'my-board' ? 'active' : ''}`}
            onClick={() => onNavigate(hasBoard ? 'my-board' : 'name')}
          >
            {hasBoard ? 'My Board' : 'Start'}
          </button>
          <button
            type="button"
            className={`btn-ghost ${currentScreen === 'friends' ? 'active' : ''}`}
            onClick={() => onNavigate('friends')}
          >
            <Users size={15} />
            <span>Friends</span>
          </button>
          <button
            type="button"
            className={`btn-ghost ${currentScreen === 'deadline' ? 'active' : ''}`}
            onClick={() => onNavigate('deadline')}
          >
            <Sparkles size={15} />
            <span>Our 2027</span>
          </button>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className={`btn-ghost ${musicPlaying ? 'active' : ''}`}
            onClick={onToggleMusic}
            aria-label={musicPlaying ? 'Pause soft lo-fi music' : 'Play soft lo-fi music'}
            title={musicPlaying ? 'Pause music' : 'Play soft lo-fi'}
          >
            {musicPlaying ? <Pause size={15} /> : <Music size={15} />}
            <span className="hide-xs">{musicPlaying ? 'Pause' : 'Lo-Fi'}</span>
          </button>

          <button
            type="button"
            className="btn-ghost"
            onClick={onOpenShare}
            aria-label="Share Manifest 2027"
          >
            <Share2 size={15} />
            <span>Share</span>
          </button>
        </div>
      </div>
    </header>
  );
}
