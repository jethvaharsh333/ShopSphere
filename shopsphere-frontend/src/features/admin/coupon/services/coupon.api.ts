 import api from '@/lib/axios';
 import type { Coupon } from '../../types';
 
 export const couponApi = {
   getAll: async (): Promise<Coupon[]> => {
     const { data } = await api.get<Coupon[]>('/coupons');
     return data;
   },
 
   create: async (payload: Partial<Coupon>): Promise<Coupon> => {
     const newCoupon = {
       ...payload,
       couponId: `coup-${Date.now()}`,
       usedCount: 0,
       isActive: payload.isActive ?? true,
     };
     const { data } = await api.post<Coupon>('/coupons', newCoupon);
     return data;
   },
 
   update: async (id: string, payload: Partial<Coupon>): Promise<Coupon> => {
     const { data } = await api.patch<Coupon>(`/coupons/${id}`, payload);
     return data;
   },
 
   delete: async (id: string): Promise<void> => {
     await api.delete(`/coupons/${id}`);
   },
 };