 import { createSlice } from '@reduxjs/toolkit';
 import {
   fetchNotifications,
   createNotification,
   sendBulkNotifications,
   deleteNotification,
 } from './notification.thunks';
 import type { Notification, OperationState } from '../types';
 
 interface NotificationState {
   list: OperationState<Notification[]>;
   create: OperationState<Notification>;
   bulkSend: OperationState<Notification[]>;
   delete: OperationState<string>;
 }
 
 const initialState: NotificationState = {
   list: { loading: false, error: null, data: [] },
   create: { loading: false, error: null },
   bulkSend: { loading: false, error: null, data: [] },
   delete: { loading: false, error: null },
 };
 
 const notificationSlice = createSlice({
   name: 'notification',
   initialState,
   reducers: {},
   extraReducers: (builder) => {
     builder.addCase(fetchNotifications.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchNotifications.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchNotifications.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(createNotification.pending, (state) => {
       state.create.loading = true;
       state.create.error = null;
     });
     builder.addCase(createNotification.fulfilled, (state, action) => {
       state.create.loading = false;
       state.list.data = [...(state.list.data || []), action.payload];
     });
     builder.addCase(createNotification.rejected, (state, action) => {
       state.create.loading = false;
       state.create.error = action.payload as string;
     });
 
     builder.addCase(sendBulkNotifications.pending, (state) => {
       state.bulkSend.loading = true;
       state.bulkSend.error = null;
     });
     builder.addCase(sendBulkNotifications.fulfilled, (state, action) => {
       state.bulkSend.loading = false;
       state.bulkSend.data = action.payload;
       state.list.data = [...(state.list.data || []), ...action.payload];
     });
     builder.addCase(sendBulkNotifications.rejected, (state, action) => {
       state.bulkSend.loading = false;
       state.bulkSend.error = action.payload as string;
     });
 
     builder.addCase(deleteNotification.pending, (state) => {
       state.delete.loading = true;
       state.delete.error = null;
     });
     builder.addCase(deleteNotification.fulfilled, (state, action) => {
       state.delete.loading = false;
       state.list.data = state.list.data?.filter((n) => n.notificationId !== action.payload);
     });
     builder.addCase(deleteNotification.rejected, (state, action) => {
       state.delete.loading = false;
       state.delete.error = action.payload as string;
     });
   },
 });
 
 export default notificationSlice.reducer;