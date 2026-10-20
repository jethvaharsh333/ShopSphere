import { createSlice } from '@reduxjs/toolkit';

interface RecentlyViewedState {
  productIds: string[];
}

const MAX_ITEMS = 10;

const loadFromStorage = (): string[] => {
  try {
    const stored = localStorage.getItem('recentlyViewed');
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const initialState: RecentlyViewedState = {
  productIds: loadFromStorage(),
};

const recentlyViewedSlice = createSlice({
  name: 'recentlyViewed',
  initialState,
  reducers: {
    addRecentlyViewed(state, action: { payload: string }) {
      state.productIds = [
        action.payload,
        ...state.productIds.filter((id) => id !== action.payload),
      ].slice(0, MAX_ITEMS);
      localStorage.setItem('recentlyViewed', JSON.stringify(state.productIds));
    },
    clearRecentlyViewed(state) {
      state.productIds = [];
      localStorage.removeItem('recentlyViewed');
    },
  },
});

export const { addRecentlyViewed, clearRecentlyViewed } = recentlyViewedSlice.actions;
export default recentlyViewedSlice.reducer;
