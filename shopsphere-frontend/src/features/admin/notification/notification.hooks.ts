 import { useAppDispatch, useAppSelector } from '@/hooks';
 import {
   fetchNotifications,
   createNotification,
   sendBulkNotifications,
   deleteNotification,
 } from './notification.thunks';
 import type { Notification } from '../types';
 
 export const useNotifications = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.notification);
 
   return {
     notifications: state.list.data || [],
     loadingList: state.list.loading,
     loadingCreate: state.create.loading,
     loadingBulkSend: state.bulkSend.loading,
     errorList: state.list.error,
 
     loadNotifications: () => dispatch(fetchNotifications()),
     sendNotification: (data: Partial<Notification>) => dispatch(createNotification(data)),
     sendBulk: (notifications: Partial<Notification>[]) =>
       dispatch(sendBulkNotifications(notifications)),
     removeNotification: (id: string) => dispatch(deleteNotification(id)),
   };
 };