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
 import { Switch } from '@/components/ui/switch';
 import { useBanners } from '@/features/admin/banner/banner.hooks';
 import { useToast } from '@/hooks/use-toast';
 import type { Banner } from '@/features/admin/types';
 
 export default function Banners() {
   const { toast } = useToast();
   const { banners, loadingList, loadBanners, addBanner, editBanner, removeBanner } = useBanners();
   const [isDialogOpen, setIsDialogOpen] = useState(false);
   const [editing, setEditing] = useState<Banner | null>(null);
   const [formData, setFormData] = useState({ title: '', imageUrl: '', linkUrl: '', isActive: true });
 
   useEffect(() => { loadBanners(); }, []);
 
   const handleSubmit = async () => {
     if (editing) { await editBanner(editing.bannerId, formData); toast({ title: 'Banner updated' }); }
     else { await addBanner(formData); toast({ title: 'Banner created' }); }
     setIsDialogOpen(false);
   };
 
   const columns = [
     { key: 'title', header: 'Title', cell: (b: Banner) => b.title || 'Untitled' },
     { key: 'imageUrl', header: 'Image URL', cell: (b: Banner) => <span className="text-sm text-muted-foreground truncate max-w-xs block">{b.imageUrl}</span> },
     { key: 'status', header: 'Status', cell: (b: Banner) => <StatusBadge status={b.isActive ? 'active' : 'inactive'} /> },
     { key: 'actions', header: '', className: 'w-24', cell: (b: Banner) => (
       <div className="flex gap-1">
         <Button variant="ghost" size="icon" onClick={() => { setEditing(b); setFormData({ title: b.title || '', imageUrl: b.imageUrl, linkUrl: b.linkUrl || '', isActive: b.isActive }); setIsDialogOpen(true); }}><Pencil className="h-4 w-4" /></Button>
         <Button variant="ghost" size="icon" onClick={() => { if(confirm('Delete?')) removeBanner(b.bannerId); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
       </div>
     )},
   ];
 
   return (
     <div>
       <PageHeader title="Banners" action={<Button onClick={() => { setEditing(null); setFormData({ title: '', imageUrl: '', linkUrl: '', isActive: true }); setIsDialogOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add Banner</Button>} />
       <Card><CardContent className="p-4"><DataTable columns={columns} data={banners} loading={loadingList} keyExtractor={(b) => b.bannerId} /></CardContent></Card>
       <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
         <DialogContent><DialogHeader><DialogTitle>{editing ? 'Edit' : 'Add'} Banner</DialogTitle></DialogHeader>
           <div className="grid gap-4 py-4">
             <div className="grid gap-2"><Label>Title</Label><Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} /></div>
             <div className="grid gap-2"><Label>Image URL</Label><Input value={formData.imageUrl} onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })} /></div>
             <div className="grid gap-2"><Label>Link URL</Label><Input value={formData.linkUrl} onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })} /></div>
             <div className="flex items-center justify-between"><Label>Active</Label><Switch checked={formData.isActive} onCheckedChange={(c) => setFormData({ ...formData, isActive: c })} /></div>
           </div>
           <DialogFooter><Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</Button></DialogFooter>
         </DialogContent>
       </Dialog>
     </div>
   );
 }