import { motion, AnimatePresence } from "framer-motion";
import Cart from "@/pages/customer/Cart";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
// In CartDrawer.tsx - Small improvement
export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();

  return createPortal(
    <AnimatePresence mode="wait"> {/* Add mode="wait" */}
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
            className="fixed top-0 right-0 h-full w-full sm:w-[600px] bg-white shadow-lg z-[9999] overflow-y-auto"
          >
            <div className="flex justify-between p-4 border-b">
              <h1 className="text-lg font-bold tracking-tight">{t("cart.title")}</h1>
              <button
                onClick={onClose}
                className="text-sm font-medium text-gray-600 hover:text-gray-900"
                type="button"
              >
                ✕ Close
              </button>
            </div>
            <Cart onCheckout={onClose} />
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}