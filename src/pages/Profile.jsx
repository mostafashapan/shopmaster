import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../services/context/AuthContext";
import { useTranslation } from "react-i18next";

const Profile = () => {
  const { isAuth, currentUser, logout } = useAuth();
  const { t } = useTranslation();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  if (!isAuth) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-center mb-6">
            {t("Welcome! Please sign in to continue")}
          </h2>

          <div className="space-y-4">
            <Link
              to="/login"
              className="w-full block text-center bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200"
            >
              {t("Login")}
            </Link>

            <Link
              to="/register"
              className="w-full block text-center bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition duration-200"
            >
              {t("Register")}
            </Link>
          </div>

          <p className="text-sm text-gray-600 text-center mt-4">
            {t("Don't have an account?")}{" "}
            <Link to="/register" className="text-blue-600 hover:underline">
              {t("Sign up here")}
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-center mb-6">
          {t("Profile")}
        </h2>

        <div className="space-y-4">
          <div className="text-center">
            <div className="w-20 h-20 bg-gray-300 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span className="text-2xl text-gray-600">
                {currentUser?.name?.charAt(0)?.toUpperCase() || "U"}
              </span>
            </div>
            <h3 className="text-xl font-semibold">{currentUser?.name || t("User")}</h3>
            <p className="text-gray-600">{currentUser?.email_or_phone || ""}</p>
          </div>

          <div className="space-y-2">
            <Link
              to="/"
              className="w-full block text-center bg-gray-200 text-gray-800 py-2 px-4 rounded-md hover:bg-gray-300 transition duration-200"
            >
              {t("Continue Shopping")}
            </Link>

            <button
              onClick={handleLogout}
              className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition duration-200"
            >
              {t("Logout")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
