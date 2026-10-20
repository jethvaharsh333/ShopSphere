// import { Star, Flag, MoreHorizontal } from 'lucide-react';
// import { Avatar, AvatarFallback } from '@/components/ui/avatar';
// import { Button } from '@/components/ui/button';
// import { Badge } from '@/components/ui/badge';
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
// import { Textarea } from '@/components/ui/textarea';
// import { useState } from 'react';
// import { useAuth } from '@/features/auth/auth.hooks';
// import type { ProductReview } from '@/features/admin/types';
// import { useToast } from '@/hooks/use-toast';
// import { reviewApi } from '@/features/customer/review/services/review.api';
// import { Label } from '@/components/ui/label';

// interface ProductReviewItemProps {
//   review: ProductReview;
//   canModify?: boolean;
//   onEdit?: () => void;
//   onDelete?: () => void;
// }

// export const ProductReviewItem = ({ 
//   review, 
//   canModify, 
//   onEdit, 
//   onDelete 
// }: ProductReviewItemProps) => {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const [showReportDialog, setShowReportDialog] = useState(false);
//   const [reportReason, setReportReason] = useState('');
//   const [isReporting, setIsReporting] = useState(false);

//   const handleReport = async () => {
//     if (!reportReason.trim()) return;
    
//     setIsReporting(true);
//     try {
//       await reviewApi.report(review.reviewId, reportReason);
//       toast({
//         title: 'Review Reported',
//         description: 'Thank you for helping keep our community safe',
//       });
//       setShowReportDialog(false);
//       setReportReason('');
//     } catch (error) {
//       toast({
//         title: 'Report Failed',
//         description: 'Please try again later',
//         variant: 'destructive',
//       });
//     } finally {
//       setIsReporting(false);
//     }
//   };

//   const getInitials = () => {
//     const firstName = review.user?.firstName || 'C';
//     const lastName = review.user?.lastName || '';
//     return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
//   };

//   const formatDate = (dateString: string) => {
//     return new Date(dateString).toLocaleDateString('en-US', {
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric',
//     });
//   };

//   return (
//     <>
//       <div className="border rounded-lg p-4 hover:shadow-sm transition-shadow">
//         <div className="flex items-start justify-between">
//           <div className="flex gap-3">
//             <Avatar className="h-10 w-10">
//               <AvatarFallback className="bg-primary/10 text-primary">
//                 {getInitials()}
//               </AvatarFallback>
//             </Avatar>
            
//             <div>
//               <div className="flex items-center gap-2 flex-wrap">
//                 <span className="font-medium">
//                   {review.user?.firstName || 'Customer'} {review.user?.lastName || ''}
//                 </span>
                
//                 {/* Moderation Status Badge (only for user's own reviews) */}
//                 {canModify && review.moderationStatus !== 'approved' && (
//                   <Badge variant={
//                     review.moderationStatus === 'pending' ? 'secondary' :
//                     review.moderationStatus === 'rejected' ? 'destructive' :
//                     'outline'
//                   }>
//                     {review.moderationStatus}
//                     {review.moderationReason && ' - ' + review.moderationReason}
//                   </Badge>
//                 )}
                
//                 <span className="text-xs text-muted-foreground">
//                   {formatDate(review.createdAt)}
//                 </span>
//               </div>

//               {/* Rating Stars */}
//               <div className="flex items-center gap-1 mt-1">
//                 {Array.from({ length: 5 }).map((_, i) => (
//                   <Star
//                     key={i}
//                     className={`h-3.5 w-3.5 ${
//                       i < review.rating
//                         ? 'fill-yellow-400 text-yellow-400'
//                         : 'text-muted-foreground'
//                     }`}
//                   />
//                 ))}
//                 <span className="text-xs text-muted-foreground ml-1">
//                   {review.rating}/5
//                 </span>
//               </div>
//             </div>
//           </div>

//           {/* Actions Menu */}
//           <DropdownMenu>
//             <DropdownMenuTrigger asChild>
//               <Button variant="ghost" size="icon" className="h-8 w-8">
//                 <MoreHorizontal className="h-4 w-4" />
//               </Button>
//             </DropdownMenuTrigger>
//             <DropdownMenuContent align="end">
//               {canModify && (
//                 <>
//                   <DropdownMenuItem onClick={onEdit}>
//                     Edit Review
//                   </DropdownMenuItem>
//                   <DropdownMenuItem 
//                     onClick={onDelete}
//                     className="text-destructive"
//                   >
//                     Delete Review
//                   </DropdownMenuItem>
//                 </>
//               )}
//               {/* {user?.userId !== review.user?.userId && (
//                 <DropdownMenuItem onClick={() => setShowReportDialog(true)}>
//                   <Flag className="mr-2 h-4 w-4" />
//                   Report Review
//                 </DropdownMenuItem>
//               )} */}
//             </DropdownMenuContent>
//           </DropdownMenu>
//         </div>

//         {/* Review Content */}
//         <div className="mt-3">
//           {review.title && (
//             <h4 className="font-medium text-base">{review.title}</h4>
//           )}
//           {review.comment && (
//             <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">
//               {review.comment}
//             </p>
//           )}
//         </div>

//         {/* Verified Purchase Badge */}
//         {/* Add this if you have is_verified_purchase field */}
//         {/* {review.isVerifiedPurchase && (
//           <Badge variant="outline" className="mt-2 text-xs">
//             Verified Purchase
//           </Badge>
//         )} */}
//       </div>

//       {/* Report Dialog */}
//       <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
//         <DialogContent>
//           <DialogHeader>
//             <DialogTitle>Report Review</DialogTitle>
//           </DialogHeader>
//           <div className="py-4">
//             <Label htmlFor="report-reason">Reason for reporting</Label>
//             <Textarea
//               id="report-reason"
//               value={reportReason}
//               onChange={(e) => setReportReason(e.target.value)}
//               placeholder="Please explain why this review violates our guidelines..."
//               rows={4}
//               className="mt-2"
//             />
//           </div>
//           <DialogFooter>
//             <Button variant="outline" onClick={() => setShowReportDialog(false)}>
//               Cancel
//             </Button>
//             <Button 
//               onClick={handleReport} 
//               disabled={!reportReason.trim() || isReporting}
//             >
//               {isReporting ? 'Submitting...' : 'Submit Report'}
//             </Button>
//           </DialogFooter>
//         </DialogContent>
//       </Dialog>
//     </>
//   );
// };