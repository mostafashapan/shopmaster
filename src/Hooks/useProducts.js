import { useEffect, useState, useCallback, useRef } from "react";
import { productsApi } from "../services/api/products";

export const useProducts = () => {
  const [products, setProducts] = useState([]); // array of products
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const productsRef = useRef([]);

  // Helper function to ensure products is always an array
  const ensureArray = (data) => {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      // Handle Laravel paginated response
      if (data.data && Array.isArray(data.data)) return data.data;
      // Handle direct object response
      return [data];
    }
    return [];
  };

  // fetch all products (initial load)
  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await productsApi.getProducts();

      // Handle Laravel API response format
      let productsData;

      if (response?.data?.data) {
        // Laravel paginated response
        if (Array.isArray(response.data.data)) {
          productsData = response.data.data;
        } else if (response.data.data.data && Array.isArray(response.data.data.data)) {
          // Nested pagination structure
          productsData = response.data.data.data;
        } else {
          productsData = ensureArray(response.data);
        }
      } else {
        productsData = ensureArray(response);
      }

      setProducts(productsData);
      productsRef.current = productsData;
    } catch (err) {
      setError(err.message || "Failed to fetch products");
      setProducts([]);
      productsRef.current = [];
    } finally {
      setLoading(false);
    }
  }, []);

  // search function - client-side filtering since Laravel API may not have search endpoint
  const searchProducts = useCallback(async (query) => {
    // لو الاستعلام فاضي، نعيد كل المنتجات
    if (!query || query.trim() === "") {
      await fetchAll();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Filter products client-side using ref (to avoid dependency issues)
      const filteredProducts = productsRef.current.filter(product => {
        const searchTerm = query.toLowerCase();
        return (
          (product.name && product.name.toLowerCase().includes(searchTerm)) ||
          (product.description && product.description.toLowerCase().includes(searchTerm)) ||
          (product.category && (
            typeof product.category === 'object'
              ? product.category?.name?.toLowerCase().includes(searchTerm)
              : product.category.toLowerCase().includes(searchTerm)
          ))
        );
      });

      setProducts(filteredProducts);
    } catch (err) {
      setError(err.message || "Search failed");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // initial load
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    products,
    loading,
    error,
    searchProducts,
    refresh: fetchAll,
  };
};

export default useProducts;
