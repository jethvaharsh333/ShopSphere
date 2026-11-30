import { createSlice } from "@reduxjs/toolkit";
import {
  forgotPasswordUser,
  loginUser,
  logoutUser,
  registerUser,
  resendVerificationUser,
  resetPasswordUser,
  verifyEmailUser,
} from "./auth.thunks";
import type { AuthState } from "./auth.types";
import { getAuthErrorMessage } from "./auth.utils";

const initialState: AuthState = {
  user: null,
  access: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder.addCase(loginUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.access = action.payload.access;
    });
    builder.addCase(loginUser.rejected, (state, action) => {
      state.loading = false;
      state.error = getAuthErrorMessage(action.payload);
    });

    // Register (does not authenticate until email is verified)
    builder.addCase(registerUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(registerUser.fulfilled, (state) => {
      state.loading = false;
    });
    builder.addCase(registerUser.rejected, (state, action) => {
      state.loading = false;
      state.error = getAuthErrorMessage(action.payload);
    });

    // Verify email
    builder.addCase(verifyEmailUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(verifyEmailUser.fulfilled, (state) => {
      state.loading = false;
    });
    builder.addCase(verifyEmailUser.rejected, (state, action) => {
      state.loading = false;
      state.error = getAuthErrorMessage(action.payload);
    });

    // Resend verification
    builder.addCase(resendVerificationUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(resendVerificationUser.fulfilled, (state) => {
      state.loading = false;
    });
    builder.addCase(resendVerificationUser.rejected, (state, action) => {
      state.loading = false;
      state.error = getAuthErrorMessage(action.payload);
    });

    // Forgot password
    builder.addCase(forgotPasswordUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(forgotPasswordUser.fulfilled, (state) => {
      state.loading = false;
    });
    builder.addCase(forgotPasswordUser.rejected, (state, action) => {
      state.loading = false;
      state.error = getAuthErrorMessage(action.payload);
    });

    // Reset password
    builder.addCase(resetPasswordUser.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(resetPasswordUser.fulfilled, (state) => {
      state.loading = false;
    });
    builder.addCase(resetPasswordUser.rejected, (state, action) => {
      state.loading = false;
      state.error = getAuthErrorMessage(action.payload);
    });

    // Logout
    builder.addCase(logoutUser.fulfilled, (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.access = null;
    });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
