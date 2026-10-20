 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { userApi } from './services/user.api';
 import type { User } from '../types';
 
 export const fetchUsers = createAsyncThunk<User[]>(
   'user/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await userApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch users');
     }
   }
 );
 
 export const fetchUserById = createAsyncThunk<User, string>(
   'user/fetchById',
   async (id, { rejectWithValue }) => {
     try {
       return await userApi.getById(id);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch user');
     }
   }
 );
 
 export const toggleUserActive = createAsyncThunk<User, { id: string; isActive: boolean }>(
   'user/toggleActive',
   async ({ id, isActive }, { rejectWithValue }) => {
     try {
       return await userApi.toggleActive(id, isActive);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update user');
     }
   }
 );
 
 export const deleteUser = createAsyncThunk<string, string>(
   'user/delete',
   async (id, { rejectWithValue }) => {
     try {
       await userApi.delete(id);
       return id;
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to delete user');
     }
   }
 );