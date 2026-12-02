// features/customer/checkout/Checkout.tsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/auth.hooks";
import { useCart } from "@/features/customer/cart/cart.hooks";
import { useProfile } from "@/features/customer/profile/profile.hooks";
import { useCustomerOrders } from "@/features/customer/order/customer-order.hooks";
import AddressForm, { type AddressFormData } from "@/components/customer/AddressForm";

const Checkout = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, totalPrice, emptyCart } = useCart();
  const { addresses, loadAddresses, createAddress, savingAddress } =
    useProfile();
  const { placeOrder, creating } = useCustomerOrders();

  const [selectedAddress, setSelectedAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponCode, setCouponCode] = useState("");
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddress, setNewAddress] = useState<AddressFormData>({
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
    addressType: "home",
  });

  useEffect(() => {
    if (user) loadAddresses(user.userId);
  }, [user]);

  useEffect(() => {
    const defaultAddr = addresses.find((a) => a.isDefault);
    if (defaultAddr) setSelectedAddress(defaultAddr.addressId);
    else if (addresses.length > 0) setSelectedAddress(addresses[0].addressId);
  }, [addresses]);

  const shipping = 0;
  const tax = totalPrice * 0.08;
  const total = totalPrice + shipping + tax;

  const handleAddAddress = async () => {
    if (!user) return;
    await createAddress({
      ...newAddress,
      userId: user.userId,
      isDefault: addresses.length === 0,
    });
    setShowAddAddress(false);
    setNewAddress({
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      addressType: "home",
    });
  };

  const handlePlaceOrder = async () => {
    if (!user || !selectedAddress) return;
    const response = await placeOrder({
      shippingAddressId: selectedAddress,
      billingAddressId: selectedAddress,
      paymentMethod
    });
    
    if (paymentMethod === "online" && response.checkoutUrl) {
      window.location.href = response.checkoutUrl;
      return;
    }

    if (paymentMethod === "cod") {
      localStorage.setItem("lastOrderId", response.orderId);
    }

    emptyCart();
    navigate(`/orders/${response.orderId}`);
  };

  if (items.length === 0) {
    return (
      <div className="container py-16 text-center">
        <p className="text-muted-foreground mb-4">Your cart is empty</p>
        <Button asChild>
          <Link to="/products">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link to="/cart">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to Cart
        </Link>
      </Button>
      <h1 className="text-2xl font-bold tracking-tight mb-6">Checkout</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" /> Shipping Address*
                </CardTitle>
                <Dialog open={showAddAddress} onOpenChange={setShowAddAddress}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Plus className="mr-1 h-4 w-4" /> Add
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Address</DialogTitle>
                    </DialogHeader>
                    <AddressForm
                      formData={newAddress}
                      onChange={setNewAddress}
                      onSave={handleAddAddress}
                      isSaving={savingAddress}
                      submitButtonText="Save Address"
                      showTypeSelect={false}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {addresses.length > 0 ? (
                <RadioGroup
                  value={selectedAddress}
                  onValueChange={setSelectedAddress}
                  className="space-y-3"
                >
                  {addresses.map((addr) => (
                    <div
                      key={addr.addressId}
                      className="flex items-start gap-3 border rounded-lg p-3"
                    >
                      <RadioGroupItem
                        value={addr.addressId}
                        id={addr.addressId}
                        className="mt-1"
                      />
                      <label
                        htmlFor={addr.addressId}
                        className="text-sm cursor-pointer flex-1"
                      >
                        <span className="font-medium capitalize">
                          {addr.addressType}
                        </span>
                        {addr.isDefault && (
                          <span className="ml-2 text-xs text-primary">
                            (Default)
                          </span>
                        )}
                        <p className="text-muted-foreground mt-0.5">
                          {addr.addressLine1}
                          {addr.addressLine2
                            ? `, ${addr.addressLine2}`
                            : ""}, {addr.city}, {addr.state} {addr.postalCode},{" "}
                          {addr.country}
                        </p>
                      </label>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <p className="text-muted-foreground text-sm">
                  No addresses saved. Add one above.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cod">Cash on Delivery</SelectItem>
                  <SelectItem value="online">Online Payment</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Coupon */}
          <Card>
            <CardHeader>
              <CardTitle>Coupon Code</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />
                <Button variant="outline">Apply</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="border rounded-lg p-6 h-fit">
          <h2 className="font-semibold mb-4">Order Summary</h2>
          <div className="space-y-3 mb-4">
            {items.map((item) => (
              <div
                key={item.cartItemId}
                className="flex justify-between text-sm"
              >
                <span className="text-muted-foreground line-clamp-1 flex-1">
                  {item.product?.name} × {item.quantity}
                </span>
                <span className="ml-2">
                  ₹{((item.product?.price ?? 0) * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{totalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>Free</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>₹{tax.toFixed(2)}</span>
            </div>
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>₹{total.toFixed(2)}</span>
          </div>
          <Button
            className="w-full mt-4"
            onClick={handlePlaceOrder}
            disabled={creating || !selectedAddress}
          >
            {creating ? "Placing Order..." : "Place Order"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Checkout;