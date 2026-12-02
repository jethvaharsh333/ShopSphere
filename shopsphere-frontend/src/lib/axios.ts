import { handleApiError } from "@/utils/errorHandler";
import axios from "axios";
// import { Navigate } from "react-router-dom";

const rawBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
export const apiBaseUrl = rawBaseUrl.endsWith("/") ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("access");
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let isSetup = false;

type InterceptorStore = {
  dispatch: (action: { type: string }) => unknown;
};

export const setupInterceptors = (store: InterceptorStore) => {
  if (isSetup) return;
  isSetup = true;

  // Response interceptor
  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config || {};
      const requestUrl = originalRequest.url || "";
      const publicAuthPaths = [
        "/auth/login/",
        "/auth/register/",
        "/auth/verify-email/",
        "/auth/resend-verification/",
        "/auth/forgot-password/",
        "/auth/reset-password/",
        "/auth/refresh/",
      ];
      const isPublicAuthRequest = publicAuthPaths.some((path) =>
        requestUrl.includes(path)
      );

      if (
        error.response?.status === 401 &&
        !isPublicAuthRequest &&
        !originalRequest._retry
      ) {
        originalRequest._retry = true; // Mark as retried

        try {
          const refreshToken = localStorage.getItem("refresh");
          if (!refreshToken) {
            throw new Error("No refresh token available");
          }

          const response = await axios.post(
            `${apiBaseUrl}/auth/refresh/`,
            { refresh: refreshToken }
          );

          const { access, refresh } = response.data;

          localStorage.setItem("access", access);
          if (refresh) {
            localStorage.setItem("refresh", refresh);
          }

          // Update header and retry original request
          originalRequest.headers.Authorization = `Bearer ${access}`;
          return api(originalRequest);

        } catch (refreshError) {
          // Refresh failed → Clear everything and force logout
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");

          store.dispatch({ type: "auth/logout/fulfilled" });
          handleApiError(refreshError);

          // Dispatch logout action if possible, or just redirect
          // if (store && store.dispatch) {
          //   // We can't import logoutUser here because of circular dependency.
          //   // But we can dispatch a generic action or just rely on the redirect.
          //   // If we really need the thunk side-effects, we can try to dynamically import it,
          //   // but 'window.location.href' is the safest "hard" logout.
          //   // dispatching 'auth/logout/fulfilled' might be enough to clear state if the reducer listens to it,
          //   // but standard async thunks use generated types.
          //   // Best to just redirect for now as it's a critical failure.
          //   // <Navigate
            window.location.href = "/login";
          // } else {
          //   window.location.href = "/login";
          // }

          return Promise.reject(refreshError);
        }
      }
      
      if (!isPublicAuthRequest) {
        handleApiError(error);
      }
      return Promise.reject(error);
    }
  );
};

export default api;