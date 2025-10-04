import React, { useState, useEffect } from 'react';
import { RegisterForm } from './components/RegisterForm';
import { LoginForm } from './components/LoginForm';
import { ProfileForm } from './components/ProfileForm';
import { ImageUpload } from './components/ImageUpload';
import { EmailConfirmation } from './components/EmailConfirmation';
import { TokenInfo } from './components/TokenInfo';
import { MovieSearch } from './components/MovieSearch';
import { RoomList } from './components/RoomList';
import { CreateRoom } from './components/CreateRoom';
import { RoomViewer } from './components/RoomViewer';
import { apiService } from './services/apiService';
import type { UserProfile } from './types/api';
import type { Room } from './types/room';

type ActiveTab = 'login' | 'register' | 'profile' | 'upload' | 'search' | 'bulk-profiles' | 'email-confirm' | 'token-info' | 'movies' | 'rooms' | 'create-room' | 'room-viewer';

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('login');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [searchResults, setSearchResults] = useState<{
    byUsername?: UserProfile;
    byNumber?: string;
    bulkProfiles?: UserProfile[];
  }>({});
  const [searchInputs, setSearchInputs] = useState({
    username: '',
    number: '',
    userIds: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);

  useEffect(() => {
    // Проверяем авторизацию при загрузке
    const user = apiService.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      setActiveTab('profile');
    }
  }, []);

  const handleLogout = () => {
    apiService.logout();
    setCurrentUser(null);
    setActiveTab('login');
    setMessage({ text: 'Вы успешно вышли из системы', type: 'success' });
  };

  const handleSearchByUsername = async () => {
    if (!searchInputs.username.trim()) {
      setMessage({ text: 'Введите имя пользователя', type: 'error' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await apiService.getProfileByUsername(searchInputs.username);
      if (response.success && response.data) {
        setSearchResults(prev => ({ ...prev, byUsername: response.data }));
        setMessage({ text: 'Пользователь найден!', type: 'success' });
      } else {
        setMessage({ text: response.message || 'Пользователь не найден', type: 'error' });
        setSearchResults(prev => ({ ...prev, byUsername: undefined }));
      }
    } catch (error) {
      console.error('Search error:', error);
      setMessage({ text: 'Ошибка поиска', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchByNumber = async () => {
    if (!searchInputs.number.trim()) {
      setMessage({ text: 'Введите номер', type: 'error' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await apiService.getIdByNumber(searchInputs.number);
      if (response.success && response.data) {
        setSearchResults(prev => ({ ...prev, byNumber: response.data }));
        setMessage({ text: 'ID найден!', type: 'success' });
      } else {
        setMessage({ text: response.message || 'ID не найден', type: 'error' });
        setSearchResults(prev => ({ ...prev, byNumber: undefined }));
      }
    } catch (error) {
      console.error('Search error:', error);
      setMessage({ text: 'Ошибка поиска', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkProfileSearch = async () => {
    const userIds = searchInputs.userIds
      .split(',')
      .map(id => id.trim())
      .filter(id => id.length > 0);

    if (userIds.length === 0) {
      setMessage({ text: 'Введите ID пользователей через запятую', type: 'error' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await apiService.getProfilesByIds({ userIds });
      if (response.success && response.data) {
        setSearchResults(prev => ({ ...prev, bulkProfiles: response.data }));
        setMessage({ text: `Найдено ${response.data.length} профилей`, type: 'success' });
      } else {
        setMessage({ text: response.message || 'Профили не найдены', type: 'error' });
        setSearchResults(prev => ({ ...prev, bulkProfiles: [] }));
      }
    } catch (error) {
      console.error('Bulk search error:', error);
      setMessage({ text: 'Ошибка поиска', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  // Room handlers
  const handleJoinRoom = (room: Room) => {
    setCurrentRoomId(room.id);
    setActiveTab('room-viewer');
    setMessage({ text: `Присоединились к комнате "${room.name}"`, type: 'success' });
  };

  const handleCreateRoom = () => {
    setActiveTab('create-room');
  };

  const handleRoomCreated = (roomId: string) => {
    setCurrentRoomId(roomId);
    setActiveTab('room-viewer');
  };

  const handleLeaveRoom = () => {
    setCurrentRoomId(null);
    setActiveTab('rooms');
  };

  const handleCancelCreateRoom = () => {
    setActiveTab('rooms');
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'register':
        return <RegisterForm />;
      case 'login':
        return <LoginForm />;
      case 'profile':
        return <ProfileForm />;
      case 'upload':
        return <ImageUpload />;
      case 'email-confirm':
        return <EmailConfirmation />;
      case 'token-info':
        return <TokenInfo />;
      case 'movies':
        return <MovieSearch />;
      case 'rooms':
        return <RoomList onJoinRoom={handleJoinRoom} onCreateRoom={handleCreateRoom} />;
      case 'create-room':
        return <CreateRoom onRoomCreated={handleRoomCreated} onCancel={handleCancelCreateRoom} />;
      case 'room-viewer':
        return currentRoomId ? (
          <RoomViewer roomId={currentRoomId} onLeaveRoom={handleLeaveRoom} />
        ) : (
          <div className="form-container">
            <div className="empty-state">
              <div className="empty-icon">❌</div>
              <h3>Комната не выбрана</h3>
              <p>Выберите комнату из списка для просмотра.</p>
              <button className="btn btn-primary" onClick={() => setActiveTab('rooms')}>
                К списку комнат
              </button>
            </div>
          </div>
        );
      case 'search':
        return (
          <div className="form-container">
            <h2>Поиск пользователей</h2>
            
            <div className="search-section">
              <h3>Поиск по имени пользователя</h3>
              <div className="search-group">
                <input
                  type="text"
                  placeholder="Введите username"
                  value={searchInputs.username}
                  onChange={(e) => setSearchInputs(prev => ({ ...prev, username: e.target.value }))}
                />
                <button 
                  onClick={handleSearchByUsername}
                  disabled={isLoading}
                  className="btn btn-primary"
                >
                  Найти
                </button>
              </div>
              
              {searchResults.byUsername && (
                <div className="search-result">
                  <h4>Результат поиска:</h4>
                  <div className="profile-card">
                    <p><strong>ID:</strong> {searchResults.byUsername.id}</p>
                    <p><strong>Имя:</strong> {searchResults.byUsername.name} {searchResults.byUsername.surname}</p>
                    <p><strong>Email:</strong> {searchResults.byUsername.email}</p>
                    <p><strong>Username:</strong> {searchResults.byUsername.username}</p>
                    {searchResults.byUsername.profileImageUrl && (
                      <img 
                        src={searchResults.byUsername.profileImageUrl} 
                        alt="Profile" 
                        className="profile-image-small"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="search-section">
              <h3>Поиск ID по номеру</h3>
              <div className="search-group">
                <input
                  type="text"
                  placeholder="Введите номер"
                  value={searchInputs.number}
                  onChange={(e) => setSearchInputs(prev => ({ ...prev, number: e.target.value }))}
                />
                <button 
                  onClick={handleSearchByNumber}
                  disabled={isLoading}
                  className="btn btn-primary"
                >
                  Найти ID
                </button>
              </div>
              
              {searchResults.byNumber && (
                <div className="search-result">
                  <h4>Найденный ID:</h4>
                  <p className="found-id">{searchResults.byNumber}</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'bulk-profiles':
        return (
          <div className="form-container">
            <h2>Массовый поиск профилей</h2>
            
            <div className="search-section">
              <h3>Поиск профилей по списку ID</h3>
              <div className="search-group">
                <textarea
                  placeholder="Введите ID пользователей через запятую (например: id1, id2, id3)"
                  value={searchInputs.userIds}
                  onChange={(e) => setSearchInputs(prev => ({ ...prev, userIds: e.target.value }))}
                  rows={3}
                />
                <button 
                  onClick={handleBulkProfileSearch}
                  disabled={isLoading}
                  className="btn btn-primary"
                >
                  Найти профили
                </button>
              </div>
              
              {searchResults.bulkProfiles && searchResults.bulkProfiles.length > 0 && (
                <div className="search-result">
                  <h4>Найденные профили ({searchResults.bulkProfiles.length}):</h4>
                  <div className="profiles-grid">
                    {searchResults.bulkProfiles.map((profile) => (
                      <div key={profile.id} className="profile-card">
                        <p><strong>ID:</strong> {profile.id}</p>
                        <p><strong>Имя:</strong> {profile.name} {profile.surname}</p>
                        <p><strong>Email:</strong> {profile.email}</p>
                        <p><strong>Username:</strong> {profile.username}</p>
                        {profile.profileImageUrl && (
                          <img 
                            src={profile.profileImageUrl} 
                            alt="Profile" 
                            className="profile-image-small"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      default:
        return <LoginForm />;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>API Интерфейс</h1>
        
        {currentUser && (
          <div className="user-info">
            <span>Добро пожаловать, {currentUser.name}!</span>
            <button onClick={handleLogout} className="btn btn-secondary btn-sm">
              Выйти
            </button>
          </div>
        )}
      </header>

      <nav className="app-nav">
        {!currentUser ? (
          <>
            <button 
              className={`nav-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => setActiveTab('login')}
            >
              Вход
            </button>
            <button 
              className={`nav-btn ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => setActiveTab('register')}
            >
              Регистрация
            </button>
            <button 
              className={`nav-btn ${activeTab === 'movies' ? 'active' : ''}`}
              onClick={() => setActiveTab('movies')}
            >
              🎬 Фильмы
            </button>
          </>
        ) : (
          <>
            <button 
              className={`nav-btn ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              Профиль
            </button>
            <button 
              className={`nav-btn ${activeTab === 'upload' ? 'active' : ''}`}
              onClick={() => setActiveTab('upload')}
            >
              Загрузка фото
            </button>
            <button 
              className={`nav-btn ${activeTab === 'token-info' ? 'active' : ''}`}
              onClick={() => setActiveTab('token-info')}
            >
              JWT Токен
            </button>
            <button 
              className={`nav-btn ${activeTab === 'movies' ? 'active' : ''}`}
              onClick={() => setActiveTab('movies')}
            >
              🎬 Фильмы
            </button>
            <button 
              className={`nav-btn ${activeTab === 'rooms' ? 'active' : ''}`}
              onClick={() => setActiveTab('rooms')}
            >
              🏠 Комнаты
            </button>
            <button 
              className={`nav-btn ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveTab('search')}
            >
              Поиск
            </button>
            <button 
              className={`nav-btn ${activeTab === 'bulk-profiles' ? 'active' : ''}`}
              onClick={() => setActiveTab('bulk-profiles')}
            >
              Массовый поиск
            </button>
          </>
        )}
      </nav>

      <main className="app-main">
        {message && (
          <div className={`app-message ${message.type}`}>
            {message.text}
            <button 
              className="message-close"
              onClick={() => setMessage(null)}
            >
              ×
            </button>
          </div>
        )}

        {renderTabContent()}
      </main>

      <footer className="app-footer">
        <p>API Интерфейс для работы с Account и Auth эндпоинтами</p>
      </footer>
    </div>
  );
}

export default App;
