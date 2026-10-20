import { useEffect } from 'react';
import { Package, ShoppingCart, Users, DollarSign, Clock, MessageSquare, IndianRupee } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { StatsCard } from '@/components/admin/StatsCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDashboard } from '@/features/admin/dashboard/dashboard.hooks';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { InventoryInsights } from '@/components/admin/InventoryInsights';

const chartConfig = {
  revenue: {
    label: 'Revenue',
    color: 'hsl(var(--primary))',
  },
};

export default function Dashboard() {
  const { stats, revenueData, loadingStats, loadingRevenue, loadStats, loadRevenueData } = useDashboard();

  useEffect(() => {
    loadStats();
    loadRevenueData();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of your store performance"
      />

      

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {loadingStats ? (
          [...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))
        ) : (
          <>
            <StatsCard
              title="Total Products"
              value={stats?.totalProducts || 0}
              icon={<Package className="h-6 w-6" />}
            />
            <StatsCard
              title="Total Orders"
              value={stats?.totalOrders || 0}
              icon={<ShoppingCart className="h-6 w-6" />}
            />
            <StatsCard
              title="Total Customers"
              value={stats?.totalUsers || 0}
              icon={<Users className="h-6 w-6" />}
            />
            <StatsCard
              title="Revenue"
              value={formatCurrency(stats?.totalRevenue || 0)}
              icon={<DollarSign className="h-6 w-6" />}
            />
            <StatsCard
              title="Pending Orders"
              value={stats?.pendingOrders || 0}
              icon={<Clock className="h-6 w-6" />}
            />
            <StatsCard
              title="Open Complaints"
              value={stats?.openComplaints || 0}
              icon={<MessageSquare className="h-6 w-6" />}
            />
          </>
        )}
      </div>

      {/* Revenue Chart */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Revenue Overview</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingRevenue ? (
            <Skeleton className="h-[300px] w-full" />
          ) : (
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short' })}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis
                  tickFormatter={(value) => `₹${value}`}
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="hsl(var(--primary))"
                  fill="url(#colorRevenue)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <InventoryInsights/>
    </div>
  );
}