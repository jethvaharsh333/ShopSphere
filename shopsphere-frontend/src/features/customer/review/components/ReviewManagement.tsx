// import { useEffect, useState } from 'react';
// import {
//   Search,
//   MoreHorizontal,
//   Eye,
//   Flag,
//   XCircle,
// } from 'lucide-react';
// import { PageHeader } from '@/components/admin/PageHeader';
// import { DataTable } from '@/components/admin/DataTable';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Card, CardContent } from '@/components/ui/card';
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuTrigger,
// } from '@/components/ui/dropdown-menu';
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
//   DialogFooter,
// } from '@/components/ui/dialog';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import { Badge } from '@/components/ui/badge';
// import { Avatar, AvatarFallback } from '@/components/ui/avatar';
// import { Textarea } from '@/components/ui/textarea';
// import { Label } from '@/components/ui/label';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { useReviews } from '../review.hooks';
// import { useToast } from '@/hooks/use-toast';
// import type { ProductReview } from '@/features/admin/types';

// export default function ReviewManagement() {
//   const { toast } = useToast();
//   const { useAdminReviews, moderateReview, deleteReview } = useReviews();
//   const { reviews, loading, loadAll, loadPending, loadFlagged } = useAdminReviews();

//   const [search, setSearch] = useState('');
//   const [selectedReview, setSelectedReview] = useState<ProductReview | null>(null);
//   const [isModerateDialogOpen, setIsModerateDialogOpen] = useState(false);
//   const [moderateStatus, setModerateStatus] = useState<'approved' | 'rejected' | 'flagged'>('approved');
//   const [moderateReason, setModerateReason] = useState('');
//   const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
//   const [activeTab, setActiveTab] = useState('all');

//   useEffect(() => {
//     loadAll();
//     loadPending();
//     loadFlagged();
//   }, []);

//   // Safely get reviews with fallback to empty array
//   const allReviews = reviews?.all ?? [];
//   const pendingReviews = reviews?.pending ?? [];
//   const flaggedReviews = reviews?.flagged ?? [];

//   const filteredReviews = allReviews.filter(review => 
//     review.comment?.toLowerCase().includes(search.toLowerCase()) ||
//     review.title?.toLowerCase().includes(search.toLowerCase()) ||
//     review.user?.firstName?.toLowerCase().includes(search.toLowerCase()) ||
//     review.user?.lastName?.toLowerCase().includes(search.toLowerCase())
//   );

//   const handleModerate = async () => {
//     if (!selectedReview) return;
    
//     try {
//       await moderateReview(selectedReview.reviewId, {
//         status: moderateStatus,
//         reason: moderateReason,
//       });
//       toast({
//         title: 'Review Moderated',
//         description: `Review has been ${moderateStatus}`,
//       });
//       setIsModerateDialogOpen(false);
//       setSelectedReview(null);
//       setModerateReason('');
      
//       // Refresh lists
//       loadAll();
//       loadPending();
//       loadFlagged();
//     } catch (error) {
//       toast({
//         title: 'Moderation Failed',
//         variant: 'destructive',
//       });
//     }
//   };

//   const handleDelete = async (reviewId: string) => {
//     if (confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
//       await deleteReview(reviewId);
//       toast({ title: 'Review Deleted' });
      
//       // Refresh lists
//       loadAll();
//       loadPending();
//       loadFlagged();
//     }
//   };

//   const getStatusBadge = (status: string) => {
//     const variants: Record<string, any> = {
//       pending: { label: 'Pending', variant: 'warning' },
//       approved: { label: 'Approved', variant: 'success' },
//       rejected: { label: 'Rejected', variant: 'destructive' },
//       flagged: { label: 'Flagged', variant: 'secondary' },
//     };
//     return variants[status] || { label: status, variant: 'default' };
//   };

