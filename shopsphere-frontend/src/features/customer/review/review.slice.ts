// import { createSlice } from '@reduxjs/toolkit';
// import type { ProductReview, OperationState } from '@/features/admin/types';
// import { fetchProductReviews, createReview, deleteReview } from './review.thunks';

// interface ReviewState {
//   list: OperationState<ProductReview[]>;
//   create: OperationState;
// }

// const initialState: ReviewState = {
//   list: { loading: false, error: null, data: [] },
//   create: { loading: false, error: null },
// };

// const reviewSlice = createSlice({
//   name: 'review',
//   initialState,
//   reducers: {
//     clearReviews(state) {
//       state.list = { loading: false, error: null, data: [] };
//     },
//   },
//   extraReducers: (builder) => {
//     builder.addCase(fetchProductReviews.pending, (s) => { s.list.loading = true; s.list.error = null; });
//     builder.addCase(fetchProductReviews.fulfilled, (s, a) => { s.list.loading = false; s.list.data = a.payload; });
//     builder.addCase(fetchProductReviews.rejected, (s, a) => { s.list.loading = false; s.list.error = a.payload as string; });

//     builder.addCase(createReview.pending, (s) => { s.create.loading = true; s.create.error = null; });
//     builder.addCase(createReview.fulfilled, (s, a) => { s.create.loading = false; s.list.data?.push(a.payload); });
//     builder.addCase(createReview.rejected, (s, a) => { s.create.loading = false; s.create.error = a.payload as string; });

//     builder.addCase(deleteReview.fulfilled, (s, a) => {
//       s.list.data = s.list.data?.filter((r) => r.reviewId !== a.payload);
//     });
//   },
// });

// export const { clearReviews } = reviewSlice.actions;
// export default reviewSlice.reducer;


import { createSlice } from '@reduxjs/toolkit';
import type { ProductReview, OperationState } from '@/features/admin/types';
import { 
  fetchProductReviews, 
  adminFetchAllReviews, 
  createReview, 
  updateReview, 
  deleteReview 
} from './review.thunks';

interface ReviewState {
  list: OperationState<ProductReview[]>;
  create: OperationState;
  update: OperationState; // Track update status separately
}

const initialState: ReviewState = {
  list: { loading: false, error: null, data: [] },
  create: { loading: false, error: null },
  update: { loading: false, error: null },
};

const reviewSlice = createSlice({
  name: 'review',
  initialState,
  reducers: {
    clearReviews(state) {
      state.list = { loading: false, error: null, data: [] };
    },
  },
  extraReducers: (builder) => {
    // Fetch (Handles both Customer and Admin list views)
    [fetchProductReviews, adminFetchAllReviews].forEach(thunk => {
      builder.addCase(thunk.pending, (s) => { s.list.loading = true; s.list.error = null; });
      builder.addCase(thunk.fulfilled, (s, a) => { s.list.loading = false; s.list.data = a.payload; });
      builder.addCase(thunk.rejected, (s, a) => { s.list.loading = false; s.list.error = a.payload as string; });
    });

    // Create
    builder.addCase(createReview.pending, (s) => { s.create.loading = true; s.create.error = null; });
    builder.addCase(createReview.fulfilled, (s, a) => { 
        s.create.loading = false; 
        s.list.data?.unshift(a.payload); // Add new review to top
    });
    builder.addCase(createReview.rejected, (s, a) => { s.create.loading = false; s.create.error = a.payload as string; });

    // Update (Moderation or Customer Edit)
    builder.addCase(updateReview.pending, (s) => { s.update.loading = true; s.update.error = null; });
    builder.addCase(updateReview.fulfilled, (s, a) => {
      s.update.loading = false;
      const index = s.list.data?.findIndex(r => r.reviewId === a.payload.reviewId);
      if (index !== undefined && index !== -1 && s.list.data) {
        s.list.data[index] = a.payload;
      }
    });
    builder.addCase(updateReview.rejected, (s, a) => { s.update.loading = false; s.update.error = a.payload as string; });

    // Delete
    builder.addCase(deleteReview.fulfilled, (s, a) => {
      s.list.data = s.list.data?.filter((r) => r.reviewId !== a.payload);
    });
  },
});

export const { clearReviews } = reviewSlice.actions;
export default reviewSlice.reducer;