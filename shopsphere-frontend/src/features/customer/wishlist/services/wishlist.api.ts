import api from "@/lib/axios";
import type { WishlistItem } from "@/features/admin/types";

export const wishlistApi = {
  getByUser: async (): Promise<WishlistItem[]> => {
    const { data } = await api.get<WishlistItem[]>(`/interactions/wishlist/`);
    return data;
  },

  addItem: async (productId: string): Promise<WishlistItem> => {
    const { data } = await api.post<WishlistItem>("/interactions/wishlist/", {
      productId,
    });
    return data;
  },

  removeItem: async (wishlistId: string): Promise<boolean> => {
    try {
      await api.delete(`/interactions/wishlist/${wishlistId}/`);
      return true;
    } catch (error) {
      console.error("Failed to remove wishlist item:", error);
      return false;
    }
  },
};
