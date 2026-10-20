// import { useState } from 'react';
// import { Star } from 'lucide-react';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Textarea } from '@/components/ui/textarea';
// import { Label } from '@/components/ui/label';
// import { useTranslation } from 'react-i18next';
// import { useReviews } from '@/features/customer/review/review.hooks';

// interface ProductReviewFormProps {
//   productId: string;
//   onSuccess?: () => void;
// }

// export const ProductReviewForm = ({ productId, onSuccess }: ProductReviewFormProps) => {
//   const { t } = useTranslation();
//   const { addReview, creating } = useReviews();
//   const [rating, setRating] = useState(5);
//   const [title, setTitle] = useState('');
//   const [comment, setComment] = useState('');
//   const [hoverRating, setHoverRating] = useState(0);

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     await addReview({
//       productId,
//       rating,
//       title: title.trim() || undefined,
//       comment: comment.trim() || undefined,
//     });
//     setRating(5);
//     setTitle('');
//     setComment('');
//     onSuccess?.();
//   };

//   return (
//     <form onSubmit={handleSubmit} className="border rounded-lg p-4 space-y-4">
//       <h3 className="font-semibold">{t('product.write_review')}</h3>
      
//       {/* Rating Stars */}
//       <div className="space-y-2">
//         <Label>{t('product.rating')}</Label>
//         <div className="flex gap-1">
//           {[1, 2, 3, 4, 5].map((star) => (
//             <button
//               key={star}
//               type="button"
//               onClick={() => setRating(star)}
//               onMouseEnter={() => setHoverRating(star)}
//               onMouseLeave={() => setHoverRating(0)}
//               className="focus:outline-none"
//             >
//               <Star
//                 className={`h-6 w-6 transition-colors ${
//                   star <= (hoverRating || rating)
//                     ? 'fill-yellow-400 text-yellow-400'
//                     : 'text-muted-foreground'
//                 }`}
//               />
//             </button>
//           ))}
//           <span className="ml-2 text-sm text-muted-foreground">
//             {rating} {t('common.stars')}
//           </span>
//         </div>
//       </div>

//       {/* Review Title */}
//       <div className="space-y-2">
//         <Label htmlFor="review-title">{t('product.review_title')}</Label>
//         <Input
//           id="review-title"
//           value={title}
//           onChange={(e) => setTitle(e.target.value)}
//           placeholder={t('product.review_summary_placeholder')}
//           maxLength={200}
//         />
//       </div>

//       {/* Review Comment */}
//       <div className="space-y-2">
//         <Label htmlFor="review-comment">{t('product.review_comment')}</Label>
//         <Textarea
//           id="review-comment"
//           value={comment}
//           onChange={(e) => setComment(e.target.value)}
//           placeholder={t('product.review_experience_placeholder')}
//           rows={4}
//           maxLength={2000}
//         />
//       </div>

//       {/* Submit Button */}
//       <Button 
//         type="submit" 
//         disabled={creating || (!title.trim() && !comment.trim())}
//         className="w-full sm:w-auto"
//       >
//         {creating ? t('product.submitting_review') : t('product.submit_review')}
//       </Button>

//       <p className="text-xs text-muted-foreground">
//         {t('product.review_moderation_note', 'Reviews are moderated before being published')}
//       </p>
//     </form>
//   );
// };