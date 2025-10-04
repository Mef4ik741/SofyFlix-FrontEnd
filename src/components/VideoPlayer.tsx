import React from 'react';

interface VideoPlayerProps {
  embedUrl: string;
  title: string;
  isOpen: boolean;
  onClose: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ 
  embedUrl, 
  title, 
  isOpen, 
  onClose 
}) => {
  if (!isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div 
      className="video-player-overlay"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-player-title"
    >
      <div className="video-player-modal">
        <div className="video-player-header">
          <h3 id="video-player-title" className="video-player-title">
            {title}
          </h3>
          <button 
            className="video-player-close"
            onClick={onClose}
            aria-label="Закрыть видеоплеер"
          >
            ✕
          </button>
        </div>
        
        <div className="video-player-content">
          <iframe
            src={embedUrl}
            width="100%"
            height="100%"
            frameBorder="0"
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            title={`Видеоплеер: ${title}`}
            className="video-player-iframe"
          />
        </div>
        
        <div className="video-player-controls">
          <button 
            className="btn btn-secondary"
            onClick={onClose}
          >
            Закрыть
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => window.open(embedUrl, '_blank')}
          >
            Открыть в новой вкладке
          </button>
        </div>
      </div>
    </div>
  );
};
