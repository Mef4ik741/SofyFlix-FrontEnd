import React, { useState } from 'react';
import { roomService } from '../services/roomService';
import type { CreateRoomRequest } from '../types/room';

interface CreateRoomProps {
  onRoomCreated: (roomId: string) => void;
  onCancel: () => void;
}

export const CreateRoom: React.FC<CreateRoomProps> = ({ onRoomCreated, onCancel }) => {
  const [formData, setFormData] = useState<CreateRoomRequest>({
    name: '',
    maxParticipants: 5,
    isPrivate: false,
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Название комнаты обязательно';
    } else if (formData.name.length < 3) {
      newErrors.name = 'Название должно содержать минимум 3 символа';
    } else if (formData.name.length > 50) {
      newErrors.name = 'Название не должно превышать 50 символов';
    }

    if (formData.maxParticipants < 2) {
      newErrors.maxParticipants = 'Минимум 2 участника';
    } else if (formData.maxParticipants > 50) {
      newErrors.maxParticipants = 'Максимум 50 участников';
    }

    if (formData.isPrivate && !formData.password) {
      newErrors.password = 'Пароль обязателен для приватной комнаты';
    } else if (formData.isPrivate && formData.password && formData.password.length < 4) {
      newErrors.password = 'Пароль должен содержать минимум 4 символа';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || 0 : value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    // Clear message when user makes changes
    if (message) {
      setMessage(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const roomData: CreateRoomRequest = {
        name: formData.name.trim(),
        maxParticipants: formData.maxParticipants,
        isPrivate: formData.isPrivate,
        ...(formData.isPrivate && formData.password && { password: formData.password })
      };

      const result = await roomService.createRoom(roomData);

      if (result.success && result.data) {
        setMessage({ text: result.message, type: 'success' });
        setTimeout(() => {
          onRoomCreated(result.data!.id);
        }, 1000);
      } else {
        setMessage({ text: result.message, type: 'error' });
      }
    } catch (error) {
      console.error('Create room error:', error);
      setMessage({ text: 'Произошла ошибка при создании комнаты', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({
      name: '',
      maxParticipants: 5,
      isPrivate: false,
      password: ''
    });
    setErrors({});
    setMessage(null);
  };

  return (
    <div className="form-container create-room-container">
      <h2>Создать новую комнату</h2>
      
      <form onSubmit={handleSubmit} className="api-form">
        <div className="form-group">
          <label htmlFor="name">Название комнаты *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            placeholder="Введите название комнаты..."
            className={errors.name ? 'error' : ''}
            disabled={isLoading}
            maxLength={50}
          />
          {errors.name && <span className="error-message">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="maxParticipants">Максимум участников</label>
          <input
            type="number"
            id="maxParticipants"
            name="maxParticipants"
            value={formData.maxParticipants}
            onChange={handleInputChange}
            min="2"
            max="50"
            className={errors.maxParticipants ? 'error' : ''}
            disabled={isLoading}
          />
          {errors.maxParticipants && <span className="error-message">{errors.maxParticipants}</span>}
          <small className="form-help">От 2 до 50 участников</small>
        </div>

        <div className="form-group">
          <div className="checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="isPrivate"
                checked={formData.isPrivate}
                onChange={handleInputChange}
                disabled={isLoading}
              />
              <span className="checkbox-text">🔒 Приватная комната</span>
            </label>
          </div>
          <small className="form-help">Приватные комнаты требуют пароль для входа</small>
        </div>

        {formData.isPrivate && (
          <div className="form-group">
            <label htmlFor="password">Пароль *</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="Введите пароль для комнаты..."
              className={errors.password ? 'error' : ''}
              disabled={isLoading}
              minLength={4}
            />
            {errors.password && <span className="error-message">{errors.password}</span>}
            <small className="form-help">Минимум 4 символа</small>
          </div>
        )}

        {message && (
          <div className={`form-result ${message.type}`}>
            {message.text}
          </div>
        )}

        <div className="form-actions">
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isLoading}
          >
            Отмена
          </button>
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={isLoading}
          >
            Очистить
          </button>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="btn-loader">⏳</span>
                Создание...
              </>
            ) : (
              '🏠 Создать комнату'
            )}
          </button>
        </div>
      </form>

      <div className="create-room-info">
        <h3>ℹ️ Информация</h3>
        <ul>
          <li>После создания комнаты вы автоматически станете её владельцем</li>
          <li>Владелец может управлять видео и настройками комнаты</li>
          <li>Приватные комнаты видны только тем, кто знает пароль</li>
          <li>Вы можете пригласить друзей, поделившись ID комнаты</li>
        </ul>
      </div>
    </div>
  );
};
