import React, { useState, useEffect } from 'react';
import { roomService } from '../services/roomService';
import { apiService } from '../services/apiService';
import type { Room, UpdateVideoRequest } from '../types/room';
import type { Movie } from '../types/api';
import { VideoPlayer } from './VideoPlayer';

interface RoomViewerProps {
  roomId: string;
  onLeaveRoom: () => void;
}

export const RoomViewer: React.FC<RoomViewerProps> = ({ roomId, onLeaveRoom }) => {
  const [room, setRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);
  const [showVideoForm, setShowVideoForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  useEffect(() => {
    loadRoom();
    // Set up polling to refresh room data every 10 seconds
    const interval = setInterval(loadRoom, 10000);
    return () => clearInterval(interval);
  }, [roomId]);

  const loadRoom = async () => {
    try {
      const result = await roomService.getRoom(roomId);
      console.log('Room data received:', result);
      if (result.success && result.data) {
        // Adapt API response to expected Room structure
        const roomData = result.data;
        
        // Convert separate video fields to currentVideo object
        if (roomData.currentVideoId && roomData.currentVideoTitle && roomData.currentVideoUrl) {
          roomData.currentVideo = {
            videoId: roomData.currentVideoId,
            videoTitle: roomData.currentVideoTitle,
            videoUrl: roomData.currentVideoUrl
          };
        }
        
        console.log('Adapted currentVideo:', roomData.currentVideo);
        setRoom(roomData);
      } else {
        setMessage({ text: result.message, type: 'error' });
      }
    } catch (error) {
      console.error('Load room error:', error);
      setMessage({ text: 'Ошибка при загрузке комнаты', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!room) return;

    const result = await roomService.leaveRoom(room.id);
    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
      setTimeout(() => {
        onLeaveRoom();
      }, 1000);
    } else {
      setMessage({ text: result.message, type: 'error' });
    }
  };

  const handleSearchMovies = async () => {
    if (!searchQuery.trim()) {
      setMessage({ text: 'Введите название фильма для поиска', type: 'error' });
      return;
    }

    setIsSearching(true);
    setMessage(null);

    try {
      const movies = await apiService.searchMovies(searchQuery);
      setSearchResults(movies);
      if (movies.length === 0) {
        setMessage({ text: 'Фильмы не найдены. Попробуйте другой запрос.', type: 'info' });
      }
    } catch (error) {
      console.error('Search movies error:', error);
      setMessage({ text: 'Произошла ошибка при поиске фильмов', type: 'error' });
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectMovie = (movie: Movie) => {
    setSelectedMovie(movie);
  };

  const handleSetVideo = async () => {
    if (!room || !selectedMovie) return;

    const videoData: UpdateVideoRequest = {
      videoId: `movie_${Date.now()}`,
      videoTitle: selectedMovie.title,
      videoUrl: selectedMovie.embedUrl
    };

    const result = await roomService.updateRoomVideo(room.id, videoData);
    console.log('Update video result:', result);
    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
      setShowVideoForm(false);
      setSearchQuery('');
      setSearchResults([]);
      setSelectedMovie(null);
      // Add a small delay before reloading to ensure API has updated
      setTimeout(() => {
        loadRoom(); // Refresh room data
      }, 500);
    } else {
      setMessage({ text: result.message, type: 'error' });
    }
  };

  const handleCancelVideoForm = () => {
    setShowVideoForm(false);
    setSearchQuery('');
    setSearchResults([]);
    setSelectedMovie(null);
    setMessage(null);
  };

  const handleWatchVideo = () => {
    if (room?.currentVideo) {
      setIsVideoPlayerOpen(true);
    }
  };

  const handleCloseVideoPlayer = () => {
    setIsVideoPlayerOpen(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="form-container">
        <div className="loading-state">
          <div className="btn-loader">⏳</div>
          <p>Загрузка комнаты...</p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="form-container">
        <div className="empty-state">
          <div className="empty-icon">❌</div>
          <h3>Комната не найдена</h3>
          <p>Возможно, комната была удалена или у вас нет доступа к ней.</p>
          <button className="btn btn-primary" onClick={onLeaveRoom}>
            Вернуться к списку комнат
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="form-container room-viewer-container">
      <div className="room-viewer-header">
        <div className="room-title-section">
          <h2>{room.name}</h2>
          <div className="room-badges">
            {room.isPrivate && (
              <span className="room-badge private">🔒 Приватная</span>
            )}
          </div>
        </div>
        <button 
          className="btn btn-secondary"
          onClick={handleLeaveRoom}
        >
          🚪 Покинуть комнату
        </button>
      </div>

      {message && (
        <div className={`search-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="room-info-panel">
        <div className="room-stats">
          <div className="stat-item">
            <span className="stat-label">Участники:</span>
            <span className="stat-value">👥 {room.currentParticipants}/{room.maxParticipants}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Создатель:</span>
            <span className="stat-value">{room.createdBy}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Создана:</span>
            <span className="stat-value">{formatDate(room.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="video-section">
        <div className="video-section-header">
          <h3>🎬 Видео в комнате</h3>
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => setShowVideoForm(!showVideoForm)}
          >
            {showVideoForm ? 'Отмена' : '➕ Добавить видео'}
          </button>
        </div>

        {showVideoForm && (
          <div className="video-search-form">
            <div className="form-group">
              <label htmlFor="movieSearch">Поиск фильма *</label>
              <div className="search-input-group">
                <input
                  type="text"
                  id="movieSearch"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Введите название фильма..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSearchMovies()}
                />
                <button 
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleSearchMovies}
                  disabled={isSearching || !searchQuery.trim()}
                >
                  {isSearching ? '⏳' : '🔍 Найти'}
                </button>
              </div>
            </div>

            {searchResults.length > 0 && (
              <div className="movie-results">
                <h4>Результаты поиска:</h4>
                <div className="movies-grid">
                  {searchResults.map((movie, index) => (
                    <div 
                      key={index} 
                      className={`movie-card ${selectedMovie?.title === movie.title ? 'selected' : ''}`}
                      onClick={() => handleSelectMovie(movie)}
                    >
                      <div className="movie-info">
                        <h5 className="movie-title">{movie.title}</h5>
                        <p className="movie-description">{movie.description}</p>
                      </div>
                      {selectedMovie?.title === movie.title && (
                        <div className="selected-indicator">✓ Выбрано</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="form-actions">
              <button 
                type="button"
                className="btn btn-secondary"
                onClick={handleCancelVideoForm}
              >
                Отмена
              </button>
              {selectedMovie && (
                <button 
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSetVideo}
                >
                  🎬 Установить видео
                </button>
              )}
            </div>
          </div>
        )}

        {room.currentVideo ? (
          <div className="current-video-card">
            <div className="video-info">
              <h4 className="video-title">{room.currentVideo.videoTitle}</h4>
              <div className="embedded-video-container">
                <iframe
                  src={room.currentVideo.videoUrl}
                  width="100%"
                  height="400"
                  frameBorder="0"
                  allowFullScreen
                  title={room.currentVideo.videoTitle}
                  className="embedded-video-player"
                />
              </div>
              <div className="video-controls">
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={handleWatchVideo}
                >
                  🔍 Открыть в модальном окне
                </button>
                <button 
                  className="btn btn-secondary btn-sm"
                  onClick={() => room.currentVideo && window.open(room.currentVideo.videoUrl, '_blank')}
                >
                  🔗 Открыть в новой вкладке
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="no-video-state">
            <div className="empty-icon">📺</div>
            <h4>Нет активного видео</h4>
            <p>Добавьте видео, чтобы начать совместный просмотр</p>
          </div>
        )}
      </div>

      <div className="room-participants-section">
        <h3>👥 Участники комнаты</h3>
        <div className="participants-bar">
          <div 
            className="participants-fill"
            style={{ 
              width: `${(room.currentParticipants / room.maxParticipants) * 100}%` 
            }}
          />
        </div>
        <p className="participants-text">
          {room.currentParticipants} из {room.maxParticipants} участников
        </p>
      </div>

      {room.currentVideo && (
        <VideoPlayer
          embedUrl={room.currentVideo.videoUrl}
          title={room.currentVideo.videoTitle}
          isOpen={isVideoPlayerOpen}
          onClose={handleCloseVideoPlayer}
        />
      )}
    </div>
  );
};
