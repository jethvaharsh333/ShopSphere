import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { ProductReview } from "@/features/admin/types";

interface ProductReviewsProps {
  productId: string;
  reviews: ProductReview[];
  averageRating: number;
  totalReviews: number;
  isAuthenticated: boolean;
  user: any;
  creating: boolean;
  onSubmitReview: (data: {
    rating: number;
    title: string;
    comment: string;
  }) => void;
}

export const ProductReviews = ({
  productId,
  reviews,
  averageRating,
  totalReviews,
  isAuthenticated,
  user,
  creating,
  onSubmitReview,
}: ProductReviewsProps) => {
  const { t } = useTranslation();
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitReview({
      rating: reviewRating,
      title: reviewTitle,
      comment: reviewComment,
    });
    setReviewTitle("");
    setReviewComment("");
    setReviewRating(5);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <section className="mt-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">{t("product.reviews")}</h2>
        {totalReviews > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold">{averageRating}</span>
            <div className="flex text-yellow-400">
              <Star className="h-4 w-4 fill-current" />
            </div>
            <span className="text-sm text-muted-foreground">
              ({totalReviews})
            </span>
          </div>
        )}
      </div>

      {/* Review Form */}
      {isAuthenticated ? (
        <form
          onSubmit={handleSubmit}
          className="border rounded-lg p-4 mb-8 space-y-4 bg-muted/30"
        >
          <h3 className="font-semibold">{t("product.write_review")}</h3>

          <div className="flex items-center gap-4">
            <Label>{t("product.rating")}</Label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                >
                  <Star
                    className={`h-6 w-6 transition-colors ${
                      star <= reviewRating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground/40"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="review-title">{t("product.review_title")}</Label>
              <Input
                id="review-title"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder={t("product.review_summary_placeholder")}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-comment">
              {t("product.review_comment")}
            </Label>
            <Textarea
              id="review-comment"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={t("product.review_experience_placeholder")}
              rows={3}
            />
          </div>

          <Button
            type="submit"
            disabled={creating}
            className="w-full sm:w-auto"
          >
            {creating
              ? t("product.submitting_review")
              : t("product.submit_review")}
          </Button>
        </form>
      ) : (
        <div className="p-4 border rounded-lg mb-8 text-center bg-muted/20">
          <p className="text-sm text-muted-foreground mb-2">
            {t("product.login_to_review", "Login to share your experience")}
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/login">{t("auth.login.title")}</Link>
          </Button>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length > 0 ? (
        <div className="grid gap-4">
          {reviews.map((review) => (
            <div
              key={review.reviewId}
              className="border rounded-lg p-4 bg-card"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {review.userName?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">
                        {review.userName || t("product.anonymous", "Customer")}
                      </p>
                      {/* Show badge for pending reviews (visible to the author) */}
                      {review.moderationStatus === "pending" && (
                        <Badge
                          variant="outline"
                          className="text-[10px] h-4 bg-amber-50 text-amber-600 border-amber-200"
                        >
                          {t("product.under_review", "Under Review")}
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-0.5 mt-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <time className="text-[11px] text-muted-foreground">
                  {formatDate(review.createdAt)}
                </time>
              </div>

              <div className="pl-12">
                {review.title && (
                  <h4 className="font-bold text-sm mb-1">{review.title}</h4>
                )}
                <p className="text-sm text-muted-foreground leading-relaxed italic">
                  "{review.comment}"
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 border rounded-xl border-dashed">
          <p className="text-muted-foreground">{t("product.no_reviews")}</p>
        </div>
      )}
    </section>
  );
};