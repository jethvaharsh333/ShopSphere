 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { notificationApi } from './services/notification.api';
 import type { Notification } from '../types';
 
 export const fetchNotifications = createAsyncThunk<Notification[]>(
   'notification/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await notificationApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch notifications');
     }
   }
 );
 
 export const createNotification = createAsyncThunk<Notification, Partial<Notification>>(
   'notification/create',
   async (payload, { rejectWithValue }) => {
     try {
       return await notificationApi.create(payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to create notification');
     }
   }
 );
 
 export const sendBulkNotifications = createAsyncThunk<Notification[], Partial<Notification>[]>(
   'notification/sendBulk',
   async (notifications, { rejectWithValue }) => {
     try {
       return await notificationApi.sendBulk(notifications);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to send notifications');
     }
   }
 );
 
 export const deleteNotification = createAsyncThunk<string, string>(
   'notification/delete',
   async (id, { rejectWithValue }) => {
     try {
       await notificationApi.delete(id);
       return id;
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to delete notification');
     }
   }
 );