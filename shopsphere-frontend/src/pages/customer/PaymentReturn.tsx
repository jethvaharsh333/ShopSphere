import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PaymentReturn = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const orderId = localStorage.getItem('lastOrderId');
    if (orderId) {
    //   localStorage.removeItem('lastOrderId');
      navigate(`/orders/${orderId}`);
    } else {
      navigate('/orders');
    }
  }, []);

  return (
    <div className="flex h-screen items-center justify-center">
      <p>Processing your payment result...</p>
    </div>
  );
};

export default PaymentReturn;
