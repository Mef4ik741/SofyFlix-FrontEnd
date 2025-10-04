import React, { useState } from 'react';
import { apiService } from '../services/apiService';
import type { LoginRequest, LoginByUsernameRequest } from '../types/api';

interface FormErrors {
  email?: string;
  username?: string;
  password?: string;
}

export const LoginForm: React.FC = () => {
  const [loginType, setLoginType] = useState<'email' | 'username'>('email');
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: ''
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value.trim()) return 'Email обязателен';
        if (!emailRegex.test(value)) return 'Некорректный формат email';
        return '';

      case 'username':
        if (!value.trim()) return 'Имя пользователя обязательно';
        if (value.length < 3) return 'Минимум 3 символа';
        return '';

      case 'password':
        if (!value) return 'Пароль обязателен';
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

    if (loginType === 'email') {
      const emailError = validateField('email', formData.email);
      if (emailError) {
        newErrors.email = emailError;
        isValid = false;
      }
    } else {
      const usernameError = validateField('username', formData.username);
      if (usernameError) {
        newErrors.username = usernameError;
        isValid = false;
      }
    }

    const passwordError = validateField('password', formData.password);
    if (passwordError) {
      newErrors.password = passwordError;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      setMessage({ text: 'Пожалуйста, исправьте ошибки в форме', type: 'error' });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      let response;

      if (loginType === 'email') {
        const loginData: LoginRequest = {
          email: formData.email,
          password: formData.password
        };
        response = await apiService.login(loginData);
      } else {
        const loginData: LoginByUsernameRequest = {
          username: formData.username,
          password: formData.password
        };
        response = await apiService.loginByUsername(loginData);
      }

      if (response.success) {
        setMessage({ text: 'Вход выполнен успешно!', type: 'success' });
        setFormData({ email: '', username: '', password: '' });
        setErrors({});
        
        // Можно добавить редирект или обновление состояния приложения
        setTimeout(() => {
          window.location.reload(); // Временное решение
        }, 1500);
      } else {
        setMessage({ text: response.message || 'Ошибка входа', type: 'error' });
      }
    } catch (error) {
      console.error('Login error:', error);
      setMessage({ text: 'Произошла ошибка при входе. Попробуйте позже.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginTypeChange = (type: 'email' | 'username') => {
    setLoginType(type);
    setErrors({});
    setMessage(null);
  };

  return (
    <div className="form-container">
      <h2>Вход в систему</h2>
      
      <div className="login-type-selector">
        <button
          type="button"
          className={`btn ${loginType === 'email' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => handleLoginTypeChange('email')}
        >
          По Email
        </button>
        <button
          type="button"
          className={`btn ${loginType === 'username' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => handleLoginTypeChange('username')}
        >
          По Username
        </button>
      </div>

      <form onSubmit={handleSubmit} className="api-form">
        {loginType === 'email' ? (
          <div className="form-group">
            <label htmlFor="email">Email *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={errors.email ? 'error' : ''}
              required
            />
            {errors.email && <span className="error-message">{errors.email}</span>}
          </div>
        ) : (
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
        )}

        <div className="form-group">
          <label htmlFor="password">Пароль *</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            className={errors.password ? 'error' : ''}
            required
          />
          {errors.password && <span className="error-message">{errors.password}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading ? (
            <>
              <span className="btn-loader">⏳</span>
              Вход...
            </>
          ) : (
            'Войти'
          )}
        </button>

        {message && (
          <div className={`form-result ${message.type}`}>
            {message.text}
          </div>
        )}
      </form>
    </div>
  );
};
