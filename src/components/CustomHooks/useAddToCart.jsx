import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { addToCart, fetchCartSummary, updateCartQuantity, removeFromCart, clearCart } from '../../redux/cartSlice';
import { useTempUser } from './useTempUser';
import {
  showAddToCartSuccess,
  showAddToCartError,
  showQuantityUpdateSuccess,
  showQuantityUpdateError,
  showRemoveFromCartSuccess,
  showRemoveFromCartError,
  showClearCartSuccess,
  showClearCartError,
  handleAddToCart
} from '../../services/utils/cartUtils';

export const useAddToCart = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();
  const { isGuest, tempUserId } = useTempUser();

  const addItemToCart = async (product, variant, quantity = 1, openSideCart = true, showToast = true) => {
    setIsLoading(true);
    setError(null);

    try {
      const userId = localStorage.getItem("UserId");
      const isAuthenticated = localStorage.getItem("UserToken");

      if (isAuthenticated && userId) {
        // User is authenticated - use backend API
        const response = await handleAddToCart(product, variant, userId, quantity, showToast);

        // Refresh cart summary for header badge
        dispatch(fetchCartSummary());

        // Show success toast if enabled
        if (showToast && product.name) {
          showAddToCartSuccess(product.name, quantity, openSideCart);
        }

        return response;
      } else {
        // Guest user - use local storage
        console.log("useAddToCart - Guest user, adding to local cart");

        // Import local cart utilities
        const { addToLocalCart } = await import("../../services/utils/localCartStorage");

        // Add to local cart
        const result = addToLocalCart(product.id, quantity, {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          variant: variant
        });

        // Show success toast if enabled
        if (showToast && product.name) {
          showAddToCartSuccess(product.name, quantity, openSideCart);
        }

        return result;
      }
    } catch (err) {
      const errorMessage = err.message || 'Failed to add item to cart';
      setError(errorMessage);

      // Error toast is already handled by handleAddToCart or local cart
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const updateItemQuantity = async (productId, newQuantity, productName = '', options = {}) => {
    const { showToast = true } = options;
    setIsLoading(true);
    setError(null);

    try {
      const isAuthenticated = localStorage.getItem("UserToken");

      if (isAuthenticated) {
        console.log(`useAddToCart - Updating quantity for ${productId} to ${newQuantity}`);

        // Dispatch Redux action directly (API fallback is handled in Redux)
        const result = await dispatch(updateCartQuantity({ id: productId, quantity: newQuantity }));

        // The Redux action already updates the summary, no need to call fetchCartSummary
        // Show success toast if enabled
        if (showToast && productName) {
          showQuantityUpdateSuccess(productName, newQuantity);
        }

        return { success: true };
      } else {
        // Guest user - update local cart
        console.log(`useAddToCart - Guest user, updating local cart quantity for ${productId} to ${newQuantity}`);

        const { updateLocalCartQuantity } = await import("../../services/utils/localCartStorage");
        const result = updateLocalCartQuantity(productId, newQuantity);

        // Show success toast if enabled
        if (showToast && productName) {
          showQuantityUpdateSuccess(productName, newQuantity);
        }

        return result;
      }
    } catch (err) {
      console.error('useAddToCart - Failed to update quantity:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to update quantity';
      setError(errorMessage);

      // Show error toast if enabled
      if (showToast) {
        showQuantityUpdateError(errorMessage);
      }

      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const removeItemFromCart = async (productId, productName = '', options = {}) => {
    const { showToast = true } = options;
    setIsLoading(true);
    setError(null);

    try {
      const isAuthenticated = localStorage.getItem("UserToken");

      if (isAuthenticated) {
        console.log(`useAddToCart - Removing product ${productId} from cart`);

        // Dispatch Redux action directly (API fallback is handled in Redux)
        await dispatch(removeFromCart(productId));

        // The Redux action already updates the summary, no need to call fetchCartSummary
        // Show success toast if enabled
        if (showToast && productName) {
          showRemoveFromCartSuccess(productName);
        }

        return { success: true };
      } else {
        // Guest user - remove from local cart
        console.log(`useAddToCart - Guest user, removing product ${productId} from local cart`);

        const { removeFromLocalCart } = await import("../../services/utils/localCartStorage");
        const result = removeFromLocalCart(productId);

        // Show success toast if enabled
        if (showToast && productName) {
          showRemoveFromCartSuccess(productName);
        }

        return result;
      }
    } catch (err) {
      console.error('useAddToCart - Failed to remove item:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to remove item';
      setError(errorMessage);

      // Show error toast if enabled
      if (showToast) {
        showRemoveFromCartError(errorMessage);
      }

      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const clearCartItems = async (options = {}) => {
    const { showToast = true } = options;
    setIsLoading(true);
    setError(null);

    try {
      const isAuthenticated = localStorage.getItem("UserToken");

      if (isAuthenticated) {
        console.log('useAddToCart - Clearing cart');

        // Dispatch Redux action directly (API fallback is handled in Redux)
        await dispatch(clearCart());

        // The Redux action already updates the summary, no need to call fetchCartSummary
        // Show success toast if enabled
        if (showToast) {
          showClearCartSuccess();
        }

        return { success: true };
      } else {
        // Guest user - clear local cart
        console.log('useAddToCart - Guest user, clearing local cart');

        const { clearLocalCart } = await import("../../services/utils/localCartStorage");
        const result = clearLocalCart();

        // Show success toast if enabled
        if (showToast) {
          showClearCartSuccess();
        }

        return result;
      }
    } catch (err) {
      console.error('useAddToCart - Failed to clear cart:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to clear cart';
      setError(errorMessage);

      // Show error toast if enabled
      if (showToast) {
        showClearCartError(errorMessage);
      }

      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const showCartSummary = (summary) => {
    showCartSummaryToast(summary);
  };

  return {
    addItemToCart,
    updateItemQuantity,
    removeItemFromCart,
    clearCart: clearCartItems,
    showCartSummary,
    isLoading,
    error,
    isGuest,
    tempUserId,
  };
};
