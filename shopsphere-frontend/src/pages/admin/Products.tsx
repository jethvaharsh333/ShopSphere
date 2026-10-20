import { useEffect, useState } from 'react';
import { Plus, Search, MoreHorizontal, Pencil, Trash2, Eye, EyeOff, X, Wand2 } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useProducts } from '@/features/admin/product/product.hooks';
import { useCategories } from '@/features/admin/category/category.hooks';
import { useToast } from '@/hooks/use-toast';
import type { Product, Attachment } from '@/features/admin/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function Products() {
  const { toast } = useToast();
  const {
    products,
    loadingList,
    loadingCreate,
    loadingUpdate,
    loadingDelete,
    loadProducts,
    addProduct,
    editProduct,
    removeProduct,
    uploadProductImage,
    deleteProductImage,
  } = useProducts();
  const { categories, loadCategories } = useCategories();
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    categoryId: '',
    quantity: '',
    isActive: true,
    isFeatured: false,
    files: [] as File[],
    attributes: [] as { name: string; value: string }[],
  });
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleOpenDialog = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        description: product.description || '',
        price: product.price.toString(),
        categoryId: product.categoryId || '',
        quantity: product.quantity.toString(),
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        files: [],
        attributes: product.attributes?.map(a => ({ name: a.name, value: a.value })) || [],
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        description: '',
        price: '',
        categoryId: '',
        quantity: '',
        isActive: true,
        isFeatured: false,
        files: [],
        attributes: [],
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    const payload = {
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      categoryId: formData.categoryId || undefined,
      quantity: parseInt(formData.quantity),
      isActive: formData.isActive,
      isFeatured: formData.isFeatured,
      attributes: formData.attributes as any,
    };

    try {
      setIsUploading(true);
      let targetProductId = '';
      if (editingProduct) {
        await editProduct(editingProduct.productId, payload);
        targetProductId = editingProduct.productId;
        toast({ title: 'Product updated successfully' });
      } else {
        const result = await addProduct(payload);
        targetProductId = result.productId;
        toast({ title: 'Product created successfully' });
      }

      if (formData.files.length > 0) {
        for (const file of formData.files) {
          await uploadProductImage(targetProductId, file);
        }
        toast({ title: 'Images uploaded successfully' });
      }
      loadProducts();
      setIsDialogOpen(false);
    } catch {
      toast({ title: 'Operation failed', variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerateAi = async () => {
    try {
      setIsGeneratingAi(true);
      const categoryName = categories.find(c => c.categoryId === formData.categoryId)?.name || '';

      // Import inline to avoid circular deps if needed, though productApi is already available
      const { productApi } = await import('@/features/admin/product/services/product.api');

      const result = await productApi.generateAiContent({
        name: formData.name,
        category_name: categoryName,
        attributes: formData.attributes
      });

      if (result.description) {
        setFormData(prev => ({ ...prev, description: result.description }));
        toast({ title: 'AI Description generated successfully' });
      }
    } catch (error) {
      toast({ title: 'Failed to generate AI content', variant: 'destructive' });
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      await removeProduct(id);
      toast({ title: 'Product deleted' });
    }
  };

  const handleToggleActive = async (product: Product) => {
    await editProduct(product.productId, { isActive: !product.isActive });
    toast({ title: `Product ${product.isActive ? 'hidden' : 'visible'}` });
  };

  const columns = [
    {
      key: 'name',
      header: 'Product',
      cell: (product: Product) => (
        <div>
          <p className="font-medium">{product.name}</p>
          <p className="text-sm text-muted-foreground line-clamp-1">
            {product.description}
          </p>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      cell: (product: Product) => `₹${product.price}`,
    },
    {
      key: 'quantity',
      header: 'Stock',
      cell: (product: Product) => product.quantity,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (product: Product) => (
        <StatusBadge status={product.isActive ? 'active' : 'inactive'} />
      ),
    },
    {
      key: 'featured',
      header: 'Featured',
      cell: (product: Product) => (
        <span className={product.isFeatured ? 'text-primary' : 'text-muted-foreground'}>
          {product.isFeatured ? 'Yes' : 'No'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-12',
      cell: (product: Product) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleOpenDialog(product)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleToggleActive(product)}>
              {product.isActive ? (
                <>
                  <EyeOff className="mr-2 h-4 w-4" />
                  Hide
                </>
              ) : (
                <>
                  <Eye className="mr-2 h-4 w-4" />
                  Show
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleDelete(product.productId)}
              className="text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage your product catalog"
        action={
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="mr-2 h-4 w-4" />
            Add Product
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            data={filteredProducts}
            loading={loadingList}
            keyExtractor={(p) => p.productId}
            emptyMessage="No products found"
          />
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Product' : 'Add Product'}
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="description">Description</Label>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleGenerateAi}
                  disabled={isGeneratingAi || !formData.name}
                >
                  <Wand2 className="mr-2 h-3 w-3" />
                  {isGeneratingAi ? 'Generating...' : 'Generate with AI'}
                </Button>
              </div>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={5}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.categoryId}
                onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.categoryId} value={cat.categoryId}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="isActive">Active</Label>
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="isFeatured">Featured</Label>
              <Switch
                id="isFeatured"
                checked={formData.isFeatured}
                onCheckedChange={(checked) => setFormData({ ...formData, isFeatured: checked })}
              />
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Attributes</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFormData({
                    ...formData,
                    attributes: [...formData.attributes, { name: '', value: '' }]
                  })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Attribute
                </Button>
              </div>
              {formData.attributes.map((attr, index) => (
                <div key={index} className="flex items-center gap-2 mt-2">
                  <Input
                    placeholder="Name (e.g. Color)"
                    value={attr.name}
                    onChange={(e) => {
                      const newAttrs = [...formData.attributes];
                      newAttrs[index].name = e.target.value;
                      setFormData({ ...formData, attributes: newAttrs });
                    }}
                  />
                  <Input
                    placeholder="Value (e.g. Red)"
                    value={attr.value}
                    onChange={(e) => {
                      const newAttrs = [...formData.attributes];
                      newAttrs[index].value = e.target.value;
                      setFormData({ ...formData, attributes: newAttrs });
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-destructive shrink-0"
                    onClick={() => {
                      const newAttrs = formData.attributes.filter((_, i) => i !== index);
                      setFormData({ ...formData, attributes: newAttrs });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid gap-2">
              <Label>Product Images</Label>
              {editingProduct?.attachments && editingProduct.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {editingProduct.attachments.map((att: Attachment) => (
                    <div key={att.attachmentId} className="relative group">
                      <img src={att.url} alt={att.fileName} className="h-16 w-16 object-cover rounded border" />
                      <button
                        type="button"
                        onClick={async () => {
                          if (confirm('Delete this image?')) {
                            await deleteProductImage(att.attachmentId);
                            toast({ title: 'Image deleted' });
                            loadProducts();
                            setEditingProduct({
                              ...editingProduct,
                              attachments: editingProduct.attachments?.filter(a => a.attachmentId !== att.attachmentId)
                            });
                          }
                        }}
                        className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <Input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files) {
                    setFormData({ ...formData, files: Array.from(e.target.files) });
                  }
                }}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loadingCreate || loadingUpdate || isUploading}
            >
              {isUploading ? 'Saving...' : editingProduct ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}