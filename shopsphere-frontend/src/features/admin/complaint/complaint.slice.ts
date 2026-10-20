 import { createSlice } from '@reduxjs/toolkit';
 import { fetchComplaints, fetchComplaintById, updateComplaintStatus } from './complaint.thunks';
 import type { Complaint, OperationState } from '../types';
 
 interface ComplaintState {
   list: OperationState<Complaint[]>;
   selected: OperationState<Complaint | null>;
   update: OperationState<Complaint>;
 }
 
 const initialState: ComplaintState = {
   list: { loading: false, error: null, data: [] },
   selected: { loading: false, error: null, data: null },
   update: { loading: false, error: null },
 };
 
 const complaintSlice = createSlice({
   name: 'complaint',
   initialState,
   reducers: {
     clearSelectedComplaint(state) {
       state.selected = { loading: false, error: null, data: null };
     },
   },
   extraReducers: (builder) => {
     builder.addCase(fetchComplaints.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchComplaints.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchComplaints.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(fetchComplaintById.pending, (state) => {
       state.selected.loading = true;
       state.selected.error = null;
     });
     builder.addCase(fetchComplaintById.fulfilled, (state, action) => {
       state.selected.loading = false;
       state.selected.data = action.payload;
     });
     builder.addCase(fetchComplaintById.rejected, (state, action) => {
       state.selected.loading = false;
       state.selected.error = action.payload as string;
     });
 
     builder.addCase(updateComplaintStatus.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(updateComplaintStatus.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((c) =>
         c.complaintId === action.payload.complaintId ? action.payload : c
       );
       if (state.selected.data?.complaintId === action.payload.complaintId) {
         state.selected.data = action.payload;
       }
     });
     builder.addCase(updateComplaintStatus.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
   },
 });
 
 export const { clearSelectedComplaint } = complaintSlice.actions;
 export default complaintSlice.reducer;