import React, { useState, useEffect } from 'react';
import { apiService } from '../services/apiService';
import type { UserProfile, UpdateUsernameRequest } from '../types/api';

interface FormErrors {
  username?: string;
  number?: string;
}

export const ProfileForm: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    number: ''
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    loadCurrentProfile();
  }, []);

  const loadCurrentProfile = () => {
    const currentUser = apiService.getCurrentUser();
    if (currentUser) {
      setProfile(currentUser);
      setFormData({
        username: currentUser.username,
        number: currentUser.number || ''
      });
    }
  };

  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'username':
        if (!value.trim()) return 'Имя пользователя обязательно';
        if (value.length < 3) return 'Минимум 3 символа';
        if (!/^[a-zA-Z0-9_]+$/.test(value)) return 'Только буквы, цифры и подчеркивание';
        return '';

      case 'number':
        if (value && !/^\+?[1-9]\d{1,14}$/.test(value)) return 'Некорректный формат номера';
        return '';

      default:
        return '';
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Валидация в реальном времени
    const error = validateField(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    let isValid = true;

    const usernameError = validateField('username', formData.username);
    if (usernameError) {
      newErrors.username = usernameError;
      isValid = false;
    }

    const numberError = validateField('number', formData.number);
    if (numberError) {
      newErrors.number = numberError;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleUpdateUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !profile) {
      setMessage({ text: 'Пожалуйста, исправьте ошибки в форме', type: 'error' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const updateData: UpdateUsernameRequest = {
        userId: profile.id,
        newUsername: formData.username
      };

      const response = await apiService.updateUsername(updateData);

      if (response.success) {
        setMessage({ text: 'Имя пользователя успешно обновлено!', type: 'success' });
        setIsEditing(false);
        
        // Обновляем профиль в localStorage
        const updatedProfile = { ...profile, username: formData.username };
        localStorage.setItem('currentUser', JSON.stringify(updatedProfile));
        setProfile(updatedProfile);
      } else {
        setMessage({ text: response.message || 'Ошибка обновления', type: 'error' });
      }
    } catch (error) {
      console.error('Update username error:', error);
      setMessage({ text: 'Произошла ошибка при обновлении. Попробуйте позже.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setFormData({
      username: profile?.username || '',
      number: profile?.number || ''
    });
    setErrors({});
    setMessage(null);
  };

  if (!profile) {
    return (
      <div className="form-container">
        <h2>Профиль</h2>
        <div className="no-profile">
          <p>Пользователь не авторизован. Пожалуйста, войдите в систему.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="form-container">
      <h2>Профиль пользователя</h2>
      
      <div className="profile-info">
        <div className="profile-field">
          <label>ID:</label>
          <span>{profile.id}</span>
        </div>

        <div className="profile-field">
          <label>Имя:</label>
          <span>{profile.name}</span>
        </div>

        <div className="profile-field">
          <label>Фамилия:</label>
          <span>{profile.surname}</span>
        </div>

        <div className="profile-field">
          <label>Email:</label>
          <span>{profile.email}</span>
        </div>

        {profile.profileImageUrl && (
          <div className="profile-field">
            <label>Фото профиля:</label>
            <img 
              src={profile.profileImageUrl} 
              alt="Profile" 
              className="profile-image"
              style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '50%' }}
            />
          </div>
        )}

        {profile.createdAt && (
          <div className="profile-field">
            <label>Дата регистрации:</label>
            <span>{new Date(profile.createdAt).toLocaleDateString('ru-RU')}</span>
          </div>
        )}
      </div>

      {!isEditing ? (
        <div className="profile-actions">
          <div className="profile-field">
            <label>Имя пользователя:</label>
            <span>{profile.username}</span>
          </div>

          {profile.number && (
            <div className="profile-field">
              <label>Номер:</label>
              <span>{profile.number}</span>
            </div>
          )}

          <button 
            type="button" 
            className="btn btn-primary"
            onClick={() => setIsEditing(true)}
          >
            Редактировать профиль
          </button>
        </div>
      ) : (
        <form onSubmit={handleUpdateUsername} className="api-form">
          <div className="form-group">
            <label htmlFor="username">Имя пользователя *</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              className={errors.username ? 'error' : ''}
              required
            />
            {errors.username && <span className="error-message">{errors.username}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="number">Номер телефона</label>
            <input
              type="text"
              id="number"
              name="number"
              value={formData.number}
              onChange={handleInputChange}
              className={errors.number ? 'error' : ''}
              placeholder="+7XXXXXXXXXX"
            />
            {errors.number && <span className="error-message">{errors.number}</span>}
            <small>Формат: +7XXXXXXXXXX или без +</small>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={isLoading}>
              {isLoading ? (
                <>
                  <span className="btn-loader">⏳</span>
                  Сохранение...
                </>
              ) : (
                'Сохранить'
              )}
            </button>

            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={handleCancelEdit}
              disabled={isLoading}
            >
              Отмена
            </button>
          </div>

          {message && (
            <div className={`form-result ${message.type}`}>
              {message.text}
            </div>
          )}
        </form>
      )}
    </div>
  );
};
