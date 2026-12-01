// features/customer/shop/ProductDetail.tsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ShoppingCart,
  Heart,
  Share2,
  Star,
  Minus,
  Plus,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useShop } from "@/features/customer/shop/shop.hooks";
import { useAuth } from "@/features/auth/auth.hooks";
import { useCart } from "@/features/customer/cart/cart.hooks";
import { useWishlist } from "@/features/customer/wishlist/wishlist.hooks";
import { useReviews } from "@/features/customer/review/review.hooks";
import { useRecentlyViewed } from "@/features/customer/recently-viewed/recently-viewed.hooks";
import { ProductRecommendations } from "@/components/customer/ProductRecommendations";
import { ProductReviews } from "@/components/customer/ProductReviews";

const ProductDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { selectedProduct, loadingProduct, loadProduct, clearProduct } = useShop();
  const { user, isAuthenticated } = useAuth();
  const { addItem, addingProductIds } = useCart();
  const {
    isInWishlist,
    addItem: addWish,
    removeItem: removeWish,
    items: wishlistItems,
    pendingProductIds,
  } = useWishlist();
  const {
    reviews,
    averageRating,
    totalReviews,
    loadReviews,
    addReview,
    creating,
  } = useReviews();
  const { addViewed } = useRecentlyViewed();

  const [quantity, setQuantity] = useState(1);
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (id) {
      setQuantity(1);
      loadProduct(id);
      loadReviews(id);
      addViewed(id);
    }
    return () => {
      clearProduct();
    };
  }, [id]);

  const handleAddToCart = async () => {
    if (!user || !selectedProduct) return;

    try {
      await addItem(selectedProduct.productId, quantity).unwrap();
      setQuantity(1);
    } catch {
      // The global API error handler displays the failure message.
    }
  };

  const handleToggleWishlist = () => {
    if (!user || !selectedProduct) return;
    if (pendingProductIds.includes(selectedProduct.productId)) return;

    const existing = wishlistItems.find(
      (i) => i.productId === selectedProduct.productId
    );
    if (existing) removeWish(existing.wishlistId);
    else addWish(selectedProduct.productId);
  };

  const handleSubmitReview = (data: {
    rating: number;
    title: string;
    comment: string;
  }) => {
    if (!user || !id) return;
    addReview({
      productId: id,
      ...data,
    });
  };

  if (loadingProduct) {
    return (
      <div className="container py-8">
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-lg" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (!selectedProduct) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground">{t("product.not_found")}</p>
        <Button variant="link" asChild className="mt-2">
          <Link to="/products">{t("product.back_to_products")}</Link>
        </Button>
      </div>
    );
  }

  const inWishlist = isInWishlist(selectedProduct.productId);
  const isAddingToCart = addingProductIds.includes(selectedProduct.productId);
  const isWishlistPending = pendingProductIds.includes(
    selectedProduct.productId
  );
  const shareUrl = window.location.href;

  return (
    <div className="container py-8">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link to="/products">
          <ArrowLeft className="mr-1 h-4 w-4" /> {t("common.back")}
        </Link>
      </Button>

      
      <div className="grid md:grid-cols-2 gap-8">
        <div className="aspect-square rounded-lg bg-muted flex items-center justify-center overflow-hidden">
          {selectedProduct.attachments?.[0] ? (
            <img
              src={selectedProduct.attachments[0].url}
              alt={selectedProduct.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-6xl">📦</span>
          )}
        </div>

        <div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {selectedProduct.name}
              </h1>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(averageRating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  ({totalReviews} {t("product.reviews").toLowerCase()})
                </span>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowQr(!showQr)}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {showQr && (
            <div className="mt-3 p-4 border rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground mb-2">
                {t("product.share_this")}:
              </p>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                  shareUrl
                )}`}
                alt="QR Code"
                className="rounded"
                width={150}
                height={150}
              />
            </div>
          )}

          <p className="text-3xl font-bold mt-4">₹{selectedProduct.price}</p>

          {selectedProduct.isFeatured && (
            <Badge className="mt-2">{t("common.featured")}</Badge>
          )}

          <p className="mt-4 text-muted-foreground leading-relaxed">
            {selectedProduct.description || t("product.no_description")}
          </p>

          {selectedProduct.attributes &&
            selectedProduct.attributes.length > 0 && (
              <div className="mt-4 space-y-2">
                {selectedProduct.attributes.map((attr) => (
                  <div key={attr.attributeId} className="flex gap-2 text-sm">
                    <span className="font-medium">{attr.name}:</span>
                    <span className="text-muted-foreground">{attr.value}</span>
                  </div>
                ))}
              </div>
            )}

          <Separator className="my-6" />

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">
                {t("product.quantity")}:
              </span>
              <div className="flex items-center border rounded-md">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center text-sm">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(selectedProduct.quantity, current + 1)
                    )
                  }
                  disabled={
                    selectedProduct.quantity === 0 ||
                    quantity >= selectedProduct.quantity
                  }
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <span className="text-sm text-muted-foreground">
                {selectedProduct.quantity > 0
                  ? `${selectedProduct.quantity} ${t("product.in_stock")}`
                  : t("common.out_of_stock")}
              </span>
            </div>

            <div className="flex gap-3">
              {isAuthenticated && (
                <>
                  <Button
                    className="flex-1"
                    onClick={handleAddToCart}
                    disabled={
                      isAddingToCart ||
                      selectedProduct.quantity === 0 ||
                      quantity > selectedProduct.quantity
                    }
                  >
                    {isAddingToCart ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        {selectedProduct.quantity === 0
                          ? t("common.out_of_stock")
                          : t("product.add_to_cart")}
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleToggleWishlist}
                    disabled={isWishlistPending}
                    aria-busy={isWishlistPending}
                    aria-label={
                      inWishlist
                        ? t("product.remove_wishlist", "Remove from wishlist")
                        : t("product.add_wishlist", "Add to wishlist")
                    }
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        inWishlist ? "fill-destructive text-destructive" : ""
                      }`}
                    />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {id && (
        <ProductRecommendations
          productId={id}
          currentProductId={selectedProduct.productId}
          isAuthenticated={isAuthenticated}
          user={user}
          wishlistItems={wishlistItems}
          addToCart={addItem}
          addToWishlist={addWish}
          removeFromWishlist={removeWish}
          isInWishlist={isInWishlist}
        />
      )}

      {id && (
        <ProductReviews
          productId={id}
          reviews={reviews}
          averageRating={averageRating}
          totalReviews={totalReviews}
          isAuthenticated={isAuthenticated}
          user={user}
          creating={creating}
          onSubmitReview={handleSubmitReview}
        />
      )}
    </div>
  );
};

export default ProductDetail;