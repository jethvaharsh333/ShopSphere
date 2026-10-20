 import api from '@/lib/axios';
 import type { Notification } from '../../types';
 
 export const notificationApi = {
   getAll: async (): Promise<Notification[]> => {
     const { data } = await api.get<Notification[]>('/notifications');
     return data;
   },
 
   create: async (payload: Partial<Notification>): Promise<Notification> => {
     const newNotification = {
       ...payload,
       notificationId: `notif-${Date.now()}`,
       isRead: false,
       createdAt: new Date().toISOString(),
     };
     const { data } = await api.post<Notification>('/notifications', newNotification);
     return data;
   },
 
   delete: async (id: string): Promise<void> => {
     await api.delete(`/notifications/${id}`);
   },
 
   sendBulk: async (notifications: Partial<Notification>[]): Promise<Notification[]> => {
     const results: Notification[] = [];
     for (const notif of notifications) {
       const created = await notificationApi.create(notif);
       results.push(created);
     }
     return results;
   },
 };