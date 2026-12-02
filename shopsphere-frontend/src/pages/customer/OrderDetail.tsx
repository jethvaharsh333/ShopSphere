import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useCustomerOrders } from '@/features/customer/order/customer-order.hooks';
import { useOrderConfetti } from '@/hooks/useOrderConfetti';
import Confetti from "react-confetti";

const OrderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { selectedOrder, loadingOrder, loadOrder, clearOrder } = useCustomerOrders();
  const { showConfetti } = useOrderConfetti(id, "Order placed successfully!");

  useEffect(() => {
    if (id) loadOrder(id);
    console.log()
    return () => { clearOrder(); };
  }, [id]);

  if (loadingOrder) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!selectedOrder) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground">Order not found</p>
        <Button variant="link" asChild className="mt-2"><Link to="/orders">Back to Orders</Link></Button>
      </div>
    );
  }

  const isCancelled = selectedOrder.orderStatus === 'cancelled' || selectedOrder.orderStatus === 'refunded';

  return (
    <div className="container py-8">
      {showConfetti && !isCancelled && (
        <Confetti recycle={false} numberOfPieces={300} />
      )}
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link to="/orders"><ArrowLeft className="mr-1 h-4 w-4" /> Back to Orders</Link>
      </Button>

      <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Order {selectedOrder.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">Placed on {new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
        </div>
        <Badge variant="secondary" className="text-sm">{selectedOrder.orderStatus}</Badge>
      </div>



      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Package className="h-5 w-5" /> Items</h2>
          <div className="space-y-3">
            {selectedOrder.items?.map((item) => (
              <div key={item.orderItemId} className="flex justify-between items-center border rounded-lg p-3">
                <div>
                  <Link to={`/products/${item.productId}`} className="font-medium text-sm hover:text-primary">{item.productName}</Link>
                  <p className="text-sm text-muted-foreground">Qty: {item.quantity} × ₹{item.unitPrice}</p>
                </div>
                <span className="font-bold">₹{item.quantity * item.unitPrice}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border rounded-lg p-6 h-fit">
          <h2 className="font-semibold mb-4">Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>₹{selectedOrder.subtotal}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>₹{selectedOrder.shippingCost}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>₹{selectedOrder.taxAmount}</span></div>
            {selectedOrder.discountAmount > 0 && (
              <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{selectedOrder.discountAmount}</span></div>
            )}
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span><span>₹{selectedOrder.totalAmount}</span>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            <p>Payment Method: <span className="capitalize">{selectedOrder.paymentMethod || 'N/A'}</span></p>
            <p>Payment Status: <span className="capitalize">{selectedOrder.paymentStatus || 'N/A'}</span></p>
            <p>Order Status: <span className="capitalize">{selectedOrder.status}</span></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;
