import { RootState } from "@/app/store";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

interface ProtectedRoutesProps {
  allowedRoles?: ("admin" | "customer")[];
}

const ProtectedRoutes = ({ allowedRoles }: ProtectedRoutesProps) => {
  
  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );
  const location = useLocation();

  if (!isAuthenticated) {
    toast.error("Please login to continue", {
      duration: 3000,
      position: "top-right",
    });
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user?.userType as any)) {
    toast.error("You are not authorized", {
      duration: 3000,
      position: "top-right",
    });
    return (
      <Navigate
        to="/products"
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  }

  return <Outlet />;
};

export default ProtectedRoutes;
