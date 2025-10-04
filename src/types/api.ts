// API Request/Response типы для Account и Auth эндпоинтов

// Account API типы
export interface RegisterRequest {
  name: string;
  surname: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

export interface UpdateUsernameRequest {
  userId: string;
  newUsername: string;
}

export interface GetProfilesByIdsRequest {
  userIds: string[];
}

export interface UploadImageResponse {
  success: boolean;
  fileUrl: string;
  fileName: string;
  message: string;
}

export interface UserProfile {
  id: string;
  name: string;
  surname: string;
  email: string;
  username: string;
  profileImageUrl?: string;
  number?: string;
  createdAt?: string;
}

// Auth API типы
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginByUsernameRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: UserProfile;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

// Общие типы для форм
export interface FormField {
  value: string;
  error?: string;
  touched: boolean;
}

export interface FormState {
  [key: string]: FormField;
}

// Movie API типы
export interface Movie {
  title: string;
  embedUrl: string;
  description: string;
  thumbnailUrl: string;
}

export interface SearchMoviesResponse {
  success: boolean;
  message: string;
  data?: Movie[];
}

// Типы для состояния приложения
export interface AppState {
  isAuthenticated: boolean;
  currentUser?: UserProfile;
  token?: string;
  loading: boolean;
  error?: string;
}
