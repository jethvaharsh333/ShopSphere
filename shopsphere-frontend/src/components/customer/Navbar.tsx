import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Heart,
  User,
  Menu,
  LogOut,
  Loader2,
  Package,
  MapPin,
  Bell,
  MessageSquare,
  BarChart3,
  Globe,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useAuth, useLogout } from "@/features/auth/auth.hooks";
import { useShop } from "@/features/customer/shop/shop.hooks";
import { SearchBar } from "./SearchBar";
import { LanguageSwitcher } from "../common/LanguageSwitcher";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCallback, useState } from "react";
import { CartDrawer } from "../common/CartDrawer";
import { useCart } from "@/features/customer/cart/cart.hooks";
import { CartButton } from "./CartButton";

export function Navbar() {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const { isLoggingOut, logout } = useLogout();
  const { compareList } = useShop();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const navigate = useNavigate();
  const { totalItems } = useCart();

  const initials = user
    ? `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || user.email.charAt(0).toUpperCase()}`
    : "G";

    const handleCartOpen = useCallback(() => {
    setIsCartOpen(true);
  }, []);

  const handleCartClose = useCallback(() => {
    setIsCartOpen(false);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Main container - everything except mobile search goes here */}
      <div className="container flex h-16 items-center gap-4">
        {/* Mobile menu */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72">
            <nav className="flex flex-col gap-4 pt-8">
              <Link to="/" className="text-lg font-semibold">
                {t("nav.home")}
              </Link>
              <Link to="/products" className="text-lg">
                {t("nav.products")}
              </Link>
              <Link to="/co-shop" className="text-lg">
                Co-Shop
              </Link>
              <Link to="/notifications" className="text-lg">
                Notifications
              </Link>
              <Link to="/wishlist" className="text-lg">
                {t("nav.wishlist")}
              </Link>
              <Link to="/orders" className="text-lg">
                {t("nav.orders")}
              </Link>
              <Link to="/profile" className="text-lg">
                {t("nav.profile")}
              </Link>
            </nav>
          </SheetContent>
        </Sheet>

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 font-bold text-xl tracking-tight"
        >
          <Globe className="h-6 w-6 text-primary" />
          <span className="hidden sm:inline">ShopSphere</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6 ml-6">
          <Link
            to="/"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {t("nav.home")}
          </Link>
          <Link
            to="/products"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {t("nav.products")}
          </Link>
        </nav>

        {/* Search - desktop */}
        <div className="flex-1 max-w-md mx-auto hidden md:block">
          <SearchBar />
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1 ml-auto">
          {/* Wishlist */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" asChild className="relative">
                <Link to="/wishlist">
                  <Heart className="h-5 w-5" />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Wishlist</p>
            </TooltipContent>
          </Tooltip>

          {/* Compare */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" asChild className="relative">
                <Link to="/compare">
                  <BarChart3 className="h-5 w-5" />
                  {compareList.length > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
                    >
                      {compareList.length}
                    </Badge>
                  )}
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Compare</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={handleCartOpen}
                type="button" // Explicitly set button type
              >
                <CartButton totalItems={totalItems} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Cart</p>
            </TooltipContent>
          </Tooltip>
          {/* Friend Requests Bell */}
          {/* <FriendRequestBell /> */}

          {/* Notifications Bell */}
          {/* <NotificationBell /> */}

          {/* Co-Shop Link */}
          {/* <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" asChild>
                <Link to="/co-shop">
                  <Users className="h-5 w-5" />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Co-Shop</p>
            </TooltipContent>
          </Tooltip> */}

          <LanguageSwitcher />

          {/* User menu - your existing user menu code */}
          {isAuthenticated ? (
            <Tooltip>
              <DropdownMenu>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="relative h-9 w-9 rounded-full"
                    >
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>

                <TooltipContent>
                  <p>Account menu</p>
                </TooltipContent>

                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="text-sm font-medium">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/profile")}>
                    <User className="mr-2 h-4 w-4" /> {t("nav.profile")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/orders")}>
                    <Package className="mr-2 h-4 w-4" /> {t("nav.orders")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/addresses")}>
                    <MapPin className="mr-2 h-4 w-4" /> {t("nav.addresses")}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={isLoggingOut}
                    aria-busy={isLoggingOut}
                    onSelect={(event) => {
                      event.preventDefault();
                      void logout();
                    }}
                  >
                    {isLoggingOut ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <LogOut className="mr-2 h-4 w-4" />
                    )}
                    {isLoggingOut
                      ? t("nav.logging_out", "Logging out...")
                      : t("nav.logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </Tooltip>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">{t("nav.login")}</Link>
              </Button>
              
              <Button size="sm" className="hidden md:flex" asChild>
                <Link to="/register">{t("nav.register")}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>{" "}
      {/* ← This closes the container div */}
      {/* Mobile search - OUTSIDE container but INSIDE header */}
      <div className="md:hidden border-t px-4 py-2">
        <SearchBar />
      </div>
      {/* <CartDrawer open={isCartOpen} onClose={handleCartClose} /> */}
    </header>
  );
}
