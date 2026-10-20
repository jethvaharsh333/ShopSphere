 import { useEffect, useState } from 'react';
 import { Plus, Pencil, Trash2 } from 'lucide-react';
 import { PageHeader } from '@/components/admin/PageHeader';
 import { DataTable } from '@/components/admin/DataTable';
 import { Button } from '@/components/ui/button';
 import { Input } from '@/components/ui/input';
 import { Card, CardContent } from '@/components/ui/card';
 import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
 import { Label } from '@/components/ui/label';
 import { Textarea } from '@/components/ui/textarea';
 import { useCategories } from '@/features/admin/category/category.hooks';
 import { useToast } from '@/hooks/use-toast';
 import type { Category } from '@/features/admin/types';
 
 export default function Categories() {
   const { toast } = useToast();
   const { categories, loadingList, loadCategories, addCategory, editCategory, removeCategory } = useCategories();
   const [isDialogOpen, setIsDialogOpen] = useState(false);
   const [editing, setEditing] = useState<Category | null>(null);
   const [formData, setFormData] = useState({ name: '', description: '' });
 
   useEffect(() => { loadCategories(); }, []);
 
   const handleSubmit = async () => {
     if (editing) {
       await editCategory(editing.categoryId, formData);
       toast({ title: 'Category updated' });
     } else {
       await addCategory(formData);
       toast({ title: 'Category created' });
     }
     setIsDialogOpen(false);
   };
 
   const columns = [
     { key: 'name', header: 'Name', cell: (c: Category) => <span className="font-medium">{c.name}</span> },
     { key: 'description', header: 'Description', cell: (c: Category) => c.description || '-' },
     { key: 'actions', header: '', className: 'w-24', cell: (c: Category) => (
       <div className="flex gap-1">
         <Button variant="ghost" size="icon" onClick={() => { setEditing(c); setFormData({ name: c.name, description: c.description || '' }); setIsDialogOpen(true); }}><Pencil className="h-4 w-4" /></Button>
         <Button variant="ghost" size="icon" onClick={() => { if(confirm('Delete?')) removeCategory(c.categoryId); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
       </div>
     )},
   ];
 
   return (
     <div>
       <PageHeader title="Categories" action={<Button onClick={() => { setEditing(null); setFormData({ name: '', description: '' }); setIsDialogOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add Category</Button>} />
       <Card><CardContent className="p-4"><DataTable columns={columns} data={categories} loading={loadingList} keyExtractor={(c) => c.categoryId} /></CardContent></Card>
       <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
         <DialogContent><DialogHeader><DialogTitle>{editing ? 'Edit' : 'Add'} Category</DialogTitle></DialogHeader>
           <div className="grid gap-4 py-4">
             <div className="grid gap-2"><Label>Name</Label><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} /></div>
             <div className="grid gap-2"><Label>Description</Label><Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} /></div>
           </div>
           <DialogFooter><Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button><Button onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</Button></DialogFooter>
         </DialogContent>
       </Dialog>
     </div>
   );
 }