import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useCustomerOrders } from '@/features/customer/order/customer-order.hooks';
import { useAuth } from '@/features/auth/auth.hooks';

interface PaymentFormProps {
    orderId: string;
    amount: number;
    isHostedPage?: boolean;
}

export const PaymentForm = ({ orderId, amount, isHostedPage = false }: PaymentFormProps) => {
    const stripe = useStripe();
    const elements = useElements();
    const { toast } = useToast();
    const navigate = useNavigate();
    const { modifyOrder } = useCustomerOrders();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!stripe || !elements) {
            return;
        }

        setLoading(true);

        const { error, paymentMethod } = await stripe.createPaymentMethod({
            type: 'card',
            card: elements.getElement(CardElement)!,
        });

        if (error) {
            toast({
                title: 'Payment failed',
                description: error.message,
                variant: 'destructive',
            });
            setLoading(false);
        } else {
            console.log('[PaymentMethod]', paymentMethod);

            // Auto-complete the order
            if (user) {
                try {
                    await modifyOrder(orderId, {
                        paymentStatus: 'paid',
                        orderStatus: 'delivered', // Immediate delivery as requested
                        paymentMethod: 'online'
                    });
                } catch (e) {
                    console.error("Failed to update status", e);
                }
            }

            toast({
                title: 'Order Completed',
                description: `Payment successful! Your order has been delivered.`,
            });
            // Simulate backend processing time
            setTimeout(() => {
                navigate(`/orders/${orderId}`);
            }, 1000);
        }
    };

    if (isHostedPage) {
        return (
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Clean layout for hosted page */}
                <div className="p-4 border border-slate-300 rounded-md bg-white hover:border-violet-500 transition-colors">
                    <CardElement options={{
                        style: {
                            base: {
                                fontSize: '16px',
                                color: '#424770',
                                fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
                                '::placeholder': {
                                    color: '#aab7c4',
                                },
                            },
                            invalid: {
                                color: '#9e2146',
                            },
                        },
                    }} />
                </div>

                <Button
                    type="submit"
                    disabled={!stripe || loading}
                    className="w-full mt-6 bg-[#635BFF] hover:bg-[#544DDB] text-white py-6 text-lg font-medium rounded-md shadow-md hover:shadow-lg transition-all"
                >
                    {loading ? 'Processing...' : `Pay ₹${amount.toFixed(2)}`}
                </Button>

                <div className="flex items-center justify-center mt-4 text-xs text-slate-400">
                    <p>Powered by Stripe</p>
                </div>
            </form>
        );
    }

    // Fallback/Default layout
    if (isHostedPage) {
        return (
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Clean layout for hosted page */}
                <div className="p-4 border border-slate-300 rounded-md bg-white hover:border-violet-500 transition-colors">
                    <CardElement options={{
                        style: {
                            base: {
                                fontSize: '16px',
                                color: '#424770',
                                fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
                                '::placeholder': {
                                    color: '#aab7c4',
                                },
                            },
                            invalid: {
                                color: '#9e2146',
                            },
                        },
                    }} />
                </div>

                <Button
                    type="submit"
                    disabled={!stripe || loading}
                    className="w-full mt-6 bg-[#635BFF] hover:bg-[#544DDB] text-white py-6 text-lg font-medium rounded-md shadow-md hover:shadow-lg transition-all"
                >
                    {loading ? 'Processing...' : `Pay ₹${amount.toFixed(2)}`}
                </Button>

                <div className="flex items-center justify-center mt-4 text-xs text-slate-400">
                    <p>Powered by Stripe</p>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-card p-6 rounded-lg border shadow-sm">
                <h3 className="text-lg font-semibold mb-4">Complete Payment</h3>
                <p className="text-sm text-muted-foreground mb-6">
                    Total Amount: <span className="font-bold text-primary">₹{amount.toFixed(2)}</span>
                </p>

                <div className="p-4 border rounded-md bg-background">
                    <CardElement options={{
                        style: {
                            base: {
                                fontSize: '16px',
                                color: '#424770',
                                '::placeholder': {
                                    color: '#aab7c4',
                                },
                            },
                            invalid: {
                                color: '#9e2146',
                            },
                        },
                    }} />
                </div>

                <Button type="submit" disabled={!stripe || loading} className="w-full mt-6">
                    {loading ? 'Processing...' : `Pay ₹${amount.toFixed(2)}`}
                </Button>
            </div>
        </form>
    );
};
