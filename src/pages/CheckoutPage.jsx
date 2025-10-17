import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { showSuccess, showError } from "../services/utils/toast";
import axiosClient from "../services/axiosConfig";
import cartApi, { couponApi, shippingApi } from "../services/api/cart";
import { completeCheckout } from "../services/utils/cartUtils";
import { clearCart, fetchCart } from "../redux/cartSlice";
import { debugCouponIssues, diagnoseLaravelCouponIssues, diagnoseLaravelOrderItemsIssues, testOrderCreationWithCoupon } from "../services/utils/apiDebugger";

const CheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);

  // Get cart data from location state (for navigation from cart page)
  const { cartItems = [], cartSummary = {}, appliedCoupon: cartAppliedCoupon } = location.state || {};

  // Coupon state - initialize with coupon from cart if available
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(cartAppliedCoupon || null);
  const [couponLoading, setCouponLoading] = useState(false);

  // Shipping state
  const [shippingMethods, setShippingMethods] = useState([]);
  const [selectedShipping, setSelectedShipping] = useState(null);
  const [shippingLoading, setShippingLoading] = useState(false);

  // Cart validation state (for future use)
  // const [currentCart, setCurrentCart] = useState(null);
  // const [cartError, setCartError] = useState("");

  // Debug state
  const [showDebug, setShowDebug] = useState(false);

  const [formData, setFormData] = useState({
    payment_type: "cash_payment", // Only cash payment is supported
    country: "EGYPT"
  });

  // Fetch shipping methods on component mount
  useEffect(() => {
    const fetchShippingMethods = async () => {
      try {
        setShippingLoading(true);
        const response = await shippingApi.getShippingMethods();
        if (response.data) {
          setShippingMethods(response.data);
          // Auto-select first shipping method if available
          if (response.data.length > 0) {
            setSelectedShipping(response.data[0]);
          }
        }
      } catch (error) {
        console.error("Failed to fetch shipping methods:", error);
        // Don't show error to user as shipping might not be critical for order placement
      } finally {
        setShippingLoading(false);
      }
    };

    fetchShippingMethods();
  }, []);

  // Handle shipping method selection
  const handleShippingMethodChange = async (method) => {
    setSelectedShipping(method);

    // Apply shipping method to backend cart immediately
    if (method && method.id) {
      try {
        console.log("Checkout - Applying shipping method to backend cart:", method.id);
        await cartApi.setShippingMethod(method.id);
      } catch (error) {
        console.error("Failed to apply shipping method to backend cart:", error);
        // Continue with frontend selection even if backend application fails
      }
    }
  };

  // Validate cart on component mount
  useEffect(() => {
    const validateCart = async () => {
      try {
        console.log("Cart validation - Starting validation");
        const response = await cartApi.getCart();
        const items = response?.items || response?.data?.cartItems || [];
        console.log("Cart validation - Response:", response);
        console.log("Cart validation - Items:", items);
        console.log("Cart validation - Location state items:", cartItems.length);

        if (response && items && items.length > 0) {
          // Cart validation successful
          console.log("Cart validation passed - backend has items");
        } else if (cartItems.length > 0) {
          // Frontend has items but backend doesn't - sync them
          console.warn("Cart validation - Frontend has items but backend is empty, syncing...");

          // Try to sync local cart items with backend
          let syncSuccessCount = 0;
          for (const item of cartItems) {
            try {
              await cartApi.addToCart({
                id: item.id,
                quantity: item.quantity || 1,
                name: item.name,
                price: item.price || 0,
                image: item.image || '',
                variant: item.variant || ''
              });
              console.log("Cart validation - Synced item:", item.id);
              syncSuccessCount++;
            } catch (syncError) {
              console.error("Cart validation - Failed to sync item:", item.id, syncError);
              // Continue with other items even if one fails
            }
          }

          if (syncSuccessCount === 0) {
            showError("Failed to sync any cart items. Please refresh the page and try again.");
            return;
          }

          // Re-validate after sync attempt
          const revalidateResponse = await cartApi.getCart();
          const revalidateItems = revalidateResponse?.items || revalidateResponse?.data?.cartItems || [];
          if (revalidateItems.length > 0) {
            console.log("Cart validation - Sync successful");
          } else {
            showError("Failed to sync cart items. Please refresh the page and try again.");
          }
        } else {
          console.warn("Cart validation - Cart is empty");
          // Show error if cart is empty but user is trying to checkout
          if (cartItems.length > 0) {
            showError("Your cart appears to be empty. Please add items to your cart before proceeding to checkout.");
          }
        }
      } catch (error) {
        console.error("Cart validation failed:", error);
        if (cartItems.length > 0) {
          showError("Failed to validate cart. Please refresh the page and try again.");
        }
      }
    };

    // Only validate cart if we have items in location state or if cartItems is populated
    if (cartItems.length > 0) {
      validateCart();
    }
  }, []);

  useEffect(() => {
    if (!cartItems.length) {
      showError("No items in cart");
      navigate("/cart");
    }
  }, [cartItems, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Coupon functions
  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      showError("Please enter a coupon code");
      return;
    }

    // Check if user is authenticated
    const token = localStorage.getItem("UserToken");
    if (!token) {
      showError("Please log in to apply coupons");
      return;
    }

    setCouponLoading(true);
    try {
      // First, ensure cart is properly synced with backend before applying coupon
      console.log("CheckoutPage - Syncing cart with backend before coupon application");

      let currentCartResponse;
      try {
        currentCartResponse = await cartApi.getCart();
        console.log("CheckoutPage - Current cart before coupon:", currentCartResponse);
      } catch (cartError) {
        console.error("CheckoutPage - Failed to get current cart:", cartError);
        showError("Failed to sync cart. Please refresh the page and try again.");
        return;
      }

      const items = currentCartResponse?.items || currentCartResponse?.data?.cartItems || [];
      if (!items || items.length === 0) {
        showError("Your cart is empty. Please add items before applying a coupon.");
        return;
      }

      const cartTotal = parseFloat(cartSummary.total_price || 0);
      if (cartTotal <= 0) {
        showError("Cart total is invalid. Please add items with valid prices.");
        return;
      }

      console.log("CheckoutPage - Applying coupon:", couponCode, "with cart total:", cartTotal);

      // Try validation endpoint first
      let response;
      try {
        response = await couponApi.validateCoupon(couponCode, cartTotal);
        console.log("CheckoutPage - Validation response:", response);
      } catch (validationError) {
        console.log("CheckoutPage - Validation failed, trying apply endpoint:", validationError.response?.data);
        // If validation fails, try the apply endpoint
        response = await couponApi.applyCouponToCart(couponCode);
        console.log("CheckoutPage - Apply response:", response);
      }

      if (response?.data) {
        const discountType = response.data.discount_type || 'fixed';
        setAppliedCoupon({
          code: couponCode,
          discount: parseFloat(response.data.discount_value || response.data.discount || 0),
          discount_type: discountType
        });
        const discountText = discountType === 'percent' ? `${response.data.discount_value || response.data.discount}%` : `${response.data.discount_value || response.data.discount} EGP`;
        showSuccess(`Coupon applied! ${discountText} discount`);

        // Refresh cart data to get updated totals
        try {
          await dispatch(fetchCart());
        } catch (error) {
          console.error("Failed to refresh cart after coupon application:", error);
        }
      } else if (response?.success) {
        // Handle case where response structure is different
        setAppliedCoupon({ code: couponCode });
        showSuccess("Coupon applied successfully!");

        // Refresh cart data to get updated totals
        try {
          await dispatch(fetchCart());
        } catch (error) {
          console.error("Failed to refresh cart after coupon application:", error);
        }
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

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    showSuccess("Coupon removed");
  };

  // Calculate totals including coupon and shipping
  const calculateTotals = () => {
    const subtotal = parseFloat(cartSummary.subtotal || cartSummary.total_price || 0);
    const discount = appliedCoupon ?
      (appliedCoupon.discount_type === 'percent' ?
        subtotal * (parseFloat(appliedCoupon.discount) / 100) :
        parseFloat(appliedCoupon.discount || 0)) : 0;
    const shipping = parseFloat(selectedShipping?.cost || 0);
    const total = subtotal - discount + shipping;

    return { subtotal, discount, shipping, total };
  };

  // Get calculated totals for display
  const { subtotal, discount, shipping, total } = calculateTotals();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Form validation removed - fields are no longer required

    setLoading(true);
    try {
      // Check if user is authenticated for backend cart operations
      const token = localStorage.getItem('UserToken');
      if (!token) {
        showError("Please log in to complete your order");
        setLoading(false);
        return;
      }

      // Get initial cart data
      console.log("Checkout - Getting initial cart data");
      const currentCartResponse = await cartApi.getCart();
      console.log("Checkout - Initial cart response:", currentCartResponse);

      // Apply coupon to backend cart if one is selected
      if (appliedCoupon && appliedCoupon.code) {
        console.log("Checkout - Applying coupon to backend cart:", appliedCoupon.code);

        // First, validate that the cart is not empty and has valid items
        const cartValidationResponse = await cartApi.getCart();
        const cartItems = cartValidationResponse?.items || cartValidationResponse?.data?.cartItems || [];
        if (!cartItems || cartItems.length === 0) {
          showError("Cart is empty. Cannot apply coupon during checkout.");
          setLoading(false);
          return;
        }

        // First debug check if coupon exists
        try {
          const debugResponse = await couponApi.debugCoupon(appliedCoupon.code);
          console.log("Checkout - Coupon debug info:", debugResponse);
        } catch (debugError) {
          console.error("Checkout - Coupon debug failed:", debugError.response?.data || debugError.message);
          // Continue with coupon application even if debug fails
        }

        let couponResponse = null;

        try {
          console.log("Checkout - Attempting to apply coupon:", appliedCoupon.code);

          // Check if coupon is already applied to avoid duplicate application
          const currentCartAfterValidation = await cartApi.getCart();
          const existingCouponId = currentCartAfterValidation?.cart?.coupon_id ||
                                   currentCartAfterValidation?.data?.cart?.coupon_id ||
                                   currentCartAfterValidation?.data?.data?.cart?.coupon_id;

          if (existingCouponId) {
            console.log("Checkout - Coupon already applied, skipping application");
            couponResponse = { success: true, message: 'Coupon already applied' }; // Mock response for consistency
          } else {
            couponResponse = await couponApi.applyCouponToCart(appliedCoupon.code);
            console.log("Checkout - Coupon applied successfully:", couponResponse);
          }

          // Wait a moment for the backend to process the coupon
          await new Promise(resolve => setTimeout(resolve, 1000));

          // Refresh cart data after coupon application
          console.log("Checkout - Refreshing cart after coupon application");
          const updatedCartAfterCoupon = await cartApi.getCart();
          console.log("Checkout - Cart after coupon application:", updatedCartAfterCoupon);
          console.log("Checkout - Cart response structure:", JSON.stringify(updatedCartAfterCoupon, null, 2));

          // Try multiple possible locations for coupon_id
          let couponIdAfter = null;

          // Check various possible locations for coupon_id
          if (updatedCartAfterCoupon?.cart?.coupon_id) {
            couponIdAfter = updatedCartAfterCoupon.cart.coupon_id;
          } else if (updatedCartAfterCoupon?.data?.cart?.coupon_id) {
            couponIdAfter = updatedCartAfterCoupon.data.cart.coupon_id;
          } else if (updatedCartAfterCoupon?.data?.data?.cart?.coupon_id) {
            couponIdAfter = updatedCartAfterCoupon.data.data.cart.coupon_id;
          } else if (updatedCartAfterCoupon?.coupon_id) {
            couponIdAfter = updatedCartAfterCoupon.coupon_id;
          } else if (updatedCartAfterCoupon?.data?.coupon_id) {
            couponIdAfter = updatedCartAfterCoupon.data.coupon_id;
          } else if (couponResponse?.data?.coupon_id) {
            couponIdAfter = couponResponse.data.coupon_id;
          } else if (couponResponse?.coupon_id) {
            couponIdAfter = couponResponse.coupon_id;
          }

          console.log("Checkout - Coupon ID after application:", couponIdAfter);
          console.log("Checkout - Coupon response for reference:", couponResponse);

          // If we can't find coupon_id but coupon application was successful, check if discount was applied
          if (!couponIdAfter && couponResponse?.success) {
            console.log("Checkout - Coupon applied but no coupon_id found, checking if discount was applied");
            const discountAfter = updatedCartAfterCoupon?.summary?.discount ||
                                updatedCartAfterCoupon?.data?.discount ||
                                updatedCartAfterCoupon?.data?.data?.discount || 0;
            if (discountAfter > 0) {
              console.log("Checkout - Discount found in cart, coupon likely applied successfully");
              // Continue with checkout as discount indicates coupon was applied
            } else {
              console.warn("Checkout - No discount found either, coupon application may have failed");
            }
          }

          if (!couponIdAfter && (updatedCartAfterCoupon?.summary?.discount ||
                               updatedCartAfterCoupon?.data?.discount ||
                               updatedCartAfterCoupon?.data?.data?.discount || 0) === 0) {
            console.error("Checkout - Coupon application failed - no coupon_id and no discount in refreshed cart");
            showError("Failed to apply coupon to cart. Please try again.");
            setLoading(false);
            return;
          }
        } catch (couponError) {
          console.error("Failed to apply coupon to backend cart:", couponError);
          console.error("Coupon error details:", couponError.response?.data);
          console.error("Coupon response at error:", couponResponse);
          // If coupon application fails, show error and stop checkout
          const errorMessage = couponError.response?.data?.message || couponError.response?.data?.error || couponError.message;
          showError(`Failed to apply coupon: ${errorMessage}`);
          setLoading(false);
          return;
        }
      }

      // Apply shipping method to backend cart if one is selected
      if (selectedShipping && selectedShipping.id) {
        console.log("Checkout - Applying shipping method to backend cart:", selectedShipping.id);
        try {
          await cartApi.setShippingMethod(selectedShipping.id);
          console.log("Checkout - Shipping method applied successfully");

          // Wait a moment for the backend to process the shipping method
          await new Promise(resolve => setTimeout(resolve, 500));

          // Refresh cart data after shipping method application
          console.log("Checkout - Refreshing cart after shipping method application");
        } catch (shippingError) {
          console.error("Failed to apply shipping method to backend cart:", shippingError);
          // If shipping application fails, show error and stop checkout
          showError(`Failed to apply shipping method: ${shippingError.response?.data?.message || shippingError.message}`);
          setLoading(false);
          return;
        }
      }

      // Get updated cart data for the complete checkout flow (after coupon/shipping applied)
      let finalCartResponse = currentCartResponse;

      // If we applied coupon or shipping, get the most up-to-date cart
      if (appliedCoupon || selectedShipping) {
        console.log("Checkout - Getting final cart data after coupon/shipping application");
        finalCartResponse = await cartApi.getCart();
        console.log("Checkout - Final cart response:", finalCartResponse);
      }

      const items = finalCartResponse?.items || finalCartResponse?.data?.cartItems || [];
      console.log("Checkout - Final cart items:", items);
      console.log("Checkout - Items length:", items.length);

      if (!finalCartResponse || !items || items.length === 0) {
        throw new Error("Cart is empty or invalid");
      }

      // Use the complete checkout flow with updated cart data
      const checkoutResult = await completeCheckout(finalCartResponse);

      if (checkoutResult.success) {
        // Clear cart after successful order
        await dispatch(clearCart());

        // Also clear local storage as backup
        try {
          const { clearLocalCart } = await import("../services/utils/localCartStorage");
          clearLocalCart();
        } catch (error) {
          console.error("Failed to clear local cart:", error);
        }

        if (checkoutResult.warning) {
          showError(`Order created but: ${checkoutResult.message}`);
          // Still navigate to success page but with warning
          navigate("/order-success", {
            state: {
              orderId: checkoutResult.orderId,
              order: checkoutResult.order,
              orderItems: checkoutResult.orderItems,
              warning: checkoutResult.warning
            }
          });
        } else {
          showSuccess("Order placed successfully!");
          navigate("/order-success", {
            state: {
              orderId: checkoutResult.orderId,
              order: checkoutResult.order,
              orderItems: checkoutResult.orderItems
            }
          });
        }
      } else {
        showError(checkoutResult.message || "Failed to place order. Please try again.");
      }
    } catch (error) {
      console.error("Checkout error:", error);

      if (error.response?.status === 422) {
        const errorMessage = error.response.data?.message || error.response.data?.error || 'Please check your information';
        showError(`Validation error: ${errorMessage}`);
      } else if (error.response?.status === 400) {
        showError(`Bad request: ${error.response.data?.message || 'Please check your information'}`);
      } else if (error.response?.status === 404) {
        showError("Order not found or access denied");
      } else {
        showError(error.message || "Failed to place order. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!cartItems.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg">No items in cart</p>
          <button
            onClick={() => navigate("/cart")}
            className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
          >
            Back to Cart
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Checkout</h1>

        {/* Debug Section */}
        <div className="mb-6">
          <button
            type="button"
            onClick={() => setShowDebug(!showDebug)}
            className="text-sm text-gray-600 hover:text-gray-800 underline"
          >
            {showDebug ? 'Hide' : 'Show'} API Debug Tools
          </button>

          {showDebug && (
            <div className="mt-4 p-4 bg-gray-100 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-3">🔧 API Debugging Tools</h3>
              <p className="text-sm text-gray-600 mb-4">
                Use these tools to test your Laravel API endpoints directly. Make sure you're logged in as an admin to test coupon endpoints.
              </p>
              <div className="space-y-2">
                <button
                  onClick={() => {
                    debugCouponIssues();
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm"
                >
                  🔍 Run Full Coupon Debug Test
                </button>
                <button
                  onClick={() => {
                    diagnoseLaravelCouponIssues();
                  }}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm"
                >
                  📋 Laravel Dashboard Guide
                </button>
                <button
                  onClick={() => {
                    diagnoseLaravelOrderItemsIssues();
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm"
                >
                  🔧 Fix Order Items (500 Error)
                </button>
                <button
                  onClick={() => {
                    testOrderCreationWithCoupon();
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm"
                >
                  🛒 Test Order Creation
                </button>
                <button
                  onClick={async () => {
                    const token = localStorage.getItem('UserToken');
                    if (token) {
                      console.log('🔧 Current auth token:', token.substring(0, 20) + '...');
                    } else {
                      console.log('❌ No auth token found');
                    }
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded text-sm"
                >
                  Check Auth Token
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
            <div className="space-y-3">
              {cartItems.map((item) => (
                <div key={item.id} className="flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <img
                      src={item.image || '/placeholder.jpg'}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded"
                      onError={(e) => {
                        e.target.src = '/placeholder.jpg';
                      }}
                    />
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <p className="font-semibold">{(item.price * item.quantity).toFixed(2)} EGP</p>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 mt-4 space-y-2">
              <div className="flex justify-between items-center">
                <span>Subtotal:</span>
                <span>{subtotal.toFixed(2)} EGP</span>
              </div>

              {appliedCoupon && (
                <div className="flex justify-between items-center text-green-600">
                  <span>Discount ({appliedCoupon.code}):</span>
                  <span>-{discount.toFixed(2)} EGP</span>
                </div>
              )}

              {selectedShipping && (
                <div className="flex justify-between items-center">
                  <span>Shipping ({selectedShipping.name}):</span>
                  <span>{shipping.toFixed(2)} EGP</span>
                </div>
              )}

              <div className="flex justify-between items-center text-lg font-bold pt-2 border-t">
                <span>Total:</span>
                <span>{total.toFixed(2)} EGP</span>
              </div>
            </div>
          </div>

          {/* Checkout Form */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Order Options</h2>
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Coupon Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">Coupon Code</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    disabled={appliedCoupon || couponLoading}
                  />
                  {!appliedCoupon ? (
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={couponLoading || !couponCode.trim()}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md font-medium"
                    >
                      {couponLoading ? "Applying..." : "Apply"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-medium"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {appliedCoupon && (
                  <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-green-800 text-sm">
                      Coupon "{appliedCoupon.code}" applied!
                      {appliedCoupon.discount_type === 'percent' ?
                        ` ${parseFloat(appliedCoupon.discount).toFixed(0)}% discount` :
                        ` ${parseFloat(appliedCoupon.discount).toFixed(2)} EGP discount`}
                    </p>
                  </div>
                )}
              </div>

              {/* Shipping Method Section */}
              <div className="border-t pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">Shipping Method</h3>
                {shippingLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="ml-2 text-gray-600">Loading shipping methods...</span>
                  </div>
                ) : shippingMethods.length > 0 ? (
                  <div className="space-y-2">
                    {shippingMethods.map((method) => (
                      <label key={method.id} className="flex items-center justify-between p-3 border rounded-md hover:bg-gray-50 cursor-pointer">
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="shipping_method"
                            value={method.id}
                            checked={selectedShipping?.id === method.id}
                            onChange={() => handleShippingMethodChange(method)}
                            className="mr-3"
                          />
                          <div>
                            <p className="font-medium">{method.name}</p>
                            {method.description && (
                              <p className="text-sm text-gray-600">{method.description}</p>
                            )}
                          </div>
                        </div>
                        <p className="font-semibold">{method.cost} EGP</p>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 py-2">No shipping methods available</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method
                </label>
                <select
                  name="payment_type"
                  value={formData.payment_type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="cash_payment">Cash on Delivery</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white py-3 px-6 rounded-lg font-medium flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Processing Order...
                  </>
                ) : (
                  <>
                    Place Order
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