//   const columns = [
//     {
//       key: 'review',
//       header: 'Review',
//       cell: (review: ProductReview) => (
//         <div className="flex gap-3">
//           <Avatar className="h-8 w-8">
//             <AvatarFallback className="text-xs">
//               {review.user?.firstName?.charAt(0) || 'U'}
//             </AvatarFallback>
//           </Avatar>
//           <div>
//             <div className="font-medium">
//               {review.user?.firstName} {review.user?.lastName}
//             </div>
//             <div className="text-sm text-muted-foreground">
//               Product: {review.product?.name || 'N/A'}
//             </div>
//           </div>
//         </div>
//       ),
//     },
//     {
//       key: 'rating',
//       header: 'Rating',
//       cell: (review: ProductReview) => (
//         <div className="flex items-center gap-1">
//           <span className="font-medium">{review.rating}</span>
//           <span className="text-yellow-400">★</span>
//         </div>
//       ),
//     },
//     {
//       key: 'content',
//       header: 'Content',
//       cell: (review: ProductReview) => (
//         <div className="max-w-xs">
//           {review.title && (
//             <p className="font-medium text-sm">{review.title}</p>
//           )}
//           {review.comment && (
//             <p className="text-sm text-muted-foreground truncate">
//               {review.comment}
//             </p>
//           )}
//         </div>
//       ),
//     },
//     {
//       key: 'status',
//       header: 'Status',
//       cell: (review: ProductReview) => {
//         const { label, variant } = getStatusBadge(review.moderationStatus);
//         return (
//           <div className="space-y-1">
//             <Badge variant={variant}>{label}</Badge>
//             {review.moderationReason && (
//               <p className="text-xs text-muted-foreground truncate max-w-[150px]">
//                 {review.moderationReason}
//               </p>
//             )}
//           </div>
//         );
//       },
//     },
//     {
//       key: 'reports',
//       header: 'Reports',
//       cell: (review: ProductReview) => (
//         <Badge variant={review.reportCount > 0 ? 'destructive' : 'outline'}>
//           {review.reportCount || 0}
//         </Badge>
//       ),
//     },
//     {
//       key: 'date',
//       header: 'Date',
//       cell: (review: ProductReview) => (
//         <div className="text-sm">
//           <div>{new Date(review.createdAt).toLocaleDateString()}</div>
//           <div className="text-xs text-muted-foreground">
//             {new Date(review.createdAt).toLocaleTimeString()}
//           </div>
//         </div>
//       ),
//     },
//     {
//       key: 'actions',
//       header: '',
//       className: 'w-12',
//       cell: (review: ProductReview) => (
//         <DropdownMenu>
//           <DropdownMenuTrigger asChild>
//             <Button variant="ghost" size="icon">
//               <MoreHorizontal className="h-4 w-4" />
//             </Button>
//           </DropdownMenuTrigger>
//           <DropdownMenuContent align="end">
//             <DropdownMenuItem onClick={() => {
//               setSelectedReview(review);
//               setIsViewDialogOpen(true);
//             }}>
//               <Eye className="mr-2 h-4 w-4" />
//               View Details
//             </DropdownMenuItem>
//             <DropdownMenuItem onClick={() => {
//               setSelectedReview(review);
//               setModerateStatus(review.moderationStatus as any);
//               setModerateReason(review.moderationReason || '');
//               setIsModerateDialogOpen(true);
//             }}>
//               <Flag className="mr-2 h-4 w-4" />
//               Moderate
//             </DropdownMenuItem>
//             <DropdownMenuItem
//               onClick={() => handleDelete(review.reviewId)}
//               className="text-destructive"
//             >
//               <XCircle className="mr-2 h-4 w-4" />
//               Delete
//             </DropdownMenuItem>
//           </DropdownMenuContent>
//         </DropdownMenu>
//       ),
//     },
//   ];

//   return (
//     <div>
//       <PageHeader
//         title="Review Management"
//         description="Moderate and manage product reviews"
//       />

//       <Card>
//         <CardContent className="p-4">
//           <Tabs defaultValue="all" className="mb-4" onValueChange={setActiveTab}>
//             <TabsList>
//               <TabsTrigger value="all">All Reviews</TabsTrigger>
//               <TabsTrigger value="pending">
//                 Pending
//                 <Badge variant="secondary" className="ml-2">
//                   {pendingReviews.length}
//                 </Badge>
//               </TabsTrigger>
//               <TabsTrigger value="flagged">
//                 Flagged
//                 <Badge variant="secondary" className="ml-2">
//                   {flaggedReviews.length}
//                 </Badge>
//               </TabsTrigger>
//             </TabsList>

//             <div className="mb-4 mt-4 flex items-center gap-4">
//               <div className="relative flex-1">
//                 <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
//                 <Input
//                   placeholder="Search reviews by user or content..."
//                   value={search}
//                   onChange={(e) => setSearch(e.target.value)}
//                   className="pl-8"
//                 />
//               </div>
//             </div>

//             <TabsContent value="all">
//               <DataTable
//                 columns={columns}
//                 data={filteredReviews}
//                 loading={loading.all}
//                 keyExtractor={(r) => r.reviewId}
//                 emptyMessage="No reviews found"
//               />
//             </TabsContent>

//             <TabsContent value="pending">
//               <DataTable
//                 columns={columns}
//                 data={pendingReviews.filter(r => 
//                   r.comment?.toLowerCase().includes(search.toLowerCase()) ||
//                   r.title?.toLowerCase().includes(search.toLowerCase()) ||
//                   r.user?.firstName?.toLowerCase().includes(search.toLowerCase())
//                 )}
//                 loading={loading.pending}
//                 keyExtractor={(r) => r.reviewId}
//                 emptyMessage="No pending reviews"
//               />
//             </TabsContent>

//             <TabsContent value="flagged">
//               <DataTable
//                 columns={columns}
//                 data={flaggedReviews.filter(r => 
//                   r.comment?.toLowerCase().includes(search.toLowerCase()) ||
//                   r.title?.toLowerCase().includes(search.toLowerCase()) ||
//                   r.user?.firstName?.toLowerCase().includes(search.toLowerCase())
//                 )}
//                 loading={loading.flagged}
//                 keyExtractor={(r) => r.reviewId}
//                 emptyMessage="No flagged reviews"
//               />
//             </TabsContent>
//           </Tabs>
//         </CardContent>
//       </Card>

