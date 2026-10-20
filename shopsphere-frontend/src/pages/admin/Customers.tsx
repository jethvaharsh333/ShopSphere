 import { useEffect, useState } from 'react';
 import { Search, MoreHorizontal, Ban, CheckCircle, Trash2, Eye } from 'lucide-react';
 import { PageHeader } from '@/components/admin/PageHeader';
 import { DataTable } from '@/components/admin/DataTable';
 import { StatusBadge } from '@/components/admin/StatusBadge';
 import { Button } from '@/components/ui/button';
 import { Input } from '@/components/ui/input';
 import { Card, CardContent } from '@/components/ui/card';
 import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuTrigger,
 } from '@/components/ui/dropdown-menu';
 import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
 } from '@/components/ui/dialog';
 import { useUsers } from '@/features/admin/user/user.hooks';
 import { useToast } from '@/hooks/use-toast';
 import type { User } from '@/features/admin/types';
 
 export default function Customers() {
   const { toast } = useToast();
   const {
     users,
     selectedUser,
     loadingList,
     loadUsers,
     loadUser,
     blockUser,
     unblockUser,
     removeUser,
     clearSelected,
   } = useUsers();
 
   const [search, setSearch] = useState('');
   const [isDetailOpen, setIsDetailOpen] = useState(false);
 
   useEffect(() => {
     loadUsers();
   }, []);
 
   // Filter only customers
   const customers = users.filter((u) => u.userType === 'customer');
   const filteredCustomers = customers.filter(
     (u) =>
       u.email.toLowerCase().includes(search.toLowerCase()) ||
       u.firstName?.toLowerCase().includes(search.toLowerCase()) ||
       u.lastName?.toLowerCase().includes(search.toLowerCase())
   );
 
   const handleViewCustomer = async (user: User) => {
     await loadUser(user.userId);
     setIsDetailOpen(true);
   };
 
   const handleToggleBlock = async (user: User) => {
     if (user.isActive) {
       await blockUser(user.userId);
       toast({ title: 'Customer blocked' });
     } else {
       await unblockUser(user.userId);
       toast({ title: 'Customer unblocked' });
     }
   };
 
   const handleDelete = async (id: string) => {
     if (confirm('Are you sure you want to delete this customer?')) {
       await removeUser(id);
       toast({ title: 'Customer deleted' });
     }
   };
 
   const formatDate = (date?: string) => {
     if (!date) return 'Never';
     return new Date(date).toLocaleDateString('en-US', {
       year: 'numeric',
       month: 'short',
       day: 'numeric',
     });
   };
 
   const columns = [
     {
       key: 'name',
       header: 'Customer',
       cell: (user: User) => (
         <div>
           <p className="font-medium">
             {user.firstName} {user.lastName}
           </p>
           <p className="text-sm text-muted-foreground">{user.email}</p>
         </div>
       ),
     },
     {
       key: 'phone',
       header: 'Phone',
       cell: (user: User) => user.phone || '-',
     },
     {
       key: 'status',
       header: 'Status',
       cell: (user: User) => (
         <StatusBadge status={user.isActive ? 'active' : 'inactive'} />
       ),
     },
     {
       key: 'verified',
       header: 'Email Verified',
       cell: (user: User) => (
         <span className={user.emailVerified ? 'text-primary' : 'text-muted-foreground'}>
           {user.emailVerified ? 'Yes' : 'No'}
         </span>
       ),
     },
     {
       key: 'lastLogin',
       header: 'Last Login',
       cell: (user: User) => formatDate(user.lastLogin),
     },
     {
       key: 'actions',
       header: '',
       className: 'w-12',
       cell: (user: User) => (
         <DropdownMenu>
           <DropdownMenuTrigger asChild>
             <Button variant="ghost" size="icon">
               <MoreHorizontal className="h-4 w-4" />
             </Button>
           </DropdownMenuTrigger>
           <DropdownMenuContent align="end">
             <DropdownMenuItem onClick={() => handleViewCustomer(user)}>
               <Eye className="mr-2 h-4 w-4" />
               View Details
             </DropdownMenuItem>
             <DropdownMenuItem onClick={() => handleToggleBlock(user)}>
               {user.isActive ? (
                 <>
                   <Ban className="mr-2 h-4 w-4" />
                   Block
                 </>
               ) : (
                 <>
                   <CheckCircle className="mr-2 h-4 w-4" />
                   Unblock
                 </>
               )}
             </DropdownMenuItem>
             <DropdownMenuItem
               onClick={() => handleDelete(user.userId)}
               className="text-destructive"
             >
               <Trash2 className="mr-2 h-4 w-4" />
               Delete
             </DropdownMenuItem>
           </DropdownMenuContent>
         </DropdownMenu>
       ),
     },
   ];
 
   return (
     <div>
       <PageHeader title="Customers" description="Manage your customer accounts" />
 
       <Card>
         <CardContent className="p-4">
           <div className="mb-4">
             <div className="relative max-w-sm">
               <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
               <Input
                 placeholder="Search customers..."
                 value={search}
                 onChange={(e) => setSearch(e.target.value)}
                 className="pl-8"
               />
             </div>
           </div>
 
           <DataTable
             columns={columns}
             data={filteredCustomers}
             loading={loadingList}
             keyExtractor={(u) => u.userId}
             emptyMessage="No customers found"
           />
         </CardContent>
       </Card>
 
       {/* Customer Detail Dialog */}
       <Dialog
         open={isDetailOpen}
         onOpenChange={(open) => {
           setIsDetailOpen(open);
           if (!open) clearSelected();
         }}
       >
         <DialogContent>
           <DialogHeader>
             <DialogTitle>Customer Details</DialogTitle>
           </DialogHeader>
 
           {selectedUser && (
             <div className="space-y-4">
               <div className="grid grid-cols-2 gap-4 text-sm">
                 <div>
                   <p className="text-muted-foreground">Name</p>
                   <p className="font-medium">
                     {selectedUser.firstName} {selectedUser.lastName}
                   </p>
                 </div>
                 <div>
                   <p className="text-muted-foreground">Email</p>
                   <p className="font-medium">{selectedUser.email}</p>
                 </div>
                 <div>
                   <p className="text-muted-foreground">Phone</p>
                   <p className="font-medium">{selectedUser.phone || 'Not provided'}</p>
                 </div>
                 <div>
                   <p className="text-muted-foreground">Status</p>
                   <StatusBadge status={selectedUser.isActive ? 'active' : 'inactive'} />
                 </div>
                 <div>
                   <p className="text-muted-foreground">Email Verified</p>
                   <p className="font-medium">{selectedUser.emailVerified ? 'Yes' : 'No'}</p>
                 </div>
                 <div>
                   <p className="text-muted-foreground">Last Login</p>
                   <p className="font-medium">{formatDate(selectedUser.lastLogin)}</p>
                 </div>
                 <div>
                   <p className="text-muted-foreground">Joined</p>
                   <p className="font-medium">{formatDate(selectedUser.createdAt)}</p>
                 </div>
               </div>
             </div>
           )}
         </DialogContent>
       </Dialog>
     </div>
   );
 }