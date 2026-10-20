// hooks/useProtectedAction.ts
import { useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/auth.hooks';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

interface ProtectedActionOptions {
  message?: string;
  description?: string;
  requireAuth?: boolean;
  allowedRoles?: Array<'admin' | 'customer'>;
  redirectTo?: string;
  actionData?: any; // For storing additional data like productId
  actionType?: string; // To identify what action to perform after login
}

interface ProtectedActionResult {
  execute: <T>(action: () => T, options?: ProtectedActionOptions) => T | false;
  executeWithData: <T>(
    action: (data: any) => T, 
    data: any, 
    options?: ProtectedActionOptions
  ) => T | false;
  requiresAuth: (options?: ProtectedActionOptions) => boolean;
}

export const useProtectedAction = (): ProtectedActionResult => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const requiresAuth = useCallback((options?: ProtectedActionOptions): boolean => {
    const { requireAuth = true, allowedRoles } = options || {};
    
    if (!requireAuth) return false;
    if (!isAuthenticated) return true;
    if (allowedRoles && !allowedRoles.includes(user?.userType as any)) {
      return true; // Needs authorization
    }
    return false;
  }, [isAuthenticated, user]);

  const execute = useCallback(<T,>(
    action: () => T, 
    options?: ProtectedActionOptions
  ): T | false => {
    const {
      message = t('auth.login_required'),
      description = t('auth.login_to_continue'),
      redirectTo,
      actionData,
      actionType,
      allowedRoles
    } = options || {};

    // Check authentication
    if (!isAuthenticated) {
      const currentPath = location.pathname + location.search;
      
      navigate('/login', { 
        state: { 
          from: redirectTo || currentPath,
          actionData,
          actionType,
          ...options
        } 
      });
      
      toast.info(message, { description });
      return false;
    }

    // Check role-based authorization
    if (allowedRoles && !allowedRoles.includes(user?.userType as any)) {
      toast.error(t('auth.unauthorized'), {
        description: t('auth.insufficient_permissions'),
      });
      navigate('/unauthorized', { replace: true });
      return false;
    }

    // Execute the action if authenticated and authorized
    return action();
  }, [isAuthenticated, user, location, navigate, t]);

  const executeWithData = useCallback(<T,>(
    action: (data: any) => T, 
    data: any, 
    options?: ProtectedActionOptions
  ): T | false => {
    return execute(() => action(data), { ...options, actionData: data });
  }, [execute]);

  return { execute, executeWithData, requiresAuth };
};