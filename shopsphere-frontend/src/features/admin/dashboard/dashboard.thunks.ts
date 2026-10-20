 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { dashboardApi } from './services/dashboard.api';
 import type { DashboardStats, RevenueData } from '../types';
 
 export const fetchDashboardStats = createAsyncThunk<DashboardStats>(
   'dashboard/fetchStats',
   async (_, { rejectWithValue }) => {
     try {
       return await dashboardApi.getStats();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch dashboard stats');
     }
   }
 );
 
 export const fetchRevenueData = createAsyncThunk<RevenueData[]>(
   'dashboard/fetchRevenue',
   async (_, { rejectWithValue }) => {
     try {
       return await dashboardApi.getRevenueData();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch revenue data');
     }
   }
 );