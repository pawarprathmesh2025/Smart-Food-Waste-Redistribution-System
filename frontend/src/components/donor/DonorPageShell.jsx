
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "./DonorPageShell.css";
import LogoutButton from "../common/LogoutButton";
import { useAuth } from "../../hooks/useAuth";

const navigation = [
  { label: "Dashboard", path: "/donor", icon: "▦" },
  { label: "Donate Food", path: "/donor/donate", icon: "♧" },
  { label: "My Donations", path: "/donor/donations", icon: "♡" },
  { label: "Donation History", path: "/donor/history", icon: "▤" },
  { label: "Pickup Tracking", path: "/donor/tracking", icon: "↗" },
  { label: "My Profile", path: "/donor/profile", icon: "♙" },
];

export default function DonorPageShell({ active, children }) {
  const { user } = useAuth();
  const displayName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email : "Donor";
  const location = useLocation();
  const [search, setSearch] = useState("");

  const currentPage =
    navigation.find((item) => item.path === location.pathname)?.label ||
    navigation.find((item) => item.path === active)?.label ||
    "Dashboard";

  return (
    <div className="dp-shell">
      {/* SIDEBAR */}
      <aside className="dp-sidebar">
        <NavLink to="/donor" className="dp-brand">
          <span className="dp-brand-icon">S</span>
          <span>SharePlate</span>
        </NavLink>

        <p className="dp-menu-label">MAIN MENU</p>

        <nav className="dp-navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/donor"}
              className={({ isActive }) =>
                `dp-nav-link ${
                  isActive || active === item.path ? "active" : ""
                }`
              }
            >
              <span className="dp-nav-icon">{item.icon}</span>
              <span>{item.label}</span>

              {location.pathname === item.path && (
                <span className="dp-nav-indicator" />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="dp-sidebar-bottom">
          <div className="dp-sidebar-message">
            <span>✦</span>
            <h3>Share More,</h3>
            <h3>Waste Less.</h3>
            <p>Your donation can make a difference.</p>
          </div>

          <div className="dp-sidebar-footer">
            SharePlate © 2026
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="dp-main">
        {/* TOPBAR */}
        <header className="dp-topbar">
          <div className="dp-admin-search">
            <span className="dp-admin-search-icon">⌕</span>

            <input
              type="text"
              placeholder="Search deliveries, donations, food..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search donations"
            />

            {search && (
              <button
                type="button"
                className="dp-clear-search"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          {/* PROFILE - SAME STYLE AS ADMIN DASHBOARD */}
          <div className="dp-profile">
            <button
              type="button"
              className="dp-notification"
              aria-label="Notifications"
            >
              🔔
              <span className="dp-notification-dot"></span>
            </button>

            <div className="dp-avatar">D</div>

            <div className="dp-profile-info">
              <strong>{displayName}</strong>
              <small>Food Contributor</small>
            </div>

            <LogoutButton />
          </div>
        </header>



        {/* PAGE CONTENT */}
        <main className="dp-content">
          {children}
        </main>
      </div>
    </div>
  );
}
