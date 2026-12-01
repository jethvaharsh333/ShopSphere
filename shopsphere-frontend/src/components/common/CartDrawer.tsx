import { motion, AnimatePresence } from "framer-motion";
import Cart from "@/pages/customer/Cart";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();

  useLockBodyScroll(open);

  return createPortal(
    <AnimatePresence mode="wait">
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black z-[9998]"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            key="drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="fixed top-0 right-0 z-[9999] flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-lg sm:w-[600px]"
          >
            <div className="flex shrink-0 items-center justify-between border-b p-4">
              <h1 id="cart-drawer-title" className="text-lg font-bold tracking-tight">
                {t("cart.title")}
              </h1>
              <button
                onClick={onClose}
                className="text-sm font-medium text-gray-600 hover:text-gray-900"
                type="button"
              >
                ✕ Close
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <Cart onCheckout={onClose} />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
