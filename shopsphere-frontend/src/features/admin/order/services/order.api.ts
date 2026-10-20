import api from '@/lib/axios';
import type { Order, OrderStatus } from '../../types';

export const orderApi = {
  getAll: async (): Promise<Order[]> => {
    const { data } = await api.get<Order[]>('/orders/');
    return data;
  },

  getById: async (id: string): Promise<Order> => {
    const { data } = await api.get<Order>(`/orders/${id}/`);
    return data;
  },

  updateStatus: async (id: string, status: OrderStatus): Promise<Order> => {
    const { data } = await api.patch<Order>(`/orders/${id}/`, {
      status: status,
      updatedAt: new Date().toISOString(),
    });
    return data;
  },

  update: async (id: string, payload: Partial<Order>): Promise<Order> => {
    const { data } = await api.patch<Order>(`/orders/${id}/`, {
      ...payload,
      updatedAt: new Date().toISOString(),
    });
    return data;
  },
};