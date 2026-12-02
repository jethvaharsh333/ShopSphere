// useOrderConfetti.ts
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface UseOrderConfettiOptions {
  /** Celebrate as soon as this order is shown, e.g. on the payment success page. */
  celebrateOnMount?: boolean;
}

export function useOrderConfetti(
  orderId?: string,
  message?: string,
  duration: number = 7000,
  options: UseOrderConfettiOptions = {},
) {
  const { celebrateOnMount = false } = options;
  const [showConfetti, setShowConfetti] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!orderId) return;

    const lastOrderId = localStorage.getItem("lastOrderId");
    const shouldCelebrate = celebrateOnMount || lastOrderId === orderId;

    if (!shouldCelebrate) return;

    localStorage.removeItem("lastOrderId");
    setShowConfetti(true);

    if (message) {
      toast({
        title: "Congratulations 🎉🎉",
        description: message,
        variant: "default",
      });
    }

    const timer = setTimeout(() => setShowConfetti(false), duration);
    return () => clearTimeout(timer);
  }, [celebrateOnMount, duration, message, orderId, toast]);

  return { showConfetti };
}
