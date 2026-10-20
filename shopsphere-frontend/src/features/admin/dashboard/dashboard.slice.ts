 import { createSlice } from '@reduxjs/toolkit';
 import { fetchDashboardStats, fetchRevenueData } from './dashboard.thunks';
 import type { DashboardStats, RevenueData, OperationState } from '../types';
 
 interface DashboardState {
   stats: OperationState<DashboardStats | null>;
   revenueData: OperationState<RevenueData[]>;
 }
 
 const initialState: DashboardState = {
   stats: { loading: false, error: null, data: null },
   revenueData: { loading: false, error: null, data: [] },
 };
 
 const dashboardSlice = createSlice({
   name: 'dashboard',
   initialState,
   reducers: {},
   extraReducers: (builder) => {
     builder.addCase(fetchDashboardStats.pending, (state) => {
       state.stats.loading = true;
       state.stats.error = null;
     });
     builder.addCase(fetchDashboardStats.fulfilled, (state, action) => {
       state.stats.loading = false;
       state.stats.data = action.payload;
     });
     builder.addCase(fetchDashboardStats.rejected, (state, action) => {
       state.stats.loading = false;
       state.stats.error = action.payload as string;
     });
 
     builder.addCase(fetchRevenueData.pending, (state) => {
       state.revenueData.loading = true;
       state.revenueData.error = null;
     });
     builder.addCase(fetchRevenueData.fulfilled, (state, action) => {
       state.revenueData.loading = false;
       state.revenueData.data = action.payload;
     });
     builder.addCase(fetchRevenueData.rejected, (state, action) => {
       state.revenueData.loading = false;
       state.revenueData.error = action.payload as string;
     });
   },
 });
 
 export default dashboardSlice.reducer;