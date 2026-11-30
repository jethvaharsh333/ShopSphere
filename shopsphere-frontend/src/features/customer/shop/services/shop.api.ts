import api from '@/lib/axios';
import type { Product, Category, Banner } from '@/features/admin/types';

export interface PaginatedProducts {
  results: Product[];
  count: number;
  next: string | null;
  previous: string | null;
}

export const shopApi = {
  getProducts: async (params?: {
    categoryId?: string;
    search?: string;
    isFeatured?: boolean;
    minPrice?: number;
    maxPrice?: number;
    rating?: number;
    page?: number;
    pageSize?: number;
    _sort?: string;
    _order?: string;
  }): Promise<PaginatedProducts> => {
    const queryParams = new URLSearchParams();
    queryParams.set('is_active', 'true');
    if (params?.categoryId) queryParams.set('category', params.categoryId);
    if (params?.search) queryParams.set('search', params.search);
    if (params?.isFeatured) queryParams.set('is_featured', 'true');
    if (params?.minPrice !== undefined) queryParams.set('min_price', params.minPrice.toString());
    if (params?.maxPrice !== undefined) queryParams.set('max_price', params.maxPrice.toString());
    if (params?.page) queryParams.set('page', params.page.toString());
    if (params?.pageSize) queryParams.set('page_size', params.pageSize.toString());

    if (params?._sort) {
      const sortMap: Record<string, string> = {
        price: 'price',
        createdAt: 'created_at',
        name: 'name',
      };
      const sortField = sortMap[params._sort] || params._sort;
      const ordering = params._order === 'desc' ? `-${sortField}` : sortField;
      queryParams.set('ordering', ordering);
    }

    const { data } = await api.get<Product[] | PaginatedProducts>(`/catalog/products/?${queryParams.toString()}`);

    // Backward compat: if backend returns plain array
    if (Array.isArray(data)) {
      return { results: data, count: data.length, next: null, previous: null };
    }
    return data;
  },

  searchProducts: async (
    search: string,
    limit = 6,
    signal?: AbortSignal
  ): Promise<Product[]> => {
    const queryParams = new URLSearchParams({
      is_active: 'true',
      search,
      page: '1',
      page_size: String(limit),
    });

    const { data } = await api.get<Product[] | PaginatedProducts>(
      `/catalog/products/?${queryParams.toString()}`,
      { signal }
    );

    return Array.isArray(data) ? data : data.results;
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
