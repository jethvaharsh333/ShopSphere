import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/customer/ProductCard";
import { shopApi } from "@/features/customer/shop/services/shop.api";
import type { Product } from "@/features/admin/types";

interface ProductRecommendationsProps {
  productId: string;
  currentProductId: string;
  isAuthenticated: boolean;
  user: any;
  wishlistItems: any[];
  addToCart: (productId: string, quantity: number) => void;
  addToWishlist: (productId: string) => void;
  removeFromWishlist: (wishlistId: string) => void;
  isInWishlist: (productId: string) => boolean;
}

export const ProductRecommendations = ({
  productId,
  currentProductId,
  isAuthenticated,
  user,
  wishlistItems,
  addToCart,
  addToWishlist,
  removeFromWishlist,
  isInWishlist,
}: ProductRecommendationsProps) => {
  const { t } = useTranslation();
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!productId) return;

    const fetchRecommendations = async () => {
      setLoading(true);
      try {
        const data = await shopApi.getProductRecommendations(productId);
        const filtered = data.filter(p => p.productId !== currentProductId);
        setRecommendations(filtered);
      } catch (error) {
        console.error("Failed to load recommendations:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [productId, currentProductId]);

  if (!recommendations.length && !loading) {
    return null;
  }

  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold mb-6">
        {t('product.you_might_also_like', 'You Might Also Like')}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-lg" />
          ))
        ) : (
          recommendations.map((recommended) => (
            <ProductCard
              key={recommended.productId}
              product={recommended}
              onAddToCart={
                isAuthenticated && user
                  ? () => addToCart(recommended.productId, 1)
                  : undefined
              }
              onToggleWishlist={
                isAuthenticated && user
                  ? () => {
                      const existing = wishlistItems.find(
                        (i) => i.productId === recommended.productId
                      );
                      if (existing) {
                        removeFromWishlist(existing.wishlistId);
                      } else {
                        addToWishlist(recommended.productId);
                      }
                    }
                  : undefined
              }
              isInWishlist={isInWishlist(recommended.productId)}
            />
          ))
        )}
      </div>
    </section>
  );
};