import { useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { CheckCircle2, XCircle, ArrowRight, ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/features/customer/cart/cart.hooks";
import { useOrderConfetti } from "@/hooks/useOrderConfetti";
import Confetti from "react-confetti";

export const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { emptyCart } = useCart();
  const orderId = searchParams.get("orderId");
  const { showConfetti } = useOrderConfetti(
    orderId ?? undefined,
    "Payment successful! Your order has been placed.",
    7000,
    { celebrateOnMount: true },
  );

  useEffect(() => {
    emptyCart();
  }, []);

  return (
    <div className="container flex flex-col items-center justify-center min-h-[60vh] text-center">
      {showConfetti && <Confetti recycle={false} numberOfPieces={300} />}
      <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
      <h1 className="text-3xl font-bold mb-2">Payment Successful!</h1>
      <p className="text-muted-foreground mb-8">
        Your order has been placed and is being processed.
      </p>
      <div className="flex gap-4">
        <Button asChild>
          <Link to={`/orders/${orderId}`}>
            View Order <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/products">Continue Shopping</Link>
        </Button>
      </div>
    </div>
  );
};

export const PaymentCancel = () => {
  return (
    <div className="container flex flex-col items-center justify-center min-h-[60vh] text-center">
      <XCircle className="w-16 h-16 text-red-500 mb-4" />
      <h1 className="text-3xl font-bold mb-2">Payment Cancelled</h1>
      <p className="text-muted-foreground mb-8">
        The payment process was cancelled. Your items are still in the cart.
      </p>
      <Button asChild>
        <Link to="/checkout">
          <ShoppingBag className="mr-2 h-4 w-4" /> Return to Checkout
        </Link>
      </Button>
    </div>
  );
};
