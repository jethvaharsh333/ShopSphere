 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { couponApi } from './services/coupon.api';
 import type { Coupon } from '../types';
 
 export const fetchCoupons = createAsyncThunk<Coupon[]>(
   'coupon/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await couponApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch coupons');
     }
   }
 );
 
 export const createCoupon = createAsyncThunk<Coupon, Partial<Coupon>>(
   'coupon/create',
   async (payload, { rejectWithValue }) => {
     try {
       return await couponApi.create(payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to create coupon');
     }
   }
 );
 
 export const updateCoupon = createAsyncThunk<Coupon, { id: string; payload: Partial<Coupon> }>(
   'coupon/update',
   async ({ id, payload }, { rejectWithValue }) => {
     try {
       return await couponApi.update(id, payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update coupon');
     }
   }
 );
 
 export const deleteCoupon = createAsyncThunk<string, string>(
   'coupon/delete',
   async (id, { rejectWithValue }) => {
     try {
       await couponApi.delete(id);
       return id;
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to delete coupon');
     }
   }
 );