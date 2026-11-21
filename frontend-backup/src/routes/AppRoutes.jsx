import { BrowserRouter, Routes, Route } from "react-router-dom";

// Layouts
import PublicLayout from "../layouts/PublicLayout";
import AuthLayout from "../layouts/AuthLayout";
import RoleLayout from "../layouts/RoleLayout";

// Public Pages
import Home from "../pages/public/Home";
import NotFound from "../pages/NotFound";

// Authentication Pages
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

// Admin Pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminPlaceholder from "../pages/admin/AdminPlaceholder";
import DonorsManagement from "../pages/donor/DonorsManagement";
import Recipient from "../pages/recipient/Recipient";
import Volunteers from "../pages/volunteer/volunteers";

// AI Insights
import AiInsights from "../pages/ai-insights/AiInsights";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC ROUTES */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
        </Route>

        {/* AUTHENTICATION ROUTES */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* ADMIN ROUTES (RoleLayout renders AdminLayout for role="admin") */}
        <Route path="/admin" element={<RoleLayout role="admin" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="donors" element={<DonorsManagement />} />
          <Route path="recipients" element={<Recipient />} />
          <Route path="volunteers" element={<Volunteers />} />
          <Route path="users" element={<AdminPlaceholder title="Users and Roles" />} />
          <Route path="delivery-tracking" element={<AdminPlaceholder title="Delivery Tracking" />} />
          <Route path="ai-insights" element={<AiInsights />} />
          <Route path="reports" element={<AdminPlaceholder title="Report and Analysis" />} />
        </Route>

        {/* RECIPIENT ROUTES */}
        <Route path="/recipient" element={<RoleLayout role="recipient" />}>
          <Route index element={<Recipient />} />
        </Route>

        {/* DONOR ROUTES */}
        <Route path="/donor" element={<RoleLayout role="donor" />}>
          <Route index element={<NotFound />} />
        </Route>

        {/* VOLUNTEER ROUTES */}
        <Route path="/volunteer" element={<RoleLayout role="volunteer" />}>
          <Route index element={<NotFound />} />
        </Route>

        {/* 404 ROUTE */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
