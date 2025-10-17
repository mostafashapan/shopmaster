import axios from "axios";
import axiosClient from "../axiosConfig";

// Categories API functions - Updated to match Laravel API
export const categoriesApi = {
  /**
   * Get all categories
   * GET /api/categories (public endpoint - no auth required)
   */
  getCategories: async () => {
    try {
      const response = await axios.get("http://127.0.0.1:8000/api/categories");
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get category by ID
   * GET /api/categories/{id} (public endpoint - no auth required)
   */
  getCategoryById: async (id) => {
    try {
      const response = await axios.get(`http://127.0.0.1:8000/api/categories/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Create category
   * POST /api/categories (requires authentication)
   */
  createCategory: async (categoryData) => {
    try {
      const response = await axiosClient.post("/categories", categoryData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Update category
   * PUT /api/categories/{id} (requires authentication)
   */
  updateCategory: async (id, categoryData) => {
    try {
      const response = await axiosClient.put(`/categories/${id}`, categoryData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Delete category
   * DELETE /api/categories/{id} (requires authentication)
   */
  deleteCategory: async (id) => {
    try {
      const response = await axiosClient.delete(`/categories/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

export default categoriesApi;
