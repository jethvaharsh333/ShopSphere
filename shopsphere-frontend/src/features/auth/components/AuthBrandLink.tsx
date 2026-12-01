import { Globe } from "lucide-react";
import { Link } from "react-router-dom";

export const AuthBrandLink = () => {
  return (
    <Link
      to="/"
      className="absolute left-4 top-4 flex items-center gap-2 rounded-md text-xl font-bold tracking-tight text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:left-6 sm:top-6"
      aria-label="Go to ShopSphere home"
    >
      <Globe className="h-6 w-6 text-primary" aria-hidden="true" />
      <span>ShopSphere</span>
    </Link>
  );
};
