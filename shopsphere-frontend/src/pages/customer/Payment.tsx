import { useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { PaymentForm } from "@/components/customer/PaymentForm";
import { useCustomerOrders } from "@/features/customer/order/customer-order.hooks";
import { Loader2, ArrowLeft, ShoppingBag, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";

// Replace with your actual publishable key
// const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const Payment = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { selectedOrder, loadOrder } = useCustomerOrders();

  useEffect(() => {
    if (orderId) {
      loadOrder(orderId);
    }
  }, [orderId]);

  useEffect(() => {
    if (selectedOrder && selectedOrder.paymentStatus !== "paid") {
      // Save orderId locally so you can retrieve it after Stripe redirect
      localStorage.setItem("lastOrderId", orderId!);

      window.location.href =
        "https://buy.stripe.com/test_00wdRb49U8hladGaLN7AI01";
    }
  }, [selectedOrder, orderId]);

  if (!selectedOrder) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const options = {
    appearance: {
      theme: "stripe" as const,
      variables: {
        colorPrimary: "#635BFF",
      },
    },
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white">
      {/* Left Side - Order Summary */}
      <div className="w-full md:w-1/2 lg:w-[45%] bg-slate-50 border-r border-slate-200 p-8 md:p-12 flex flex-col relative overflow-hidden">
        <div className="mb-8 z-10">
          <Link
            to="/checkout"
            className="inline-flex items-center text-sm text-slate-500 hover:text-slate-800 transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Cancel and return to shop
          </Link>

          <div className="flex items-center space-x-2 text-primary mb-2">
            <ShoppingBag className="w-6 h-6" />
            <span className="font-bold text-xl tracking-tight text-slate-900">
              ShopSphere
            </span>
          </div>
        </div>

        <div className="flex-1 z-10">
          <p className="text-slate-500 text-sm font-medium mb-4 uppercase tracking-wider">
            Pay ShopSphere Inc.
          </p>
          <div className="text-4xl font-bold text-slate-900 mb-8">
            ₹{selectedOrder.totalAmount.toFixed(2)}
          </div>

          <div className="space-y-4">
            {selectedOrder.items?.map((item) => (
              <div
                key={item.orderItemId}
                className="flex items-start justify-between group"
              >
                <div className="flex-1 pr-4">
                  <p className="text-slate-700 font-medium group-hover:text-slate-900 transition-colors">
                    {item.productName}
                  </p>
                  <p className="text-slate-500 text-sm">Qty: {item.quantity}</p>
                </div>
                <span className="text-slate-700 font-medium">
                  ₹{(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <Separator className="my-6 bg-slate-200" />

          <div className="flex justify-between items-center text-slate-700">
            <span>Subtotal</span>
            <span>₹{selectedOrder.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-slate-700 mt-2">
            <span>Tax</span>
            <span>₹{selectedOrder.taxAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-slate-900 font-bold mt-4 pt-4 border-t border-slate-200">
            <span>Total due</span>
            <span>₹{selectedOrder.totalAmount.toFixed(2)}</span>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 text-xs text-slate-400 z-10 flex items-center">
          <Link to="#" className="hover:text-slate-600 mr-4">
            Terms
          </Link>
          <Link to="#" className="hover:text-slate-600 mr-auto">
            Privacy
          </Link>
          <div className="flex items-center">
            <ShieldCheck className="w-3 h-3 mr-1" />
            Secure Checkout
          </div>
        </div>
      </div>

      {/* Right Side - Payment Form */}
      <div className="w-full md:w-1/2 lg:w-[55%] p-8 md:p-12 flex items-center justify-center bg-white">
        <div className="w-full max-w-md mx-auto">
          <div className="mb-8 md:hidden">
            {/* Mobile Order Total Header */}
            <p className="text-slate-500 text-sm">Total to pay</p>
            <p className="text-2xl font-bold">
              ₹{selectedOrder.totalAmount.toFixed(2)}
            </p>
          </div>

          <h2 className="text-xl font-semibold mb-6 flex items-center text-slate-800">
            Card Information
          </h2>

          {/* <Elements stripe={stripePromise} options={options}>
            <PaymentForm
              orderId={orderId!}
              amount={selectedOrder.totalAmount}
              isHostedPage={true}
            />
          </Elements> */}
        </div>
      </div>
    </div>
  );
};

export default Payment;
