 import { createSlice } from '@reduxjs/toolkit';
 import { fetchUsers, fetchUserById, toggleUserActive, deleteUser } from './user.thunks';
 import type { User, OperationState } from '../types';
 
 interface UserState {
   list: OperationState<User[]>;
   selected: OperationState<User | null>;
   update: OperationState<User>;
   delete: OperationState<string>;
 }
 
 const initialState: UserState = {
   list: { loading: false, error: null, data: [] },
   selected: { loading: false, error: null, data: null },
   update: { loading: false, error: null },
   delete: { loading: false, error: null },
 };
 
 const userSlice = createSlice({
   name: 'user',
   initialState,
   reducers: {
     clearSelectedUser(state) {
       state.selected = { loading: false, error: null, data: null };
     },
   },
   extraReducers: (builder) => {
     builder.addCase(fetchUsers.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchUsers.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchUsers.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(fetchUserById.pending, (state) => {
       state.selected.loading = true;
       state.selected.error = null;
     });
     builder.addCase(fetchUserById.fulfilled, (state, action) => {
       state.selected.loading = false;
       state.selected.data = action.payload;
     });
     builder.addCase(fetchUserById.rejected, (state, action) => {
       state.selected.loading = false;
       state.selected.error = action.payload as string;
     });
 
     builder.addCase(toggleUserActive.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(toggleUserActive.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((u) =>
         u.userId === action.payload.userId ? action.payload : u
       );
     });
     builder.addCase(toggleUserActive.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
 
     builder.addCase(deleteUser.pending, (state) => {
       state.delete.loading = true;
       state.delete.error = null;
     });
     builder.addCase(deleteUser.fulfilled, (state, action) => {
       state.delete.loading = false;
       state.list.data = state.list.data?.filter((u) => u.userId !== action.payload);
     });
     builder.addCase(deleteUser.rejected, (state, action) => {
       state.delete.loading = false;
       state.delete.error = action.payload as string;
     });
   },
 });
 
 export const { clearSelectedUser } = userSlice.actions;
 export default userSlice.reducer;