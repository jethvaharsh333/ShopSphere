import { motion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { CartDrawer } from "../common/CartDrawer";

export function FloatingCart({ totalItems }: { totalItems: number }) {
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <>
      <motion.div
        drag
        dragMomentum={false}
        dragElastic={0.1}
        onDragStart={() => setDragging(true)}
        onDragEnd={() => setTimeout(() => setDragging(false), 100)}
        className="fixed bottom-4 right-4 z-[9999] bg-slate-900 rounded-md cursor-grab active:cursor-grabbing shadow-md"
      >
        <Button
          variant="default"
          size="icon"
          className="relative bg-slate-900 text-white hover:bg-slate-800"
          onClick={(e) => {
            if (dragging) {
              e.preventDefault();
            } else {
              setOpen(true);
            }
          }}
        >
          <ShoppingCart className="h-5 w-5 text-white" />
          {totalItems > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs border-transparent bg-destructive hover:bg-destructive/80 flex items-center justify-center text-white">
              {totalItems}
            </Badge>
          )}
        </Button>
      </motion.div>

      {/* Drawer */}
      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
