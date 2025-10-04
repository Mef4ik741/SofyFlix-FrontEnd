export interface Room {
  id: string;
  name: string;
  maxParticipants: number;
  currentParticipants: number;
  isPrivate: boolean;
  hasPassword: boolean;
  createdBy: string;
  createdAt: string;
  // API returns separate fields for video data
  currentVideoId?: string;
  currentVideoTitle?: string;
  currentVideoUrl?: string;
  // Computed field for compatibility
  currentVideo?: {
    videoId: string;
    videoTitle: string;
    videoUrl: string;
  };
}

export interface CreateRoomRequest {
  name: string;
  maxParticipants: number;
  isPrivate: boolean;
  password?: string;
}

export interface JoinRoomRequest {
  roomId: string;
  password?: string;
}

export interface UpdateVideoRequest {
  videoId: string;
  videoTitle: string;
  videoUrl: string;
}

export interface RoomListResponse {
  rooms: Room[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface RoomResponse {
  success: boolean;
  message: string;
  data?: Room;
}

export interface RoomListParams {
  page?: number;
  pageSize?: number;
}
