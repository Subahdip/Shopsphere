import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { CartProvider } from "./components/context/CartContext";
import Footer_new from "./components/Footer_new";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import { Login, Register, AdminLogin } from "./pages/AuthPages";
import { MyOrders, OrderConfirmation } from "./pages/Orders";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import MyEmiApplications from "./pages/MyEmiApplications";
import EmiApplicationTracker from "./pages/EmiApplicationTracker";
import EmiAdminLogin from "./pages/emi-admin/EmiAdminLogin";
import EmiDashboard from "./pages/emi-admin/EmiDashboard";
import EmiApplicationsList from "./pages/emi-admin/EmiApplicationsList";
import EmiApplicationDetail from "./pages/emi-admin/EmiApplicationDetail";

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-main">
        <Link to="/" className="brand">
          shop<span>sphere</span>
          <i>.</i>
        </Link>

        <p>Considered essentials for everyday living.</p>

        <Link to="/shop" className="text-link">
          Explore the collection ↗
        </Link>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} ShopSphere</span>
        <span>Made for repeat wear.</span>
        <span>Demo store · Payments not enabled</span>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Navbar />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />

          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route
            path="/orders"
            element={
              <ProtectedRoute requiredRole="customer">
                <MyOrders />
              </ProtectedRoute>
            }
          />

          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute requiredRole="customer">
                <OrderConfirmation />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute
                requiredRole="store_admin"
                loginPath="/admin/login"
              >
                <Admin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-emi-applications"
            element={
              <ProtectedRoute requiredRole="customer">
                <MyEmiApplications />
              </ProtectedRoute>
            }
          />

          <Route
            path="/my-emi-applications/:id"
            element={
              <ProtectedRoute requiredRole="customer">
                <EmiApplicationTracker />
              </ProtectedRoute>
            }
          />

          <Route path="/emi-admin/login" element={<EmiAdminLogin />} />

          <Route
            path="/emi-admin"
            element={
              <ProtectedRoute
                requiredRole="emi_admin"
                loginPath="/emi-admin/login"
              >
                <EmiDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/emi-admin/applications"
            element={
              <ProtectedRoute
                requiredRole="emi_admin"
                loginPath="/emi-admin/login"
              >
                <EmiApplicationsList />
              </ProtectedRoute>
            }
          />

          <Route
            path="/emi-admin/applications/:id"
            element={
              <ProtectedRoute
                requiredRole="emi_admin"
                loginPath="/emi-admin/login"
              >
                <EmiApplicationDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <main className="container page-section empty-state">
                <h1>
                  Page not found<span>.</span>
                </h1>

                <Link className="text-link" to="/">
                  Return home
                </Link>
              </main>
            }
          />
        </Routes>
        <Footer_new />
      </CartProvider>
    </BrowserRouter>
  );
}
