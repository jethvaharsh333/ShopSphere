import { useAppDispatch, useAppSelector } from '@/hooks';
import { fetchProfile, updateProfile, fetchAddresses, addAddress, updateAddress, deleteAddress } from './profile.thunks';
import type { User, Address } from '@/features/admin/types';

export const useProfile = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.profile);

  return {
    profile: state.profile.data,
    loadingProfile: state.profile.loading,
    errorProfile: state.profile.error,
    updatingProfile: state.updateProfile.loading,

    addresses: state.addresses.data ?? [],
    loadingAddresses: state.addresses.loading,
    savingAddress: state.saveAddress.loading,

    loadProfile: (userId: string) => dispatch(fetchProfile(userId)),
    editProfile: (userId: string, payload: Partial<User>) => dispatch(updateProfile({ userId, payload })),
    loadAddresses: (userId: string) => dispatch(fetchAddresses(userId)),
    createAddress: (address: Omit<Address, 'addressId'>) => dispatch(addAddress(address)),
    editAddress: (addressId: string, payload: Partial<Address>) => dispatch(updateAddress({ addressId, payload })),
    removeAddress: (addressId: string) => dispatch(deleteAddress(addressId)),
  };
};
