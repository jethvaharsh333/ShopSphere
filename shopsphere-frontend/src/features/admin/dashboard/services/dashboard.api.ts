import api from '@/lib/axios';
import type { DashboardStats, RevenueData, Order, Product, User, Complaint } from '../../types';

export const dashboardApi = {
  getStats: async (): Promise<DashboardStats> => {
    const [products, orders, users] = await Promise.all([
      api.get<Product[]>('/catalog/products/'),
      api.get<Order[]>('/orders/'),
      api.get<User[]>('/users/admin/'), // Replaced mock with real API route
    ]);
    const complaints: { data: Complaint[] } = { data: [] }; // Mocked until complaints backend is implemented

    const totalRevenue = orders.data
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    const pendingOrders = orders.data.filter(
      (o) => o.status === 'pending' || o.status === 'confirmed'
    ).length;

    const openComplaints = complaints.data.filter(
      (c) => c.status === 'open' || c.status === 'in_progress'
    ).length;

    return {
      totalProducts: products.data.length,
      totalOrders: orders.data.length,
      totalUsers: users.data.filter((u) => u.userType === 'customer').length,
      totalRevenue,
      pendingOrders,
      openComplaints,
    };
  },

  getRevenueData: async (): Promise<RevenueData[]> => {
  const { data: orders } = await api.get<Order[]>("/orders/");

  // Group by date (last 7 days)
  const last7Days: RevenueData[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];

    const dayOrders = orders.filter(
      (o) => o.createdAt.startsWith(dateStr) && o.paymentStatus === "paid"
    );

    last7Days.push({
      date: dateStr,
      revenue: dayOrders.reduce(
        (sum, o) => sum + Number(o.totalAmount || 0),
        0
      ),
      orders: dayOrders.length,
    });
  }

  return last7Days;
}
};