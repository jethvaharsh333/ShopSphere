import { createAsyncThunk } from '@reduxjs/toolkit';
import { profileApi } from './services/profile.api';
import type { User, Address } from '@/features/admin/types';

export const fetchProfile = createAsyncThunk<User, string>(
  'profile/fetch',
  async (userId, { rejectWithValue }) => {
    try {
      return await profileApi.getProfile(userId);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch profile');
    }
  }
);

export const updateProfile = createAsyncThunk<User, { userId: string; payload: Partial<User> }>(
  'profile/update',
  async ({ userId, payload }, { rejectWithValue }) => {
    try {
      return await profileApi.updateProfile(payload);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to update profile');
    }
  }
);

export const fetchAddresses = createAsyncThunk<Address[], string>(
  'profile/fetchAddresses',
  async (userId, { rejectWithValue }) => {
    try {
      return await profileApi.getAddresses(userId);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch addresses');
    }
  }
);

export const addAddress = createAsyncThunk<Address, Omit<Address, 'addressId'>>(
  'profile/addAddress',
  async (address, { rejectWithValue }) => {
    try {
      return await profileApi.addAddress(address);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to add address');
    }
  }
);

export const updateAddress = createAsyncThunk<Address, { addressId: string; payload: Partial<Address> }>(
  'profile/updateAddress',
  async ({ addressId, payload }, { rejectWithValue }) => {
    try {
      return await profileApi.updateAddress(addressId, payload);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to update address');
    }
  }
);

export const deleteAddress = createAsyncThunk<string, string>(
  'profile/deleteAddress',
  async (addressId, { rejectWithValue }) => {
    try {
      await profileApi.deleteAddress(addressId);
      return addressId;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to delete address');
    }
  }
);
