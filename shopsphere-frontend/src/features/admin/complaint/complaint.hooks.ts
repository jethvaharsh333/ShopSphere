 import { useAppDispatch, useAppSelector } from '@/hooks';
 import { fetchComplaints, fetchComplaintById, updateComplaintStatus } from './complaint.thunks';
 import { clearSelectedComplaint } from './complaint.slice';
 import type { ComplaintStatus } from '../types';
 
 export const useComplaints = () => {
   const dispatch = useAppDispatch();
   const state = useAppSelector((s) => s.complaint);
 
   return {
     complaints: state.list.data || [],
     selectedComplaint: state.selected.data,
     loadingList: state.list.loading,
     loadingSelected: state.selected.loading,
     loadingUpdate: state.update.loading,
     errorList: state.list.error,
     errorSelected: state.selected.error,
 
     loadComplaints: () => dispatch(fetchComplaints()),
     loadComplaint: (id: string) => dispatch(fetchComplaintById(id)),
     changeStatus: (id: string, status: ComplaintStatus, adminNotes?: string) =>
       dispatch(updateComplaintStatus({ id, status, adminNotes })),
     clearSelected: () => dispatch(clearSelectedComplaint()),
   };
 };