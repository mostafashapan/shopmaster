import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { showSuccess, showError } from "../services/utils/toast";

const OrderSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { orderId, order, orderItems, warning } = location.state || {};

  useEffect(() => {
    if (!orderId) {
      // Redirect to home if no order data
      navigate("/");
      return;
    }

    // Show appropriate message based on warning status
    if (warning) {
      showError(`Order #${orderId} created but requires manual attention`);
    } else {
      showSuccess(`Order #${orderId} placed successfully!`);
    }
  }, [orderId, navigate, warning]);

  const handleContinueShopping = () => {
    navigate("/");
  };

  const handleViewOrders = () => {
    navigate("/orders");
  };

  if (!orderId) {
    return null; // Will redirect in useEffect
  }

  const isWarning = warning;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        {/* Status Icon */}
        <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-6 ${isWarning ? 'bg-yellow-100' : 'bg-green-100'}`}>
          {isWarning ? (
            <svg className="h-8 w-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          ) : (
            <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>

        {/* Status Message */}
        <h1 className={`text-2xl font-bold mb-4 ${isWarning ? 'text-yellow-800' : 'text-gray-900'}`}>
          {isWarning ? 'Order Created - Manual Attention Required' : 'Order Placed Successfully!'}
        </h1>

        <p className="text-gray-600 mb-2">
          {isWarning ? 'Your order has been created but requires manual processing.' : 'Thank you for your order!'}
        </p>

        <p className="text-sm text-gray-500 mb-4">
          Order #{orderId}
        </p>

        {isWarning && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-left">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">Manual Processing Required</h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>Your order items couldn't be automatically created. Please contact support with your order ID for manual processing.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Order Summary */}
        {order && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-2">Order Summary</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>Order ID:</span>
                <span className="font-medium">#{order.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Total:</span>
                <span className="font-medium">{order.total_price} EGP</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="font-medium capitalize">{order.status}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span className="font-medium">
                  {new Date(order.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Order Items */}
        {orderItems && orderItems.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-2">Items Ordered</h3>
            <div className="space-y-2">
              {orderItems.map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span>{item.quantity}x Product #{item.product_id}</span>
                  <span className="font-medium">{item.price} EGP</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={handleContinueShopping}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition duration-200"
          >
            Continue Shopping
          </button>

          <button
            onClick={handleViewOrders}
            className="w-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2 px-4 rounded-lg transition duration-200"
          >
            View My Orders
          </button>
        </div>

        {/* Additional Info */}
        <p className="text-xs text-gray-500 mt-6">
          You will receive an email confirmation shortly with your order details.
        </p>
      </div>
    </div>
  );
};

export default OrderSuccess;
