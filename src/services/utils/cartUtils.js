import { showSuccess, showError, showInfo } from "./toast";
import cartApi from "../api/cart";

/**
 * Calculate cart totals consistently between frontend and backend
 * @param {Array} cartItems - Array of cart items
 * @param {Object} coupon - Applied coupon object
 * @param {Object} shippingMethod - Selected shipping method
 * @returns {Object} Calculated totals
 */
export const calculateCartTotals = (cartItems = [], coupon = null, shippingMethod = null) => {
  console.log("Calculating cart totals:", { cartItems: cartItems.length, coupon: !!coupon, shippingMethod: !!shippingMethod });

  // Calculate subtotal from cart items (same logic as backend)
  const subtotal = cartItems.reduce((sum, item) => {
    // Extract price using same logic as backend
    let price = 0;
    if (item.price) {
      price = parseFloat(item.price);
    } else if (item.product?.price) {
      price = parseFloat(item.product.price);
    } else if (item.product?.main_price) {
      price = parseFloat(item.product.main_price.replace(/[^\d.,]/g, '').replace(',', '.'));
    } else if (item.product?.calculable_price) {
      price = parseFloat(item.product.calculable_price);
    }

    const quantity = item.quantity || 1;
    console.log(`Item calculation: ${item.name || item.product?.name} - Price: ${price}, Quantity: ${quantity}, Subtotal: ${price * quantity}`);
    return sum + (price * quantity);
  }, 0);

  // Calculate discount
  let discount = 0;
  if (coupon && coupon.discount_type) {
    if (coupon.discount_type === 'percent') {
      discount = subtotal * (parseFloat(coupon.discount_value) / 100);
    } else if (coupon.discount_type === 'fixed') {
      discount = Math.min(parseFloat(coupon.discount_value), subtotal);
    }
  }

  // Calculate shipping cost
  const shippingCost = shippingMethod ? parseFloat(shippingMethod.cost) || 0 : 0;

  // Calculate final total (same logic as backend)
  const total = Math.max(0, subtotal - discount + shippingCost);

  console.log("Cart totals calculated:", {
    subtotal: subtotal,
    discount: discount,
    shipping_cost: shippingCost,
    total: total
  });

  return {
    subtotal: subtotal,
    discount: discount,
    shipping_cost: shippingCost,
    total: total,
    item_count: cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
  };
};

/**
 * Cart-specific utility functions for notifications and operations
 */

/**
 * Get current cart items for stock checking
 */
export const getCartItems = async () => {
  try {
    const response = await cartApi.getCart();
    return response;
  } catch (error) {
    console.error("Failed to get cart items for stock check:", error);
    return null;
  }
};

/**
 * Handle add to cart with stock checking
 * @param {object} product - Product object
 * @param {string} variant - Product variant (optional)
 * @param {string} userId - User ID
 * @param {number} quantity - Quantity to add
 * @param {boolean} showToast - Whether to show toast notifications
 */
export const handleAddToCart = async (product, variant, userId, quantity, showToast = true) => {
  if (!userId) {
    if (showToast) {
      showError("User is not logged in");
    }
    throw new Error("User is not logged in");
  }

  try {
    // Read current cart and enforce stock limit
    const currentCart = await getCartItems();
    const items = currentCart?.items || currentCart?.data?.cartItems || [];
    const existingCartItem = items?.find(
      item => item.product_id === product.id && (!variant || item.variation === variant)
    );

    const existingQuantity = existingCartItem ? existingCartItem.quantity : 0;
    const totalRequestedQuantity = existingQuantity + quantity;

    console.log("Stock check:", {
      product: product.name,
      currentStock: product.current_stock,
      existingQuantity,
      requestedQuantity: quantity,
      totalRequested: totalRequestedQuantity
    });

    if (totalRequestedQuantity > product.current_stock) {
      const errorMessage = `Only ${product.current_stock} items available in stock`;
      if (showToast) {
        showError(errorMessage);
      }
      throw new Error(errorMessage);
    }

    const cartData = {
      id: product.id,
      variant: variant || "",
      user_id: userId,
      quantity: quantity || 1,
    };

    const response = await cartApi.addToCart(cartData);
    return response;
  } catch (error) {
    console.error("handleAddToCart failed:", error);
    if (showToast && error.message !== "User is not logged in") {
      showError(error.message || "Failed to add item to cart");
    }
    throw error;
  }
};

