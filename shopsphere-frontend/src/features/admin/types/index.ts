// ============================================================================
// ADMIN TYPES - Based on Schema
// ============================================================================

// Enums
export type UserRole = 'customer' | 'admin';
export type AddressType = 'home' | 'office' | 'other';
export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type ComplaintCategory = 'product' | 'delivery' | 'payment' | 'refund' | 'other';
export type ComplaintStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent';
export type DiscountType = 'percentage' | 'fixed';
export type NotificationType = 'order' | 'promotion' | 'system' | 'support';
export type AttachmentRelatedType = 'product' | 'complaint' | 'bulk_upload' | 'user' | 'category' | 'banner' | 'review';

// User Entity
export interface User {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  userType: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  // lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  addresses?: Address[];
}

// Address Entity
export interface Address {
  addressId: string;
  addressType: AddressType;
  userId: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

// Category Entity
export interface Category {
  categoryId: string;
  name: string;
  parentId?: string;
  parentName?: string;
  description?: string;
  themeConfig?: Record<string, unknown>;
  subcategoriesCount?: number;
  productsCount?: number;
}

// Product Entity
export interface Product {
  productId: string;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  categoryId?: string;
  categoryName?: string;
  parentCategoryId?: string;
  parentCategoryName?: string;
  isActive: boolean;
  isFeatured: boolean;
  attachments?: Attachment[];
  attributes?: ProductAttribute[];
  createdAt: string;
  updatedAt: string;
  // category?: Category;
}

// Product Attribute Entity
export interface ProductAttribute {
  attributeId: string;
  productId: string;
  name: string;
  value: string;
}

// Order Entity
export interface Order {
  orderId: string;
  orderNumber: string;

  // Corrections
  shippingAddressId?: string;
  billingAddressId?: string;

  taxAmount: number;
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
  user?: User;
  shippingAddress?: Address;
  tracking?: OrderTracking;
}

// Order Item Entity
export interface OrderItem {
  orderItemId: string;
  orderId: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  selectedAttributes?: Record<string, string>;
  totalPrice: number;
}

// Order Tracking Entity
export interface OrderTracking {
  trackingId: string;
  orderId: string;
  trackingNumber?: string;
  carrier?: string;
  status?: string;
  estimatedDelivery?: string;
  actualDelivery?: string;
  createdAt: string;
}

// Payment Entity
export interface Payment {
  paymentId: string;
  orderId: string;
  method: string;
  paymentGateway: string;
  transactionId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentData?: Record<string, unknown>;
  createdAt: string;
}

// Complaint Entity
export interface Complaint {
  complaintId: string;
  userId: string;
  orderId?: string;
  subject: string;
  description: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  order?: Order;
}

// Banner Entity
export interface Banner {
  bannerId: string;
  title?: string;
  imageUrl: string;
  linkUrl?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  createdAt: string;
}

// Coupon Entity
export interface Coupon {
  couponId: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
}

// Attachment Entity
export interface Attachment {
  attachmentId: string;
  fileName: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  url: string;
  displayOrder?: number;
  relatedType: AttachmentRelatedType;
  relatedId: string;
  createdAt: string;
  updatedAt: string;
}

// Notification Entity
export interface Notification {
  notificationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

// Site Settings Entity
export interface SiteSetting {
  settingId: string;
  settingKey: string;
  settingValue?: string;
  settingGroup: string;
}

// Product Review Entity
export interface ProductReview {
  reviewId: string;
  productId: string;
  userName: string; // Matches our 'user_name' from Serializer
  rating: number;
  title?: string;
  comment?: string;
  createdAt: string;
  moderationStatus?: 'pending' | 'approved' | 'rejected'; // Included so user can see their own status
}

// Admin Review (Extends the base with sensitive fields)
export interface AdminProductReview extends ProductReview {
  userId: string;         // The UUID of the user who wrote it
  moderationNotes?: string;
}

export interface InventoryGap {
    productId: string;
    productName: string;
    category: string;
    bestAlternative: string;
    similarityScore: number;
    risklevel: 'CRITICAL' | 'LOW';
    insight: string;
}

// ============================================================================
// DASHBOARD TYPES
// ============================================================================

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  totalRevenue: number;
  pendingOrders: number;
  openComplaints: number;
}

export interface RevenueData {
  date: string;
  revenue: number;
  orders: number;
}

export interface OrderStatusData {
  status: OrderStatus;
  count: number;
}

// ============================================================================
// COMMON TYPES
// ============================================================================

export interface OperationState<T = unknown> {
  loading: boolean;
  error: string | null;
  data?: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiError {
  message: string;
  code?: string;
}

// ============================================================================
// CUSTOMER-SPECIFIC TYPES
// ============================================================================

// Cart Item Entity
export interface CartItem {
  cartItemId: string;
  productId: string;
  quantity: number;
  addedAt: string;
  product?: Product;
}

// Wishlist Item Entity
export interface WishlistItem {
  wishlistId: string;
  productId: string;
  addedAt: string;
  product?: Product;
}

// Recently Viewed Entity
export interface RecentlyViewedItem {
  viewId: string;
  userId: string;
  productId: string;
  viewedAt: string;
  product?: Product;
}