// App.tsx
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { store, persistor } from "@/app/store";
import { Toaster } from "react-hot-toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import NotFound from "./pages/NotFound";
// Admin
import { AdminLayout } from "@/components/admin/AdminLayout";
import Dashboard from "@/pages/admin/Dashboard";
import Products from "@/pages/admin/Products";
import Orders from "@/pages/admin/Orders";
import Customers from "@/pages/admin/Customers";
import Categories from "@/pages/admin/Categories";
import Banners from "@/pages/admin/Banners";
import Coupons from "@/pages/admin/Coupons";
import Complaints from "@/pages/admin/Complaints";
import Notifications from "@/pages/admin/Notifications";
import Payments from "@/pages/admin/Payments";
import Reports from "@/pages/admin/Reports";
import Settings from "@/pages/admin/Settings";
// Customer
import { CustomerLayout } from "@/components/customer/CustomerLayout";
import Home from "@/pages/customer/Home";
import ProductListing from "@/pages/customer/ProductListing";
import ProductDetail from "@/pages/customer/ProductDetail";
import Cart from "@/pages/customer/Cart";
import Wishlist from "@/pages/customer/Wishlist";
import Checkout from "@/pages/customer/Checkout";
import OrderHistory from "@/pages/customer/OrderHistory";
import OrderDetail from "@/pages/customer/OrderDetail";
import Profile from "@/pages/customer/Profile";
import Addresses from "@/pages/customer/Addresses";
import CustomerComplaints from "@/pages/customer/CustomerComplaints";
import CustomerNotifications from "@/pages/customer/CustomerNotifications";
import Payment from "@/pages/customer/Payment";
import Compare from "@/pages/customer/Compare";
// Auth
import Login from "@/features/auth/components/Login";
import Register from "@/features/auth/components/Register";
import CheckEmail from "@/features/auth/components/CheckEmail";
import VerifyEmail from "@/features/auth/components/VerifyEmail";
import ForgotPassword from "@/features/auth/components/ForgotPassword";
import ResetPassword from "@/features/auth/components/ResetPassword";
import PaymentReturn from "./pages/customer/PaymentReturn";
import { FloatingCartWrapper } from "./components/common/FloatingCartWrapper";
import { ScrollToTop } from "./components/common/ScrollToTop";
import { PaymentCancel, PaymentSuccess } from "./pages/customer/PaymentStatus";
import ProtectedRoutes from "./Routes/ProtectedRoutes";
import AdminChatPage from "./pages/admin/AdminChatPage";
import CustomerChatPage from "./pages/customer/CustomerChatPage";
import { FloatingChatbot } from "./features/chat/components/FloatingChatbot";
import ReviewModeration from "./pages/admin/ReviewModeration";
import ChatbotArchitecture from "./pages/ChatbotArchitecture";
// import ReviewManagement from './features/customer/review/components/ReviewManagement';

// Loading component for PersistGate
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => {
  return (
    <Provider store={store}>
      <PersistGate loading={<LoadingFallback />} persistor={persistor}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster position="top-right" reverseOrder={true} />
            <BrowserRouter>
              <ScrollToTop />
              {/* <FloatingCartWrapper /> */}
              <Routes>
                {/* Auth Routes (standalone, no navbar/footer) */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/check-email" element={<CheckEmail />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Customer Routes */}
                <Route element={<CustomerLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/products" element={<ProductListing />} />
                  <Route path="/products/:id" element={<ProductDetail />} />
                  <Route path="/compare" element={<Compare />} />

                  <Route
                    element={
                      <ProtectedRoutes allowedRoles={["admin", "customer"]} />
                    }
                  >
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/payment/return" element={<PaymentReturn />} />
                    <Route path="/orders" element={<OrderHistory />} />
                    <Route path="/orders/:id" element={<OrderDetail />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/addresses" element={<Addresses />} />
                    <Route
                      path="/customer-support"
                      element={<CustomerChatPage />}
                    />
                    <Route
                      path="/complaints"
                      element={<CustomerComplaints />}
                    />
                    <Route
                      path="/notifications"
                      element={<CustomerNotifications />}
                    />
                    <Route
                      path="/payment/success"
                      element={<PaymentSuccess />}
                    />
                    <Route path="/payment/cancel" element={<PaymentCancel />} />
                  </Route>
                </Route>

                {/* Standalone Route for Hosted Payment Page Simulation */}
                <Route path="/payment/:orderId" element={<Payment />} />

                {/* Admin Routes */}
                <Route element={<ProtectedRoutes allowedRoles={["admin"]} />}>
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<Dashboard />} />
                    <Route path="products" element={<Products />} />
                    <Route path="orders" element={<Orders />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="categories" element={<Categories />} />
                    <Route path="banners" element={<Banners />} />
                    <Route path="coupons" element={<Coupons />} />
                    <Route path="complaints" element={<Complaints />} />
                    <Route path="notifications" element={<Notifications />} />
                    <Route path="payments" element={<Payments />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="chat" element={<AdminChatPage />} />
                    <Route path="reviews" element={<ReviewModeration />} />
                  </Route>
                </Route>

                <Route path="/arch" element={<ChatbotArchitecture />} />

                <Route path="*" element={<NotFound />} />
              </Routes>
              <FloatingChatbot />
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
      </PersistGate>
    </Provider>
  );
};

export default App;
