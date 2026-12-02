import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/hooks";
import {
  forgotPasswordUser,
  loginUser,
  logoutUser,
  registerUser,
  resendVerificationUser,
  resetPasswordUser,
  verifyEmailUser,
} from "./auth.thunks";
import { clearAuthError } from "./auth.slice";
import type {
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResendVerificationRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
} from "./auth.types";

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, loading, error } = useAppSelector(
    (state) => state.auth
  );

  return {
    user,
    isAuthenticated,
    loading,
    error,
    isAdmin: user?.userType === "admin",

    login: (creds: LoginRequest) => dispatch(loginUser(creds)).unwrap(),
    register: (creds: RegisterRequest) =>
      dispatch(registerUser(creds)).unwrap(),
    verifyEmail: (payload: VerifyEmailRequest) =>
      dispatch(verifyEmailUser(payload)).unwrap(),
    resendVerification: (payload: ResendVerificationRequest) =>
      dispatch(resendVerificationUser(payload)).unwrap(),
    forgotPassword: (payload: ForgotPasswordRequest) =>
      dispatch(forgotPasswordUser(payload)).unwrap(),
    resetPassword: (payload: ResetPasswordRequest) =>
      dispatch(resetPasswordUser(payload)).unwrap(),
    logout: () => dispatch(logoutUser()),
    clearError: () => dispatch(clearAuthError()),
  };
};

export const useLogout = () => {
  const dispatch = useAppDispatch();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await dispatch(logoutUser()).unwrap();
    } catch {
      // The auth slice exposes the failure; keep the current session intact.
    } finally {
      setIsLoggingOut(false);
    }
  };

  return { isLoggingOut, logout };
};
