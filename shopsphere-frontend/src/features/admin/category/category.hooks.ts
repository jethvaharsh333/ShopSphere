 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchCategories, createCategory, updateCategory, deleteCategory } from './category.thunks';
 import { clearCategoryErrors } from './category.slice';
 import type { Category } from '../types';
 
 export const useCategories = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.category);
 
   return {
     categories: state.list.data || [],
     loadingList: state.list.loading,
     loadingCreate: state.create.loading,
     loadingUpdate: state.update.loading,
     loadingDelete: state.delete.loading,
     errorList: state.list.error,
     errorCreate: state.create.error,
     errorUpdate: state.update.error,
     errorDelete: state.delete.error,
 
     loadCategories: () => dispatch(fetchCategories()),
     addCategory: (data: Partial<Category>) => dispatch(createCategory(data)),
     editCategory: (id: string, data: Partial<Category>) =>
       dispatch(updateCategory({ id, payload: data })),
     removeCategory: (id: string) => dispatch(deleteCategory(id)),
     clearErrors: () => dispatch(clearCategoryErrors()),
   };
 };