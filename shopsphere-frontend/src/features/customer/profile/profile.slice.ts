import { createSlice } from '@reduxjs/toolkit';
import type { User, Address, OperationState } from '@/features/admin/types';
import { fetchProfile, updateProfile, fetchAddresses, addAddress, updateAddress, deleteAddress } from './profile.thunks';

interface ProfileState {
  profile: OperationState<User | null>;
  updateProfile: OperationState;
  addresses: OperationState<Address[]>;
  saveAddress: OperationState;
}

const initialState: ProfileState = {
  profile: { loading: false, error: null, data: null },
  updateProfile: { loading: false, error: null },
  addresses: { loading: false, error: null, data: [] },
  saveAddress: { loading: false, error: null },
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    resetProfile(state){
      state.profile = { loading: false, error: null, data: null };
      state.addresses = { loading: false, error: null, data: [] };
    },
  },
  extraReducers: (builder) => {
    // Fetch profile
    builder.addCase(fetchProfile.pending, (s) => { s.profile.loading = true; s.profile.error = null; });
    builder.addCase(fetchProfile.fulfilled, (s, a) => { s.profile.loading = false; s.profile.data = a.payload; });
    builder.addCase(fetchProfile.rejected, (s, a) => { s.profile.loading = false; s.profile.error = a.payload as string; });

    // Update profile
    builder.addCase(updateProfile.pending, (s) => { s.updateProfile.loading = true; s.updateProfile.error = null; });
    builder.addCase(updateProfile.fulfilled, (s, a) => { s.updateProfile.loading = false; s.profile.data = a.payload; });
    builder.addCase(updateProfile.rejected, (s, a) => { s.updateProfile.loading = false; s.updateProfile.error = a.payload as string; });

    // Fetch addresses
    builder.addCase(fetchAddresses.pending, (s) => { s.addresses.loading = true; s.addresses.error = null; });
    builder.addCase(fetchAddresses.fulfilled, (s, a) => { s.addresses.loading = false; s.addresses.data = a.payload; });
    builder.addCase(fetchAddresses.rejected, (s, a) => { s.addresses.loading = false; s.addresses.error = a.payload as string; });

    // Add address
    builder.addCase(addAddress.pending, (s) => { s.saveAddress.loading = true; s.saveAddress.error = null; });
    builder.addCase(addAddress.fulfilled, (s, a) => { s.saveAddress.loading = false; s.addresses.data?.push(a.payload); });
    builder.addCase(addAddress.rejected, (s, a) => { s.saveAddress.loading = false; s.saveAddress.error = a.payload as string; });

    // Update address
    builder.addCase(updateAddress.fulfilled, (s, a) => {
      s.addresses.data = s.addresses.data?.map((addr) => addr.addressId === a.payload.addressId ? a.payload : addr);
    });

    // Delete address
    builder.addCase(deleteAddress.fulfilled, (s, a) => {
      s.addresses.data = s.addresses.data?.filter((addr) => addr.addressId !== a.payload);
    });
  },
});

export const {resetProfile} = profileSlice.actions;
export default profileSlice.reducer;
