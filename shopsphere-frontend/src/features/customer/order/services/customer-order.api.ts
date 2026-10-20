import api from '@/lib/axios';
import type { Order } from '@/features/admin/types';

export interface CreateOrderResponse extends Order { checkoutUrl?: string; }

export const customerOrderApi = {
  getMyOrders: async(): Promise<Order[]> => {
    const {data} = await api.get<Order[]>('/orders/');
    return data;
  },

  getById: async (orderId: string): Promise<Order> => {
    const { data } = await api.get<Order>(`/orders/${orderId}/`);
    return data;
  },

  create: async (order: Partial<Order>): Promise<CreateOrderResponse> => {
    const { data } = await api.post<CreateOrderResponse>('/orders/', order);
    return data;
  },

  update: async (orderId: string, updates: Partial<Order>): Promise<Order> => {
    const { data } = await api.patch<Order>(`/orders/${orderId}`, updates);
    return data;
  },
};
