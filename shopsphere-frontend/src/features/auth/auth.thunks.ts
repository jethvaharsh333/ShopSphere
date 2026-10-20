import { createAsyncThunk } from "@reduxjs/toolkit";
import { authApi } from "./services/auth.api";
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
} from "./auth.types";
import { persistor } from "@/app/store";
import { useAppDispatch } from "@/hooks";
import { resetCart } from "../customer/cart/cart.slice";
import { resetWishlist } from "../customer/wishlist/wishlist.slice";
import { resetProfile } from "../customer/profile/profile.slice";
import { fetchCart } from "../customer/cart/cart.thunks";
import { fetchWishlist } from "../customer/wishlist/wishlist.thunks";

export const loginUser = createAsyncThunk<AuthResponse, LoginRequest>(
  "auth/login",
  async (credentials, { dispatch, rejectWithValue }) => {
    try {
      const response = await authApi.login(credentials);
      localStorage.setItem("access", response.access);
      localStorage.setItem("refresh", response.refresh);

      // Load user data
      dispatch(fetchCart());
      dispatch(fetchWishlist());

      return response;
    } catch (error: any) {
      console.log(error);
      return rejectWithValue(error.message || "Login failed");
    }
  },
);


export const registerUser = createAsyncThunk<AuthResponse, RegisterRequest>(
  "auth/register",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authApi.register(credentials);
      localStorage.setItem("access", response.access);
      localStorage.setItem("refresh", response.refresh);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || "Registration failed");
    }
  },
);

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
  },
);
