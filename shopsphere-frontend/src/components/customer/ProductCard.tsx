import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, ShoppingCart, BarChart3, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Product } from '@/features/admin/types';
import { useCart } from '@/features/customer/cart/cart.hooks';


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
  const isProductAdding = addingProductIds.includes(product.productId);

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
              <Button
                variant="secondary"
                size="icon"
                className="h-8 w-8 rounded-full shadow-sm"
                onClick={(e) => { e.preventDefault(); onToggleWishlist(product.productId); }}
              >
                <Heart className={`h-4 w-4 ${isInWishlist ? 'fill-destructive text-destructive' : ''}`} />
              </Button>
            )}
            {onToggleCompare && (
              <Button
                variant="secondary"
                size="icon"
                className="h-8 w-8 rounded-full shadow-sm"
                onClick={(e) => { e.preventDefault(); onToggleCompare(product.productId); }}
              >
                <BarChart3 className={`h-4 w-4 ${isInCompare ? 'text-primary' : ''}`} />
              </Button>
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
            <Button
              size="sm"
              variant="outline"
              className={
                isProductAdding ? "h-8 w-8 p-0" : "h-8 text-xs"
              }
              onClick={() => onAddToCart(product.productId)}
              disabled={isProductAdding}
              aria-label={t('product.add_to_cart')}
            >
              {isProductAdding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5 mr-1" />
                  {t('common.add')}
                </>
              )}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
