 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { categoryApi } from './services/category.api';
 import type { Category } from '../types';
 
 export const fetchCategories = createAsyncThunk<Category[]>(
   'category/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await categoryApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch categories');
     }
   }
 );
 
 export const createCategory = createAsyncThunk<Category, Partial<Category>>(
   'category/create',
   async (payload, { rejectWithValue }) => {
     try {
       return await categoryApi.create(payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to create category');
     }
   }
 );
 
 export const updateCategory = createAsyncThunk<Category, { id: string; payload: Partial<Category> }>(
   'category/update',
   async ({ id, payload }, { rejectWithValue }) => {
     try {
       return await categoryApi.update(id, payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update category');
     }
   }
 );
 
 export const deleteCategory = createAsyncThunk<string, string>(
   'category/delete',
   async (id, { rejectWithValue }) => {
     try {
       await categoryApi.delete(id);
       return id;
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to delete category');
     }
   }
 );