// JWT утилиты для работы с токенами на фронтенде

export interface JwtPayload {
  sub: string; // User ID
  name: string; // Username
  email: string;
  nameid: string; // User ID (duplicate)
  jti: string; // Token ID
  role: string | string[]; // User roles
  exp: number; // Expiration timestamp
  iss: string; // Issuer
  aud: string; // Audience
}

export interface DecodedToken {
  header: any;
  payload: JwtPayload;
  signature: string;
}

/**
 * Декодирует JWT токен без проверки подписи (только для чтения данных)
 */
export function decodeJwtToken(token: string): DecodedToken | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }

    const header = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const signature = parts[2];

    return {
      header,
      payload,
      signature
    };
  } catch (error) {
    console.error('Error decoding JWT token:', error);
    return null;
  }
}

/**
 * Проверяет, истек ли токен
 */
export function isTokenExpired(token: string): boolean {
  const decoded = decodeJwtToken(token);
  if (!decoded) return true;

  const currentTime = Math.floor(Date.now() / 1000);
  return decoded.payload.exp < currentTime;
}

/**
 * Получает время истечения токена в миллисекундах
 */
export function getTokenExpirationTime(token: string): number | null {
  const decoded = decodeJwtToken(token);
  if (!decoded) return null;

  return decoded.payload.exp * 1000;
}

/**
 * Получает оставшееся время жизни токена в миллисекундах
 */
export function getTokenTimeRemaining(token: string): number {
  const expirationTime = getTokenExpirationTime(token);
  if (!expirationTime) return 0;

  return Math.max(0, expirationTime - Date.now());
}

/**
 * Извлекает ID пользователя из токена
 */
export function getUserIdFromToken(token: string): string | null {
  const decoded = decodeJwtToken(token);
  return decoded?.payload.sub || decoded?.payload.nameid || null;
}

/**
 * Извлекает username из токена
 */
export function getUsernameFromToken(token: string): string | null {
  const decoded = decodeJwtToken(token);
  return decoded?.payload.name || null;
}

/**
 * Извлекает email из токена
 */
export function getEmailFromToken(token: string): string | null {
  const decoded = decodeJwtToken(token);
  return decoded?.payload.email || null;
}

/**
 * Извлекает роли пользователя из токена
 */
export function getUserRolesFromToken(token: string): string[] {
  const decoded = decodeJwtToken(token);
  if (!decoded?.payload.role) return [];

  // Роли могут быть строкой или массивом строк
  if (Array.isArray(decoded.payload.role)) {
    return decoded.payload.role;
  }
  
  return [decoded.payload.role];
}

/**
 * Проверяет, есть ли у пользователя определенная роль
 */
export function hasRole(token: string, role: string): boolean {
  const roles = getUserRolesFromToken(token);
  return roles.includes(role);
}

/**
 * Проверяет, есть ли у пользователя любая из указанных ролей
 */
export function hasAnyRole(token: string, roles: string[]): boolean {
  const userRoles = getUserRolesFromToken(token);
  return roles.some(role => userRoles.includes(role));
}

/**
 * Проверяет, есть ли у пользователя все указанные роли
 */
export function hasAllRoles(token: string, roles: string[]): boolean {
  const userRoles = getUserRolesFromToken(token);
  return roles.every(role => userRoles.includes(role));
}

/**
 * Создает объект пользователя из JWT токена
 */
export function createUserFromToken(token: string) {
  const decoded = decodeJwtToken(token);
  if (!decoded) return null;

  return {
    id: decoded.payload.sub || decoded.payload.nameid,
    username: decoded.payload.name,
    email: decoded.payload.email,
    roles: getUserRolesFromToken(token),
    tokenId: decoded.payload.jti
  };
}

/**
 * Проверяет валидность токена (формат и срок действия)
 */
export function isValidToken(token: string): boolean {
  if (!token) return false;
  
  const decoded = decodeJwtToken(token);
  if (!decoded) return false;

  return !isTokenExpired(token);
}

/**
 * Форматирует время истечения токена для отображения
 */
export function formatTokenExpiration(token: string): string {
  const expirationTime = getTokenExpirationTime(token);
  if (!expirationTime) return 'Неизвестно';

  const date = new Date(expirationTime);
  return date.toLocaleString('ru-RU');
}

/**
 * Получает информацию о токене для отладки
 */
export function getTokenInfo(token: string) {
  const decoded = decodeJwtToken(token);
  if (!decoded) return null;

  return {
    header: decoded.header,
    payload: decoded.payload,
    isExpired: isTokenExpired(token),
    expirationTime: formatTokenExpiration(token),
    timeRemaining: getTokenTimeRemaining(token),
    user: createUserFromToken(token)
  };
}
