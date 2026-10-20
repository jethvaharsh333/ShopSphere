import { useEffect } from 'react';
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

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 8);

  return (
    <div>
      <HeroBanner banners={banners} />
      <CategoryBar categories={categories} />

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
            <p>{t('home.no_featured')}</p>
            <Button variant="link" asChild className="mt-2">
              <Link to="/products">{t('home.browse_all')}</Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
