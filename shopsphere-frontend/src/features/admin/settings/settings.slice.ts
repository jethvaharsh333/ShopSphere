 import { createSlice } from '@reduxjs/toolkit';
 import { fetchSettings, updateSetting, createSetting } from './settings.thunks';
 import type { SiteSetting, OperationState } from '../types';
 
 interface SettingsState {
   list: OperationState<SiteSetting[]>;
   update: OperationState<SiteSetting>;
   create: OperationState<SiteSetting>;
 }
 
 const initialState: SettingsState = {
   list: { loading: false, error: null, data: [] },
   update: { loading: false, error: null },
   create: { loading: false, error: null },
 };
 
 const settingsSlice = createSlice({
   name: 'settings',
   initialState,
   reducers: {},
   extraReducers: (builder) => {
     builder.addCase(fetchSettings.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchSettings.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchSettings.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(updateSetting.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(updateSetting.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((s) =>
         s.settingId === action.payload.settingId ? action.payload : s
       );
     });
     builder.addCase(updateSetting.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
 
     builder.addCase(createSetting.pending, (state) => {
       state.create.loading = true;
       state.create.error = null;
     });
     builder.addCase(createSetting.fulfilled, (state, action) => {
       state.create.loading = false;
       state.list.data = [...(state.list.data || []), action.payload];
     });
     builder.addCase(createSetting.rejected, (state, action) => {
       state.create.loading = false;
       state.create.error = action.payload as string;
     });
   },
 });
 
 export default settingsSlice.reducer;