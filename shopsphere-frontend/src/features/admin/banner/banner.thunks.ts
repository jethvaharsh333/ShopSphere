 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { bannerApi } from './services/banner.api';
 import type { Banner } from '../types';
 
 export const fetchBanners = createAsyncThunk<Banner[]>(
   'banner/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await bannerApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch banners');
     }
   }
 );
 
 export const createBanner = createAsyncThunk<Banner, Partial<Banner>>(
   'banner/create',
   async (payload, { rejectWithValue }) => {
     try {
       return await bannerApi.create(payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to create banner');
     }
   }
 );
 
 export const updateBanner = createAsyncThunk<Banner, { id: string; payload: Partial<Banner> }>(
   'banner/update',
   async ({ id, payload }, { rejectWithValue }) => {
     try {
       return await bannerApi.update(id, payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update banner');
     }
   }
 );
 
 export const deleteBanner = createAsyncThunk<string, string>(
   'banner/delete',
   async (id, { rejectWithValue }) => {
     try {
       await bannerApi.delete(id);
       return id;
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to delete banner');
     }
   }
 );