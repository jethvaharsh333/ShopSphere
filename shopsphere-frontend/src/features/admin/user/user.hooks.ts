 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchUsers, fetchUserById, toggleUserActive, deleteUser } from './user.thunks';
 import { clearSelectedUser } from './user.slice';
 
 export const useUsers = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.user);
 
   return {
     users: state.list.data || [],
     selectedUser: state.selected.data,
     loadingList: state.list.loading,
     loadingSelected: state.selected.loading,
     loadingUpdate: state.update.loading,
     loadingDelete: state.delete.loading,
     errorList: state.list.error,
     errorSelected: state.selected.error,
 
     loadUsers: () => dispatch(fetchUsers()),
     loadUser: (id: string) => dispatch(fetchUserById(id)),
     blockUser: (id: string) => dispatch(toggleUserActive({ id, isActive: false })),
     unblockUser: (id: string) => dispatch(toggleUserActive({ id, isActive: true })),
     removeUser: (id: string) => dispatch(deleteUser(id)),
     clearSelected: () => dispatch(clearSelectedUser()),
   };
 };