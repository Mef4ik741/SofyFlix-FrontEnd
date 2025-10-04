import React, { useState, useEffect } from 'react';
import { apiService } from '../services/apiService';
import { getTokenInfo, formatTokenExpiration, getUserRolesFromToken } from '../utils/jwtUtils';

export const TokenInfo: React.FC = () => {
  const [tokenInfo, setTokenInfo] = useState<any>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  useEffect(() => {
    updateTokenInfo();
    
    // Обновляем информацию каждую секунду
    const interval = setInterval(() => {
      updateTokenInfo();
      setTimeRemaining(apiService.getTokenTimeRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const updateTokenInfo = () => {
    const token = apiService.getToken();
    if (token) {
      const info = getTokenInfo(token);
      setTokenInfo(info);
      setTimeRemaining(apiService.getTokenTimeRemaining());
    } else {
      setTokenInfo(null);
      setTimeRemaining(0);
    }
  };

  const formatTimeRemaining = (ms: number): string => {
    if (ms <= 0) return 'Истек';
    
    const minutes = Math.floor(ms / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    
    if (minutes > 0) {
      return `${minutes}м ${seconds}с`;
    }
    return `${seconds}с`;
  };

  const getTimeRemainingColor = (ms: number): string => {
    if (ms <= 0) return '#f56565'; // Красный - истек
    if (ms < 5 * 60 * 1000) return '#ed8936'; // Оранжевый - менее 5 минут
    if (ms < 10 * 60 * 1000) return '#ecc94b'; // Желтый - менее 10 минут
    return '#48bb78'; // Зеленый - более 10 минут
  };

  if (!tokenInfo) {
    return (
      <div className="token-info-container">
        <h3>Информация о токене</h3>
        <p className="no-token">Пользователь не авторизован</p>
      </div>
    );
  }

  return (
    <div className="token-info-container">
      <h3>Информация о JWT токене</h3>
      
      <div className="token-status">
        <div className="status-item">
          <label>Статус:</label>
          <span className={`status ${tokenInfo.isExpired ? 'expired' : 'valid'}`}>
            {tokenInfo.isExpired ? 'Истек' : 'Действителен'}
          </span>
        </div>

        <div className="status-item">
          <label>Осталось времени:</label>
          <span 
            className="time-remaining"
            style={{ color: getTimeRemainingColor(timeRemaining) }}
          >
            {formatTimeRemaining(timeRemaining)}
          </span>
        </div>

        <div className="status-item">
          <label>Истекает:</label>
          <span>{tokenInfo.expirationTime}</span>
        </div>
      </div>

      <div className="user-info-section">
        <h4>Информация о пользователе</h4>
        <div className="user-details">
          <div className="detail-item">
            <label>ID:</label>
            <span>{tokenInfo.user?.id}</span>
          </div>
          <div className="detail-item">
            <label>Username:</label>
            <span>{tokenInfo.user?.username}</span>
          </div>
          <div className="detail-item">
            <label>Email:</label>
            <span>{tokenInfo.user?.email}</span>
          </div>
          <div className="detail-item">
            <label>Роли:</label>
            <span className="roles">
              {tokenInfo.user?.roles?.length > 0 
                ? tokenInfo.user.roles.join(', ')
                : 'Нет ролей'
              }
            </span>
          </div>
          <div className="detail-item">
            <label>Token ID:</label>
            <span className="token-id">{tokenInfo.user?.tokenId}</span>
          </div>
        </div>
      </div>

      <div className="token-actions">
        {apiService.shouldRefreshToken() && (
          <div className="refresh-warning">
            <span className="warning-icon">⚠️</span>
            <span>Токен скоро истечет. Рекомендуется обновить сессию.</span>
          </div>
        )}

        <button 
          type="button" 
          className="btn btn-secondary btn-sm"
          onClick={updateTokenInfo}
        >
          Обновить информацию
        </button>
      </div>

      <details className="token-details">
        <summary>Техническая информация</summary>
        <div className="technical-info">
          <div className="info-section">
            <h5>Header</h5>
            <pre>{JSON.stringify(tokenInfo.header, null, 2)}</pre>
          </div>
          <div className="info-section">
            <h5>Payload</h5>
            <pre>{JSON.stringify(tokenInfo.payload, null, 2)}</pre>
          </div>
        </div>
      </details>
    </div>
  );
};
