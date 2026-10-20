import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/auth.hooks';
import toast from 'react-hot-toast';

export const useAuthAction = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const requireAuth = (action: () => unknown) => {
    if (isAuthenticated) return action();

    navigate('/login', {
      state: { from: location.pathname + location.search },
    });

    
    toast("Please login to continue", {
      icon: 'ⓘ',
    });

    return false;
  };

  return { requireAuth };
};