/**
 * Show cart summary toast with current cart count
 * @param {object} summary - Cart summary object with total_items and total_price
 */
export const showCartSummaryToast = (summary) => {
  if (!summary || !summary.total_items) {
    showInfo("Your cart is empty");
    return;
  }

  const itemText = summary.total_items === 1 ? "item" : "items";
  showInfo(`Cart: ${summary.total_items} ${itemText} (${summary.total_price} EGP)`);
};

/**
 * Show success toast when item is added to cart
 * @param {string} productName - Name of the product added
 * @param {number} quantity - Quantity added
 * @param {boolean} openSideCart - Whether to open the side cart
 */
export const showAddToCartSuccess = (productName, quantity = 1, openSideCart = true) => {
  const quantityText = quantity > 1 ? ` (${quantity})` : "";
  showSuccess(`${productName}${quantityText} added to cart!`);

  // Open side cart if requested
  if (openSideCart) {
    setTimeout(() => {
      openSideCartDrawer();
    }, 100);
  }
};

/**
 * Show error toast when add to cart fails
 * @param {string} message - Error message
 */
export const showAddToCartError = (message = "Failed to add item to cart") => {
  showError(message);
};

/**
 * Show success toast when item quantity is updated
 * @param {string} productName - Name of the product
 * @param {number} newQuantity - New quantity
 */
export const showQuantityUpdateSuccess = (productName, newQuantity) => {
  showSuccess(`${productName} quantity updated to ${newQuantity}`);
};

/**
 * Show error toast when quantity update fails
 * @param {string} message - Error message
 */
export const showQuantityUpdateError = (message = "Failed to update quantity") => {
  showError(message);
};

/**
 * Show success toast when item is removed from cart
 * @param {string} productName - Name of the product removed
 */
export const showRemoveFromCartSuccess = (productName) => {
  showSuccess(`${productName} removed from cart`);
};

/**
 * Show error toast when remove from cart fails
 * @param {string} message - Error message
 */
export const showRemoveFromCartError = (message = "Failed to remove item") => {
  showError(message);
};

/**
 * Show success toast when cart is cleared
 */
export const showClearCartSuccess = () => {
  showSuccess("Cart cleared successfully");
};

/**
 * Show error toast when clear cart fails
 * @param {string} message - Error message
 */
export const showClearCartError = (message = "Failed to clear cart") => {
  showError(message);
};

/**
 * Open the side cart drawer by clicking the hidden button
 */
export const openSideCartDrawer = () => {
  // Delay slightly to ensure DOM is ready
  setTimeout(() => {
    const sideCartBtn = document.getElementById("side_cart_btn");
    if (sideCartBtn) {
      sideCartBtn.click();
    }
  }, 100);
};

/**
 * Close the side cart drawer
 */
export const closeSideCartDrawer = () => {
  setTimeout(() => {
    const sideCartBtn = document.getElementById("side_cart_btn");
    if (sideCartBtn) {
      sideCartBtn.click(); // Clicking again should close it
    }
  }, 100);
};

/**
 * Format cart summary for display
 * @param {object} summary - Cart summary object
 * @returns {string} Formatted summary string
 */
export const formatCartSummary = (summary) => {
  if (!summary || !summary.total_items) {
    return "Cart is empty";
  }

  const itemText = summary.total_items === 1 ? "item" : "items";
  return `${summary.total_items} ${itemText} • ${summary.total_price} EGP`;
};

/**
 * Check if cart has items
 * @param {object} summary - Cart summary object
 * @returns {boolean} True if cart has items
 */
export const hasCartItems = (summary) => {
  return summary && summary.total_items && summary.total_items > 0;
};

