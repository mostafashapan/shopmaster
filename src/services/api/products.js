import axiosClient from "../axiosConfig";

// Products API functions - Updated to match Laravel API
export const productsApi = {
  /**
   * Get all products
   * GET /api/products
   */
  getProducts: async (params = {}) => {
    try {
      const response = await axiosClient.get("/products", { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get product by ID
   * GET /api/products/{id}
   */
  getProductById: async (id) => {
    try {
      const response = await axiosClient.get(`/products/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Create product
   * POST /api/products
   */
  createProduct: async (productData) => {
    try {
      const response = await axiosClient.post("/products", productData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Update product
   * PUT /api/products/{id}
   */
  updateProduct: async (id, productData) => {
    try {
      const response = await axiosClient.put(`/products/${id}`, productData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Delete product
   * DELETE /api/products/{id}
   */
  deleteProduct: async (id) => {
    try {
      const response = await axiosClient.delete(`/products/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

export default productsApi;
