import axios from 'axios';
import type { 
  Room, 
  CreateRoomRequest, 
  JoinRoomRequest, 
  UpdateVideoRequest, 
  RoomListResponse, 
  RoomResponse, 
  RoomListParams 
} from '../types/room';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5235';

class RoomService {
  private getAuthHeaders() {
    const token = localStorage.getItem('authToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async createRoom(roomData: CreateRoomRequest): Promise<RoomResponse> {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/Room/create`,
        roomData,
        { headers: this.getAuthHeaders() }
      );
      return {
        success: true,
        message: 'Комната успешно создана',
        data: response.data
      };
    } catch (error: any) {
      console.error('Create room error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Ошибка при создании комнаты'
      };
    }
  }

  async joinRoom(joinData: JoinRoomRequest): Promise<RoomResponse> {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/Room/join`,
        joinData,
        { headers: this.getAuthHeaders() }
      );
      return {
        success: true,
        message: 'Успешно присоединились к комнате',
        data: response.data
      };
    } catch (error: any) {
      console.error('Join room error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Ошибка при присоединении к комнате'
      };
    }
  }

  async leaveRoom(roomId: string): Promise<RoomResponse> {
    try {
      await axios.post(
        `${API_BASE_URL}/api/Room/leave/${roomId}`,
        {},
        { headers: this.getAuthHeaders() }
      );
      return {
        success: true,
        message: 'Успешно покинули комнату'
      };
    } catch (error: any) {
      console.error('Leave room error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Ошибка при выходе из комнаты'
      };
    }
  }

  async getRoom(roomId: string): Promise<RoomResponse> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/Room/${roomId}`,
        { headers: this.getAuthHeaders() }
      );
      return {
        success: true,
        message: 'Информация о комнате получена',
        data: response.data
      };
    } catch (error: any) {
      console.error('Get room error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Ошибка при получении информации о комнате'
      };
    }
  }

  async deleteRoom(roomId: string): Promise<RoomResponse> {
    try {
      await axios.delete(
        `${API_BASE_URL}/api/Room/${roomId}`,
        { headers: this.getAuthHeaders() }
      );
      return {
        success: true,
        message: 'Комната успешно удалена'
      };
    } catch (error: any) {
      console.error('Delete room error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Ошибка при удалении комнаты'
      };
    }
  }

  async getRooms(params: RoomListParams = {}): Promise<RoomListResponse> {
    try {
      const { page = 1, pageSize = 10 } = params;
      const response = await axios.get(
        `${API_BASE_URL}/api/Room`,
        {
          params: { page, pageSize },
          headers: this.getAuthHeaders()
        }
      );
      
      // Safely handle the API response structure
      const data = response.data || {};
      return {
        rooms: data.rooms || [],
        totalCount: data.totalCount || 0,
        page: data.page || page,
        pageSize: data.pageSize || pageSize,
        totalPages: data.totalPages || Math.ceil((data.totalCount || 0) / pageSize)
      };
    } catch (error: any) {
      console.error('Get rooms error:', error);
      return {
        rooms: [],
        totalCount: 0,
        page: 1,
        pageSize: 10,
        totalPages: 0
      };
    }
  }

  async updateRoomVideo(roomId: string, videoData: UpdateVideoRequest): Promise<RoomResponse> {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/Room/${roomId}/video`,
        videoData,
        { headers: this.getAuthHeaders() }
      );
      return {
        success: true,
        message: 'Видео в комнате обновлено',
        data: response.data
      };
    } catch (error: any) {
      console.error('Update room video error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Ошибка при обновлении видео'
      };
    }
  }
}

export const roomService = new RoomService();
