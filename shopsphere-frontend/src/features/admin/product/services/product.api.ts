import api from '@/lib/axios';
import type { InventoryGap, Product } from '../../types';

export const productApi = {
  getAll: async (): Promise<Product[]> => {
    const { data } = await api.get<Product[]>('/catalog/products/');
    return data;
  },

  getById: async (id: string): Promise<Product> => {
    const { data } = await api.get<Product>(`/catalog/products/${id}/`);
    return data;
  },

  create: async (payload: Partial<Product>): Promise<Product> => {
    const newProduct = {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: payload.isActive ?? true,
      isFeatured: payload.isFeatured ?? false,
      quantity: payload.quantity ?? 0,
    };
    const { data } = await api.post<Product>('/catalog/products/', newProduct);
    return data;
  },

  update: async (id: string, payload: Partial<Product>): Promise<Product> => {
    const { data } = await api.patch<Product>(`/catalog/products/${id}/`, {
      ...payload,
      updatedAt: new Date().toISOString(),
    });
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/catalog/products/${id}/`);
  },

  bulkCreate: async (products: Partial<Product>[]): Promise<Product[]> => {
    const results: Product[] = [];
    for (const product of products) {
      const created = await productApi.create(product);
      results.push(created);
    }
    return results;
  },

  uploadImage: async (productId: string, file: File): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('related_type', 'product');
    formData.append('related_id', productId);
    const { data } = await api.post('/attachments/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  deleteImage: async (attachmentId: string): Promise<void> => {
    await api.delete(`/attachments/${attachmentId}/`);
  },

  generateAiContent: async (payload: { name: string; category_name: string; attributes: { name: string; value: string }[] }): Promise<{ description: string }> => {
    const { data } = await api.post('/catalog/products/generate_ai_content/', payload);
    return data;
  },

  getInventoryGaps: async (): Promise<InventoryGap[]> => {
    const response = await api.get('/catalog/products/inventory-gaps/');
    return response.data;
  }
};