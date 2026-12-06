import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "./AdminPageShell.css";
import LogoutButton from "../common/LogoutButton";
import { useAuth } from "../../hooks/useAuth";

const navigation = [
  { label: "Dashboard", path: "/admin", icon: "▦" },
  { label: "Donors", path: "/admin/donors", icon: "♧" },
  { label: "Recipients", path: "/admin/recipients", icon: "♡" },
  { label: "Volunteers", path: "/admin/volunteers", icon: "♙" },
  { label: "Delivery Tracking", path: "/admin/delivery-tracking", icon: "🚚" },
  { label: "Users and roles", path: "/admin/users", icon: "♧" },
  { label: "Transactions", path: "/admin/transactions", icon: "₹" },
  { label: "AI insights", path: "/admin/ai-insights", icon: "✦" },
  { label: "Reports", path: "/admin/reports", icon: "▤" },
];

export default function AdminPageShell({ active, children }) {
  const { user } = useAuth();
  const displayName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email : "Admin";
  const location = useLocation();
  const [search, setSearch] = useState("");

  const currentPage =
    navigation.find((item) => item.path === active)?.label || "Dashboard";

  return (
    <div className="sp-admin-shell">

      {/* Sidebar */}
      <aside className="sp-admin-sidebar">
        <NavLink to="/admin" className="sp-admin-brand">
          <span className="sp-admin-brand-icon">S</span>
          <span>SharePlate</span>
        </NavLink>

        <p className="sp-admin-menu-label">MAIN MENU</p>

        <nav className="sp-admin-navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `sp-admin-nav-link ${
                  isActive || active === item.path ? "active" : ""
                }`
              }
            >
              <span className="sp-admin-nav-icon">{item.icon}</span>
              <span>{item.label}</span>

              {location.pathname === item.path && (
                <span className="sp-admin-nav-indicator" />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sp-admin-sidebar-bottom">
          <div className="sp-admin-sidebar-message">
            <span>✦</span>
            <h3>Good Food,</h3>
            <h3>Better Tomorrow.</h3>
            <p>Every meal shared makes a difference.</p>
          </div>

          <div className="sp-admin-sidebar-footer">
            SharePlate © 2026
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="sp-admin-main">

        {/* Topbar with Search */}
        <header className="sp-admin-topbar">

          <div className="sp-admin-search">
            <span className="sp-admin-search-icon">⌕</span>

            <input
              type="text"
              placeholder="Search deliveries, donors, recipients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search admin records"
            />

            {search && (
              <button
                type="button"
                className="sp-admin-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="sp-admin-profile">
            <button
              type="button"
              className="sp-admin-notification"
              aria-label="Notifications"
            >
              🔔
            </button>

            <div className="sp-admin-avatar">A</div>

            <div className="sp-admin-profile-info">
              <strong>{displayName}</strong>
              <small>Administrator</small>
            </div>

            <LogoutButton />
          </div>

        </header>

        {/* Breadcrumb */}
        

        <main className="sp-admin-content">
          {children}
        </main>
      </div>
    </div>
  );
}
