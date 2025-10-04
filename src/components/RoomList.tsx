import React, { useState, useEffect } from 'react';
import { roomService } from '../services/roomService';
import type { Room, RoomListResponse } from '../types/room';

interface RoomListProps {
  onJoinRoom: (room: Room) => void;
  onCreateRoom: () => void;
}

export const RoomList: React.FC<RoomListProps> = ({ onJoinRoom, onCreateRoom }) => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [joinPassword, setJoinPassword] = useState<{ [roomId: string]: string }>({});
  const [showPasswordInput, setShowPasswordInput] = useState<{ [roomId: string]: boolean }>({});

  const pageSize = 6;

  useEffect(() => {
    loadRooms();
  }, [currentPage]);

  const loadRooms = async () => {
    setIsLoading(true);
    setMessage(null);

    try {
      const response: RoomListResponse = await roomService.getRooms({
        page: currentPage,
        pageSize
      });

      // Safely handle response data with fallbacks
      const rooms = response.rooms || [];
      const totalPages = response.totalPages || 1;
      const totalCount = response.totalCount || 0;

      setRooms(rooms);
      setTotalPages(totalPages);
      setTotalCount(totalCount);

      if (rooms.length === 0 && currentPage === 1) {
        setMessage({ text: 'Пока нет доступных комнат. Создайте первую!', type: 'info' });
      }
    } catch (error) {
      console.error('Load rooms error:', error);
      setMessage({ text: 'Ошибка при загрузке комнат', type: 'error' });
      // Set safe defaults on error
      setRooms([]);
      setTotalPages(1);
      setTotalCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = async (room: Room) => {
    if (room.isPrivate && !showPasswordInput[room.id]) {
      setShowPasswordInput(prev => ({ ...prev, [room.id]: true }));
      return;
    }

    const password = room.isPrivate ? joinPassword[room.id] : undefined;
    
    if (room.isPrivate && !password) {
      setMessage({ text: 'Введите пароль для приватной комнаты', type: 'error' });
      return;
    }

    const result = await roomService.joinRoom({
      roomId: room.id,
      password
    });

    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
      onJoinRoom(room);
      // Clear password input
      setJoinPassword(prev => ({ ...prev, [room.id]: '' }));
      setShowPasswordInput(prev => ({ ...prev, [room.id]: false }));
    } else {
      setMessage({ text: result.message, type: 'error' });
    }
  };

  const handlePasswordChange = (roomId: string, password: string) => {
    setJoinPassword(prev => ({ ...prev, [roomId]: password }));
  };

  const handleCancelPasswordInput = (roomId: string) => {
    setShowPasswordInput(prev => ({ ...prev, [roomId]: false }));
    setJoinPassword(prev => ({ ...prev, [roomId]: '' }));
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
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

  return (
    <div className="form-container room-list-container">
      <div className="room-list-header">
        <h2>Доступные комнаты</h2>
        <button 
          className="btn btn-primary"
          onClick={onCreateRoom}
        >
          ➕ Создать комнату
        </button>
      </div>

      {message && (
        <div className={`search-message ${message.type}`}>
          {message.text}
        </div>
      )}

      {isLoading ? (
        <div className="loading-state">
          <div className="btn-loader">⏳</div>
          <p>Загрузка комнат...</p>
        </div>
      ) : (
        <>
          {rooms && rooms.length > 0 && (
            <div className="rooms-stats">
              <p>Найдено {totalCount} комнат(ы)</p>
            </div>
          )}

          <div className="rooms-grid">
            {rooms && rooms.map((room) => (
              <div key={room.id} className="room-card">
                <div className="room-header">
                  <h3 className="room-name">{room.name}</h3>
                  <div className="room-badges">
                    {room.isPrivate && (
                      <span className="room-badge private">🔒 Приватная</span>
                    )}
                    {room.currentVideo && (
                      <span className="room-badge has-video">🎬 Видео</span>
                    )}
                  </div>
                </div>

                <div className="room-info">
                  <div className="room-participants">
                    <span className="participants-count">
                      👥 {room.currentParticipants}/{room.maxParticipants}
                    </span>
                    <div className="participants-bar">
                      <div 
                        className="participants-fill"
                        style={{ 
                          width: `${(room.currentParticipants / room.maxParticipants) * 100}%` 
                        }}
                      />
                    </div>
                  </div>

                  <div className="room-meta">
                    <p className="room-creator">Создатель: {room.createdBy}</p>
                    <p className="room-created">Создана: {formatDate(room.createdAt)}</p>
                  </div>

                  {room.currentVideo && (
                    <div className="current-video">
                      <p className="video-title">🎬 {room.currentVideo.videoTitle}</p>
                    </div>
                  )}
                </div>

                <div className="room-actions">
                  {showPasswordInput[room.id] ? (
                    <div className="password-input-group">
                      <input
                        type="password"
                        placeholder="Введите пароль"
                        value={joinPassword[room.id] || ''}
                        onChange={(e) => handlePasswordChange(room.id, e.target.value)}
                        className="room-password-input"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleJoinRoom(room);
                          }
                        }}
                      />
                      <div className="password-actions">
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => handleJoinRoom(room)}
                          disabled={!joinPassword[room.id]}
                        >
                          Войти
                        </button>
                        <button 
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCancelPasswordInput(room.id)}
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button 
                      className="btn btn-primary room-join-btn"
                      onClick={() => handleJoinRoom(room)}
                      disabled={room.currentParticipants >= room.maxParticipants}
                    >
                      {room.currentParticipants >= room.maxParticipants 
                        ? '🚫 Комната заполнена' 
                        : room.isPrivate 
                          ? '🔒 Войти с паролем'
                          : '🚪 Войти в комнату'
                      }
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button 
                className="btn btn-secondary"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                ← Предыдущая
              </button>
              
              <div className="page-info">
                <span>Страница {currentPage} из {totalPages}</span>
              </div>
              
              <button 
                className="btn btn-secondary"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Следующая →
              </button>
            </div>
          )}

          {rooms && rooms.length === 0 && !isLoading && (
            <div className="empty-state">
              <div className="empty-icon">🏠</div>
              <h3>Нет доступных комнат</h3>
              <p>Пока никто не создал комнаты для совместного просмотра. Будьте первым!</p>
              <button 
                className="btn btn-primary"
                onClick={onCreateRoom}
              >
                ➕ Создать первую комнату
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
