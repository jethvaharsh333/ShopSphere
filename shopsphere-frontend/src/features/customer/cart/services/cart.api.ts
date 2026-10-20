import api from "@/lib/axios";
import type { CartItem } from "@/features/admin/types";

export const cartApi = {
  getByUser: async (): Promise<CartItem[]> => {
    const { data } = await api.get<CartItem[]>(`/interactions/cart/`);
    return data;
  },

  addItem: async (
    productId: string,
    quantity: number = 1,
  ): Promise<CartItem> => {
    const { data } = await api.post<CartItem>("/interactions/cart/", {
      productId,
      quantity,
    });
    return data;
  },

  updateQuantity: async (id: string, quantity: number): Promise<CartItem> => {
    const { data } = await api.patch<CartItem>(`/interactions/cart/${id}/`, {
      quantity,
    });
    return data;
  },

  removeItem: async (id: string): Promise<void> => {
    await api.delete(`/interactions/cart/${id}/`);
  },

  clearCart: async (): Promise<void> => {
    await api.delete(`/interactions/cart/clear/`);
  },
};
