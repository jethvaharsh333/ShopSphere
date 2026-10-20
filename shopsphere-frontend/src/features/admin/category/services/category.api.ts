 import api from '@/lib/axios';
 import type { Category } from '../../types';
 
 export const categoryApi = {
   getAll: async (): Promise<Category[]> => {
     const { data } = await api.get<Category[]>('/catalog/categories/');
     return data;
   },
 
   getById: async (id: string): Promise<Category> => {
     const { data } = await api.get<Category>(`/catalog/categories/${id}`);
     return data;
   },
 
   create: async (payload: Partial<Category>): Promise<Category> => {
     const newCategory = {
       ...payload,
       categoryId: `cat-${Date.now()}`,
     };
     const { data } = await api.post<Category>('/catalog/categories/', newCategory);
     return data;
   },
 
   update: async (id: string, payload: Partial<Category>): Promise<Category> => {
     const { data } = await api.patch<Category>(`/catalog/categories/${id}`, payload);
     return data;
   },
 
   delete: async (id: string): Promise<void> => {
     await api.delete(`/catalog/categories/${id}`);
   },
 };