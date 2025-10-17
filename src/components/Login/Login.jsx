import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next"; // Translation hook
import { Link, useNavigate } from "react-router-dom"; // Navigation hook
import Toastify from "toastify-js";
import "toastify-js/src/toastify.css";
import BtnsSpinner from "../common/BtnsSpinner";
import { useAuth } from "../../services/context/AuthContext";
import { useDispatch } from "react-redux";
import { fetchCartSummary } from "../../redux/cartSlice";

// Error Boundary for Login component
class LoginErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Login component error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-red-600 mb-4">Something went wrong</h2>
              <p className="text-gray-600 mb-4">There was an error loading the login form.</p>
              <button
                onClick={() => window.location.reload()}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const LoginContent = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuth, login, currentUser, loading } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    console.log("Login component - isAuth:", isAuth, "currentUser:", currentUser);
    if (isAuth) {
      console.log("User is authenticated, redirecting to home");
      // Refresh cart summary after login
      dispatch(fetchCartSummary());
      navigate("/");
    }
  }, [isAuth, navigate, dispatch]);

  console.log("Login component rendering");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      console.log("Login - Attempting login with:", formData);
      await login(formData);

      // Refresh cart summary after login
      dispatch(fetchCartSummary());

      // Show success toast
      Toastify({
        text: t("You have successfully logged in"),
        duration: 3000,
        gravity: "top",
        position: "center",
        style: {
          background: "linear-gradient(to right, #00b09b, #96c93d)"
        },
        stopOnFocus: true,
      }).showToast();

      // Navigate to the home page
      setFormData({ email: "", password: ""});
      navigate("/");
    } catch (error) {
      console.error("Login failed:", error);
      const errorMessage = error.message || t("An error occurred");

      // Show error toast
      Toastify({
        text: errorMessage,
        duration: 3000,
        gravity: "top",
        position: "center",
        style: {
          background: "linear-gradient(to right, #ff5f6d, #ffc371)"
        },
        stopOnFocus: true,
      }).showToast();

      // Update error state
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show loading state while auth context is initializing
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">
            {t("Login")}
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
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

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <BtnsSpinner /> : t("Login")}
            </button>
      </form>

          <div className="mt-6 text-center">
            <span className="text-sm text-gray-600">{t("Don't have an account?")}</span>
            <Link
              to="/register"
              className="ml-2 text-sm text-blue-600 hover:text-blue-500 font-medium"
            >
              {t("Register")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

const Login = () => {
  return (
    <LoginErrorBoundary>
      <LoginContent />
    </LoginErrorBoundary>
  );
};

export default Login;
