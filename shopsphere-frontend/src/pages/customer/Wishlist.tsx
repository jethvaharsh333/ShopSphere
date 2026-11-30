import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Loader2, ShoppingCart, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/auth.hooks';
import { useWishlist } from '@/features/customer/wishlist/wishlist.hooks';
import { useCart } from '@/features/customer/cart/cart.hooks';

const Wishlist = () => {
  const { user, isAuthenticated } = useAuth();
  const { items, loading, loadWishlist, removeItem } = useWishlist();
  const { addItem: addToCart, addingProductIds } = useCart();

  useEffect(() => {
    loadWishlist();
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <Heart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sign in to view your wishlist</h1>
        <Button asChild><Link to="/login">Sign In</Link></Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold tracking-tight mb-6">My Wishlist</h1>

      {!loading && items.length === 0 ? (
        <div className="text-center py-16">
          <Heart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Your wishlist is empty</h2>
          <p className="text-muted-foreground mb-4">Save products you love for later.</p>
          <Button asChild><Link to="/products">Browse Products</Link></Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.wishlistId} className="border rounded-lg p-4 flex gap-4">
              <Link to={`/products/${item.productId}`} className="shrink-0">
                <div className="h-20 w-20 rounded-md bg-muted flex items-center justify-center overflow-hidden">
                  {item.product?.attachments?.[0] ? (
                    <img src={item.product.attachments[0].url} alt={item.product?.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-2xl">📦</span>
                  )}
                </div>
              </Link>
              <div className="flex-1 min-w-0">
                <Link to={`/products/${item.productId}`} className="font-medium text-sm hover:text-primary line-clamp-2">
                  {item.product?.name || 'Product'}
                </Link>
                <p className="font-bold mt-1">₹{Number((item.product?.price) ?? 0).toFixed(2)}</p>
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs"
                    onClick={() => user && addToCart(item.productId)}
                    disabled={addingProductIds.includes(item.productId)}
                  >
                    {addingProductIds.includes(item.productId) ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="h-3 w-3 mr-1" /> Add to Cart
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs text-destructive"
                    onClick={() => removeItem(item.wishlistId)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
