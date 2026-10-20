// import { useState } from 'react';
// import { useTranslation } from 'react-i18next';
// import { Star, ChevronDown } from 'lucide-react';
// import { Button } from '@/components/ui/button';
// import { Separator } from '@/components/ui/separator';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import { ProductReviewItem } from './ProductReviewItem';
// import { ProductReviewForm } from './ProductReviewForm';
// import { useAuth } from '@/features/auth/auth.hooks';
// import { useReviews } from '@/features/customer/review/review.hooks';
// import { Skeleton } from '@/components/ui/skeleton';

// interface ProductReviewsListProps {
//   productId: string;
// }

// export const ProductReviewsList = ({ productId }: ProductReviewsListProps) => {
//   const { t } = useTranslation();
//   const { user, isAuthenticated } = useAuth();
//   const { 
//     reviews, 
//     loading, 
//     averageRating, 
//     totalReviews,
//     removeReview 
//   } = useReviews();
  
//   const [showReviewForm, setShowReviewForm] = useState(false);
//   const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');
//   const [ratingFilter, setRatingFilter] = useState<number | null>(null);

//   const hasUserReviewed = reviews.some(r => r.user?.userId === user?.userId);
//   const userReview = reviews.find(r => r.user?.userId === user?.userId);

//   // Filter and sort reviews
//   const filteredReviews = reviews
//     .filter(r => !ratingFilter || r.rating === ratingFilter)
//     .sort((a, b) => {
//       if (sortBy === 'newest') {
//         return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
//       } else if (sortBy === 'highest') {
//         return b.rating - a.rating;
//       } else {
//         return a.rating - b.rating;
//       }
//     });

//   const ratingDistribution = [5, 4, 3, 2, 1].map(stars => ({
//     stars,
//     count: reviews.filter(r => r.rating === stars).length,
//     percentage: totalReviews ? (reviews.filter(r => r.rating === stars).length / totalReviews) * 100 : 0
//   }));

//   const handleDeleteReview = async (reviewId: string) => {
//     if (confirm(t('product.delete_review_confirm'))) {
//       await removeReview(reviewId);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="space-y-4">
//         <Skeleton className="h-8 w-48" />
//         <div className="space-y-4">
//           {[1, 2, 3].map(i => (
//             <Skeleton key={i} className="h-32 w-full" />
//           ))}
//         </div>
//       </div>
//     );
//   }

//   return (
//     <section className="mt-12">
//       <div className="flex items-center justify-between mb-6">
//         <h2 className="text-2xl font-bold">{t('product.reviews')}</h2>
//         {isAuthenticated && !hasUserReviewed && (
//           <Button onClick={() => setShowReviewForm(!showReviewForm)}>
//             {showReviewForm ? t('common.cancel') : t('product.write_review')}
//           </Button>
//         )}
//       </div>

//       {/* Review Summary */}
//       <div className="grid md:grid-cols-3 gap-8 mb-8">
//         {/* Average Rating */}
//         <div className="text-center md:text-left">
//           <div className="text-5xl font-bold">{averageRating}</div>
//           <div className="flex justify-center md:justify-start gap-0.5 mt-2">
//             {Array.from({ length: 5 }).map((_, i) => (
//               <Star
//                 key={i}
//                 className={`h-5 w-5 ${
//                   i < Math.round(averageRating)
//                     ? 'fill-yellow-400 text-yellow-400'
//                     : 'text-muted-foreground'
//                 }`}
//               />
//             ))}
//           </div>
//           <p className="text-sm text-muted-foreground mt-1">
//             Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
//           </p>
//         </div>

//         {/* Rating Distribution */}
//         <div className="md:col-span-2 space-y-2">
//           {ratingDistribution.map(({ stars, count, percentage }) => (
//             <div key={stars} className="flex items-center gap-2">
//               <button
//                 onClick={() => setRatingFilter(ratingFilter === stars ? null : stars)}
//                 className={`text-sm w-12 hover:underline ${
//                   ratingFilter === stars ? 'font-bold text-primary' : ''
//                 }`}
//               >
//                 {stars} stars
//               </button>
//               <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
//                 <div 
//                   className="h-full bg-yellow-400"
//                   style={{ width: `${percentage}%` }}
//                 />
//               </div>
//               <span className="text-sm text-muted-foreground w-12">
//                 {count}
//               </span>
//             </div>
//           ))}
//         </div>
//       </div>

//       {/* Review Form */}
//       {showReviewForm && (
//         <div className="mb-8">
//           <ProductReviewForm 
//             productId={productId} 
//             onSuccess={() => setShowReviewForm(false)}
//           />
//         </div>
//       )}

//       {/* Filters */}
//       {totalReviews > 0 && (
//         <div className="flex items-center justify-between mb-4">
//           <div className="flex gap-2">
//             {ratingFilter && (
//               <Button
//                 variant="outline"
//                 size="sm"
//                 onClick={() => setRatingFilter(null)}
//               >
//                 Clear Filter
//               </Button>
//             )}
//           </div>
//           <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
//             <SelectTrigger className="w-[180px]">
//               <SelectValue placeholder="Sort by" />
//             </SelectTrigger>
//             <SelectContent>
//               <SelectItem value="newest">Newest First</SelectItem>
//               <SelectItem value="highest">Highest Rating</SelectItem>
//               <SelectItem value="lowest">Lowest Rating</SelectItem>
//             </SelectContent>
//           </Select>
//         </div>
//       )}

//       {/* Reviews List */}
//       {filteredReviews.length > 0 ? (
//         <div className="space-y-4">
//           {filteredReviews.map((review) => (
//             <ProductReviewItem
//               key={review.reviewId}
//               review={review}
//               canModify={review.user?.userId === user?.userId}
//               onEdit={() => {
//                 // Implement edit functionality if needed
//               }}
//               onDelete={() => handleDeleteReview(review.reviewId)}
//             />
//           ))}
//         </div>
//       ) : (
//         <div className="text-center py-12 border rounded-lg bg-muted/10">
//           <p className="text-muted-foreground">
//             {ratingFilter 
//               ? `No ${ratingFilter}-star reviews yet` 
//               : t('product.no_reviews_yet')}
//           </p>
//           {isAuthenticated && !hasUserReviewed && (
//             <Button 
//               variant="link" 
//               onClick={() => setShowReviewForm(true)}
//               className="mt-2"
//             >
//               Be the first to review
//             </Button>
//           )}
//         </div>
//       )}
//     </section>
//   );
// };