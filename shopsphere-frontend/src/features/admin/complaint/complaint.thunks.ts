 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { complaintApi } from './services/complaint.api';
 import type { Complaint, ComplaintStatus } from '../types';
 
 export const fetchComplaints = createAsyncThunk<Complaint[]>(
   'complaint/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await complaintApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch complaints');
     }
   }
 );
 
 export const fetchComplaintById = createAsyncThunk<Complaint, string>(
   'complaint/fetchById',
   async (id, { rejectWithValue }) => {
     try {
       return await complaintApi.getById(id);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch complaint');
     }
   }
 );
 
 export const updateComplaintStatus = createAsyncThunk<
   Complaint,
   { id: string; status: ComplaintStatus; adminNotes?: string }
 >(
   'complaint/updateStatus',
   async ({ id, status, adminNotes }, { rejectWithValue }) => {
     try {
       return await complaintApi.updateStatus(id, status, adminNotes);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update complaint');
     }
   }
 );