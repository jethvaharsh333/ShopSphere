// import { useAppDispatch, useAppSelector } from "@/hooks";
// import {
//   fetchProductReviews,
//   createReview,
//   deleteReview,
// } from "./review.thunks";

// export const useReviews = () => {
//   const dispatch = useAppDispatch();
//   const state = useAppSelector((s) => s.review);

//   const reviews = state.list.data ?? [];
//   const avgRating =
//     reviews.length > 0
//       ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
//       : 0;

//   return {
//     reviews,
//     loading: state.list.loading,
//     error: state.list.error,
//     creating: state.create.loading,
//     averageRating: Math.round(avgRating * 10) / 10,
//     totalReviews: reviews.length,

//     loadReviews: (productId: string) =>
//       dispatch(fetchProductReviews(productId)),
//     addReview: (data: {
//       productId: string;
//       rating: number;
//       title?: string;
//       comment?: string;
//     }) => dispatch(createReview(data)),
//     removeReview: (reviewId: string) => dispatch(deleteReview(reviewId)),
//   };
// };


import { useAppDispatch, useAppSelector } from "@/hooks";
import {
  fetchProductReviews,
  adminFetchAllReviews,
  createReview,
  updateReview,
  deleteReview,
} from "./review.thunks";
import type { AdminProductReview } from "@/features/admin/types";

export const useReviews = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.review);

  const reviews = state.list.data ?? [];
  
  // Calculate average rating only for approved reviews (if admin data is mixed)
  const approvedReviews = reviews.filter(r => 
    !('moderationStatus' in r) || r.moderationStatus === 'approved'
  );

  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length
      : 0;

  return {
    // Data & States
    reviews,
    loading: state.list.loading,
    error: state.list.error,
    creating: state.create.loading,
    updating: state.update.loading,
    
    // Stats
    averageRating: Math.round(avgRating * 10) / 10,
    totalReviews: reviews.length,

    // --- Customer Actions ---
    loadReviews: (productId: string) =>
      dispatch(fetchProductReviews(productId)),
      
    addReview: (data: {
      productId: string;
      rating: number;
      title?: string;
      comment?: string;
    }) => dispatch(createReview(data)),

    // --- Admin & General Actions ---
    loadAllReviews: () => 
      dispatch(adminFetchAllReviews()),

    /** 
     * Handles both User edits (text changes) 
     * and Admin moderation (status/notes updates) 
     */
    editReview: (reviewId: string, data: Partial<AdminProductReview>) =>
      dispatch(updateReview({ reviewId, data })),

    removeReview: (reviewId: string) => 
      dispatch(deleteReview(reviewId)),
  };
};
