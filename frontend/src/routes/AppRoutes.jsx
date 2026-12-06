
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { ROLES } from "../utils/constants";

// Layouts
import PublicLayout from "../layouts/PublicLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";

// Public Pages
import Home from "../pages/public/Home";
import NotFound from "../pages/NotFound";

// Authentication Pages
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";

// Admin Pages
import AdminDashboard from "../pages/admin/AdminDashboard";
import Reports from "../pages/admin/Reports";
import UsersRoles from "../pages/admin/UsersRoles";
import Transactions from "../pages/admin/Transactions";

// Admin Management Pages
import DonorsManagement from "../pages/donor/DonorsManagement";
import Recipient from "../pages/recipient/Recipient";
import Volunteers from "../pages/volunteer/Volunteers";
import DeliveryTracking from "../pages/delivery/DeliveryTracking";
import AiInsights from "../pages/ai-insights/AiInsights";

// Recipient Portal Pages
import RecipientDashboard from "../components/recipient/RecipientDashboard";
import PostRequirement from "../components/recipient/PostRequirement";
import BrowseFood from "../components/recipient/BrowseFood";
import MyRequirements from "../components/recipient/MyRequirements";
import PickupRequests from "../components/recipient/PickupRequests";
import RecipientProfile from "../components/recipient/RecipientProfile";

// Volunteer Portal Pages
import VolunteerDashboard from "../components/volunteer/VolunteerDashboard";
import AvailableDeliveries from "../components/volunteer/AvailableDeliveries";
import MyAssignments from "../components/volunteer/MyAssignments";
import DeliveryHistory from "../components/volunteer/DeliveryHistory";
import VolunteerProfile from "../components/volunteer/VolunteerProfile";

// Donor Portal Pages
import DonorDashboard from "../components/donor/DonorDashboard";
import DonateFood from "../components/donor/DonateFood";
import MyDonations from "../components/donor/MyDonations";
import DonationHistory from "../components/donor/DonationHistory";
import PickupTracking from "../components/donor/PickupTracking";
import DonorProfile from "../components/donor/DonorProfile";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ==============================
            PUBLIC ROUTES
        ============================== */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
        </Route>


        {/* ==============================
            AUTHENTICATION ROUTES
        ============================== */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>


        {/* ==============================
            ADMIN PORTAL ROUTES
        ============================== */}
        <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />

          <Route path="donors" element={<DonorsManagement />} />
          <Route path="recipients" element={<Recipient />} />
          <Route path="volunteers" element={<Volunteers />} />
          <Route path="delivery-tracking" element={<DeliveryTracking />} />
          <Route path="users" element={<UsersRoles />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="ai-insights" element={<AiInsights />} />
          <Route path="reports" element={<Reports />} />
        </Route>
        </Route>


        {/* ==============================
            DONOR PORTAL ROUTES
        ============================== */}
        <Route element={<ProtectedRoute roles={[ROLES.DONOR]} />}>
        <Route path="/donor">
          <Route index element={<DonorDashboard />} />
          <Route path="donate" element={<DonateFood />} />
          <Route path="donations" element={<MyDonations />} />
          <Route path="history" element={<DonationHistory />} />
          <Route path="tracking" element={<PickupTracking />} />
          <Route path="profile" element={<DonorProfile />} />
        </Route>
        </Route>


        {/* ==============================
            RECIPIENT PORTAL ROUTES
        ============================== */}
        <Route element={<ProtectedRoute roles={[ROLES.RECIPIENT]} />}>
        <Route path="/recipient">
          <Route index element={<RecipientDashboard />} />
          <Route path="post-requirement" element={<PostRequirement />} />
          <Route path="browse" element={<BrowseFood />} />
          <Route path="requirements" element={<MyRequirements />} />
          <Route path="pickups" element={<PickupRequests />} />
          <Route path="profile" element={<RecipientProfile />} />
        </Route>
        </Route>


        {/* ==============================
            VOLUNTEER PORTAL ROUTES
        ============================== */}
        <Route element={<ProtectedRoute roles={[ROLES.VOLUNTEER]} />}>
        <Route path="/volunteer">
          <Route index element={<VolunteerDashboard />} />
          <Route path="available" element={<AvailableDeliveries />} />
          <Route path="assignments" element={<MyAssignments />} />
          <Route path="history" element={<DeliveryHistory />} />
          <Route path="profile" element={<VolunteerProfile />} />
        </Route>
        </Route>


        {/* ==============================
            PAGE NOT FOUND
        ============================== */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </BrowserRouter>
  );
}
