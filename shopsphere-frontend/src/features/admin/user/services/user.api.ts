import api from '@/lib/axios';
import type { User } from '../../types';

export const userApi = {
  getAll: async (): Promise<User[]> => {
    const { data } = await api.get<User[]>('/users/admin/');
    return data;
  },

  getById: async (id: string): Promise<User> => {
    const { data } = await api.get<User>(`/users/admin/${id}/`);
    return data;
  },

  update: async (id: string, payload: Partial<User>): Promise<User> => {
    const { data } = await api.patch<User>(`/users/admin/${id}/`, {
      ...payload,
      updatedAt: new Date().toISOString(),
    });
    return data;
  },

  toggleActive: async (id: string, isActive: boolean): Promise<User> => {
    const { data } = await api.patch<User>(`/users/admin/${id}/`, {
      isActive,
      updatedAt: new Date().toISOString(),
    });
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/users/admin/${id}/`);
  },
};