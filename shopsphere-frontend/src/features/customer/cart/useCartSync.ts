import { useEffect } from "react";
import { useAppDispatch } from "@/hooks";
import { fetchCart } from "./cart.thunks";

/**
 * Hydrate the cart from the server and keep it fresh when the user returns
 * to this tab. The guest cookie is sent automatically by Axios.
 */
export const useCartSync = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const syncCart = () => {
      dispatch(fetchCart());
    };

    syncCart();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncCart();
      }
    };

    window.addEventListener("focus", syncCart);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", syncCart);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [dispatch]);
};
