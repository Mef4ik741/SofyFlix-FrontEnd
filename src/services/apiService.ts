import type {
  RegisterRequest,
  LoginRequest,
  LoginByUsernameRequest,
  LoginResponse,
  UpdateUsernameRequest,
  GetProfilesByIdsRequest,
  UserProfile,
  UploadImageResponse,
  ApiResponse,
  Movie,
  SearchMoviesResponse
} from '../types/api';
import { 
  isValidToken, 
  isTokenExpired, 
  createUserFromToken,
  getTokenTimeRemaining,
  hasRole,
  hasAnyRole
} from '../utils/jwtUtils';

class ApiService {
  private baseUrl = 'https://localhost:7256/api';
  private movieApiUrl = 'http://localhost:5235/api';

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const defaultHeaders: HeadersInit = {
      'Content-Type': 'application/json',
    };

    // Добавляем токен авторизации если есть
    const token = localStorage.getItem('authToken');
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Отдельный метод для запросов к Movie API
  private async makeMovieRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.movieApiUrl}${endpoint}`;
    
    // Попробуем разные варианты headers
    const config: RequestInit = {
      method: 'GET',
      mode: 'cors', // Явно указываем CORS режим
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        // Возможно Movie API требует JWT токен от Auth API
        ...(localStorage.getItem('authToken') && {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        })
      },
      ...options,
    };

    console.log('Movie API request URL:', url);
    console.log('Movie API request config:', config);

    try {
      const response = await fetch(url, config);
      
      console.log('Movie API response status:', response.status);
      console.log('Movie API response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorText = await response.text();
        console.log('Movie API error response body:', errorText);
        
        // Если 401 и есть токен, возможно токен недействителен для Movie API
        if (response.status === 401) {
          console.log('Movie API 401 - trying without auth token...');
          
          // Попробуем без токена авторизации
          const configNoAuth: RequestInit = {
            method: 'GET',
            mode: 'cors',
            headers: {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
          };
          
          const responseNoAuth = await fetch(url, configNoAuth);
          console.log('Movie API response without auth status:', responseNoAuth.status);
          
          if (responseNoAuth.ok) {
            const data = await responseNoAuth.json();
            return data;
          }
        }
        
        throw new Error(`HTTP error! status: ${response.status}, body: ${errorText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Movie API request failed:', error);
      throw error;
    }
  }

  // Account API методы
  async register(data: RegisterRequest): Promise<ApiResponse> {
    return this.makeRequest('/Account/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getIdByNumber(number: string): Promise<ApiResponse<string>> {
    return this.makeRequest(`/Account/id-by-number?number=${encodeURIComponent(number)}`);
  }

  async uploadImage(imageFile: File, userId: string): Promise<UploadImageResponse> {
    const formData = new FormData();
    formData.append('imageFile', imageFile);
    formData.append('userId', userId);

    return this.makeRequest('/Account/upload-image', {
      method: 'POST',
      headers: {}, // Убираем Content-Type для FormData
      body: formData,
    });
  }

  async updateUsername(data: UpdateUsernameRequest): Promise<ApiResponse> {
    return this.makeRequest('/Account/username', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getProfile(userId: string): Promise<ApiResponse<UserProfile>> {
    return this.makeRequest(`/Account/profile?userId=${encodeURIComponent(userId)}`);
  }

  async getProfileByUsername(username: string): Promise<ApiResponse<UserProfile>> {
    return this.makeRequest(`/Account/profile/by-username?username=${encodeURIComponent(username)}`);
  }

  async getProfilesByIds(data: GetProfilesByIdsRequest): Promise<ApiResponse<UserProfile[]>> {
    return this.makeRequest('/Account/profiles/by-ids', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Auth API методы
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await this.makeRequest<LoginResponse>('/Auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    // Сохраняем токен если успешный вход
    const isSuccess = response.success || (response as any).isSuccess;
    const token = response.token || (response as any).accessToken || (response as any).data?.accessToken;
    const user = response.user || (response as any).data?.user;
    
    if (isSuccess && token) {
      // Очищаем localStorage от старых данных
      this.clearOldStorageData();
      
      localStorage.setItem('authToken', token);
      localStorage.setItem('currentUser', JSON.stringify(user));
    }

    return response;
  }

  async loginByUsername(data: LoginByUsernameRequest): Promise<LoginResponse> {
    const response = await this.makeRequest<LoginResponse>('/Auth/login-by-username', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    // Сохраняем токен если успешный вход
    const isSuccess = response.success || (response as any).isSuccess;
    const token = response.token || (response as any).accessToken || (response as any).data?.accessToken;
    const user = response.user || (response as any).data?.user;
    
    if (isSuccess && token) {
      // Очищаем localStorage от старых данных
      this.clearOldStorageData();
      
      localStorage.setItem('authToken', token);
      localStorage.setItem('currentUser', JSON.stringify(user));
    }

    return response;
  }

  // JWT методы для подтверждения email
  async confirmEmail(userId: string, token: string): Promise<ApiResponse> {
    return this.makeRequest(`/Account/email/verify/${userId}/${token}`);
  }

  async resendEmailConfirmation(email: string): Promise<ApiResponse> {
    return this.makeRequest('/Account/email/confirm', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // Утилиты для работы с JWT токенами
  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('tokenExpiration');
    this.clearOldStorageData();
  }

  // Очистка старых/ненужных данных из localStorage
  private clearOldStorageData(): void {
    // Удаляем старые ненужные поля
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('rememberMe');
    localStorage.removeItem('tokenExpiration');
  }

  getCurrentUser(): UserProfile | null {
    const token = this.getToken();
    if (!token || !isValidToken(token)) {
      this.logout();
      return null;
    }

    // Создаем пользователя из JWT токена
    const userFromToken = createUserFromToken(token);
    if (userFromToken) {
      return {
        id: userFromToken.id,
        name: '', // Эти поля нужно получать отдельно или добавить в токен
        surname: '',
        email: userFromToken.email,
        username: userFromToken.username,
        profileImageUrl: undefined,
        number: undefined,
        createdAt: undefined
      };
    }

    // Fallback на сохраненные данные
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
  }

  getToken(): string | null {
    const token = localStorage.getItem('authToken');
    if (!token) return null;

    // Проверяем валидность токена
    if (!isValidToken(token)) {
      this.logout();
      return null;
    }

    return token;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token && isValidToken(token);
  }

  // Проверка ролей пользователя
  hasRole(role: string): boolean {
    const token = this.getToken();
    if (!token) return false;

    return hasRole(token, role);
  }

  hasAnyRole(roles: string[]): boolean {
    const token = this.getToken();
    if (!token) return false;

    return hasAnyRole(token, roles);
  }

  // Получение времени до истечения токена
  getTokenTimeRemaining(): number {
    const token = this.getToken();
    if (!token) return 0;

    return getTokenTimeRemaining(token);
  }

  // Проверка необходимости обновления токена (за 5 минут до истечения)
  shouldRefreshToken(): boolean {
    const timeRemaining = this.getTokenTimeRemaining();
    return timeRemaining > 0 && timeRemaining < 5 * 60 * 1000; // 5 минут
  }

  // Автоматическая проверка токена перед запросами
  private async ensureValidToken(): Promise<boolean> {
    const token = this.getToken();
    if (!token) return false;

    if (isTokenExpired(token)) {
      this.logout();
      return false;
    }

    return true;
  }

  // Movie API методы
  async searchMovies(query: string): Promise<Movie[]> {
    if (!query.trim()) {
      return [];
    }

    try {
      const movies = await this.makeMovieRequest<Movie[]>(`/Movie/Search?query=${encodeURIComponent(query)}`);
      return movies || [];
    } catch (error) {
      console.error('Movie search failed:', error);
      return [];
    }
  }
}

export const apiService = new ApiService();
