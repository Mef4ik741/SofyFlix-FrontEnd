import React, { useState, useEffect } from 'react';
import { apiService } from '../services/apiService';

interface EmailConfirmationProps {
  userId?: string;
  token?: string;
  onConfirmationSuccess?: () => void;
  onConfirmationError?: (error: string) => void;
}

export const EmailConfirmation: React.FC<EmailConfirmationProps> = ({
  userId,
  token,
  onConfirmationSuccess,
  onConfirmationError
}) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [email, setEmail] = useState('');
  const [showResendForm, setShowResendForm] = useState(false);

  useEffect(() => {
    // Автоматическое подтверждение если переданы userId и token
    if (userId && token) {
      handleConfirmEmail();
    }
  }, [userId, token]);

  const handleConfirmEmail = async () => {
    if (!userId || !token) {
      setMessage({ text: 'Отсутствуют необходимые параметры для подтверждения', type: 'error' });
      return;
    }

    setIsConfirming(true);
    setMessage(null);

    try {
      const response = await apiService.confirmEmail(userId, token);

      if (response.success) {
        setMessage({ text: 'Email успешно подтвержден! Теперь вы можете войти в систему.', type: 'success' });
        
        if (onConfirmationSuccess) {
          onConfirmationSuccess();
        }
      } else {
        const errorMsg = response.message || 'Ошибка подтверждения email';
        setMessage({ text: errorMsg, type: 'error' });
        
        if (onConfirmationError) {
          onConfirmationError(errorMsg);
        }
      }
    } catch (error) {
      console.error('Email confirmation error:', error);
      const errorMsg = 'Произошла ошибка при подтверждении email. Попробуйте позже.';
      setMessage({ text: errorMsg, type: 'error' });
      
      if (onConfirmationError) {
        onConfirmationError(errorMsg);
      }
    } finally {
      setIsConfirming(false);
    }
  };

  const handleResendConfirmation = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      setMessage({ text: 'Введите email адрес', type: 'error' });
      return;
    }

    setIsResending(true);
    setMessage(null);

    try {
      const response = await apiService.resendEmailConfirmation(email);

      if (response.success) {
        setMessage({ text: 'Письмо с подтверждением отправлено на ваш email!', type: 'success' });
        setShowResendForm(false);
        setEmail('');
      } else {
        setMessage({ text: response.message || 'Ошибка отправки письма', type: 'error' });
      }
    } catch (error) {
      console.error('Resend confirmation error:', error);
      setMessage({ text: 'Произошла ошибка при отправке письма. Попробуйте позже.', type: 'error' });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="form-container">
      <h2>Подтверждение Email</h2>
      
      {userId && token ? (
        // Режим автоматического подтверждения
        <div className="confirmation-status">
          {isConfirming ? (
            <div className="confirming">
              <span className="btn-loader">⏳</span>
              <p>Подтверждаем ваш email...</p>
            </div>
          ) : (
            <div className="confirmation-result">
              {message && (
                <div className={`form-result ${message.type}`}>
                  {message.text}
                </div>
              )}
              
              {message?.type === 'error' && (
                <button 
                  type="button" 
                  className="btn btn-primary"
                  onClick={handleConfirmEmail}
                  disabled={isConfirming}
                >
                  Попробовать снова
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        // Режим ручного подтверждения и повторной отправки
        <div className="manual-confirmation">
          <div className="info-section">
            <p>
              Для завершения регистрации необходимо подтвердить ваш email адрес. 
              Проверьте почту и перейдите по ссылке в письме.
            </p>
          </div>

          {!showResendForm ? (
            <div className="resend-section">
              <p>Не получили письмо?</p>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => setShowResendForm(true)}
              >
                Отправить повторно
              </button>
            </div>
          ) : (
            <form onSubmit={handleResendConfirmation} className="api-form">
              <div className="form-group">
                <label htmlFor="email">Email адрес *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Введите ваш email"
                  required
                />
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={isResending}>
                  {isResending ? (
                    <>
                      <span className="btn-loader">⏳</span>
                      Отправка...
                    </>
                  ) : (
                    'Отправить письмо'
                  )}
                </button>

                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowResendForm(false);
                    setEmail('');
                    setMessage(null);
                  }}
                  disabled={isResending}
                >
                  Отмена
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {message && (
        <div className={`form-result ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="help-section">
        <h3>Помощь</h3>
        <ul>
          <li>Проверьте папку "Спам" в вашей почте</li>
          <li>Убедитесь, что email адрес введен правильно</li>
          <li>Письмо может прийти в течение нескольких минут</li>
          <li>Ссылка для подтверждения действительна в течение 3 минут</li>
        </ul>
      </div>
    </div>
  );
};
