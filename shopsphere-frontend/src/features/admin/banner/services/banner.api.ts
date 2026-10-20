 import api from '@/lib/axios';
 import type { Banner } from '../../types';
 
 export const bannerApi = {
   getAll: async (): Promise<Banner[]> => {
     const { data } = await api.get<Banner[]>('/banners');
     return data;
   },
 
   create: async (payload: Partial<Banner>): Promise<Banner> => {
     const newBanner = {
       ...payload,
       bannerId: `b-${Date.now()}`,
       createdAt: new Date().toISOString(),
       isActive: payload.isActive ?? true,
       displayOrder: payload.displayOrder ?? 0,
     };
     const { data } = await api.post<Banner>('/banners', newBanner);
     return data;
   },
 
   update: async (id: string, payload: Partial<Banner>): Promise<Banner> => {
     const { data } = await api.patch<Banner>(`/banners/${id}`, payload);
     return data;
   },
 
   delete: async (id: string): Promise<void> => {
     await api.delete(`/banners/${id}`);
   },
 };