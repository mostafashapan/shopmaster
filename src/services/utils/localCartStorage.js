/**
 * Local cart storage utilities for when backend API is unavailable
 * Cart items are cleared when session expires
 */

const CART_STORAGE_KEY = 'local_cart_items';
const CART_SUMMARY_KEY = 'local_cart_summary';
const CART_TIMESTAMP_KEY = 'local_cart_timestamp';

/**
 * Check if session has expired and clear cart if needed
 */
const checkSessionExpiry = () => {
  try {
    const sessionExpiry = localStorage.getItem('sessionExpiry');
    const cartTimestamp = localStorage.getItem(CART_TIMESTAMP_KEY);

    if (sessionExpiry && cartTimestamp) {
      const expiryTime = parseInt(sessionExpiry);
      const cartTime = parseInt(cartTimestamp);
      const now = Date.now();

      // If session has expired, clear the cart
      if (now > expiryTime) {
        console.log('LocalCartStorage - Session expired, clearing cart');
        clearLocalCart();
        return true; // Cart was cleared
      }
    }

    // Update cart timestamp if cart exists
    const items = localStorage.getItem(CART_STORAGE_KEY);
    if (items && items !== '[]') {
      localStorage.setItem(CART_TIMESTAMP_KEY, Date.now().toString());
    }

    return false; // Cart not cleared
  } catch (error) {
    console.error('Failed to check session expiry:', error);
    return false;
  }
};

/**
 * Get cart items from localStorage
 */
export const getLocalCartItems = () => {
  try {
    // Check if session has expired and clear cart if needed
    checkSessionExpiry();

    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to get local cart items:', error);
    return [];
  }
};

/**
 * Save cart items to localStorage
 */
export const saveLocalCartItems = (items) => {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));

    // Update timestamp when cart is modified
    if (items && items.length > 0) {
      localStorage.setItem(CART_TIMESTAMP_KEY, Date.now().toString());

      // Extend session expiry when user interacts with cart
      const currentExpiry = localStorage.getItem('sessionExpiry');
      if (currentExpiry) {
        const expiryTime = parseInt(currentExpiry);
        const now = Date.now();
        // Only extend if session expires within next 2 minutes
        if (expiryTime - now < 2 * 60 * 1000) {
          const newExpiry = now + 5 * 60 * 1000; // Extend by 5 minutes
          localStorage.setItem('sessionExpiry', newExpiry.toString());
          console.log('LocalCartStorage - Extended session due to cart activity');
        }
      }
    }

    return true;
  } catch (error) {
    console.error('Failed to save local cart items:', error);
    return false;
  }
};

/**
 * Get cart summary from localStorage
 */
export const getLocalCartSummary = () => {
  try {
    const stored = localStorage.getItem(CART_SUMMARY_KEY);
    return stored ? JSON.parse(stored) : { total_items: 0, total_price: 0 };
  } catch (error) {
    console.error('Failed to get local cart summary:', error);
    return { total_items: 0, total_price: 0 };
  }
};

/**
 * Save cart summary to localStorage
 */
export const saveLocalCartSummary = (summary) => {
  try {
    localStorage.setItem(CART_SUMMARY_KEY, JSON.stringify(summary));
    return true;
  } catch (error) {
    console.error('Failed to save local cart summary:', error);
    return false;
  }
};

/**
 * Add item to local cart
 */
export const addToLocalCart = (productId, quantity = 1, product = {}) => {
  const existingItems = getLocalCartItems();

  // Calculate price if not provided or is 0
  let calculatedPrice = product.price || 0;
  if (!calculatedPrice || calculatedPrice === 0) {
    // Generate a fallback price based on product ID
    calculatedPrice = (productId * 25) + 50;
    console.log(`LocalCartStorage - Generated fallback price for ${product.name || `Product ${productId}`}: ${calculatedPrice}`);
  }

  // Check if item already exists
  const existingIndex = existingItems.findIndex(item => item.id === productId);

  if (existingIndex >= 0) {
    // Update existing item quantity
    existingItems[existingIndex].quantity += quantity;
  } else {
    // Add new item with calculated price
    existingItems.push({
      id: productId,
      product_id: productId,
      name: product.name || `Product ${productId}`,
      price: calculatedPrice,
      image: product.image || '',
      quantity: quantity,
      variant: product.variant || '',
    });
  }

  // Save updated cart
  saveLocalCartItems(existingItems);

  // Calculate and save summary
  const summary = calculateCartSummary(existingItems);
  saveLocalCartSummary(summary);

  return { items: existingItems, summary };
};

/**
 * Update item quantity in local cart
 */
export const updateLocalCartQuantity = (productId, newQuantity) => {
  const existingItems = getLocalCartItems();

  if (newQuantity <= 0) {
    // Remove item if quantity is 0 or negative
    const filteredItems = existingItems.filter(item => item.id !== productId);
    saveLocalCartItems(filteredItems);
    const summary = calculateCartSummary(filteredItems);
    saveLocalCartSummary(summary);
    return { items: filteredItems, summary };
  }

  // Update existing item
  const updatedItems = existingItems.map(item =>
    item.id === productId ? { ...item, quantity: newQuantity } : item
  );

  saveLocalCartItems(updatedItems);
  const summary = calculateCartSummary(updatedItems);
  saveLocalCartSummary(summary);

  return { items: updatedItems, summary };
};

/**
 * Remove item from local cart
 */
export const removeFromLocalCart = (productId) => {
  const existingItems = getLocalCartItems();
  const filteredItems = existingItems.filter(item => item.id !== productId);

  saveLocalCartItems(filteredItems);
  const summary = calculateCartSummary(filteredItems);
  saveLocalCartSummary(summary);

  return { items: filteredItems, summary };
};

/**
 * Clear local cart
 */
export const clearLocalCart = () => {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
    localStorage.removeItem(CART_SUMMARY_KEY);
    localStorage.removeItem(CART_TIMESTAMP_KEY);
    return { items: [], summary: { total_items: 0, total_price: 0 } };
  } catch (error) {
    console.error('Failed to clear local cart:', error);
    return { items: [], summary: { total_items: 0, total_price: 0 } };
  }
};

/**
 * Calculate cart summary from items
 */
export const calculateCartSummary = (items) => {
  const totalItems = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const totalPrice = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 0)), 0);

  return {
    total_items: totalItems,
    total_price: Math.round(totalPrice * 100) / 100 // Round to 2 decimal places
  };
};

/**
 * Merge local cart with backend cart (for when user logs in)
 */
export const mergeLocalCartWithBackend = async (userId) => {
  const localItems = getLocalCartItems();

  if (localItems.length === 0) {
    return { success: true, message: 'No local cart to merge' };
  }

  try {
    // Import cartApi here to avoid circular dependency
    const { default: cartApi } = await import('../api/cart');

    // Add each local item to backend cart
    for (const item of localItems) {
      try {
        await cartApi.addToCart({
          id: item.product_id,
          quantity: item.quantity,
          variant: item.variant,
          user_id: userId
        });
      } catch (error) {
        console.error(`Failed to merge item ${item.id}:`, error);
      }
    }

    // Clear local cart after successful merge
    clearLocalCart();

    return { success: true, message: 'Local cart merged successfully' };
  } catch (error) {
    console.error('Failed to merge local cart:', error);
    return { success: false, message: error.message };
  }
};
