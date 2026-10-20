 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchCoupons, createCoupon, updateCoupon, deleteCoupon } from './coupon.thunks';
 import type { Coupon } from '../types';
 
 export const useCoupons = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.coupon);
 
   return {
     coupons: state.list.data || [],
     loadingList: state.list.loading,
     loadingCreate: state.create.loading,
     loadingUpdate: state.update.loading,
     loadingDelete: state.delete.loading,
     errorList: state.list.error,
 
     loadCoupons: () => dispatch(fetchCoupons()),
     addCoupon: (data: Partial<Coupon>) => dispatch(createCoupon(data)),
     editCoupon: (id: string, data: Partial<Coupon>) =>
       dispatch(updateCoupon({ id, payload: data })),
     removeCoupon: (id: string) => dispatch(deleteCoupon(id)),
   };
 };