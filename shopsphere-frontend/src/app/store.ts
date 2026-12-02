// store.ts
import { configureStore } from "@reduxjs/toolkit";
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from "redux-persist";
import storage from "redux-persist/lib/storage"; // defaults to localStorage for web
import { combineReducers } from "redux";

// Import your reducers
import authReducer from "@/features/auth/auth.slice";

import productReducer from "@/features/admin/product/product.slice";
import categoryReducer from "@/features/admin/category/category.slice";
import orderReducer from "@/features/admin/order/order.slice";
import userReducer from "@/features/admin/user/user.slice";
import complaintReducer from "@/features/admin/complaint/complaint.slice";
import bannerReducer from "@/features/admin/banner/banner.slice";
import couponReducer from "@/features/admin/coupon/coupon.slice";
import dashboardReducer from "@/features/admin/dashboard/dashboard.slice";
import notificationReducer from "@/features/admin/notification/notification.slice";
import paymentReducer from "@/features/admin/payment/payment.slice";
import settingsReducer from "@/features/admin/settings/settings.slice";
// Customer slices
import cartReducer from "@/features/customer/cart/cart.slice";
import wishlistReducer from "@/features/customer/wishlist/wishlist.slice";
import reviewReducer from "@/features/customer/review/review.slice";
import shopReducer from "@/features/customer/shop/shop.slice";
import profileReducer from "@/features/customer/profile/profile.slice";
import customerOrderReducer from "@/features/customer/order/customer-order.slice";
import recentlyViewedReducer from "@/features/customer/recently-viewed/recently-viewed.slice";
import chatReducer from "@/features/chat/chat.slice";

// Combine all reducers
const appReducer = combineReducers({
  // Auth
  auth: authReducer,
  // Admin
  product: productReducer,
  category: categoryReducer,
  order: orderReducer,
  user: userReducer,
  complaint: complaintReducer,
  banner: bannerReducer,
  coupon: couponReducer,
  dashboard: dashboardReducer,
  notification: notificationReducer,
  payment: paymentReducer,
  settings: settingsReducer,
  // Customer
  cart: cartReducer,
  wishlist: wishlistReducer,
  review: reviewReducer,
  shop: shopReducer,
  profile: profileReducer,
  customerOrder: customerOrderReducer,
  recentlyViewed: recentlyViewedReducer,

  chat: chatReducer

});

const rootReducer: typeof appReducer = (state, action) => {
  // if (action.type === "auth/logout/fulfilled") {
  //   // Clear all redux state on logout
  //   // state = undefined;
  //   storage.removeItem("persist:root");
  // }
  return appReducer(state, action);
};

// Persist configuration
const persistConfig = {
  key: "root",
  storage,
  // Whitelist: only persist these reducers
  // Cart items stay server-side; the browser only keeps the guest cart cookie.
  whitelist: ["auth", "wishlist", "recentlyViewed", "profile"],
  // Blacklist: don't persist these reducers
  blacklist: [
    "product",
    "category",
    "order",
    "user",
    "complaint",
    "banner",
    "coupon",
    "dashboard",
    "notification",
    "payment",
    "settings",
    "shop",
    "review",
    "customerOrder",
    "chat"
  ],
};

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store with persisted reducer
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

// Create persistor
export const persistor = persistStore(store);

// Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
