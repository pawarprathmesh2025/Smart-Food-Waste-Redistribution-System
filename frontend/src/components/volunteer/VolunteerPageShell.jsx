
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "./VolunteerPageShell.css";
import LogoutButton from "../common/LogoutButton";
import { useAuth } from "../../hooks/useAuth";

const navigation = [
  { label: "Dashboard", path: "/volunteer", icon: "▦" },
  { label: "Available Deliveries", path: "/volunteer/available", icon: "♧" },
  { label: "My Assignments", path: "/volunteer/assignments", icon: "▤" },
  { label: "Delivery History", path: "/volunteer/history", icon: "◷" },
  { label: "My Profile", path: "/volunteer/profile", icon: "♙" },
];

export default function VolunteerPageShell({ active, children }) {
  const { user } = useAuth();
  const displayName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email : "Volunteer";
  const location = useLocation();
  const [search, setSearch] = useState("");

  return (
    <div className="vp-shell">

      <aside className="vp-sidebar">
        <NavLink to="/volunteer" className="vp-brand">
          <span className="vp-brand-icon">S</span>
          <span>SharePlate</span>
        </NavLink>

        <p className="vp-menu-label">MAIN MENU</p>

        <nav className="vp-navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/volunteer"}
              className={({ isActive }) =>
                `vp-nav-link ${
                  isActive || active === item.path ? "active" : ""
                }`
              }
            >
              <span className="vp-nav-icon">{item.icon}</span>
              <span className="vp-nav-text">{item.label}</span>

              {location.pathname === item.path && (
                <span className="vp-nav-indicator"></span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="vp-sidebar-bottom">
          <div className="vp-sidebar-message">
            <span className="vp-message-icon">✦</span>
            <h3>Sharing Food,</h3>
            <h3>Spreading Hope.</h3>
            <p>Together, we can make a difference.</p>
          </div>

          <div className="vp-sidebar-footer">
            SharePlate © 2026
          </div>
        </div>
      </aside>

      <div className="vp-main">
        <header className="vp-topbar">
          <div className="vp-search">
            <span className="vp-search-icon">⌕</span>

            <input
              type="text"
              placeholder="Search deliveries, assignments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search volunteer records"
            />

            {search && (
              <button
                type="button"
                className="vp-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="vp-profile">
            <button
              type="button"
              className="vp-notification"
              aria-label="Notifications"
            >
              🔔
              <span className="vp-notification-dot"></span>
            </button>

            <div className="vp-avatar">V</div>

            <div className="vp-profile-info">
              <strong>{displayName}</strong>
              <small>Delivery Partner</small>
            </div>

            <LogoutButton />
          </div>
        </header>

        <main className="vp-content">
          {children}
        </main>
      </div>
    </div>
  );
}
