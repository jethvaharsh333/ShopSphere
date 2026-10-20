 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchDashboardStats, fetchRevenueData } from './dashboard.thunks';
 
 export const useDashboard = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.dashboard);
 
   return {
     stats: state.stats.data,
     revenueData: state.revenueData.data || [],
     loadingStats: state.stats.loading,
     loadingRevenue: state.revenueData.loading,
     errorStats: state.stats.error,
     errorRevenue: state.revenueData.error,
 
     loadStats: () => dispatch(fetchDashboardStats()),
     loadRevenueData: () => dispatch(fetchRevenueData()),
   };
 };