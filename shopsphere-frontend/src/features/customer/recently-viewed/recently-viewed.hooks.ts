import { useAppDispatch, useAppSelector } from '@/hooks';
import { addRecentlyViewed, clearRecentlyViewed } from './recently-viewed.slice';

export const useRecentlyViewed = () => {
  const dispatch = useAppDispatch();
  const productIds = useAppSelector((s) => s.recentlyViewed.productIds);

  return {
    productIds,
    count: productIds.length,
    addViewed: (productId: string) => dispatch(addRecentlyViewed(productId)),
    clearViewed: () => dispatch(clearRecentlyViewed()),
  };
};
