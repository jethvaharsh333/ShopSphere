 import api from '@/lib/axios';
 import type { Complaint, ComplaintStatus } from '../../types';
 
 export const complaintApi = {
   getAll: async (): Promise<Complaint[]> => {
     const { data } = await api.get<Complaint[]>('/complaints');
     return data;
   },
 
   getById: async (id: string): Promise<Complaint> => {
     const { data } = await api.get<Complaint>(`/complaints/${id}`);
     return data;
   },
 
   updateStatus: async (id: string, status: ComplaintStatus, adminNotes?: string): Promise<Complaint> => {
     const { data } = await api.patch<Complaint>(`/complaints/${id}`, {
       status,
       adminNotes,
       updatedAt: new Date().toISOString(),
     });
     return data;
   },
 };