import { useSelector, useDispatch } from "react-redux";
import { fetchCart, fetchCartSummary } from "../redux/cartSlice";
import { useEffect, useState } from "react";
import Loading from "../components/common/Loading";
import { useAddToCart } from "../components/CustomHooks/useAddToCart";
import { showCartSummaryToast, refreshCartPricesByProductIds } from "../services/utils/cartUtils";
import { useNavigate } from "react-router-dom";
import { showError, showSuccess } from "../services/utils/toast";
import cartApi, { couponApi } from "../services/api/cart";

// Check if user is authenticated
const isAuthenticated = () => {
  return localStorage.getItem("UserToken") && localStorage.getItem("UserId");
};

// Utility function for formatting prices
const formatPrice = (price) => {
  if (price === null || price === undefined || price === '') return '0.00';
  const numPrice = parseFloat(price);
  if (isNaN(numPrice)) return '0.00';
  return numPrice.toFixed(2);
};

const CartPage = () => {
  const { items, summary, loading } = useSelector((state) => state.cart);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { updateItemQuantity, removeItemFromCart, clearCart } = useAddToCart();
  const [checkingOut, setCheckingOut] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastPriceRefresh, setLastPriceRefresh] = useState(0);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated()) {
      showError("Please log in to access your cart");
      navigate('/login');
      return;
    }
  }, [navigate]);

  // Coupon state for cart
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [showCouponInput, setShowCouponInput] = useState(false);

  // Retry function for failed API calls
  const retryFetchCart = () => {
    setRetryCount(prev => prev + 1);
    setShowError(false);
    setErrorMessage('');
    dispatch(fetchCart());
  };

  // Coupon functions for cart
  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      showError("Please enter a coupon code");
      return;
    }

    setCouponLoading(true);
    try {
      const cartTotal = parseFloat(summary.total_price || 0);
      console.log("CartPage - Applying coupon:", couponCode, "with cart total:", cartTotal);

      // Try validation endpoint first
      let response;
      try {
        response = await couponApi.validateCoupon(couponCode, cartTotal);
        console.log("CartPage - Validation response:", response);
      } catch (validationError) {
        console.log("CartPage - Validation failed, trying apply endpoint:", validationError.response?.data);
        // If validation fails, try the apply endpoint
        response = await couponApi.applyCouponToCart(couponCode);
        console.log("CartPage - Apply response:", response);
      }

      if (response?.data) {
        const discountType = response.data.discount_type || 'fixed';
        setAppliedCoupon({
          code: couponCode,
          discount: parseFloat(response.data.discount_value || response.data.discount || 0),
          discount_type: discountType
        });
        setCouponCode("");
        setShowCouponInput(false);
        showSuccess(`Coupon applied! ${discountType === 'percent' ? `${response.data.discount_value || response.data.discount}%` : `${response.data.discount_value || response.data.discount} EGP`} discount`);
        // Refresh cart to get updated totals
        dispatch(fetchCart());
      } else if (response?.success) {
        setAppliedCoupon({ code: couponCode });
        setCouponCode("");
        setShowCouponInput(false);
        showSuccess("Coupon applied successfully!");
        dispatch(fetchCart());
      } else {
        showError(response?.error || response?.message || "Invalid coupon code");
      }
    } catch (error) {
      console.error("Coupon application failed:", error);
      console.error("Error response:", error.response?.data);
      const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message;
      showError(`Failed to apply coupon: ${errorMessage}`);
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = async () => {
    if (!appliedCoupon) return;

    try {
      // For now, we'll just remove it from local state
      // In a real implementation, you might want to call an API to remove the coupon from cart
      setAppliedCoupon(null);
      showSuccess("Coupon removed");
      // Refresh cart to get updated totals
      dispatch(fetchCart());
    } catch (error) {
      console.error("Coupon removal failed:", error);
      showError("Failed to remove coupon");
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) {
      showError("Your cart is empty");
      return;
    }

    setCheckingOut(true);
    try {
      // Get fresh cart summary for checkout
      const summaryResponse = await dispatch(fetchCartSummary()).unwrap();

      if (summaryResponse && (summaryResponse.total_price > 0 || summaryResponse.summary?.total_price > 0)) {
        // Navigate to checkout page with cart data and coupon info
        navigate('/checkout', {
          state: {
            cartItems: items,
            cartSummary: summaryResponse,
            appliedCoupon: appliedCoupon // Pass coupon info to checkout
          }
        });
      } else {
        showError("Unable to process checkout. Please try again.");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      showError("Failed to initiate checkout. Please try again.");
    } finally {
      setCheckingOut(false);
    }
  };

  useEffect(() => {
    dispatch(fetchCart());
    // fetchCartSummary() is called automatically when cart items change
    // No need to call it separately here
  }, [dispatch]);

  // Monitor for API errors and show error state
  useEffect(() => {
    if (items.length === 0 && !loading && retryCount === 0) {
      // Check if we have local cart items but API failed
      const localItems = JSON.parse(localStorage.getItem('local_cart_items') || '[]');
      if (localItems.length > 0) {
        setShowError(true);
        setErrorMessage('Unable to connect to server. Showing local cart data.');
      }
    }
  }, [items, loading, retryCount]);

  // Show cart summary toast when cart loads (only if we have summary data)
  useEffect(() => {
    if (summary && !loading && (summary.total_items > 0 || summary.total_price > 0)) {
      // Show cart summary toast when cart data is loaded
      setTimeout(() => {
        showCartSummaryToast(summary);
      }, 500); // Delay to ensure DOM is ready
    }
  }, [summary, loading]);

  // Automatically refresh cart prices when cart items are loaded (with rate limiting)
  useEffect(() => {
    const now = Date.now();
    const REFRESH_INTERVAL = 30000; // 30 seconds minimum between refreshes
    const shouldRefresh = items.length > 0 && !loading;

    if (shouldRefresh) {
      // Check if we should refresh (either first load or enough time has passed)
      const timeSinceLastRefresh = now - lastPriceRefresh;
      const isFirstLoad = lastPriceRefresh === 0;

      if (isFirstLoad || timeSinceLastRefresh > REFRESH_INTERVAL) {
        // Refresh prices (either first time or after rate limit)
        setLastPriceRefresh(now);
        refreshCartPricesByProductIds(false); // Don't show toast since it's automatic
      }
    }
  }, [items.length, loading, lastPriceRefresh]);

  // Check for existing coupon in cart and sync with state
  useEffect(() => {
    if (summary && summary.discount > 0 && !appliedCoupon) {
      // If cart has discount but no applied coupon in state, the coupon might be applied server-side
      console.log("CartPage - Cart has discount but no coupon in state - coupon might be applied server-side");
      // For now, we'll assume the discount shown in summary is from a server-applied coupon
      // In a full implementation, you might want to fetch coupon details from the cart API
    }
  }, [summary, appliedCoupon]);

  // Also check local storage for cart data if Redux state is empty
  useEffect(() => {
    if (items.length === 0 && !loading) {
      // Try to load from local storage if Redux is empty
      const localItems = JSON.parse(localStorage.getItem('local_cart_items') || '[]');
      if (localItems.length > 0) {
        console.log("CartPage - Found items in local storage:", localItems.length);
      }
    }
  }, [items, loading]);

  if (loading) return <Loading/>;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Your Cart</h1>

      {/* Error Banner */}
      {showError && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-800">{errorMessage}</p>
              </div>
            </div>
            <div className="ml-auto pl-3">
              <div className="-mx-1.5 -my-1.5">
                <button
                  type="button"
                  onClick={retryFetchCart}
                  className="inline-flex bg-yellow-50 rounded-md p-1.5 text-yellow-500 hover:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-yellow-50 focus:ring-yellow-600"
                >
                  <span className="sr-only">Retry</span>
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">Your cart is empty.</p>
          <p className="text-gray-400 mt-2">Add some products to get started!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between bg-white p-4 rounded-lg shadow-sm border">
              <div className="flex items-center space-x-4">
                <img
                  src={item.image || '/placeholder.jpg'}
                  alt={item.name}
                  className="w-16 h-16 object-cover rounded-md"
                  onError={(e) => {
                    e.target.src = '/placeholder.jpg';
                  }}
                />
                <div>
                  <h2 className="font-semibold text-gray-800">{item.name}</h2>
                  <p className="text-gray-600">{formatPrice(item.price)} EGP</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => updateItemQuantity(item.id, Math.max(0, item.quantity - 1), item.name)}
                  className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-gray-600"
                >
                  −
                </button>
                <span className="w-12 text-center font-medium">{item.quantity}</span>
                <button
                  onClick={() => updateItemQuantity(item.id, item.quantity + 1, item.name)}
                  className="w-8 h-8 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center"
                >
                  +
                </button>
                <button
                  onClick={() => removeItemFromCart(item.id, item.name)}
                  className="w-8 h-8 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center ml-2"
                  title="Remove item"
                >
                  ×
                </button>
              </div>
            </div>
          ))}

          {items.length > 0 && (
            <div className="mt-6 flex justify-center gap-4">
              <button
                onClick={handleCheckout}
                disabled={checkingOut || summary.total_price <= 0}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2"
              >
                {checkingOut ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    🛒 Checkout
                  </>
                )}
              </button>
              <button
                onClick={() => clearCart()}
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium"
              >
                Clear Cart
              </button>
            </div>
          )}

          {/* Cart Summary */}
          <div className="bg-gray-50 p-4 rounded-lg mt-6">
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total Items:</span>
              <span>{summary.total_items || 0}</span>
            </div>

            {summary.subtotal !== undefined && summary.subtotal > 0 && (
              <div className="flex justify-between items-center text-lg font-medium mt-2">
                <span>Subtotal:</span>
                <span>{formatPrice(summary.subtotal)} EGP</span>
              </div>
            )}

            {/* Applied Coupon Section */}
            {appliedCoupon && (
              <div className="flex justify-between items-center text-lg font-medium mt-2 bg-green-50 p-3 rounded-md border border-green-200">
                <div className="flex items-center">
                  <span className="text-green-700">Coupon ({appliedCoupon.code}):</span>
                  <button
                    onClick={removeCoupon}
                    className="ml-2 text-red-600 hover:text-red-800 text-sm underline"
                    title="Remove coupon"
                  >
                    Remove
                  </button>
                </div>
                <span className="text-green-700 font-semibold">
                  -{appliedCoupon.discount_type === 'percent'
                    ? `${appliedCoupon.discount}%`
                    : `${formatPrice(appliedCoupon.discount)} EGP`}
                </span>
              </div>
            )}

            {summary.discount !== undefined && summary.discount > 0 && !appliedCoupon && (
              <div className="flex justify-between items-center text-lg font-medium mt-1 text-green-600">
                <span>Discount:</span>
                <span>-{formatPrice(summary.discount)} EGP</span>
              </div>
            )}

            {summary.shipping_cost !== undefined && summary.shipping_cost > 0 && (
              <div className="flex justify-between items-center text-lg font-medium mt-1">
                <span>Shipping:</span>
                <span>{formatPrice(summary.shipping_cost)} EGP</span>
              </div>
            )}

            <div className="flex justify-between items-center text-xl font-bold mt-3 pt-3 border-t text-indigo-600">
              <span>Total Price:</span>
              <span>{formatPrice(summary.total_price || summary.total || 0)} EGP</span>
            </div>

            {summary.grand_total && summary.grand_total !== `${formatPrice(summary.total_price || summary.total || 0)} EGP` && (
              <div className="flex justify-between items-center text-lg font-semibold mt-2 text-green-600">
                <span>Grand Total:</span>
                <span>{summary.grand_total}</span>
              </div>
            )}

            {/* Coupon Input Section */}
            {!appliedCoupon && (
              <div className="mt-4 pt-4 border-t">
                {!showCouponInput ? (
                  <button
                    onClick={() => setShowCouponInput(true)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium text-sm"
                  >
                    + Add Coupon Code
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                        disabled={couponLoading}
                      />
                      <button
                        onClick={applyCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md font-medium text-sm"
                      >
                        {couponLoading ? "..." : "Apply"}
                      </button>
                      <button
                        onClick={() => {
                          setShowCouponInput(false);
                          setCouponCode("");
                        }}
                        className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md font-medium text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
