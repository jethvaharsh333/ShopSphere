 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchSettings, updateSetting, createSetting } from './settings.thunks';
 import type { SiteSetting } from '../types';
 
 export const useSettings = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.settings);
 
   return {
     settings: state.list.data || [],
     loadingList: state.list.loading,
     loadingUpdate: state.update.loading,
     loadingCreate: state.create.loading,
     errorList: state.list.error,
 
     loadSettings: () => dispatch(fetchSettings()),
     saveSetting: (id: string, value: string) => dispatch(updateSetting({ id, value })),
     addSetting: (data: Partial<SiteSetting>) => dispatch(createSetting(data)),
     
     // Helper to get a setting by key
     getSetting: (key: string) => state.list.data?.find((s) => s.settingKey === key),
   };
 };