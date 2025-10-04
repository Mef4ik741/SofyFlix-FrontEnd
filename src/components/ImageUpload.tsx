import React, { useState, useRef } from 'react';
import { apiService } from '../services/apiService';
import type { UploadImageResponse } from '../types/api';

interface ImageUploadProps {
  userId?: string;
  onUploadSuccess?: (response: UploadImageResponse) => void;
  onUploadError?: (error: string) => void;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  userId,
  onUploadSuccess,
  onUploadError
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Проверка типа файла
    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Пожалуйста, выберите изображение', type: 'error' });
      return;
    }

    // Проверка размера файла (максимум 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'Размер файла не должен превышать 5MB', type: 'error' });
      return;
    }

    setSelectedFile(file);
    setMessage(null);

    // Создаем превью
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage({ text: 'Пожалуйста, выберите файл', type: 'error' });
      return;
    }

    const currentUser = apiService.getCurrentUser();
    const targetUserId = userId || currentUser?.id;

    if (!targetUserId) {
      setMessage({ text: 'Не удалось определить пользователя', type: 'error' });
      return;
    }

    setIsUploading(true);
    setMessage(null);

    try {
      const response = await apiService.uploadImage(selectedFile, targetUserId);

      if (response.success) {
        setMessage({ text: response.message || 'Изображение успешно загружено!', type: 'success' });
        
        // Очищаем форму
        setSelectedFile(null);
        setPreviewUrl(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }

        // Вызываем callback если передан
        if (onUploadSuccess) {
          onUploadSuccess(response);
        }
      } else {
        const errorMsg = response.message || 'Ошибка загрузки изображения';
        setMessage({ text: errorMsg, type: 'error' });
        
        if (onUploadError) {
          onUploadError(errorMsg);
        }
      }
    } catch (error) {
      console.error('Upload error:', error);
      const errorMsg = 'Произошла ошибка при загрузке. Попробуйте позже.';
      setMessage({ text: errorMsg, type: 'error' });
      
      if (onUploadError) {
        onUploadError(errorMsg);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="image-upload-container">
      <h3>Загрузка изображения профиля</h3>
      
      <div className="upload-area">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="file-input"
          id="imageFile"
        />
        
        <label htmlFor="imageFile" className="file-input-label">
          {selectedFile ? selectedFile.name : 'Выберите изображение'}
        </label>

        {previewUrl && (
          <div className="image-preview">
            <img 
              src={previewUrl} 
              alt="Preview" 
              style={{ 
                width: '150px', 
                height: '150px', 
                objectFit: 'cover', 
                borderRadius: '8px',
                border: '2px solid #ddd'
              }}
            />
          </div>
        )}

        <div className="upload-info">
          <small>
            Поддерживаемые форматы: JPG, PNG, GIF, WebP<br/>
            Максимальный размер: 5MB
          </small>
        </div>

        <div className="upload-actions">
          {selectedFile && (
            <>
              <button 
                type="button" 
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <span className="btn-loader">⏳</span>
                    Загрузка...
                  </>
                ) : (
                  'Загрузить'
                )}
              </button>

              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={isUploading}
              >
                Очистить
              </button>
            </>
          )}
        </div>

        {message && (
          <div className={`form-result ${message.type}`}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
};
