 import { useEffect, useState } from 'react';
 import { PageHeader } from '@/components/admin/PageHeader';
 import { DataTable } from '@/components/admin/DataTable';
 import { StatusBadge } from '@/components/admin/StatusBadge';
 import { Card, CardContent } from '@/components/ui/card';
 import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
 import { useComplaints } from '@/features/admin/complaint/complaint.hooks';
 import { useToast } from '@/hooks/use-toast';
 import type { Complaint, ComplaintStatus } from '@/features/admin/types';
 
 const STATUSES: ComplaintStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
 
 export default function Complaints() {
   const { toast } = useToast();
   const { complaints, loadingList, loadComplaints, changeStatus } = useComplaints();
 
   useEffect(() => { loadComplaints(); }, []);
 
   const handleStatusChange = async (id: string, status: ComplaintStatus) => {
     await changeStatus(id, status);
     toast({ title: 'Status updated' });
   };
 
   const columns = [
     { key: 'subject', header: 'Subject', cell: (c: Complaint) => <span className="font-medium">{c.subject}</span> },
     { key: 'category', header: 'Category', cell: (c: Complaint) => <span className="capitalize">{c.category}</span> },
     { key: 'priority', header: 'Priority', cell: (c: Complaint) => <StatusBadge status={c.priority} /> },
     { key: 'status', header: 'Status', cell: (c: Complaint) => (
       <Select value={c.status} onValueChange={(v) => handleStatusChange(c.complaintId, v as ComplaintStatus)}>
         <SelectTrigger className="h-8 w-28"><SelectValue /></SelectTrigger>
         <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace('_', ' ')}</SelectItem>)}</SelectContent>
       </Select>
     )},
     { key: 'date', header: 'Date', cell: (c: Complaint) => new Date(c.createdAt).toLocaleDateString() },
   ];
 
   return (
     <div>
       <PageHeader title="Complaints" description="Handle customer disputes" />
       <Card><CardContent className="p-4"><DataTable columns={columns} data={complaints} loading={loadingList} keyExtractor={(c) => c.complaintId} /></CardContent></Card>
     </div>
   );
 }