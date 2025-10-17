import { Link } from "react-router-dom";
import { FaShoppingCart, FaUser, FaSignInAlt, FaUserPlus } from "react-icons/fa";
import { useAuth } from "../services/context/AuthContext";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { fetchCartSummary } from "../redux/cartSlice";
import { getLocalCartSummary } from "../services/utils/localCartStorage";

const Header = () => {
  const { isAuth, currentUser } = useAuth();
  const { summary } = useSelector((state) => state.cart);
  const dispatch = useDispatch();
  const { t } = useTranslation();

  useEffect(() => {
    // Fetch cart summary when Header mounts to ensure cart count is always up to date
    // Only fetch if we have a user (either authenticated or guest)
    const userId = localStorage.getItem("UserId");
    if (userId) {
      dispatch(fetchCartSummary());
    }
  }, [dispatch]);

  // Use Redux summary if available, otherwise fallback to local storage
  const cartSummary = summary && summary.total_items !== undefined ? summary : getLocalCartSummary();

  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between p-4">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-gray-800">
          ShopMaster
        </Link>

        {/* Navigation */}
        <nav className="hidden md:flex space-x-6">
          <Link to="/" className="hover:text-blue-600">{t("Home")}</Link>
          <Link to="/products" className="hover:text-blue-600">{t("Products")}</Link>
          <Link to="/cart" className="hover:text-blue-600">{t("Cart")}</Link>
          {isAuth ? (
            <Link to="/profile" className="hover:text-blue-600">
              {t("Profile")} ({currentUser?.name || t("User")})
            </Link>
          ) : (
            <span className="text-gray-500">{t("Profile")}</span>
          )}
        </nav>

        {/* Icons */}
        <div className="flex space-x-4 text-gray-700">
          <Link to="/cart" className="hover:text-blue-600 relative">
            <FaShoppingCart size={20} />
            {cartSummary.total_items > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {cartSummary.total_items}
              </span>
            )}
          </Link>

          {/* Hidden button for side cart functionality */}
          <button
            id="side_cart_btn"
            className="hidden"
            aria-label="Toggle side cart"
          />

          {isAuth ? (
            <Link to="/profile" className="hover:text-blue-600">
              <FaUser size={20} />
            </Link>
          ) : (
            <div className="flex space-x-2">
              <Link to="/login" className="hover:text-blue-600" title={t("Login")}>
                <FaSignInAlt size={18} />
              </Link>
              <Link to="/register" className="hover:text-blue-600" title={t("Register")}>
                <FaUserPlus size={18} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
