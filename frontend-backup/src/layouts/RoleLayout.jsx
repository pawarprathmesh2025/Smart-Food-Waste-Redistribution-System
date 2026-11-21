import { NavLink, Outlet } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import "./AdminLayout.css";

// Admin has its own layout (AdminLayout.jsx), so only donor / recipient / volunteer live here.
const NAV = {
  donor: [
    { label: "Overview", to: "/donor" },
    { label: "Create listing", to: "/donor/create-listing" },
    { label: "My listings", to: "/donor/listings" },
    { label: "Pickup requests", to: "/donor/pickup-requests" },
    { label: "Donation history", to: "/donor/history" },
    { label: "Profile", to: "/donor/profile" },
  ],
  recipient: [
    { label: "Overview", to: "/recipient" },
    { label: "Post requirement", to: "/recipient/post-requirement" },
    { label: "Browse food", to: "/recipient/browse" },
    { label: "My requirements", to: "/recipient/requirements" },
    { label: "Pickup requests", to: "/recipient/pickups" },
    { label: "Profile", to: "/recipient/profile" },
  ],
  volunteer: [
    { label: "Overview", to: "/volunteer" },
    { label: "Open pickups", to: "/volunteer/open-pickups" },
    { label: "My deliveries", to: "/volunteer/deliveries" },
    { label: "History", to: "/volunteer/history" },
    { label: "Availability", to: "/volunteer/availability" },
    { label: "Profile", to: "/volunteer/profile" },
  ],
};

const ROLE_LABEL = {
  donor: "Donor",
  recipient: "Recipient",
  volunteer: "Volunteer",
  admin: "Administrator",
};

export default function RoleLayout({ role = "donor" }) {
  // Admin gets the orange admin shell (one sidebar + top bar).
  if (role === "admin") return <AdminLayout />;

  // TODO: replace this with the logged-in user from your AuthContext (useAuth).
  const user = { name: "Sunshine Hotel" };

  return (
    <div className="dash">
      <aside className="dash__side">
        <div className="dash__brand">
          <span className="dash__mark" aria-hidden="true">R</span>
          Replate
        </div>

        <nav className="dash__nav" aria-label={ROLE_LABEL[role]}>
          {NAV[role].map((item, i) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={i === 0}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="dash__user">
          <span className="dash__avatar" aria-hidden="true">{user.name.charAt(0)}</span>
          <div>
            <div className="dash__user-name">{user.name}</div>
            <div className="muted small">{ROLE_LABEL[role]}</div>
          </div>
        </div>
      </aside>

      <main className="dash__main">
        <Outlet />
      </main>
    </div>
  );
}