//       {/* View Review Dialog */}
//       <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
//         <DialogContent className="max-w-2xl">
//           <DialogHeader>
//             <DialogTitle>Review Details</DialogTitle>
//           </DialogHeader>
//           {selectedReview && (
//             <div className="space-y-4">
//               <div className="flex items-center gap-4">
//                 <Avatar className="h-12 w-12">
//                   <AvatarFallback>
//                     {selectedReview.user?.firstName?.charAt(0) || 'U'}
//                   </AvatarFallback>
//                 </Avatar>
//                 <div>
//                   <h3 className="font-semibold">
//                     {selectedReview.user?.firstName} {selectedReview.user?.lastName}
//                   </h3>
//                   <p className="text-sm text-muted-foreground">
//                     {selectedReview.user?.email}
//                   </p>
//                 </div>
//               </div>

//               <div className="grid grid-cols-2 gap-4">
//                 <div>
//                   <Label>Product</Label>
//                   <p className="font-medium">{selectedReview.product?.name || 'N/A'}</p>
//                 </div>
//                 <div>
//                   <Label>Rating</Label>
//                   <div className="flex items-center gap-1">
//                     <span className="font-medium">{selectedReview.rating}</span>
//                     <span className="text-yellow-400">★</span>
//                   </div>
//                 </div>
//                 <div>
//                   <Label>Status</Label>
//                   <div>
//                     <Badge variant={getStatusBadge(selectedReview.moderationStatus).variant}>
//                       {selectedReview.moderationStatus}
//                     </Badge>
//                   </div>
//                 </div>
//                 <div>
//                   <Label>Reports</Label>
//                   <p>{selectedReview.reportCount}</p>
//                 </div>
//                 <div>
//                   <Label>Created</Label>
//                   <p>{new Date(selectedReview.createdAt).toLocaleString()}</p>
//                 </div>
//                 <div>
//                   <Label>Last Edited</Label>
//                   <p>{new Date(selectedReview.editedAt).toLocaleString()}</p>
//                 </div>
//               </div>

//               {selectedReview.title && (
//                 <div>
//                   <Label>Title</Label>
//                   <p className="font-medium">{selectedReview.title}</p>
//                 </div>
//               )}

//               {selectedReview.comment && (
//                 <div>
//                   <Label>Comment</Label>
//                   <p className="whitespace-pre-line border rounded-lg p-3 bg-muted/10">
//                     {selectedReview.comment}
//                   </p>
//                 </div>
//               )}

//               {selectedReview.moderationReason && (
//                 <div>
//                   <Label>Moderation Reason</Label>
//                   <p className="text-destructive">{selectedReview.moderationReason}</p>
//                 </div>
//               )}
//             </div>
//           )}
//           <DialogFooter>
//             <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
//               Close
//             </Button>
//             <Button onClick={() => {
//               setIsViewDialogOpen(false);
//               setIsModerateDialogOpen(true);
//             }}>
//               Moderate
//             </Button>
//           </DialogFooter>
//         </DialogContent>
//       </Dialog>

//       {/* Moderate Dialog */}
//       <Dialog open={isModerateDialogOpen} onOpenChange={setIsModerateDialogOpen}>
//         <DialogContent>
//           <DialogHeader>
//             <DialogTitle>Moderate Review</DialogTitle>
//           </DialogHeader>
//           <div className="space-y-4 py-4">
//             <div className="space-y-2">
//               <Label>Moderation Status</Label>
//               <Select value={moderateStatus} onValueChange={(v: any) => setModerateStatus(v)}>
//                 <SelectTrigger>
//                   <SelectValue />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="approved">Approve</SelectItem>
//                   <SelectItem value="rejected">Reject</SelectItem>
//                   <SelectItem value="flagged">Flag for Review</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>

//             <div className="space-y-2">
//               <Label htmlFor="moderate-reason">
//                 {moderateStatus === 'rejected' ? 'Rejection Reason' : 'Notes (Optional)'}
//               </Label>
//               <Textarea
//                 id="moderate-reason"
//                 value={moderateReason}
//                 onChange={(e) => setModerateReason(e.target.value)}
//                 placeholder={
//                   moderateStatus === 'rejected'
//                     ? 'Explain why this review was rejected...'
//                     : 'Add any notes about this moderation...'
//                 }
//                 rows={3}
//               />
//             </div>
//           </div>
//           <DialogFooter>
//             <Button variant="outline" onClick={() => setIsModerateDialogOpen(false)}>
//               Cancel
//             </Button>
//             <Button onClick={handleModerate}>
//               Submit Moderation
//             </Button>
//           </DialogFooter>
//         </DialogContent>
//       </Dialog>
//     </div>
//   );
// }