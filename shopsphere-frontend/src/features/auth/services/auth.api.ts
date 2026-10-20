import api from "@/lib/axios";
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
} from "../auth.types";

export const authApi = {
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>("/auth/login/", credentials);
    return response.data;
  },

  register: async (credentials: RegisterRequest): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>(
      "/auth/register/",
      credentials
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
