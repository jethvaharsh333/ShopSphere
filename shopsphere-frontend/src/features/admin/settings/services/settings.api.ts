 import api from '@/lib/axios';
 import type { SiteSetting } from '../../types';
 
 export const settingsApi = {
   getAll: async (): Promise<SiteSetting[]> => {
     const { data } = await api.get<SiteSetting[]>('/settings');
     return data;
   },
 
   getByKey: async (key: string): Promise<SiteSetting | null> => {
     const { data } = await api.get<SiteSetting[]>(`/settings?settingKey=${key}`);
     return data[0] || null;
   },
 
   update: async (id: string, value: string): Promise<SiteSetting> => {
     const { data } = await api.patch<SiteSetting>(`/settings/${id}`, {
       settingValue: value,
     });
     return data;
   },
 
   create: async (payload: Partial<SiteSetting>): Promise<SiteSetting> => {
     const newSetting = {
       ...payload,
       settingId: `set-${Date.now()}`,
       settingGroup: payload.settingGroup || 'general',
     };
     const { data } = await api.post<SiteSetting>('/settings', newSetting);
     return data;
   },
 };