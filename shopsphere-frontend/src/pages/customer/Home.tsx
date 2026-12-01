import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { HeroBanner } from '@/components/customer/HeroBanner';
import { CategoryBar } from '@/components/customer/CategoryBar';
import { ProductCard } from '@/components/customer/ProductCard';
import { useShop } from '@/features/customer/shop/shop.hooks';
import { useAuth } from '@/features/auth/auth.hooks';
import { useCart } from '@/features/customer/cart/cart.hooks';
import { useWishlist } from '@/features/customer/wishlist/wishlist.hooks';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthAction } from '@/hooks/useAuthAction';

const Home = () => {
  const { t } = useTranslation();
  const { products, loadingProducts, categories, banners, loadProducts, loadCategories, loadBanners } = useShop();
  const { user, isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { isInWishlist, addItem: addWish, removeItem: removeWish, items: wishlistItems } = useWishlist();
  const { requireAuth } = useAuthAction();
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  useEffect(() => {
    loadProducts({ isFeatured: true });
    loadCategories();
    // loadBanners();
  }, []);

  const handleAddToCart = (productId: string) => {
    requireAuth(() => {
      addItem(productId);
    })
  };

  const handleToggleWishlist = (productId: string) => {
    requireAuth(() => {
      const existing = wishlistItems.find((i) => i.productId === productId);
      if (existing) {
        removeWish(existing.wishlistId);
      } else {
        addWish(productId);
      }
    })
  };

  const FEATURED_LIMIT = 8;
  const allFeaturedProducts = products.filter((p) => p.isFeatured);

  const getDescendantCategoryIds = (parentId: string): string[] => {
    const childIds = categories
      .filter((category) => category.parentId === parentId)
      .map((category) => category.categoryId);

    return childIds.flatMap((childId) => [childId, ...getDescendantCategoryIds(childId)]);
  };

  const featuredProducts = (() => {
    if (selectedCategoryIds.length === 0) {
      return allFeaturedProducts.slice(0, FEATURED_LIMIT);
    }

    const buckets = selectedCategoryIds.map((categoryId) => {
      const allowedIds = new Set([
        categoryId,
        ...getDescendantCategoryIds(categoryId),
      ]);
      return {
        categoryId,
        products: allFeaturedProducts.filter(
          (product) => product.categoryId && allowedIds.has(product.categoryId)
        ),
      };
    });

    const baseQuota = Math.floor(FEATURED_LIMIT / buckets.length);
    const remainder = FEATURED_LIMIT % buckets.length;
    const selected = buckets.map((bucket, index) =>
      bucket.products.slice(0, baseQuota + (index < remainder ? 1 : 0))
    );
    const taken = selected.map((items) => items.length);
    const result = selected.flat();

    let remainingSlots = FEATURED_LIMIT - result.length;
    while (remainingSlots > 0) {
      let added = false;
      for (let index = 0; index < buckets.length && remainingSlots > 0; index += 1) {
        if (taken[index] < buckets[index].products.length) {
          result.push(buckets[index].products[taken[index]]);
          taken[index] += 1;
          remainingSlots -= 1;
          added = true;
        }
      }
      if (!added) break;
    }

    return result.filter(
      (product, index, list) =>
        list.findIndex((item) => item.productId === product.productId) === index
    );
  })();

  return (
    <div>
      <HeroBanner banners={banners} />
      <CategoryBar
        categories={categories}
        mode="controlled"
        selectedCategoryIds={selectedCategoryIds}
        onToggleCategory={(categoryId) =>
          setSelectedCategoryIds((current) =>
            current.includes(categoryId)
              ? current.filter((id) => id !== categoryId)
              : [...current, categoryId]
          )
        }
        onClearCategories={() => setSelectedCategoryIds([])}
      />

      {/* Featured Products */}
      <section className="container py-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t('home.featured_products')}</h2>
            <p className="text-muted-foreground text-sm mt-1">{t('home.handpicked_text')}</p>
          </div>
          <Button variant="ghost" asChild>
            <Link to="/products?isFeatured=true">
              {t('home.view_all')} <ChevronRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.productId}
                product={product}
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                isInWishlist={isInWishlist(product.productId)}
              />
            ))}
          </div>
        )}

        {!loadingProducts && featuredProducts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>
              {selectedCategoryIds.length > 0
                ? 'No featured products found in the selected categories.'
                : t('home.no_featured')}
            </p>
            {selectedCategoryIds.length > 0 ? (
              <Button
                variant="link"
                className="mt-2"
                onClick={() => setSelectedCategoryIds([])}
              >
                Clear category filters
              </Button>
            ) : (
              <Button variant="link" asChild className="mt-2">
                <Link to="/products">{t('home.browse_all')}</Link>
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