/**
 * Get cart item count
 * @param {object} summary - Cart summary object
 * @returns {number} Number of items in cart
 */
export const getCartItemCount = (summary) => {
  return summary && summary.total_items ? summary.total_items : 0;
};

/**
 * Add product to cart by product ID and calculate total price
 * @param {number} productId - Product ID
 * @param {number} quantity - Quantity to add (default: 1)
 * @param {object} productData - Optional product data (if already available)
 * @param {boolean} showToast - Whether to show toast notifications (default: true)
 * @returns {Promise<object>} Response with cart items and calculated total price
 */
export const addProductByIdAndCalculateTotal = async (productId, quantity = 1, productData = null, showToast = true) => {
  try {
    console.log("Cart Utils - Adding product by ID:", { productId, quantity, hasProductData: !!productData });

    // Import Redux store and dispatch function
    const { store } = await import('../../redux/store');
    const { addToCartByProductId } = await import('../../redux/cartSlice');

    // Dispatch the action to add product by ID
    const result = await store.dispatch(addToCartByProductId({
      productId,
      quantity,
      productData
    }));

    if (result.error) {
      throw new Error(result.error.message || 'Failed to add product to cart');
    }

    const response = result.payload;

    if (showToast && response) {
      const itemText = quantity === 1 ? 'item' : 'items';
      showSuccess(`Added ${quantity} ${itemText} to cart`);
    }

    // Return response with calculated total price
    return {
      success: true,
      message: `Product added to cart successfully`,
      items: response.items || response.data || [],
      summary: response.calculated_summary || response.summary || {
        total_items: quantity,
        total_price: response.total_price || 0
      },
      total_price: response.total_price || response.calculated_summary?.total_price || 0
    };

  } catch (error) {
    console.error("Cart Utils - Failed to add product by ID:", error);

    if (showToast) {
      showError(error.message || 'Failed to add product to cart');
    }

    return {
      success: false,
      message: error.message || 'Failed to add product to cart',
      error: error
    };
  }
};

/**
 * Calculate total price from cart items
 * @param {Array} items - Array of cart items
 * @returns {number} Total price rounded to 2 decimal places
 */
export const calculateTotalPrice = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) {
    return 0;
  }

  const totalPrice = items.reduce((sum, item) => {
    const price = parseFloat(item.price || 0);
    const quantity = parseInt(item.quantity || 0);
    return sum + (price * quantity);
  }, 0);

  return Math.round(totalPrice * 100) / 100;
};

/**
 * Refresh cart prices by fetching fresh product data for all items
 * @param {boolean} showToast - Whether to show toast notifications (default: true)
 * @returns {Promise<object>} Response with refreshed cart items and calculated prices
 */
export const refreshCartPricesByProductIds = async (showToast = true) => {
  try {
    console.log("Cart Utils - Refreshing cart prices by product IDs");

    // Import Redux store and dispatch function
    const { store } = await import('../../redux/store');
    const { refreshCartPricesByIds } = await import('../../redux/cartSlice');

    // Dispatch the action to refresh cart prices
    const result = await store.dispatch(refreshCartPricesByIds());

    if (result.error) {
      throw new Error(result.error.message || 'Failed to refresh cart prices');
    }

    const response = result.payload;

    if (showToast && response) {
      showSuccess(`Cart prices refreshed. Total: ${response.summary.total_price} EGP`);
    }

    // Return response with refreshed data
    return {
      success: true,
      message: 'Cart prices refreshed successfully',
      items: response.items || [],
      summary: response.summary || { total_items: 0, total_price: 0 },
      total_price: response.summary?.total_price || 0,
      refreshed_at: response.refreshed_at
    };

  } catch (error) {
    console.error("Cart Utils - Failed to refresh cart prices:", error);

    if (showToast) {
      showError(error.message || 'Failed to refresh cart prices');
    }

    return {
      success: false,
      message: error.message || 'Failed to refresh cart prices',
      error: error
    };
  }
};

