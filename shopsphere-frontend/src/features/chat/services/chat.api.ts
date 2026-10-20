import api from '@/lib/axios';
import type { ChatRoom, Message } from '@/types/chat';

export const chatAPI = {
  getRooms: async (): Promise<ChatRoom[]> => {
    const { data } = await api.get<ChatRoom[]>('/support/rooms/');
    return data;
  },

  getOrCreateRoom: async (): Promise<ChatRoom> => {
    const { data } = await api.post<ChatRoom>('/support/rooms/get_or_create/');
    return data;
  },

  getMessages: async (roomId: string): Promise<Message[]> => {
    const { data } = await api.get<Message[]>(`/support/rooms/${roomId}/messages/`);
    return data;
  },
};
