// components/customer/AddressForm.tsx
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AddressType } from "@/features/admin/types";

export interface AddressFormData {
  addressType: AddressType;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface AddressFormProps {
  formData: AddressFormData;
  onChange: (data: AddressFormData) => void;
  onSave: () => void;
  isSaving: boolean;
  submitButtonText: string;
  showTypeSelect?: boolean;
}

const AddressForm = ({
  formData,
  onChange,
  onSave,
  isSaving,
  submitButtonText,
  showTypeSelect = true,
}: AddressFormProps) => {
  return (
    <div className="space-y-3">
      {showTypeSelect && (
        <div>
          <Label>Type</Label>
          <Select
            value={formData.addressType}
            onValueChange={(v) =>
              onChange({ ...formData, addressType: v as AddressType })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="home">Home</SelectItem>
              <SelectItem value="office">Office</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      <div>
        <Label>Address Line 1</Label>
        <Input
          value={formData.addressLine1}
          onChange={(e) =>
            onChange({ ...formData, addressLine1: e.target.value })
          }
        />
      </div>
      <div>
        <Label>Address Line 2</Label>
        <Input
          value={formData.addressLine2}
          onChange={(e) =>
            onChange({ ...formData, addressLine2: e.target.value })
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>City</Label>
          <Input
            value={formData.city}
            onChange={(e) => onChange({ ...formData, city: e.target.value })}
          />
        </div>
        <div>
          <Label>State</Label>
          <Input
            value={formData.state}
            onChange={(e) => onChange({ ...formData, state: e.target.value })}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Postal Code</Label>
          <Input
            value={formData.postalCode}
            onChange={(e) =>
              onChange({ ...formData, postalCode: e.target.value })
            }
          />
        </div>
        <div>
          <Label>Country</Label>
          <Input
            value={formData.country}
            onChange={(e) => onChange({ ...formData, country: e.target.value })}
          />
        </div>
      </div>
      <Button onClick={onSave} disabled={isSaving} className="w-full">
        {isSaving ? "Saving..." : submitButtonText}
      </Button>
    </div>
  );
};

export default AddressForm;