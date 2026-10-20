import api from '@/lib/axios';
import type { User, Address } from '@/features/admin/types';

export const profileApi = {
  getProfile: async (userId: string): Promise<User> => {
    const { data } = await api.get<User>(`/users/profile/`);
    return data;
  },

  updateProfile: async (payload: Partial<User>, userId?: string): Promise<User> => {
    const { data } = await api.patch<User>(`/users/profile/`, payload);
    return data;
  },

  getAddresses: async (userId: string): Promise<Address[]> => {
    const { data } = await api.get<Address[]>(`/users/addresses/`);
    return data;
  },

  addAddress: async (address: Omit<Address, 'addressId'>): Promise<Address> => {    
    const { data } = await api.post<Address>('/users/addresses/', address);
    return data;
  },

  updateAddress: async (addressId: string, payload: Partial<Address>): Promise<Address> => {
    const { data } = await api.patch<Address>(`/users/addresses/${addressId}/`, payload);
    return data;
  },

  deleteAddress: async (addressId: string): Promise<void> => {
    await api.delete(`/users/addresses/${addressId}/`);
  },
};
