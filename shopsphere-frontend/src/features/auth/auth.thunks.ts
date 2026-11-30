import { createAsyncThunk } from "@reduxjs/toolkit";
import { authApi } from "./services/auth.api";
import type {
  ApiErrorPayload,
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  RegisterRequest,
  RegisterResponse,
  ResendVerificationRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
} from "./auth.types";
import { persistor } from "@/app/store";
import { resetCart } from "../customer/cart/cart.slice";
import { resetWishlist } from "../customer/wishlist/wishlist.slice";
import { resetProfile } from "../customer/profile/profile.slice";
import { fetchCart } from "../customer/cart/cart.thunks";
import { fetchWishlist } from "../customer/wishlist/wishlist.thunks";

const toErrorPayload = (
  error: any,
  fallback: string
): ApiErrorPayload => {
  const data = error?.response?.data;
  if (data && typeof data === "object") return data;
  if (typeof data === "string" && data.trim()) return { detail: data };
  return { detail: error?.message || fallback };
};

export const loginUser = createAsyncThunk<
  AuthResponse,
  LoginRequest,
  { rejectValue: ApiErrorPayload }
>("auth/login", async (credentials, { dispatch, rejectWithValue }) => {
  try {
    const response = await authApi.login(credentials);
    localStorage.setItem("access", response.access);
    localStorage.setItem("refresh", response.refresh);

    dispatch(fetchCart());
    dispatch(fetchWishlist());

    return response;
  } catch (error: any) {
    return rejectWithValue(toErrorPayload(error, "Login failed"));
  }
});

export const registerUser = createAsyncThunk<
  RegisterResponse,
  RegisterRequest,
  { rejectValue: ApiErrorPayload }
>("auth/register", async (credentials, { rejectWithValue }) => {
  try {
    return await authApi.register(credentials);
  } catch (error: any) {
    return rejectWithValue(toErrorPayload(error, "Registration failed"));
  }
});

export const verifyEmailUser = createAsyncThunk<
  MessageResponse,
  VerifyEmailRequest,
  { rejectValue: ApiErrorPayload }
>("auth/verifyEmail", async (payload, { rejectWithValue }) => {
  try {
    return await authApi.verifyEmail(payload);
  } catch (error: any) {
    return rejectWithValue(toErrorPayload(error, "Email verification failed"));
  }
});

export const resendVerificationUser = createAsyncThunk<
  MessageResponse,
  ResendVerificationRequest,
  { rejectValue: ApiErrorPayload }
>("auth/resendVerification", async (payload, { rejectWithValue }) => {
  try {
    return await authApi.resendVerification(payload);
  } catch (error: any) {
    return rejectWithValue(
      toErrorPayload(error, "Could not resend verification email")
    );
  }
});

export const forgotPasswordUser = createAsyncThunk<
  MessageResponse,
  ForgotPasswordRequest,
  { rejectValue: ApiErrorPayload }
>("auth/forgotPassword", async (payload, { rejectWithValue }) => {
  try {
    return await authApi.forgotPassword(payload);
  } catch (error: any) {
    return rejectWithValue(
      toErrorPayload(error, "Could not send password reset email")
    );
  }
});

export const resetPasswordUser = createAsyncThunk<
  MessageResponse,
  ResetPasswordRequest,
  { rejectValue: ApiErrorPayload }
>("auth/resetPassword", async (payload, { rejectWithValue }) => {
  try {
    return await authApi.resetPassword(payload);
  } catch (error: any) {
    return rejectWithValue(toErrorPayload(error, "Password reset failed"));
  }
});

export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, thunkAPI) => {
    try {
      await authApi.logout();

      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      thunkAPI.dispatch(resetCart());
      thunkAPI.dispatch(resetWishlist());
      thunkAPI.dispatch(resetProfile());

      persistor.purge();
      return true;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.message || "Logout failed");
    }
  }
);
