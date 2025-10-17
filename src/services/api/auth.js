import axiosClient from "../../utils/axiosClient";

// Login API function - Updated to match Laravel API
export const loginApi = async (credentials) => {
  try {
    const response = await axiosClient.post("/auth/login", credentials);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Register API function - Updated to match Laravel API
export const registerApi = async (userData) => {
  try {
    const response = await axiosClient.post("/auth/register", userData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get current user API function - Updated to match Laravel API
export const getCurrentUser = async () => {
  try {
    const response = await axiosClient.get("/auth/me");
    return response.data;
  } catch (error) {
    console.error("getCurrentUser API call failed:", error);
    throw error;
  }
};

// Logout API function - Updated to match Laravel API
export const logoutApi = async () => {
  try {
    const response = await axiosClient.post("/auth/logout");
    return response.data;
  } catch (error) {
    throw error;
  }
};
