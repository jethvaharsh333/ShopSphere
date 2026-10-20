import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCoupons } from '@/features/admin/coupon/coupon.hooks';
import { useToast } from '@/hooks/use-toast';
import type { Coupon, DiscountType } from '@/features/admin/types';

export default function Coupons() {
  const { toast } = useToast();
  const { coupons, loadingList, loadCoupons, addCoupon, editCoupon, removeCoupon } = useCoupons();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [formData, setFormData] = useState({ code: '', discountType: 'percentage' as DiscountType, discountValue: '', minOrderAmount: '0' });

  useEffect(() => { loadCoupons(); }, []);

  const handleSubmit = async () => {
    const payload = { ...formData, discountValue: parseFloat(formData.discountValue), minOrderAmount: parseFloat(formData.minOrderAmount) };
    if (editing) { await editCoupon(editing.couponId, payload); toast({ title: 'Coupon updated' }); }
    else { await addCoupon(payload); toast({ title: 'Coupon created' }); }
    setIsDialogOpen(false);
  };

  const columns = [
    { key: 'code', header: 'Code', cell: (c: Coupon) => <span className="font-mono font-medium">{c.code}</span> },
    { key: 'discount', header: 'Discount', cell: (c: Coupon) => c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}` },
    { key: 'minOrder', header: 'Min Order', cell: (c: Coupon) => `₹${c.minOrderAmount}` },
    { key: 'usage', header: 'Usage', cell: (c: Coupon) => `${c.usedCount}${c.usageLimit ? `/${c.usageLimit}` : ''}` },
    { key: 'status', header: 'Status', cell: (c: Coupon) => <StatusBadge status={c.isActive ? 'active' : 'inactive'} /> },
    {
      key: 'actions', header: '', className: 'w-24', cell: (c: Coupon) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => { setEditing(c); setFormData({ code: c.code, discountType: c.discountType, discountValue: c.discountValue.toString(), minOrderAmount: c.minOrderAmount.toString() }); setIsDialogOpen(true); }}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => { if (confirm('Delete?')) removeCoupon(c.couponId); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      )
    },
  ];

  return (
    <div>
      <PageHeader title="Coupons" action={<Button onClick={() => { setEditing(null); setFormData({ code: '', discountType: 'percentage', discountValue: '', minOrderAmount: '0' }); setIsDialogOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add Coupon</Button>} />
      <Card><CardContent className="p-4"><DataTable columns={columns} data={coupons} loading={loadingList} keyExtractor={(c) => c.couponId} /></CardContent></Card>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent><DialogHeader><DialogTitle>{editing ? 'Edit' : 'Add'} Coupon</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2"><Label>Code</Label><Input value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Type</Label><Select value={formData.discountType} onValueChange={(v) => setFormData({ ...formData, discountType: v as DiscountType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="percentage">Percentage</SelectItem><SelectItem value="fixed">Fixed</SelectItem></SelectContent></Select></div>
              <div className="grid gap-2"><Label>Value</Label><Input type="number" value={formData.discountValue} onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })} /></div>
            </div>
            <div className="grid gap-2"><Label>Min Order Amount</Label><Input type="number" value={formData.minOrderAmount} onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}