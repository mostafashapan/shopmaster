import Toastify from "toastify-js";

/**
 * Toast notification utilities for the application
 */

// Track shown messages to prevent duplicates
const shownMessages = new Set();
const MESSAGE_COOLDOWN = 5000; // 5 seconds cooldown for same message
const messageTimestamps = new Map();

/**
 * Check if a message should be shown (not duplicate within cooldown period)
 * @param {string} message - The message to check
 * @returns {boolean} - True if message should be shown
 */
const shouldShowMessage = (message) => {
  const now = Date.now();
  const lastShown = messageTimestamps.get(message);

  if (lastShown && (now - lastShown) < MESSAGE_COOLDOWN) {
    return false; // Too soon to show the same message again
  }

  messageTimestamps.set(message, now);
  return true;
};

/**
 * Clear old message timestamps to prevent memory leaks
 */
const cleanupOldMessages = () => {
  const now = Date.now();
  const cutoffTime = now - MESSAGE_COOLDOWN;

  for (const [message, timestamp] of messageTimestamps.entries()) {
    if (timestamp < cutoffTime) {
      messageTimestamps.delete(message);
    }
  }
};

// Success toast configuration
const successConfig = {
  duration: 3000, // Increased to 3 seconds for better visibility
  gravity: "bottom",
  position: "right",
  stopOnFocus: true,
  style: {
    animation: "slideInRight 0.3s ease-out",
    background: "linear-gradient(to right, #00b09b, #96c93d)",
  },
};

// Error toast configuration
const errorConfig = {
  duration: 3000, // Increased to 3 seconds for better visibility
  gravity: "bottom",
  position: "right",
  stopOnFocus: true,
  style: {
    animation: "slideInRight 0.3s ease-out",
    background: "linear-gradient(to right, #ff5f6d, #ffc371)",
  },
};

/**
 * Show success toast
 * @param {string} message - Success message to display
 * @param {object} options - Additional Toastify options
 */
export const showSuccess = (message, options = {}) => {
  if (!shouldShowMessage(message)) {
    return null; // Return null instead of showing duplicate message
  }

  cleanupOldMessages(); // Clean up old messages periodically

  return Toastify({
    text: message,
    ...successConfig,
    ...options,
  }).showToast();
};

/**
 * Show error toast
 * @param {string} message - Error message to display
 * @param {object} options - Additional Toastify options
 */
export const showError = (message, options = {}) => {
  if (!shouldShowMessage(message)) {
    return null; // Return null instead of showing duplicate message
  }

  cleanupOldMessages(); // Clean up old messages periodically

  return Toastify({
    text: message,
    ...errorConfig,
    ...options,
  }).showToast();
};

/**
 * Show info toast
 * @param {string} message - Info message to display
 * @param {object} options - Additional Toastify options
 */
export const showInfo = (message, options = {}) => {
  if (!shouldShowMessage(message)) {
    return null; // Return null instead of showing duplicate message
  }

  cleanupOldMessages(); // Clean up old messages periodically

  return Toastify({
    text: message,
    duration: 3000,
    gravity: "bottom",
    position: "right",
    stopOnFocus: true,
    style: {
      animation: "slideInRight 0.3s ease-out",
      background: "linear-gradient(to right, #2196F3, #21CBF3)",
    },
    ...options,
  }).showToast();
};

/**
 * Show warning toast
 * @param {string} message - Warning message to display
 * @param {object} options - Additional Toastify options
 */
export const showWarning = (message, options = {}) => {
  if (!shouldShowMessage(message)) {
    return null; // Return null instead of showing duplicate message
  }

  cleanupOldMessages(); // Clean up old messages periodically

  return Toastify({
    text: message,
    duration: 3000,
    gravity: "bottom",
    position: "right",
    stopOnFocus: true,
    style: {
      animation: "slideInRight 0.3s ease-out",
      background: "linear-gradient(to right, #FF9800, #FFC107)",
    },
    ...options,
  }).showToast();
};

/**
 * Clear all message history (useful for testing or reset)
 */
export const clearMessageHistory = () => {
  shownMessages.clear();
  messageTimestamps.clear();
};
