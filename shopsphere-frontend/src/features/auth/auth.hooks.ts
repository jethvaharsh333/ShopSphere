 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { loginUser, registerUser, logoutUser } from './auth.thunks';
 import { clearAuthError } from './auth.slice';
 import type { LoginRequest, RegisterRequest } from './auth.types';
 
 export const useAuth = () => {
   const dispatch = useAppDispatch();
   const { user, isAuthenticated, loading, error } = useAppSelector((state) => state.auth);
 
   return {
     user,
     isAuthenticated,
     loading,
     error,
     isAdmin: user?.userType === 'admin',
 
     login: (creds: LoginRequest) => dispatch(loginUser(creds)).unwrap(),
     register: (creds: RegisterRequest) => dispatch(registerUser(creds)).unwrap(),
     logout: () => dispatch(logoutUser()),
     clearError: () => dispatch(clearAuthError()),
   };
 };