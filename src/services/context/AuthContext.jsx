import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { getCurrentUser, loginApi, logoutApi } from "../api/auth";
import axiosClient from "../../utils/axiosClient";
import { useToast } from "../../components/common/ToastContainer";

const AuthContext = createContext();

// Session timeout duration in milliseconds (20 minutes)
const SESSION_TIMEOUT = 20 * 60 * 1000;

// Warning time before session expires (2 minutes before expiry)
const SESSION_WARNING_TIME = 2 * 60 * 1000;

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuth, setIsAuth] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpiry, setSessionExpiry] = useState(null);
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const logoutTimerRef = useRef(null);
  const warningTimerRef = useRef(null);
  const { success, error, info } = useToast();

  // Utility function to check if session is expired
  const isSessionExpired = (expiryTime) => {
    return expiryTime && Date.now() > expiryTime;
  };

  // Utility function to set logout timer
  const setLogoutTimer = (expiryTime) => {
    // Clear existing timers
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
    }
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
    }

    // Set warning timer (1 minute before expiry)
    const timeUntilWarning = expiryTime - Date.now() - SESSION_WARNING_TIME;
    if (timeUntilWarning > 0) {
      warningTimerRef.current = setTimeout(() => {
        console.log("AuthContext - Session expiring soon, showing warning");
        setShowSessionWarning(true);
      }, timeUntilWarning);
    }

    // Set logout timer
    const timeUntilExpiry = expiryTime - Date.now();
    if (timeUntilExpiry > 0) {
      logoutTimerRef.current = setTimeout(() => {
        console.log("AuthContext - Session expired, logging out automatically");
        handleSessionExpiry();
      }, timeUntilExpiry);
    }
  };

  // Handle session expiry
  const handleSessionExpiry = () => {
    localStorage.removeItem("UserToken");
    localStorage.removeItem("UserId");
    localStorage.removeItem("sessionExpiry");

    // Clear local cart when session expires
    try {
      const { clearLocalCart } = require("../utils/localCartStorage");
      clearLocalCart();
    } catch (error) {
      console.error("Failed to clear local cart during session expiry:", error);
    }

    setCurrentUser(null);
    setIsAuth(false);
    setSessionExpiry(null);
    setShowSessionWarning(false);

    // Clear the timers
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }

    info("Your session has expired. Please log in again to continue.", 5000);
  };

  // Extend session for another 20 minutes
  const extendSession = () => {
    const newExpiryTime = Date.now() + SESSION_TIMEOUT;
    localStorage.setItem("sessionExpiry", newExpiryTime.toString());
    setSessionExpiry(newExpiryTime);
    setLogoutTimer(newExpiryTime);
    setShowSessionWarning(false);
    success("Session extended for another 20 minutes", 3000);
    console.log("AuthContext - Session extended for another 20 minutes");
  };

  // Dismiss session warning without extending
  const dismissSessionWarning = () => {
    setShowSessionWarning(false);
  };

  useEffect(() => {
    // Check if user is already logged in on app start
    const checkAuthStatus = async () => {
      console.log("AuthContext - Checking authentication status");
      const token = localStorage.getItem("UserToken");
      const userId = localStorage.getItem("UserId");
      const storedSessionExpiry = localStorage.getItem("sessionExpiry");

      // Initialize session expiry for guest users if not exists
      if (!storedSessionExpiry) {
        const guestSessionExpiry = Date.now() + SESSION_TIMEOUT;
        localStorage.setItem("sessionExpiry", guestSessionExpiry.toString());
        setSessionExpiry(guestSessionExpiry);
        setLogoutTimer(guestSessionExpiry);
        console.log("AuthContext - Initialized guest session expiry");
      }

      if (token && userId && storedSessionExpiry) {
        const expiryTime = parseInt(storedSessionExpiry);

        // Check if session has expired
        if (isSessionExpired(expiryTime)) {
          console.log("AuthContext - Session expired, clearing stored data");
          handleSessionExpiry();
        } else {
          console.log("AuthContext - Found valid token, validating...");
          try {
            // Get current user data (axios interceptor will add auth header)
            const userData = await getCurrentUser();
            console.log("AuthContext - User data retrieved:", userData);
            setCurrentUser(userData);
            setIsAuth(true);
            setSessionExpiry(expiryTime);

            // Set up the logout timer for remaining time
            setLogoutTimer(expiryTime);
          } catch (error) {
            console.error("AuthContext - Token validation failed:", error);
            // Token is invalid or API not available, remove it
            handleSessionExpiry();
          }
        }
      } else if (token && userId) {
        // Token exists but no session expiry (legacy session), set expiry and continue
        console.log("AuthContext - Legacy session detected, setting expiry");
        const newExpiryTime = Date.now() + SESSION_TIMEOUT;
        localStorage.setItem("sessionExpiry", newExpiryTime.toString());
        setSessionExpiry(newExpiryTime);
        setLogoutTimer(newExpiryTime);

        try {
          const userData = await getCurrentUser();
          setCurrentUser(userData);
          setIsAuth(true);
        } catch (error) {
          console.error("AuthContext - Legacy token validation failed:", error);
          handleSessionExpiry();
        }
      } else {
        console.log("AuthContext - No existing token found");
      }
      setLoading(false);
    };

    checkAuthStatus();
  }, []);

  const login = async (credentials) => {
    try {
      console.log("AuthContext - Attempting login with credentials:", credentials);
      const response = await loginApi(credentials);

      // Handle Laravel API response format
      const token = response.data?.token || response.token;
      const user = response.data?.user || response.user;

      if (!token || !user) {
        throw new Error("Invalid response format from server");
      }

      console.log("AuthContext - Login successful, storing token");

      // Check if there's a guest cart to merge
      const guestUserId = localStorage.getItem("UserId");
      const guestToken = localStorage.getItem("UserToken");

      // If user was a guest (no token but has guest ID), merge guest cart
      if (!guestToken && guestUserId && guestUserId.startsWith('temp_')) {
        try {
          console.log("AuthContext - Merging guest cart with user account");
          // Import cartApi dynamically to avoid circular dependency
          const { default: cartApi } = await import("../api/cart");
          await cartApi.mergeGuestCart(guestUserId);
          console.log("AuthContext - Guest cart merged successfully");
        } catch (mergeError) {
          console.error("AuthContext - Failed to merge guest cart:", mergeError);
          // Continue with login even if merge fails
        }
      }

      // Store token, user data, and session expiry
      localStorage.setItem("UserToken", token);
      localStorage.setItem("UserId", user.id);

      // Set session expiry for 20 minutes from now
      const expiryTime = Date.now() + SESSION_TIMEOUT;
      localStorage.setItem("sessionExpiry", expiryTime.toString());

      // Axios interceptor will automatically include the token in future requests
      setCurrentUser(user);
      setIsAuth(true);
      setSessionExpiry(expiryTime);

      // Set up automatic logout timer
      setLogoutTimer(expiryTime);

      success(`Welcome back, ${user.name || user.email || 'User'}! Your session will last for 20 minutes.`, 4000);

      return response;
    } catch (error) {
      console.error("AuthContext - Login failed:", error);
      // Show user-friendly error message
      const errorMessage = error.response?.data?.message || error.message || "Login failed. Please check your credentials and try again.";
      throw new Error(errorMessage);
    }
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch (error) {
      // Continue with logout even if API call fails
      console.error("Logout API call failed:", error);
    } finally {
      // Clear local storage and state
      localStorage.removeItem("UserToken");
      localStorage.removeItem("UserId");
      localStorage.removeItem("sessionExpiry");

      // Clear local cart when logging out
      try {
        const { clearLocalCart } = await import("../utils/localCartStorage");
        clearLocalCart();
      } catch (error) {
        console.error("Failed to clear local cart during logout:", error);
      }

      // Clear the timers
      if (logoutTimerRef.current) {
        clearTimeout(logoutTimerRef.current);
        logoutTimerRef.current = null;
      }
      if (warningTimerRef.current) {
        clearTimeout(warningTimerRef.current);
        warningTimerRef.current = null;
      }

      // Axios interceptor will handle token cleanup automatically
      setCurrentUser(null);
      setIsAuth(false);
      setSessionExpiry(null);
      setShowSessionWarning(false);
    }
  };

  const value = {
    isAuth,
    currentUser,
    loading,
    sessionExpiry,
    showSessionWarning,
    login,
    logout,
    extendSession,
    dismissSessionWarning,
    setIsAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
