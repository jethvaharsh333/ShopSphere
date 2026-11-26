import api from '@/lib/axios';
import type { Product, Category, Banner } from '@/features/admin/types';

export const shopApi = {
  getProducts: async (params?: {
    categoryId?: string;
    search?: string;
    isFeatured?: boolean;
    minPrice?: number;
    maxPrice?: number;
    rating?: number;
    _sort?: string;
    _order?: string;
  }): Promise<Product[]> => {
    const queryParams = new URLSearchParams();
    queryParams.set('is_active', 'true');
    if (params?.categoryId) queryParams.set('category', params.categoryId);
    if (params?.search) queryParams.set('search', params.search);
    if (params?.isFeatured) queryParams.set('is_featured', 'true');
    if (params?.minPrice !== undefined) queryParams.set('min_price', params.minPrice.toString());
    if (params?.maxPrice !== undefined) queryParams.set('max_price', params.maxPrice.toString());
    // if (params?.rating !== undefined) queryParams.set('rating_gte', params.rating.toString());
    // Remove server-side sorting to avoid json-server issues with filtering
    // if (params?._sort) queryParams.set('_sort', params._sort);
    // if (params?._order) queryParams.set('_order', params._order);

    const { data } = await api.get<Product[]>(`/catalog/products/?${queryParams.toString()}`);

    // Client-side sorting
    if (params?._sort) {
      const sortField = params._sort;
      const sortOrder = params._order === 'desc' ? -1 : 1;

      return data.sort((a, b) => {
        const valA = a[sortField as keyof Product];
        const valB = b[sortField as keyof Product];

        if (typeof valA === 'string' && typeof valB === 'string') {
          return valA.localeCompare(valB) * sortOrder;
        }
        if (typeof valA === 'number' && typeof valB === 'number') {
          return (valA - valB) * sortOrder;
        }
        return 0;
      });
    }

    return data;
  },

  getProductById: async (id: string): Promise<Product> => {
    // Optimization: If id starts with 'p-', it's likely a productId, not the primary key 'id'
    // So we skip the direct lookup to avoid 404 errors in the console
    if (id.startsWith('p-')) {
      const { data } = await api.get<Product[]>(`/catalog/products/?productId=${id}`);
      if (data && data.length > 0) return data[0];
      // If not found by productId, it might still be a primary key (unlikely but possible), 
      // but for now let's assume p- means productId. 
      // If we want to be super safe, we could fall back to direct ID, but that would cause the 404 we want to avoid.
      throw new Error('Product not found');
    }

    // Try fetching by 'id' (primary key)
    try {
      const { data } = await api.get<Product>(`/catalog/products/${id}/`);
      return data;
    } catch (e) {
      // Fallback: Query by productId field since json-server uses 'id' as primary key
      const { data } = await api.get<Product[]>(`/catalog/products/?productId=${id}`);
      if (data && data.length > 0) return data[0];
      throw new Error('Product not found');
    }
  },

  getProductRecommendations: async (id: string): Promise<Product[]> => {
    try {
      // The backend returns an array of the most similar products via cosine distance
      const { data } = await api.get<Product[]>(`/catalog/products/${id}/recommendations/`);
      return data;
    } catch (e) {
      console.error("Failed to load recommendations:", e);
      return [];
    }
  },

  getCategories: async (): Promise<Category[]> => {
    const { data } = await api.get<Category[]>('/catalog/categories/');
    return data;
  },

  getActiveBanners: async (): Promise<Banner[]> => {
    const { data } = await api.get<Banner[]>('/banners?is_active=true&_sort=displayOrder&_order=asc');
    return data;
  },
};
