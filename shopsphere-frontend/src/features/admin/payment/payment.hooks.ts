 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchPayments, fetchPaymentById } from './payment.thunks';
 import { clearSelectedPayment } from './payment.slice';
 
 export const usePayments = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.payment);
 
   return {
     payments: state.list.data || [],
     selectedPayment: state.selected.data,
     loadingList: state.list.loading,
     loadingSelected: state.selected.loading,
     errorList: state.list.error,
 
     loadPayments: () => dispatch(fetchPayments()),
     loadPayment: (id: string) => dispatch(fetchPaymentById(id)),
     clearSelected: () => dispatch(clearSelectedPayment()),
   };
 };