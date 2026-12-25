import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import App from "./App.jsx";
import Login from "./Login.jsx";
import { ForgotPassword, ResetPassword } from "./PasswordRecovery.jsx";
import Signup from "./Signup.jsx";
import BusinessDashboard from "./BusinessDashboard.jsx";
import HotelDashboard from "./HotelDashboard.jsx";
import ProductDashboard from "./ProductDashboard.jsx";
import ScanPage from "./pages/customer/ScanPage.jsx";
import StorefrontOverview from "./StorefrontOverview.jsx";
import PublicStorefront from "./storefront/StorefrontPage.jsx";
import { StorefrontOrderStatus } from "./storefront/StorefrontCheckout.jsx";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/dashboard" element={<BusinessDashboard />}>
          <Route path="storefront" element={<StorefrontOverview />} />
        </Route>
        <Route path="/dashboard/hotel" element={<HotelDashboard />}>
          <Route path="storefront" element={<StorefrontOverview />} />
        </Route>
        <Route path="/dashboard/retail" element={<ProductDashboard />}>
          <Route path="storefront" element={<StorefrontOverview />} />
        </Route>
        <Route path="/s/:businessSlug" element={<ScanPage />} />
        <Route path="/store/:storefrontSlug/:listingType?/:listingId?" element={<PublicStorefront />} />
        <Route path="/order-status" element={<StorefrontOrderStatus />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
