import { FloatingCart } from "@/components/customer/FloatingCart";
import { useCart } from "@/features/customer/cart/cart.hooks";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
export function FloatingCartWrapper() {
  const { totalItems } = useCart();
  const location = useLocation();
  const hideOn = ["/checkout", "/payment/return", "/cart"];
  const [showWave, setShowWave] = useState(false);
  const [prevItems, setPrevItems] = useState(0);
  const shouldShow = totalItems > 0 && !hideOn.includes(location.pathname);
  useEffect(() => {
    if (prevItems === 0 && totalItems === 1) {
      setShowWave(true);
      setTimeout(() => setShowWave(false), 2000);
    }
    setPrevItems(totalItems);
  }, [totalItems]);
  return (
    <>
      {" "}
      {/* Wave Effect - positioned to match FloatingCart location */}{" "}
      <AnimatePresence>
        {" "}
        {showWave && (
          <div className="fixed bottom-4 right-4 pointer-events-none z-[9998]">
            {" "}
            {/* Center point for waves - matches button size */}{" "}
            <div className="relative w-10 h-10 flex items-center justify-center">
              {" "}
              {/* Wave 1 - Main ripple */}{" "}
              <motion.div
                className="absolute inset-0 rounded-full border-[3px] border-slate-300"
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: 4, opacity: 0 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />{" "}
              {/* Wave 2 - Secondary ripple */}{" "}
              <motion.div
                className="absolute inset-0 rounded-full border-[3px] border-slate-200"
                initial={{ scale: 1, opacity: 0.6 }}
                animate={{ scale: 5, opacity: 0 }}
                transition={{ duration: 1.8, ease: "easeOut", delay: 0.2 }}
              />{" "}
              {/* Wave 3 - Tertiary ripple */}{" "}
              <motion.div
                className="absolute inset-0 rounded-full border-[3px] border-slate-100"
                initial={{ scale: 1, opacity: 0.4 }}
                animate={{ scale: 6, opacity: 0 }}
                transition={{ duration: 2, ease: "easeOut", delay: 0.4 }}
              />
              {/* Pulsing glow effect */}{" "}
              <motion.div
                className="absolute inset-0 rounded-full bg-slate-50 blur-xl"
                initial={{ scale: 1, opacity: 0.5 }}
                animate={{ scale: 3, opacity: 0 }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />{" "}
            </div>{" "}
          </div>
         )}{" "} 
      </AnimatePresence>
      {/* Floating Cart Button */}{" "}
      <AnimatePresence>
        {" "}
        {shouldShow && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {" "}
            <FloatingCart totalItems={totalItems} />{" "}
          </motion.div>
        )}{" "}
      </AnimatePresence>{" "}
    </>
  );
}
