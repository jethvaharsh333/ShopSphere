import { useAppDispatch, useAppSelector } from '@/hooks';
import {
  fetchProducts,
  fetchProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkCreateProducts,
} from './product.thunks';
import { clearSelectedProduct, clearProductErrors } from './product.slice';
import { productApi } from './services/product.api';
import type { Product } from '../types';

export const useProducts = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.product);

  return {
    // Data
    products: state.list.data || [],
    selectedProduct: state.selected.data,

    // Loading states
    loadingList: state.list.loading,
    loadingSelected: state.selected.loading,
    loadingCreate: state.create.loading,
    loadingUpdate: state.update.loading,
    loadingDelete: state.delete.loading,
    loadingBulkCreate: state.bulkCreate.loading,

    // Errors
    errorList: state.list.error,
    errorSelected: state.selected.error,
    errorCreate: state.create.error,
    errorUpdate: state.update.error,
    errorDelete: state.delete.error,
    errorBulkCreate: state.bulkCreate.error,

    // Actions
    loadProducts: () => dispatch(fetchProducts()),
    loadProduct: (id: string) => dispatch(fetchProductById(id)),
    addProduct: (data: Partial<Product>) => dispatch(createProduct(data)).unwrap(),
    editProduct: (id: string, data: Partial<Product>) =>
      dispatch(updateProduct({ id, payload: data })).unwrap(),
    removeProduct: (id: string) => dispatch(deleteProduct(id)).unwrap(),
    bulkAdd: (products: Partial<Product>[]) => dispatch(bulkCreateProducts(products)),
    clearSelected: () => dispatch(clearSelectedProduct()),
    clearErrors: () => dispatch(clearProductErrors()),
    uploadProductImage: (productId: string, file: File) => productApi.uploadImage(productId, file),
    deleteProductImage: (attachmentId: string) => productApi.deleteImage(attachmentId),
  };
};