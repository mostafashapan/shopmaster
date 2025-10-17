import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Translation resources
const resources = {
  en: {
    translation: {
      "Login": "Login",
      "Register": "Register",
      "Email": "Email",
      "Password": "Password",
      "Name": "Name",
      "Email or Phone": "Email or Phone",
      "Enter your password": "Enter your password",
      "Password confirmation": "Password confirmation",
      "example@gmail.com": "example@gmail.com",
      "John Doe": "John Doe",
      "Register using email or phone": "Register using email or phone",
      "Don't have an account?": "Don't have an account?",
      "Already have an account?": "Already have an account?",
      "You have successfully logged in": "You have successfully logged in",
      "Welcome aboard! Your account has been created successfully.": "Welcome aboard! Your account has been created successfully.",
      "An error occurred": "An error occurred",
      "Home": "Home",
      "Products": "Products",
      "Cart": "Cart",
      "Profile": "Profile",
      "User": "User",
      "Welcome! Please sign in to continue": "Welcome! Please sign in to continue",
      "Sign up here": "Sign up here",
      "Continue Shopping": "Continue Shopping",
      "Logout": "Logout"
    }
  },
  ar: {
    translation: {
      "Login": "تسجيل الدخول",
      "Register": "إنشاء حساب",
      "Email": "البريد الإلكتروني",
      "Password": "كلمة المرور",
      "Name": "الاسم",
      "Email or Phone": "البريد الإلكتروني أو الهاتف",
      "Enter your password": "أدخل كلمة المرور",
      "Password confirmation": "تأكيد كلمة المرور",
      "example@gmail.com": "example@gmail.com",
      "John Doe": "جون دو",
      "Register using email or phone": "سجل باستخدام البريد الإلكتروني أو الهاتف",
      "Don't have an account?": "ليس لديك حساب؟",
      "Already have an account?": "لديك حساب بالفعل؟",
      "You have successfully logged in": "تم تسجيل الدخول بنجاح",
      "Welcome aboard! Your account has been created successfully.": "مرحباً بك! تم إنشاء حسابك بنجاح",
      "An error occurred": "حدث خطأ",
      "Home": "الرئيسية",
      "Products": "المنتجات",
      "Cart": "السلة",
      "Profile": "الملف الشخصي",
      "User": "المستخدم",
      "Welcome! Please sign in to continue": "مرحباً بك! يرجى تسجيل الدخول للمتابعة",
      "Sign up here": "سجل هنا",
      "Continue Shopping": "متابعة التسوق",
      "Logout": "تسجيل الخروج"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en', // Default language
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false // React already does escaping
    }
  });

export default i18n;
