import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/features/auth/auth.hooks';
import { useCart } from '@/features/customer/cart/cart.hooks';

const Cart = ({ onCheckout }: { onCheckout?: () => void }) => {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const { items, loading, error, totalPrice, loadCart, updateQuantity, removeItem } = useCart();
  const viewOn = ["/cart"];

  useEffect(() => {
    if (user) {
      loadCart();
    } 
  }, [user]);

  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">{t('cart.sign_in_view')}</h1>
        <Button asChild><Link to="/login">{t('nav.login')}</Link></Button>
      </div>
    );
  }

  if (!loading && items.length === 0) {
    return (
      <div className="container py-16 text-center">
        <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">{t('cart.empty')}</h1>
        <p className="text-muted-foreground mb-4">{t('cart.empty_subtitle')}</p>
        <Button asChild><Link to="/products">{t('cart.continue_shopping')}</Link></Button>
      </div>
    );
  }

  if (loading) {
    return <div className="container py-16 text-center">Loading cart...</div>;
  }

  if (error) {
    return (
      <div className="container py-16 text-center">
        <h1 className="text-2xl font-bold mb-2 text-destructive">{t('common.error')}</h1>
        <p className="text-muted-foreground">{error}</p>
        <Button onClick={() => user && loadCart()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      {
        viewOn.includes(location.pathname) &&
        <h1 className="text-2xl font-bold tracking-tight mb-6">{t('cart.title')}</h1>
      }

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.cartItemId ?? item.id}  className="flex gap-4 border rounded-lg p-4">
              <Link to={`/products/${item.productId}`} className="shrink-0">
                <div className="h-24 w-24 rounded-md bg-muted flex items-center justify-center overflow-hidden">
                  {item.product?.attachments?.[0] ? (
                    <img src={item.product.attachments[0].url} key={item.id} alt={item.product?.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-2xl">📦</span>
                  )}
                </div>
              </Link>

              <div className="flex-1 min-w-0">
                <Link to={`/products/${item.productId}`} className="font-medium text-sm hover:text-primary line-clamp-2">
                  {item.product?.name || 'Product'}
                </Link>
                <p className="text-lg font-bold mt-1">₹{(item.product?.price ?? 0)}</p>

                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center border rounded-md">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id || item.cartItemId, Math.max(1, item.quantity - 1))}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center text-sm">{item.quantity}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id || item.cartItemId, item.quantity + 1)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => removeItem(item.cartItemId)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-2 border rounded-lg p-6 h-fit">
          <h2 className="font-semibold mb-4">{t('cart.summary')}</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('cart.subtotal')} ({items.length} items)</span>
              <span>₹{totalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('cart.shipping')}</span>
              <span className="text-muted-foreground">{t('cart.shipping_calculated')}</span>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-bold text-lg">
            <span>{t('cart.total')}</span>
            <span>₹{totalPrice.toFixed(2)}</span>
          </div>
          <Button className="w-full mt-4" asChild onClick={onCheckout}>
            <Link to="/checkout">
              {t('cart.checkout')} <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
