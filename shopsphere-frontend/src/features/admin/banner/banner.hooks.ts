 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchBanners, createBanner, updateBanner, deleteBanner } from './banner.thunks';
 import type { Banner } from '../types';
 
 export const useBanners = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.banner);
 
   return {
     banners: state.list.data || [],
     loadingList: state.list.loading,
     loadingCreate: state.create.loading,
     loadingUpdate: state.update.loading,
     loadingDelete: state.delete.loading,
     errorList: state.list.error,
 
     loadBanners: () => dispatch(fetchBanners()),
     addBanner: (data: Partial<Banner>) => dispatch(createBanner(data)),
     editBanner: (id: string, data: Partial<Banner>) =>
       dispatch(updateBanner({ id, payload: data })),
     removeBanner: (id: string) => dispatch(deleteBanner(id)),
   };
 };