import { useEffect, useMemo } from 'react';
import { PageHeader } from '@/components/admin/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useOrders } from '@/features/admin/order/order.hooks';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28DFF'];

export default function Reports() {
  const { orders, loadingList, loadOrders } = useOrders();

  useEffect(() => {
    loadOrders();
  }, []);

  const { statusData, paymentData, revenueByDay } = useMemo(() => {
    const statusCount: Record<string, number> = {};
    const paymentCount: Record<string, number> = {};
    const dailyRevenue: Record<string, number> = {};

    orders.forEach((order) => {
      // Order Status
      statusCount[order.status] = (statusCount[order.status] || 0) + 1;

      // Payment Status
      paymentCount[order.paymentStatus] = (paymentCount[order.paymentStatus] || 0) + 1;

      // Daily Revenue (Only paid orders)
      if (order.paymentStatus === 'paid') {
        const dateStr = new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        dailyRevenue[dateStr] = (dailyRevenue[dateStr] || 0) + order.totalAmount;
      }
    });

    return {
      statusData: Object.entries(statusCount).map(([name, value]) => ({ name, value })),
      paymentData: Object.entries(paymentCount).map(([name, value]) => ({ name, value })),
      revenueByDay: Object.entries(dailyRevenue).map(([date, revenue]) => ({ date, revenue })),
    };
  }, [orders]);

  if (loadingList) {
    return (
      <div>
        <PageHeader title="Reports & Analytics" description="View detailed analytics" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-[300px] w-full" />
          <Skeleton className="h-[300px] w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics" description="Comprehensive overview of store performance" />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Order Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Order Statuses</CardTitle>
            <CardDescription>Current state of all orders</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Payment Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Statuses</CardTitle>
            <CardDescription>Paid vs Pending ratios</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#82ca9d"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {paymentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Revenue by Day (Bar Chart) */}
        {/* <Card className="md:col-span-2 lg:col-span-1">
          <CardHeader>
            <CardTitle>Revenue by Day</CardTitle>
            <CardDescription>Total captured value over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByDay} maxBarSize={50}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `₹${value}`}
                />
                <Tooltip formatter={(value) => [`₹${value}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card> */}
      </div>
    </div>
  );
}