import axiosClient from "../axiosConfig";
import {
  getLocalCartItems,
  saveLocalCartItems,
  getLocalCartSummary,
  saveLocalCartSummary,
  addToLocalCart,
  updateLocalCartQuantity,
  removeFromLocalCart,
  clearLocalCart,
  calculateCartSummary
} from "../utils/localCartStorage";

// Helper functions for user management
const getUserId = () => {
  return localStorage.getItem("UserId");
};

const getToken = () => {
  return localStorage.getItem("UserToken");
};

const cartApi = {
  /**
   * Get cart contents - Updated to match Laravel API
   * GET /api/cart
   */
  getCart: async () => {
    try {
      console.log("Cart API - Getting cart contents");
      const token = getToken();

      const response = await axiosClient.get("/cart", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      console.log("Cart API - Cart response:", response.data);

      // Handle Laravel API response format (based on API documentation)
      let items = [];
      let summary = {};

      if (response.data?.success && response.data?.data) {
        // Extract cart items - check multiple possible structures
        if (response.data.data?.cartItems) {
          items = response.data.data.cartItems;
        } else if (response.data.data?.cart?.cartItems) {
          items = response.data.data.cart.cartItems;
        } else if (response.data.items) {
          items = response.data.items;
        } else if (response.items) {
          items = response.items;
        }

        // Extract summary data from the documented API structure
        summary = {
          subtotal: response.data.data?.subtotal || 0,
          discount: response.data.data?.discount || 0,
          shipping_cost: response.data.data?.shipping_cost || 0,
          total: response.data.data?.total || 0,
          item_count: response.data.data?.item_count || 0,
          total_price: response.data.data?.total || 0,
          total_items: response.data.data?.item_count || 0
        };

        // Save to local storage for persistence (only if items exist)
        if (items.length > 0) {
          saveLocalCartItems(items);
        }
      }

      return {
        data: items,
        items: items,
        summary: summary,
        cart: response.data.data?.cart || null, // Include the cart object for coupon_id access
        ...response.data
      };
    } catch (error) {
      console.error("Cart API - Backend cart retrieval failed:", error);

      // Fallback to local storage
      console.log("Cart API - Using local cart storage as fallback");
      const localItems = getLocalCartItems();

      // Calculate local summary for fallback
      const localSummary = {
        subtotal: 0,
        discount: 0,
        shipping_cost: 0,
        total: 0,
        item_count: localItems.length,
        total_price: 0,
        total_items: localItems.length
      };

      // Calculate totals from local items (assuming they have price data)
      if (localItems.length > 0) {
        localSummary.subtotal = localItems.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * (item.quantity || 1), 0);
        localSummary.total = localSummary.subtotal;
        localSummary.total_price = localSummary.total;
      }

      return {
        data: localItems,
        items: localItems,
        summary: localSummary,
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Add item to cart by product ID
   * Fetches product details and adds to cart with calculated price
   */
  addToCartById: async (productId, quantity = 1, productData = null) => {
    try {
      console.log("Cart API - Adding to cart by product ID:", productId);

      // If product data is not provided, fetch it from the API
      let product = productData;
      if (!product && productId) {
        try {
          const response = await axiosClient.get(`/products/${productId}`);
          if (response.data && response.data.data) {
            product = response.data.data;
          } else if (response.data) {
            product = response.data;
          }
        } catch (error) {
          console.error("Cart API - Failed to fetch product details:", error);
          throw new Error(`Product with ID ${productId} not found`);
        }
      }

      if (!product) {
        throw new Error(`Product with ID ${productId} not found`);
      }

      // Extract price - use calculable_price if available, otherwise parse main_price
      let price = product.calculable_price;
      if (!price && product.main_price) {
        // Parse price from string like "228,86$" to number
        price = parseFloat(product.main_price.replace(/[^\d.,]/g, '').replace(',', '.'));
      }
      if (!price) {
        price = 0;
      }

      // Prepare cart data
      const cartData = {
        id: productId,
        quantity: quantity,
        name: product.name || `Product ${productId}`,
        price: price,
        image: product.thumbnail_image || product.photos?.[0]?.path || '',
        variant: product.variant || '',
        product: product // Include full product data for reference
      };

      console.log("Cart API - Prepared cart data:", cartData);

      // Use existing addToCart method
      return await cartApi.addToCart(cartData);
    } catch (error) {
      console.error("Cart API - Failed to add to cart by ID:", error);
      throw error;
    }
  },

  /**
   * Add item to cart - Updated to match Laravel API
   * POST /api/cart/add
   */
  addToCart: async (cartData) => {
    try {
      const token = getToken();

      const payload = {
        product_id: cartData.id,
        quantity: cartData.quantity || 1
      };

      console.log("Cart API - Adding to cart:", payload);

      // Try the backend API first
      let response;
      try {
        response = await axiosClient.post("/cart/add", payload, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
      } catch (error) {
        console.error("Cart API - Backend add to cart failed:", error);

        // Fallback to local storage
        console.log("Cart API - Using local storage as fallback for add to cart");

        const productInfo = {
          id: cartData.id,
          name: cartData.name || `Product ${cartData.id}`,
          price: cartData.price || 0,
          image: cartData.image || '',
          variant: cartData.variant || '',
        };

        const result = addToLocalCart(cartData.id, cartData.quantity, productInfo);

        return {
          result: true,
          message: 'Product added to local cart',
          data: result.items,
          summary: result.summary
        };
      }

      console.log("Cart API - Add to cart response:", response.data);

      // If backend call succeeded, also update local storage
      if (response.data && response.data.result) {
        const productInfo = {
          id: cartData.id,
          name: cartData.name || `Product ${cartData.id}`,
          price: cartData.price || 0,
          image: cartData.image || '',
          variant: cartData.variant || '',
        };

        addToLocalCart(cartData.id, cartData.quantity, productInfo);
      }

      return response.data;
    } catch (error) {
      console.error("Cart API - Failed to add to cart:", error);
      throw error;
    }
  },

  /**
   * Remove item from cart - Updated to match Laravel API
   * DELETE /api/cart/remove (sends product_id in request body)
   */
  removeFromCart: async (productId) => {
    try {
      const token = getToken();

      const response = await axiosClient.delete(`/cart/remove`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        data: { product_id: productId }
      });

      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Clear entire cart - Updated to match Laravel API
   * POST /api/cart/clear
   */
  clearCart: async () => {
    try {
      const token = getToken();

      const response = await axiosClient.post("/cart/clear", {}, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Apply coupon to cart - Updated to match Laravel API
   * POST /api/cart/apply-coupon
   */
  applyCoupon: async (couponCode) => {
    try {
      const token = getToken();

      const response = await axiosClient.post("/cart/apply-coupon", {
        coupon_code: couponCode
      }, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Set shipping method - Updated to match Laravel API
   * POST /api/cart/set-shipping
   */
  setShippingMethod: async (shippingMethodId) => {
    try {
      const token = getToken();

      if (!token) {
        throw new Error("Authentication required to set shipping method");
      }

      const response = await axiosClient.post("/cart/set-shipping", {
        shipping_method_id: shippingMethodId
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log("Cart API - Set shipping method response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Cart API - Set shipping method error:", error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Merge guest cart with user account
   * This function moves items from local storage to the user's cart after login
   */
  mergeGuestCart: async (guestUserId) => {
    try {
      console.log("Cart API - Merging guest cart:", guestUserId);

      // Get local cart items
      const localItems = getLocalCartItems();

      if (!localItems || localItems.length === 0) {
        console.log("Cart API - No local cart items to merge");
        return { success: true, message: "No items to merge" };
      }

      console.log("Cart API - Found local cart items:", localItems.length);

      // Add each local item to the user's cart
      const results = [];
      for (const item of localItems) {
        try {
          console.log("Cart API - Adding item to user cart:", item.id, "quantity:", item.quantity);

          // Use the existing addToCart function but with user authentication
          const response = await cartApi.addToCart({
            id: item.id,
            quantity: item.quantity || 1,
            name: item.name,
            price: item.price || 0,
            image: item.image || '',
            variant: item.variant || ''
          });

          results.push({ success: true, itemId: item.id });
        } catch (error) {
          console.error("Cart API - Failed to add item:", item.id, error);
          results.push({ success: false, itemId: item.id, error: error.message });
        }
      }

      // Clear local cart after successful merge
      const successCount = results.filter(r => r.success).length;
      if (successCount > 0) {
        clearLocalCart();
        console.log("Cart API - Guest cart merged successfully, cleared local storage");
      }

      return {
        success: true,
        message: `Successfully merged ${successCount} out of ${localItems.length} items`,
        results: results
      };

    } catch (error) {
      console.error("Cart API - Failed to merge guest cart:", error);
      throw error;
    }
  },

  /**
   * Get cart summary (total items, total price) - Updated to match Laravel API
   * GET /api/cart (summary is included in cart response)
   */
  getCartSummary: async () => {
    try {
      console.log("Cart API - Getting cart summary");
      const token = getToken();

      // Get cart data which includes summary
      const cartResponse = await axiosClient.get("/cart", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      console.log("Cart API - Cart summary response:", cartResponse.data);

      let summary = { total_items: 0, total_price: 0 };

      if (cartResponse.data?.data?.summary) {
        summary = cartResponse.data.data.summary;
      } else if (cartResponse.data?.summary) {
        summary = cartResponse.data.summary;
      }

      // Save to local storage for persistence
      if (summary.total_price !== undefined) {
        saveLocalCartSummary(summary);
      }

      return {
        summary: summary,
        total_items: summary.total_items,
        total_price: summary.total_price,
        grand_total: `${summary.total_price} EGP`,
        grand_total_value: summary.total_price,
        ...cartResponse.data
      };
    } catch (error) {
      console.error("Cart API - Backend cart summary failed:", error);

      // Fallback to local storage
      console.log("Cart API - Using local cart summary as fallback");
      const localSummary = getLocalCartSummary();

      return {
        summary: localSummary,
        total_items: localSummary.total_items,
        total_price: localSummary.total_price,
        grand_total: `${localSummary.total_price} EGP`,
        grand_total_value: localSummary.total_price
      };
    }
  },
};

// Coupon API functions
export const couponApi = {
  /**
   * Validate coupon - Updated to match Laravel API
   * POST /api/coupons/validate
   */
  validateCoupon: async (couponCode, cartTotal) => {
    try {
      console.log("Coupon API - Validating coupon:", couponCode, "with cart total:", cartTotal);
      const response = await axiosClient.post("/coupons/validate", {
        code: couponCode,
        cart_total: cartTotal
      });

      console.log("Coupon API - Validation response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Coupon API - Validation error:", error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Apply coupon to cart - Alternative endpoint
   * POST /api/cart/apply-coupon
   */
  applyCouponToCart: async (couponCode) => {
    try {
      console.log("Coupon API - Applying coupon to cart:", couponCode);
      const token = getToken();

      if (!token) {
        throw new Error("Authentication required to apply coupons");
      }

      const response = await axiosClient.post("/cart/apply-coupon", {
        coupon_code: couponCode.toUpperCase()
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      console.log("Coupon API - Apply response:", response.data);
      console.log("Coupon API - Response status:", response.status);
      return response.data;
    } catch (error) {
      console.error("Coupon API - Apply error:", error.response?.data || error.message);
      console.error("Coupon API - Error status:", error.response?.status);
      console.error("Coupon API - Error data:", error.response?.data);
      console.error("Coupon API - Full error details:", error.response || error);
      throw error;
    }
  },

  /**
   * Get all coupons
   * GET /api/coupons
   */
  getCoupons: async () => {
    try {
      const response = await axiosClient.get("/coupons");
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Debug coupon by code
   * GET /api/coupons/debug/{code}
   */
  debugCoupon: async (couponCode) => {
    try {
      console.log("Coupon API - Debugging coupon:", couponCode);
      const response = await axiosClient.get(`/coupons/debug/${couponCode.toUpperCase()}`);
      console.log("Coupon API - Debug response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Coupon API - Debug error:", error.response?.data || error.message);
      throw error;
    }
  }
};

// Shipping Methods API functions
export const shippingApi = {
  /**
   * Get all shipping methods - Updated to match Laravel API
   * GET /api/shipping-methods
   */
  getShippingMethods: async () => {
    try {
      const response = await axiosClient.get("/shipping-methods");
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

export default cartApi;
