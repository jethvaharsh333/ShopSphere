// features/customer/profile/Addresses.tsx
import { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2, Edit2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/features/auth/auth.hooks';
import { useProfile } from '@/features/customer/profile/profile.hooks';
import { Link } from 'react-router-dom';
import AddressForm, { type AddressFormData } from '@/components/customer/AddressForm';
import type { Address } from '@/features/admin/types';

const Addresses = () => {
  const { user, isAuthenticated } = useAuth();
  const { addresses, loadingAddresses, savingAddress, loadAddresses, createAddress, editAddress, removeAddress } = useProfile();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressFormData>({
    addressType: 'home',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  });

  useEffect(() => {
    if (user) loadAddresses(user.userId);
  }, [user]);

  if (!isAuthenticated) {
    return (
      <div className="container py-16 text-center">
        <MapPin className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Sign in to manage addresses</h1>
        <Button asChild><Link to="/login">Sign In</Link></Button>
      </div>
    );
  }

  const resetForm = () => {
    setForm({
      addressType: 'home',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
    });
    setEditId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!user) return;
    if (editId) {
      await editAddress(editId, form);
    } else {
      await createAddress({ 
        ...form, 
        userId: user.userId, 
        isDefault: addresses.length === 0 
      });
    }
    resetForm();
  };

  const handleEdit = (addr: Address) => {
    setForm({
      addressType: addr.addressType,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
    });
    setEditId(addr.addressId);
    setShowForm(true);
  };

  const handleSetDefault = (addressId: string) => {
    editAddress(addressId, { isDefault: true });
  };

  return (
    <div className="container py-8 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">My Addresses</h1>
        <Dialog open={showForm} onOpenChange={(open) => { if (!open) resetForm(); setShowForm(open); }}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-1 h-4 w-4" /> Add Address</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editId ? 'Edit' : 'Add'} Address</DialogTitle></DialogHeader>
            <AddressForm
              formData={form}
              onChange={setForm}
              onSave={handleSave}
              isSaving={savingAddress}
              submitButtonText={editId ? 'Update' : 'Save'}
              showTypeSelect={true}
            />
          </DialogContent>
        </Dialog>
      </div>

      {addresses.length === 0 ? (
        <div className="text-center py-16">
          <MapPin className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No addresses saved yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => (
            <div key={addr.addressId} className="border rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium capitalize">{addr.addressType}</span>
                    {addr.isDefault && <Badge variant="secondary" className="text-xs">Default</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                  </p>
                </div>
                <div className="flex gap-1">
                  {!addr.isDefault && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleSetDefault(addr.addressId)} title="Set as default">
                      <Star className="h-4 w-4" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(addr)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeAddress(addr.addressId)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Addresses;