import { useEffect, useState } from 'react';
import { Search, Eye, CheckCircle, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { AdminProductReview } from '@/features/admin/types';
import { useReviews } from '@/features/customer/review/review.hooks';

const MODERATION_STATUSES = ['pending', 'approved', 'rejected'] as const;

export default function ReviewModeration() {
  const { toast } = useToast();
  const {
    reviews,
    loading,
    loadAllReviews,
    editReview,
    removeReview
  } = useReviews();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedReview, setSelectedReview] = useState<AdminProductReview | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    loadAllReviews();
  }, []);

  const filteredReviews = (reviews as AdminProductReview[]).filter((r) => {
    const matchesSearch =
      r.title?.toLowerCase().includes(search.toLowerCase()) ||
      r.userName?.toLowerCase().includes(search.toLowerCase()) ||
      r.comment?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.moderationStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleViewReview = (review: AdminProductReview) => {
    setSelectedReview(review);
    setIsDetailOpen(true);
  };

  const handleStatusChange = async (reviewId: string, newStatus: string) => {
    await editReview(reviewId, { moderationStatus: newStatus as any });
    toast({ title: `Review ${newStatus}` });
  };

  const columns = [
    {
      key: 'userName',
      header: 'Customer',
      cell: (review: AdminProductReview) => (
        <div className="flex flex-col">
          <span className="font-medium">{review.userName}</span>
<span className="text-xs text-muted-foreground uppercase">
  {review.userId ? review.userId.split('-')[0] : 'NO-ID'}
</span>        </div>
      ),
    },
    {
        key: 'rating',
        header: 'Rating',
        cell: (review: AdminProductReview) => (
          <div className="flex items-center gap-1 text-yellow-500">
            {review.rating} ★
          </div>
        ),
    },
    {
      key: 'content',
      header: 'Review Snippet',
      className: 'max-w-[200px]',
      cell: (review: AdminProductReview) => (
        <div className="truncate">
          <span className="font-semibold block text-xs">{review.title}</span>
          <span className="text-muted-foreground text-xs">{review.comment}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (review: AdminProductReview) => <StatusBadge status={review.moderationStatus} />,
    },
    {
      key: 'actions',
      header: 'Moderate',
      className: 'w-40',
      cell: (review: AdminProductReview) => (
        <div className="flex items-center gap-2">
           <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 text-green-600"
            onClick={() => handleStatusChange(review.reviewId, 'approved')}
            disabled={review.moderationStatus === 'approved'}
          >
            <CheckCircle className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 text-destructive"
            onClick={() => handleStatusChange(review.reviewId, 'rejected')}
            disabled={review.moderationStatus === 'rejected'}
          >
            <XCircle className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleViewReview(review)}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Product Reviews" 
        description="Moderate customer feedback and AI-flagged content" 
      />

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reviews or customers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {MODERATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DataTable
            columns={columns}
            data={filteredReviews}
            loading={loading}
            keyExtractor={(r) => r.reviewId}
            emptyMessage="No reviews found"
          />
        </CardContent>
      </Card>

      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Review Detail & AI Insights</DialogTitle>
          </DialogHeader>

          {selectedReview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-lg bg-muted p-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Customer Name</p>
                  <p className="font-medium">{selectedReview.userName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Rating Given</p>
                  <p className="font-medium text-yellow-600">{selectedReview.rating} / 5 Stars</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Review Content</h4>
                <div className="rounded-md border p-3 italic text-sm">
                    {selectedReview.title && <p className="font-bold not-italic mb-1">{selectedReview.title}</p>}
                    "{selectedReview.comment}"
                </div>
              </div>

              {selectedReview.moderationNotes && (
                 <div className="rounded-md bg-amber-50 border border-amber-200 p-3">
                    <h4 className="text-xs font-bold text-amber-800 uppercase mb-1">Moderation System Notes</h4>
                    <p className="text-sm text-amber-900">{selectedReview.moderationNotes}</p>
                 </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setIsDetailOpen(false)}>Close</Button>
                <Button 
                    variant="destructive" 
                    onClick={() => {
                        handleStatusChange(selectedReview.reviewId, 'rejected');
                        setIsDetailOpen(false);
                    }}
                >
                    Reject Review
                </Button>
                <Button 
                    className="bg-green-600 hover:bg-green-700" 
                    onClick={() => {
                        handleStatusChange(selectedReview.reviewId, 'approved');
                        setIsDetailOpen(false);
                    }}
                >
                    Approve Review
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
