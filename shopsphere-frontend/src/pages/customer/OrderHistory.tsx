import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/features/auth/auth.hooks';
import { useCustomerOrders } from '@/features/customer/order/customer-order.hooks';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
};

const OrderHistory = () => {
  const { user, isAuthenticated } = useAuth();
  const { orders, loading, error, loadOrders } = useCustomerOrders();

  useEffect(() => {
    if (user) {
      loadOrders();
      console.log(orders);
    } else {
      console.log('OrderHistory: No user logged in');
    }
  }, [user]);

  useEffect(() => {
    console.log('OrderHistory: Orders state:', { loading, error, count: orders.length, orders });
  }, [orders, loading, error]);

  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sign in to view orders</h1>
        <Button asChild><Link to="/login">Sign In</Link></Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold tracking-tight mb-6">My Orders</h1>

      {!loading && orders.length === 0 ? (
        <div className="text-center py-16">
          <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">No orders yet</h2>
          <p className="text-muted-foreground mb-4">Start shopping to see your orders here.</p>
          <Button asChild><Link to="/products">Browse Products</Link></Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.orderId} className="border rounded-lg p-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="font-medium">{order.orderNumber}</p>
                  <p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge className={statusColors[order.orderStatus] || ''} variant="secondary">
                    {order.orderStatus}
                  </Badge>
                  <span className="font-bold">₹{Number(order.totalAmount)}</span>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/orders/${order.orderId}`}><Eye className="h-4 w-4 mr-1" /> View</Link>
                  </Button>
                </div>
              </div>
              {order.items && order.items.length > 0 && (
                <div className="mt-3 text-sm text-muted-foreground">
                  {order.items.slice(0, 3).map((item) => (
                    <span key={item.orderItemId} className="mr-3">{item.productName} ×{item.quantity}</span>
                  ))}
                  {order.items.length > 3 && <span>+{order.items.length - 3} more</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderHistory;
