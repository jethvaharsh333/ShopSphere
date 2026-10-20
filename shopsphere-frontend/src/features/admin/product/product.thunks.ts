 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { productApi } from './services/product.api';
 import type { Product } from '../types';
 
 export const fetchProducts = createAsyncThunk<Product[]>(
   'product/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await productApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch products');
     }
   }
 );
 
 export const fetchProductById = createAsyncThunk<Product, string>(
   'product/fetchById',
   async (id, { rejectWithValue }) => {
     try {
       return await productApi.getById(id);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch product');
     }
   }
 );
 
 export const createProduct = createAsyncThunk<Product, Partial<Product>>(
   'product/create',
   async (payload, { rejectWithValue }) => {
     try {
       return await productApi.create(payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to create product');
     }
   }
 );
 
 export const updateProduct = createAsyncThunk<Product, { id: string; payload: Partial<Product> }>(
   'product/update',
   async ({ id, payload }, { rejectWithValue }) => {
     try {
       return await productApi.update(id, payload);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update product');
     }
   }
 );
 
 export const deleteProduct = createAsyncThunk<string, string>(
   'product/delete',
   async (id, { rejectWithValue }) => {
     try {
       await productApi.delete(id);
       return id;
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to delete product');
     }
   }
 );
 
 export const bulkCreateProducts = createAsyncThunk<Product[], Partial<Product>[]>(
   'product/bulkCreate',
   async (products, { rejectWithValue }) => {
     try {
       return await productApi.bulkCreate(products);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to bulk create products');
     }
   }
 );