import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, ShoppingCart, BarChart3, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Product } from '@/features/admin/types';
import { useCart } from '@/features/customer/cart/cart.hooks';
import { useWishlist } from '@/features/customer/wishlist/wishlist.hooks';


interface ProductCardProps {
  product: Product;
  onAddToCart?: (productId: string) => void;
  onToggleWishlist?: (productId: string) => void;
  onToggleCompare?: (productId: string) => void;
  isInWishlist?: boolean;
  isInCompare?: boolean;
}

export function ProductCard({
  product,
  onAddToCart,
  onToggleWishlist,
  onToggleCompare,
  isInWishlist = false,
  isInCompare = false,
}: ProductCardProps) {
  const { t } = useTranslation();
  const { addingProductIds } = useCart();
  const { pendingProductIds } = useWishlist();
  const isProductAdding = addingProductIds.includes(product.productId);
  const isWishlistPending = pendingProductIds.includes(product.productId);

  return (
    <Card className="group overflow-hidden border transition-shadow hover:shadow-md">
      {/* Image area */}
      <Link to={`/products/${product.productId}`} className="block">
        <div className="relative aspect-square bg-muted">
          {product.attachments?.[0] ? (
            <img
              src={product.attachments[0].url}
              alt={product.name}
              className="h-full w-full object-cover transition-transform group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <span className="text-4xl">📦</span>
            </div>
          )}

          {/* Badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1">
            {product.isFeatured && (
              <Badge className="bg-primary text-primary-foreground text-xs">{t('common.featured')}</Badge>
            )}
            {product.quantity === 0 && (
              <Badge variant="destructive" className="text-xs">{t('common.out_of_stock')}</Badge>
            )}
          </div>

          {/* Quick actions overlay */}
          <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-100 transition-opacity">
            {onToggleWishlist && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8 rounded-full shadow-sm"
                    onClick={(e) => {
                      e.preventDefault();
                      if (isWishlistPending) return;
                      onToggleWishlist(product.productId);
                    }}
                    disabled={isWishlistPending}
                    aria-busy={isWishlistPending}
                    aria-label={
                      isInWishlist
                        ? t('product.remove_wishlist', 'Remove from wishlist')
                        : t('product.add_wishlist', 'Add to wishlist')
                    }
                  >
                    <Heart
                      className={`h-4 w-4 ${isInWishlist ? 'fill-destructive text-destructive' : ''}`}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    {isInWishlist
                      ? t('product.remove_wishlist', 'Remove from wishlist')
                      : t('product.add_wishlist', 'Add to wishlist')}
                  </p>
                </TooltipContent>
              </Tooltip>
            )}
            {onToggleCompare && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8 rounded-full shadow-sm"
                    onClick={(e) => {
                      e.preventDefault();
                      onToggleCompare(product.productId);
                    }}
                    aria-label={
                      isInCompare
                        ? t('product.remove_compare', 'Remove from compare')
                        : t('product.add_compare', 'Add to compare')
                    }
                  >
                    <BarChart3
                      className={`h-4 w-4 ${isInCompare ? 'text-primary' : ''}`}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    {isInCompare
                      ? t('product.remove_compare', 'Remove from compare')
                      : t('product.add_compare', 'Add to compare')}
                  </p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      </Link>

      <CardContent className="p-3">
        <Link to={`/products/${product.productId}`}>
          <h3 className="font-medium text-sm line-clamp-2 mb-1 hover:text-primary transition-colors">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-center justify-between mt-2">
          <span className="font-bold text-lg">₹{product.price}</span>
          {onAddToCart && product.quantity > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0 sm:w-auto sm:px-2 sm:text-xs"
                  onClick={() => onAddToCart(product.productId)}
                  disabled={isProductAdding}
                  aria-label={
                    isProductAdding
                      ? t('product.adding_to_cart', 'Adding to cart')
                      : t('product.add_to_cart')
                  }
                >
                  {isProductAdding ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin sm:mr-1"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShoppingCart
                      className="h-3.5 w-3.5 sm:mr-1"
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden sm:inline">{t('common.add')}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  {isProductAdding
                    ? t('product.adding_to_cart', 'Adding to cart...')
                    : t('product.add_to_cart')}
                </p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
