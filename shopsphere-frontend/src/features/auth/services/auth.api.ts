import api from "@/lib/axios";
import type {
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  RegisterRequest,
  RegisterResponse,
  ResendVerificationRequest,
  ResetPasswordRequest,
  VerifyEmailRequest,
} from "../auth.types";

export const authApi = {
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/auth/login/", credentials);
    return response.data;
  },

  register: async (credentials: RegisterRequest): Promise<RegisterResponse> => {
    const response = await api.post<RegisterResponse>(
      "/auth/register/",
      credentials
    );
    return response.data;
  },

  verifyEmail: async (payload: VerifyEmailRequest): Promise<MessageResponse> => {
    const response = await api.post<MessageResponse>("/auth/verify-email/", payload);
    return response.data;
  },

  resendVerification: async (
    payload: ResendVerificationRequest
  ): Promise<MessageResponse> => {
    const response = await api.post<MessageResponse>(
      "/auth/resend-verification/",
      payload
    );
    return response.data;
  },

  forgotPassword: async (
    payload: ForgotPasswordRequest
  ): Promise<MessageResponse> => {
    const response = await api.post<MessageResponse>(
      "/auth/forgot-password/",
      payload
    );
    return response.data;
  },

  resetPassword: async (
    payload: ResetPasswordRequest
  ): Promise<MessageResponse> => {
    const response = await api.post<MessageResponse>(
      "/auth/reset-password/",
      payload
    );
    return response.data;
  },

  logout: async (): Promise<void> => {
    const refresh = localStorage.getItem("refresh");
    if (refresh) {
      await api.post("/auth/logout/", { refresh });
    }
  },
};
