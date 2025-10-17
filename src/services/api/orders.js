import axiosClient from "../axiosConfig";

// Orders API functions - Updated to match Laravel API
export const ordersApi = {
  /**
   * Get all orders (admin) or user's orders
   * GET /api/orders
   */
  getOrders: async () => {
    try {
      const response = await axiosClient.get("/orders");
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get order by ID
   * GET /api/orders/{id}
   */
  getOrderById: async (id) => {
    try {
      const response = await axiosClient.get(`/orders/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Create order
   * POST /api/orders
   */
  createOrder: async (orderData) => {
    try {
      console.log("Orders API - Creating order with data:", orderData);
      const response = await axiosClient.post("/orders", orderData);
      console.log("Orders API - Order creation response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Orders API - Order creation failed:", error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Update order
   * PUT /api/orders/{id}
   */
  updateOrder: async (id, orderData) => {
    try {
      console.log("Orders API - Updating order", id, "with data:", orderData);
      const response = await axiosClient.put(`/orders/${id}`, orderData);
      console.log("Orders API - Order update response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Orders API - Order update failed:", error.response?.data || error.message);
      throw error;
    }
  },

  /**
   * Delete order (soft delete)
   * DELETE /api/orders/{id}
   */
  deleteOrder: async (id) => {
    try {
      const response = await axiosClient.delete(`/orders/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get order analytics (admin only)
   * GET /api/analytics/sales
   */
  getAnalytics: async () => {
    try {
      const response = await axiosClient.get("/analytics/sales");
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Create order items from cart items
   * POST /api/order-items
   */
  createOrderItems: async (orderId, items) => {
    try {
      const response = await axiosClient.post("/order-items", {
        order_id: orderId,
        items: items
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Create order from cart with proper validation and coupon discount calculation
   * POST /api/orders/create-from-cart
   */
  createOrderFromCart: async (cartData) => {
    try {
      console.log("Orders API - Creating order from cart with data:", cartData);
      const response = await axiosClient.post("/orders/create-from-cart", cartData);
      console.log("Orders API - Order creation from cart response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Orders API - Order creation from cart failed:", error.response?.data || error.message);
      throw error;
    }
  }
};

export default ordersApi;
