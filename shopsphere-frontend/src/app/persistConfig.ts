// store/persistConfig.ts
import { PersistConfig } from 'redux-persist';
import storage from 'redux-persist/lib/storage';

// Custom persist configuration for auth
export const authPersistConfig: PersistConfig<any> = {
  key: 'auth',
  storage,
  whitelist: ['user', 'token', 'isAuthenticated'], // Only persist these fields from auth slice
};

// Custom persist configuration for cart
export const cartPersistConfig: PersistConfig<any> = {
  key: 'cart',
  storage,
  whitelist: ['items', 'totalPrice'], // Only persist cart items and total
};

// Custom persist configuration for wishlist
export const wishlistPersistConfig: PersistConfig<any> = {
  key: 'wishlist',
  storage,
  whitelist: ['items'], // Only persist wishlist items
};

// Custom persist configuration for profile
export const profilePersistConfig: PersistConfig<any> = {
  key: 'profile',
  storage,
  whitelist: ['addresses'], // Only persist addresses
};

// Custom persist configuration for recently viewed
export const recentlyViewedPersistConfig: PersistConfig<any> = {
  key: 'recentlyViewed',
  storage,
  whitelist: ['items'], // Only persist recently viewed items
};