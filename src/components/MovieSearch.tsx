import React, { useState } from 'react';
import { apiService } from '../services/apiService';
import type { Movie } from '../types/api';
import { VideoPlayer } from './VideoPlayer';

export const MovieSearch: React.FC = () => {
  const [query, setQuery] = useState('');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!query.trim()) {
      setMessage({ text: 'Введите название фильма для поиска', type: 'error' });
      return;
    }

    setIsLoading(true);
    setMessage(null);
    setMovies([]);

    try {
      const results = await apiService.searchMovies(query.trim());
      
      if (results.length > 0) {
        setMovies(results);
        setMessage({ text: `Найдено ${results.length} фильм(ов)`, type: 'success' });
      } else {
        setMessage({ text: 'Фильмы не найдены. Попробуйте другой запрос.', type: 'info' });
      }
    } catch (error) {
      console.error('Movie search error:', error);
      setMessage({ text: 'Произошла ошибка при поиске фильмов. Проверьте подключение к серверу.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    if (message && message.type === 'error' && e.target.value.trim()) {
      setMessage(null);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setMovies([]);
    setMessage(null);
  };

  const handleMovieClick = (movie: Movie) => {
    if (movie.embedUrl) {
      setSelectedMovie(movie);
      setIsVideoPlayerOpen(true);
    }
  };

  const handleCloseVideoPlayer = () => {
    setIsVideoPlayerOpen(false);
    setSelectedMovie(null);
  };

  return (
    <div className="form-container">
      <h2>Поиск фильмов</h2>
      
      <form onSubmit={handleSearch} className="movie-search-form">
        <div className="search-input-group">
          <input
            type="text"
            value={query}
            onChange={handleInputChange}
            placeholder="Введите название фильма..."
            className="movie-search-input"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            className="btn btn-primary search-btn"
            disabled={isLoading || !query.trim()}
          >
            {isLoading ? (
              <>
                <span className="btn-loader">⏳</span>
                Поиск...
              </>
            ) : (
              '🔍 Найти'
            )}
          </button>
          {query && (
            <button 
              type="button" 
              className="btn btn-secondary clear-btn"
              onClick={handleClearSearch}
              disabled={isLoading}
            >
              ✖ Очистить
            </button>
          )}
        </div>
      </form>

      {message && (
        <div className={`search-message ${message.type}`}>
          {message.text}
        </div>
      )}

      {movies.length > 0 && (
        <div className="movies-grid">
          {movies.map((movie, index) => (
            <div 
              key={index} 
              className="movie-card"
              onClick={() => handleMovieClick(movie)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleMovieClick(movie);
                }
              }}
            >
              <div className="movie-thumbnail">
                {movie.thumbnailUrl ? (
                  <img 
                    src={movie.thumbnailUrl} 
                    alt={movie.title}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      target.nextElementSibling?.classList.remove('hidden');
                    }}
                  />
                ) : null}
                <div className={`movie-placeholder ${movie.thumbnailUrl ? 'hidden' : ''}`}>
                  🎬
                </div>
              </div>
              
              <div className="movie-info">
                <h3 className="movie-title">{movie.title}</h3>
                {movie.description && (
                  <p className="movie-description">
                    {movie.description.length > 150 
                      ? `${movie.description.substring(0, 150)}...` 
                      : movie.description
                    }
                  </p>
                )}
                <div className="movie-actions">
                  {movie.embedUrl && (
                    <span className="watch-hint">▶ Нажмите для просмотра</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {movies.length === 0 && !isLoading && !message && (
        <div className="empty-state">
          <div className="empty-icon">🎥</div>
          <h3>Поиск фильмов</h3>
          <p>Введите название фильма в поле поиска выше, чтобы найти интересующий вас контент.</p>
        </div>
      )}

      {selectedMovie && (
        <VideoPlayer
          embedUrl={selectedMovie.embedUrl || ''}
          title={selectedMovie.title}
          isOpen={isVideoPlayerOpen}
          onClose={handleCloseVideoPlayer}
        />
      )}
    </div>
  );
};
