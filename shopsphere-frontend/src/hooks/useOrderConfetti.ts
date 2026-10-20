// useOrderConfetti.ts
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

export function useOrderConfetti(
  orderId?: string,
  message?: string,
  duration: number = 7000,
) {
  const [showConfetti, setShowConfetti] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!orderId) return;

    const lastOrderId = localStorage.getItem("lastOrderId");

    if (lastOrderId && lastOrderId === orderId) {
      setShowConfetti(true);
      if (message) {
      toast({
        title: "Congratulations 🎉🎉",
        description: message,
        variant: "default",
      });
    }
      localStorage.removeItem("lastOrderId");

      const timer = setTimeout(() => setShowConfetti(false), duration);
      return () => clearTimeout(timer);
    }
  }, [orderId, duration]);

  return { showConfetti };
}