/**
 * Example usage:
 *
 * // Method 1: Add product by ID (fetches product details automatically)
 * import { addProductByIdAndCalculateTotal } from './services/utils/cartUtils';
 *
 * const handleAddToCart = async (productId, quantity = 1) => {
 *   try {
 *     const result = await addProductByIdAndCalculateTotal(productId, quantity);
 *
 *     if (result.success) {
 *       console.log('Product added successfully!');
 *       console.log('Total price:', result.total_price);
 *       console.log('Cart items:', result.items);
 *       console.log('Summary:', result.summary);
 *     }
 *   } catch (error) {
 *     console.error('Failed to add product:', error);
 *   }
 * };
 *
 * // Method 2: Add product with existing product data (faster)
 * const handleAddToCartWithData = async (productData, quantity = 1) => {
 *   try {
 *     const result = await addProductByIdAndCalculateTotal(
 *       productData.id,
 *       quantity,
 *       productData // Pass existing product data
 *     );
 *
 *     if (result.success) {
 *       console.log('Product added successfully!');
 *       console.log('Total price:', result.total_price);
 *     }
 *   } catch (error) {
 *     console.error('Failed to add product:', error);
 *   }
 * };
 *
 * // Method 3: Refresh cart prices by fetching fresh product data
 * import { refreshCartPricesByProductIds } from './services/utils/cartUtils';
 *
 * const handleRefreshCartPrices = async () => {
 *   try {
 *     const result = await refreshCartPricesByProductIds();
 *
 *     if (result.success) {
 *       console.log('Cart prices refreshed!');
 *       console.log('New total price:', result.total_price);
 *       console.log('Refreshed at:', result.refreshed_at);
 *     }
 *   } catch (error) {
 *     console.error('Failed to refresh cart:', error);
 *   }
 * };
 *
 * // Method 4: Calculate total price from existing cart items
 * import { calculateTotalPrice } from './services/utils/cartUtils';
 *
 * const cartItems = [
 *   { id: 1, price: 100, quantity: 2 },
 *   { id: 2, price: 50, quantity: 1 }
 * ];
 *
 * const totalPrice = calculateTotalPrice(cartItems);
 * console.log('Total price:', totalPrice); // Output: 250
 *
 * // Method 5: Working with the provided product data format
 * const productData = {
 *   "id": 1,
 *   "name": "Naqla sehia",
 *   "main_price": "228,86$",
 *   "calculable_price": 228.86
 * };
 *
 * // Add this product to cart and calculate total
 * const result = await addProductByIdAndCalculateTotal(1, 2, productData);
 * console.log('Added 2 items, total price:', result.total_price); // Output: 457.72
 *
 * // Later, refresh all cart prices to ensure accuracy
 * const refreshResult = await refreshCartPricesByProductIds();
 * console.log('Refreshed total price:', refreshResult.total_price);
 */

/**
 * Complete cart-to-order checkout flow
 * Implements the full workflow from cart validation to order creation
 */
