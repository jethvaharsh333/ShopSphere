// import api from '@/lib/axios';
// import type { ProductReview } from '@/features/admin/types';

// export const reviewApi = {
//   getByProduct: async (productId: string): Promise<ProductReview[]> => {
//     const { data } = await api.get<ProductReview[]>(`/interactions/reviews?productId=${productId}`);
//     return data;
//   },

//   create: async (review: {
//     productId: string;
//     rating: number;
//     title?: string;
//     comment?: string;
//   }): Promise<ProductReview> => {
//     const { data } = await api.post<ProductReview>('/interactions/reviews/', review);
//     return data;
//   },

//   delete: async (reviewId: string): Promise<void> => {
//     await api.delete(`/productReviews/${reviewId}`);
//   },
// };

import api from '@/lib/axios';
import type { ProductReview, AdminProductReview } from '@/features/admin/types';

export const reviewApi = {
  // --- CUSTOMER APIS ---

  /** Get approved reviews for a specific product */
  getByProduct: async (productId: string): Promise<ProductReview[]> => {
    const { data } = await api.get<ProductReview[]>(`/interactions/reviews/`, {
      params: { product_id: productId } // Matches your Django query_params.get('product_id')
    });
    return data;
  },

  /** Submit a new review */
  create: async (reviewData: {
    productId: string;
    rating: number;
    title?: string;
    comment?: string;
  }): Promise<ProductReview> => {
    // Note: ensure keys match your Serializer (product_id vs productId) 
    // unless you use camel-case middleware
    const { data } = await api.post<ProductReview>('/interactions/reviews/', reviewData);
    return data;
  },

  /** Update an existing review (triggers re-moderation) */
  update: async (reviewId: string, reviewData: Partial<ProductReview>): Promise<ProductReview> => {
    const { data } = await api.patch<ProductReview>(`/interactions/reviews/${reviewId}/`, reviewData);
    return data;
  },

  // --- ADMIN APIS ---

  /** Admin: Get all reviews with moderation details and user IDs */
  adminGetAll: async (): Promise<AdminProductReview[]> => {
    const { data } = await api.get<AdminProductReview[]>('/interactions/reviews/', {
      params: { status: 'pending' } // This triggers the filter in Django
    });
    return data;
  },

  /** Admin: Moderate a review (Approve/Reject/Add Notes) */
  adminModerate: async (
    reviewId: string, 
    moderationData: { moderation_status: 'approved' | 'rejected'; moderation_notes?: string }
  ): Promise<AdminProductReview> => {
    const { data } = await api.patch<AdminProductReview>(`/interactions/reviews/${reviewId}/`, moderationData);
    return data;
  },

  /** Delete a review (Admin or Owner) */
  delete: async (reviewId: string): Promise<void> => {
    await api.delete(`/interactions/reviews/${reviewId}/`);
  },
};
