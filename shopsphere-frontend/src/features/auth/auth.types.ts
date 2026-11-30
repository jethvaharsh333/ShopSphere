import type { User } from "../admin/types";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponse {
  message: string;
  email: string;
  emailSent?: boolean;
  retryAfter?: number;
}

export interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface MessageResponse {
  message: string;
  retryAfter?: number;
}

export interface ApiErrorPayload {
  detail?: string;
  message?: string;
  code?: string;
  email?: string;
  retryAfter?: number;
  [key: string]: unknown;
}

export interface AuthState {
  user: User | null;
  access: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}
