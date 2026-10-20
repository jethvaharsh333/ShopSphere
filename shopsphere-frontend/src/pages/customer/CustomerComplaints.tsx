import { useEffect, useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/features/auth/auth.hooks';
import { Link } from 'react-router-dom';
import api from '@/lib/axios';
import type { Complaint, ComplaintCategory } from '@/features/admin/types';

const CustomerComplaints = () => {
  const { user, isAuthenticated } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ subject: '', description: '', category: 'other' as ComplaintCategory });
  const [submitting, setSubmitting] = useState(false);

  const loadComplaints = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await api.get<Complaint[]>(`/complaints?userId=${user.userId}&_sort=createdAt&_order=desc`);
      setComplaints(data);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadComplaints(); }, [user]);

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      await api.post('/complaints', {
        complaintId: `c-${Date.now()}`, userId: user.userId, ...form,
        status: 'open', priority: 'medium', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      });
      setShowForm(false);
      setForm({ subject: '', description: '', category: 'other' });
      loadComplaints();
    } finally { setSubmitting(false); }
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sign in to view complaints</h1>
        <Button asChild><Link to="/login">Sign In</Link></Button>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    open: 'bg-yellow-100 text-yellow-800', in_progress: 'bg-blue-100 text-blue-800',
    resolved: 'bg-green-100 text-green-800', closed: 'bg-muted text-muted-foreground',
  };

  return (
    <div className="container py-8 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">My Complaints</h1>
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1 h-4 w-4" /> New</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Submit a Complaint</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as ComplaintCategory })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="product">Product</SelectItem><SelectItem value="delivery">Delivery</SelectItem>
                    <SelectItem value="payment">Payment</SelectItem><SelectItem value="refund">Refund</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} /></div>
              <Button onClick={handleSubmit} disabled={submitting || !form.subject || !form.description} className="w-full">
                {submitting ? 'Submitting...' : 'Submit'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {complaints.length === 0 ? (
        <p className="text-center text-muted-foreground py-16">No complaints submitted.</p>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c.complaintId} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-sm">{c.subject}</span>
                <Badge variant="secondary" className={statusColors[c.status] || ''}>{c.status.replace('_', ' ')}</Badge>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">{c.description}</p>
              <p className="text-xs text-muted-foreground mt-2">{new Date(c.createdAt).toLocaleDateString()} · {c.category}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerComplaints;
