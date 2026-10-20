import api from '@/lib/axios';
import type { Payment } from '../../types';

export const paymentApi = {
  getAll: async (): Promise<Payment[]> => {
    const { data } = await api.get<Payment[]>('/orders/payments/');
    return data;
  },

  getById: async (id: string): Promise<Payment> => {
    const { data } = await api.get<Payment>(`/orders/payments/${id}/`);
    return data;
  },
};