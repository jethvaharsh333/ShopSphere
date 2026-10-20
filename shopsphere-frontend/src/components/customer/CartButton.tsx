import { ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { CartDrawer } from "../common/CartDrawer";

export function CartButton({ totalItems }: { totalItems: number }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" size="icon" className="relative" onClick={() => setOpen(true)} asChild>
  <span className="relative flex">
    <ShoppingCart className="h-5 w-5" />
    {totalItems > 0 && (
      <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs border-transparent bg-destructive hover:bg-destructive/80 flex items-center justify-center text-white">
        {totalItems}
      </Badge>
    )}
  </span>
</Button>


      {/* Drawer */}
      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
