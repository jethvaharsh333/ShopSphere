 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { settingsApi } from './services/settings.api';
 import type { SiteSetting } from '../types';
 
 export const fetchSettings = createAsyncThunk<SiteSetting[]>(
   'settings/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await settingsApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch settings');
     }
   }
 );
 
 export const updateSetting = createAsyncThunk<SiteSetting, { id: string; value: string }>(
   'settings/update',
   async ({ id, value }, { rejectWithValue }) => {
     try {
       return await settingsApi.update(id, value);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update setting');
     }
   }
 );
 
 export const createSetting = createAsyncThunk<SiteSetting, Partial<SiteSetting>>(
   'settings/create',
   async (payload, { rejectWithValue }) => {
     try {
       return await settingsApi.create(payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to create setting');
     }
   }
 );