export const completeCheckout = async (inputCartData) => {
  try {
    console.log("Cart Utils - Starting complete checkout flow");

    // Import required APIs
    const { ordersApi } = await import('../api/orders');
    const { default: cartApi } = await import('../api/cart');

    // Step 1: Validate cart has items
    const items = inputCartData?.items || inputCartData?.data?.cartItems || [];
    if (!inputCartData || !items || items.length === 0) {
      throw new Error('Cart is empty');
    }

    // Step 2: Get current cart data to ensure it's up to date
    const currentCartResponse = await cartApi.getCart();
    const currentItems = currentCartResponse?.items || currentCartResponse?.data?.cartItems || [];
    if (!currentCartResponse || !currentItems || currentItems.length === 0) {
      throw new Error('Cart validation failed - no items found');
    }

    const currentCart = currentCartResponse;
    console.log("Cart Utils - Cart data for order creation:", {
      hasCoupon: !!currentCart.cart?.coupon_id,
      couponId: currentCart.cart?.coupon_id,
      discount: currentCart.summary?.discount,
      total: currentCart.summary?.total,
      subtotal: currentCart.summary?.subtotal,
      itemsCount: currentCart.items?.length,
      items: currentCart.items
    });
    console.log("Cart Utils - Current cart validated:", currentCart);
    console.log("Cart Utils - Cart structure debug:", {
      cart: currentCart.cart,
      data: currentCart.data,
      summary: currentCart.summary,
      items: currentCart.items
    });

    // Step 3: Create the order with coupon information
    // Get cart items for calculation and order creation
    const cartItemsForCalculation = currentCart.items || currentCart.data?.cartItems || currentCart.cartItems || [];
    const cartItemsForOrder = currentCart.items || currentCart.data?.cartItems || currentCart.cartItems || [];

    // Get coupon and shipping method from cart
    const coupon = currentCart.coupon || currentCart.cart?.coupon || null;
    const shippingMethod = currentCart.shippingMethod || currentCart.cart?.shippingMethod || null;

    // Use consistent calculation logic
    const totals = calculateCartTotals(cartItemsForCalculation, coupon, shippingMethod);

    console.log("Cart totals from calculation utility:", totals);

    console.log("Cart Utils - Cart items for order:", cartItemsForOrder);
    console.log("Cart Utils - Cart items length:", cartItemsForOrder.length);

    // Log each item for debugging
    cartItemsForOrder.forEach((item, index) => {
      console.log(`Cart Utils - Item ${index}:`, {
        id: item.id,
        product_id: item.product_id,
        name: item.name || item.product?.name,
        price: item.price || item.product?.price,
        quantity: item.quantity,
        total: (item.price || item.product?.price || 0) * (item.quantity || 1)
      });
    });

    const orderCartData = {
      coupon_id: currentCart.coupon_id || currentCart.cart?.coupon_id || currentCart.data?.coupon_id || null,
      shipping_id: currentCart.shipping_id || currentCart.cart?.shipping_id || currentCart.data?.shipping_id || null,
      cart_items: cartItemsForOrder.map(item => ({
        product_id: item.product_id || item.id,
        quantity: item.quantity || 1
      }))
    };

    console.log("Cart Utils - Creating order from cart with coupon information:");
    console.log("- Cart Total (with coupon):", totals.total);
    console.log("- Discount Amount:", totals.discount);
    console.log("- Subtotal (before discount):", totals.subtotal);
    console.log("- Coupon ID:", currentCart.cart?.coupon_id);
    console.log("- Cart Data:", orderCartData);
    console.log("- Full Cart Summary:", currentCart.summary);

    const orderResponse = await ordersApi.createOrderFromCart(orderCartData);

    if (!orderResponse.success || !orderResponse.data) {
      throw new Error(orderResponse.message || 'Failed to create order');
    }

    const order = orderResponse.data;
    console.log("Cart Utils - Order created successfully:", order);
    console.log("Cart Utils - Calculated totals:", orderResponse.calculated_totals);

    // Step 5: Clear the cart after successful order creation
    try {
      await cartApi.clearCart();
      console.log("Cart Utils - Cart cleared successfully");
    } catch (clearError) {
      console.warn("Cart Utils - Failed to clear cart after order creation:", clearError);
      // Don't fail the entire process if cart clearing fails
    }

    // Return success response
    return {
      success: true,
      message: 'Order placed successfully!',
      order: order,
      calculatedTotals: orderResponse.calculated_totals,
      orderId: order.id
    };

  } catch (error) {
    console.error("Cart Utils - Checkout flow failed:", error);

    return {
      success: false,
      message: error.message || 'Checkout process failed',
      error: error
    };
  }
};

/**
 * Example usage:
 *
 * import { completeCheckout } from './services/utils/cartUtils';
 * const result = await completeCheckout(cartData);
 * if (result.success) {
 *   // Navigate to order success page
 *   navigate('/order-success', { state: { orderId: result.orderId } });
 * } else {
 *   // Show error message
 *   showError(result.message);
 * }
 */