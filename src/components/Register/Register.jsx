import React, { useEffect, useState } from "react";
import { registerApi as registerUser } from "../../services/api/auth"; // Import API function
import { useTranslation } from "react-i18next";
import Toastify from "toastify-js";
import "toastify-js/src/toastify.css";
import { Link, useNavigate } from "react-router-dom";
import BtnsSpinner from "../common/BtnsSpinner";
import { useAuth } from "../../services/context/AuthContext";

const Register = () => {
  const navigate = useNavigate();
  const { isAuth } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    if (isAuth) {
      navigate("/");
    }
  }, [navigate]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
    role: "user",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await registerUser(formData); // Call API
      setSuccess(
        t("Welcome aboard! Your account has been created successfully.")
      );

      // Show Toast notification
      Toastify({
        text: t("Welcome aboard! Your account has been created successfully."),
        duration: 3000,
        gravity: "top", // 'top' or 'bottom'
        position: "right", // 'left', 'center', or 'right'
        backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
        stopOnFocus: true, // Prevents dismissing on hover
      }).showToast();

      // Reset form
      setFormData({
        name: "",
        email: "",
        password: "",
        password_confirmation: "",
        role: "user",
      });

      navigate("/login");
    } catch (err) {
      setError(err.message); // Display error message
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">
            {t("Register")}
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("Name")}
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={t("John Doe")}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("Email")}
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder={t("example@gmail.com")}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("Password")}
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={t("Enter your password")}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("Password Confirmation")}
              </label>
              <input
                type="password"
                name="password_confirmation"
                value={formData.password_confirmation}
                onChange={handleChange}
                placeholder={t("Password confirmation")}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? <BtnsSpinner /> : t("Register")}
            </button>
          </form>

          <div className="mt-6 text-center">
            <span className="text-sm text-gray-600">{t("Already have an account?")}</span>
            <Link
              to="/login"
              className="ml-2 text-sm text-blue-600 hover:text-blue-500 font-medium"
            >
              {t("Login")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
