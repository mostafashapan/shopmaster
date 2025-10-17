import axiosClient from "../axiosConfig";

// Users API functions - Updated to match Laravel API
export const usersApi = {
  /**
   * Get all users (admin only)
   * GET /api/users
   */
  getUsers: async () => {
    try {
      const response = await axiosClient.get("/users");
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Get user by ID
   * GET /api/users/{id}
   */
  getUserById: async (id) => {
    try {
      const response = await axiosClient.get(`/users/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Update user profile
   * PUT /api/users/{id}
   */
  updateUser: async (id, userData) => {
    try {
      const response = await axiosClient.put(`/users/${id}`, userData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Delete user (soft delete)
   * DELETE /api/users/{id}
   */
  deleteUser: async (id) => {
    try {
      const response = await axiosClient.delete(`/users/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

export default usersApi;
