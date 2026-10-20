import { useAppDispatch, useAppSelector } from '@/hooks';
import { fetchCustomerOrders, fetchCustomerOrderById, createOrder, updateOrder } from './customer-order.thunks';
import { clearSelectedOrder } from './customer-order.slice';
import type { Order } from '@/features/admin/types';
import { CreateOrderResponse } from './services/customer-order.api';

export const useCustomerOrders = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.customerOrder);

  return {
    orders: state.list.data ?? [],
    loading: state.list.loading,
    error: state.list.error,

    selectedOrder: state.selected.data,
    loadingOrder: state.selected.loading,

    creating: state.create.loading,

    loadOrders: () => dispatch(fetchCustomerOrders()),
    loadOrder: (orderId: string) => dispatch(fetchCustomerOrderById(orderId)),
    placeOrder: (order: Partial<Order>) => dispatch(createOrder(order)).unwrap(),
    modifyOrder: (orderId: string, updates: Partial<Order>) => dispatch(updateOrder({ orderId, updates })).unwrap(),
    clearOrder: () => dispatch(clearSelectedOrder()),
  };
};
