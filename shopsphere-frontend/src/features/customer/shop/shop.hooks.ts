import { useAppDispatch, useAppSelector } from '@/hooks';
import { fetchShopProducts, fetchShopProductById, fetchShopCategories, fetchActiveBanners } from './shop.thunks';
import { clearSelectedProduct, addToCompare, removeFromCompare, clearCompare } from './shop.slice';

export const useShop = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.shop);

  const productsData = state?.products?.data;
  const products = productsData?.results ?? (Array.isArray(productsData) ? productsData : []);
  const productsCount = productsData && !Array.isArray(productsData) ? productsData.count : products.length;

  return {
    products,
    productsCount,
    productsNext: productsData && !Array.isArray(productsData) ? productsData.next : null,
    productsPrevious: productsData && !Array.isArray(productsData) ? productsData.previous : null,
    loadingProducts: state?.products?.loading ?? false,
    errorProducts: state?.products?.error ?? null,

    selectedProduct: state?.selectedProduct?.data ?? null,
    loadingProduct: state?.selectedProduct?.loading ?? false,
    errorProduct: state?.selectedProduct?.error ?? null,

    categories: state?.categories?.data ?? [],
    loadingCategories: state?.categories?.loading ?? false,

    banners: state?.banners?.data ?? [],
    loadingBanners: state?.banners?.loading ?? false,

    compareList: state?.compareList ?? [],
    compareCount: state?.compareList?.length ?? 0,

    loadProducts: (params?: {
      categoryId?: string;
      search?: string;
      isFeatured?: boolean;
      minPrice?: number;
      maxPrice?: number;
      rating?: number;
      page?: number;
      pageSize?: number;
      _sort?: string;
      _order?: string
    }) =>
      dispatch(fetchShopProducts(params)),
    loadProduct: (id: string) => dispatch(fetchShopProductById(id)),
    loadCategories: () => dispatch(fetchShopCategories()),
    loadBanners: () => dispatch(fetchActiveBanners()),
    clearProduct: () => dispatch(clearSelectedProduct()),
    toggleCompare: (productId: string) => {
      if (state.compareList.includes(productId)) {
        dispatch(removeFromCompare(productId));
      } else {
        dispatch(addToCompare(productId));
      }
    },
    removeFromCompare: (productId: string) => dispatch(removeFromCompare(productId)),
    clearAllCompare: () => dispatch(clearCompare()),
  };
};
