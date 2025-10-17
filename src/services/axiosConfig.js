import axios from "axios";

const axiosClient = axios.create({
  baseURL: "http://127.0.0.1:8000/api"
 
});

// Request interceptor to handle authentication
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("UserToken");

    // Include auth token for all requests if available
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth failures
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 errors for auth token issues
    if (error.response?.status === 401) {
      // Clear invalid/expired tokens and session data
      localStorage.removeItem("UserToken");
      localStorage.removeItem("UserId");
      localStorage.removeItem("sessionExpiry");
      delete axiosClient.defaults.headers.common["Authorization"];
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
