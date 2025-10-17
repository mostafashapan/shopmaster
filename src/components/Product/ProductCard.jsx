import React from "react";
import { AiOutlineShoppingCart } from "react-icons/ai";
import { Link } from "react-router-dom";
import { useAddToCart } from "../CustomHooks/useAddToCart";
import Toastify from "toastify-js";

const ProductCard = React.memo(({ product }) => {
  const { addItemToCart, isLoading } = useAddToCart();

  const handleAddToCart = async () => {
    try {
      await addItemToCart(product, "", 1, true, true);
    } catch (error) {
      console.error("Failed to add to cart:", error);
      // Error toast is handled by the hook
    }
  };
  return (
    <div className="bg-white shadow-md rounded-xl p-4 hover:shadow-lg transition-shadow duration-300 flex flex-col justify-between">
      {/* نغلف الصورة + النص بـ Link */}
      <Link to={`/product/${product.slug}`} className="block flex-1">
        <img
          src={
            product.thumbnail_image ||
            (product.image ? `http://127.0.0.1:8000/storage/${product.image}` : '/vite.svg')
          }
          alt={product.name}
          className="w-full h-48 object-cover rounded-lg mb-4"
          onError={(e) => {
            e.target.src = '/vite.svg';
          }}
        />

        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-800">{product.name}</h3>
          <p className="text-sm text-gray-500 mb-2">
            {product.category?.name || product.category || 'No Category'}
          </p>
          <p className="text-lg font-bold text-indigo-600">
            {typeof product.price === 'string' ? product.price : `$${product.price}`}
          </p>
        </div>
      </Link>

      {/* زرار Add to Cart */}
      <button
        onClick={handleAddToCart}
        disabled={isLoading}
        className={`mt-4 flex items-center justify-center gap-2 py-2 px-4 rounded-lg transition-colors duration-200 ${
          isLoading
            ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
            : 'bg-indigo-600 text-white hover:bg-indigo-700'
        }`}
      >
        <AiOutlineShoppingCart size={18} />
        {isLoading ? 'Adding...' : 'Add to Cart'}
      </button>
    </div>
  );
});

ProductCard.displayName = 'ProductCard';

export default ProductCard;
