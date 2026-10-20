// import { createAsyncThunk } from "@reduxjs/toolkit";
// import { reviewApi } from "./services/review.api";
// import type { ProductReview } from "@/features/admin/types";
// import {handleApiError} from "@/utils/errorHandler";

// export const fetchProductReviews = createAsyncThunk<ProductReview[], string>(
//   "review/fetchByProduct",
//   async (productId, { rejectWithValue }) => {
//     try {
//       return await reviewApi.getByProduct(productId);
//     } catch (err: any) {
//       console.log(err);
//       handleApiError(err.response); // Show toast notifications
//       return rejectWithValue(err.response?.data || err.message);
//     }
//   },
// );

// export const createReview = createAsyncThunk<
//   ProductReview,
//   { productId: string; rating: number; title?: string; comment?: string }
// >("review/create", async (payload, { rejectWithValue }) => {
//   try {
//     return await reviewApi.create(payload);
//   } catch (err: any) {
//     console.log(err);
//     handleApiError(err); // Show toast notifications
//     return rejectWithValue(err.response?.data || err.message);
//   }
// });

// export const deleteReview = createAsyncThunk<string, string>(
//   "review/delete",
//   async (reviewId, { rejectWithValue }) => {
//     try {
//       await reviewApi.delete(reviewId);
//       return reviewId;
//     } catch (err: any) {
//       return rejectWithValue(
//         err.response?.data?.message || err.message || "Failed to delete review",
//       );
//     }
//   },
// );


import { createAsyncThunk } from "@reduxjs/toolkit";
import { reviewApi } from "./services/review.api";
import type { ProductReview, AdminProductReview } from "@/features/admin/types";
import { handleApiError } from "@/utils/errorHandler";

export const fetchProductReviews = createAsyncThunk<ProductReview[], string>(
  "review/fetchByProduct",
  async (productId, { rejectWithValue }) => {
    try {
      return await reviewApi.getByProduct(productId);
    } catch (err: any) {
      handleApiError(err);
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

/** New: Admin Fetch All */
export const adminFetchAllReviews = createAsyncThunk<AdminProductReview[]>(
  "review/adminFetchAll",
  async (_, { rejectWithValue }) => {
    try {
      return await reviewApi.adminGetAll();
    } catch (err: any) {
      handleApiError(err);
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);

export const createReview = createAsyncThunk<
  ProductReview,
  { productId: string; rating: number; title?: string; comment?: string }
>("review/create", async (payload, { rejectWithValue }) => {
  try {
    return await reviewApi.create(payload);
  } catch (err: any) {
    handleApiError(err); 
    return rejectWithValue(err.response?.data || err.message);
  }
});

/** New: Update/Moderate Review */
export const updateReview = createAsyncThunk<
  ProductReview | AdminProductReview,
  { reviewId: string; data: Partial<AdminProductReview> }
>("review/update", async ({ reviewId, data }, { rejectWithValue }) => {
  try {
    // This handles both Customer edits and Admin moderation
    return await reviewApi.update(reviewId, data);
  } catch (err: any) {
    handleApiError(err);
    return rejectWithValue(err.response?.data || err.message);
  }
});

export const deleteReview = createAsyncThunk<string, string>(
  "review/delete",
  async (reviewId, { rejectWithValue }) => {
    try {
      await reviewApi.delete(reviewId);
      return reviewId;
    } catch (err: any) {
      handleApiError(err);
      return rejectWithValue(err.response?.data || err.message);
    }
  }
);