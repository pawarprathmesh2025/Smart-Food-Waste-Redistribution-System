
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import "./RecipientPageShell.css";
import LogoutButton from "../common/LogoutButton";
import { useAuth } from "../../hooks/useAuth";

const navigation = [
  { label: "Dashboard", path: "/recipient", icon: "▦" },
  { label: "Post Requirement", path: "/recipient/post-requirement", icon: "＋" },
  { label: "Browse Food", path: "/recipient/browse", icon: "♡" },
  { label: "My Requirements", path: "/recipient/requirements", icon: "▤" },
  { label: "Pickup Requests", path: "/recipient/pickups", icon: "🚚" },
  { label: "My Profile", path: "/recipient/profile", icon: "♙" },
];

export default function RecipientPageShell({ active, children }) {
  const { user } = useAuth();
  const displayName = user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email : "Recipient";
  const location = useLocation();
  const [search, setSearch] = useState("");

  const currentPage =
    navigation.find((item) => item.path === active)?.label || "Dashboard";

  return (
    <div className="sp-recipient-shell">
      <aside className="sp-recipient-sidebar">
        <NavLink to="/recipient" className="sp-recipient-brand">
          <span className="sp-recipient-brand-icon">S</span>
          <span>SharePlate</span>
        </NavLink>

        <p className="sp-recipient-menu-label">MAIN MENU</p>

        <nav className="sp-recipient-navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/recipient"}
              className={({ isActive }) =>
                `sp-recipient-nav-link ${
                  isActive || active === item.path ? "active" : ""
                }`
              }
            >
              <span className="sp-recipient-nav-icon">{item.icon}</span>
              <span>{item.label}</span>

              {location.pathname === item.path && (
                <span className="sp-recipient-nav-indicator" />
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sp-recipient-sidebar-bottom">
          <div className="sp-recipient-sidebar-message">
            <span>✦</span>
            <h3>Good Food,</h3>
            <h3>Better Tomorrow.</h3>
            <p>Every meal shared makes a difference.</p>
          </div>

          <div className="sp-recipient-sidebar-footer">
            SharePlate © 2026
          </div>
        </div>
      </aside>

      <div className="sp-recipient-main">
        <header className="sp-recipient-topbar">
          <div className="sp-recipient-search">
            <span className="sp-recipient-search-icon">⌕</span>
            <input
              type="text"
              placeholder="Search food, requirements, pickups..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search recipient records"
            />

            {search && (
              <button
                type="button"
                className="sp-recipient-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="sp-recipient-profile">
            <button
              type="button"
              className="sp-recipient-notification"
              aria-label="Notifications"
            >
              🔔
            </button>

            <div className="sp-recipient-avatar">R</div>

            <div className="sp-recipient-profile-info">
              <strong>{displayName}</strong>
              <small>Recipient</small>
            </div>

            <LogoutButton />
          </div>
        </header>

       

        <main className="sp-recipient-content">
          {children}
        </main>
      </div>
    </div>
  );
}
