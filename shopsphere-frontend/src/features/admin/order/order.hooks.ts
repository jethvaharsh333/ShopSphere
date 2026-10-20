 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchOrders, fetchOrderById, updateOrderStatus } from './order.thunks';
 import { clearSelectedOrder } from './order.slice';
 import type { OrderStatus } from '../types';
 
 export const useOrders = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.order);
 
   return {
     orders: state.list.data || [],
     selectedOrder: state.selected.data,
     loadingList: state.list.loading,
     loadingSelected: state.selected.loading,
     loadingUpdate: state.update.loading,
     errorList: state.list.error,
     errorSelected: state.selected.error,
     errorUpdate: state.update.error,
 
     loadOrders: () => dispatch(fetchOrders()),
     loadOrder: (id: string) => dispatch(fetchOrderById(id)),
     changeStatus: (id: string, status: OrderStatus) =>
       dispatch(updateOrderStatus({ id, status })),
     clearSelected: () => dispatch(clearSelectedOrder()),
   };
 };