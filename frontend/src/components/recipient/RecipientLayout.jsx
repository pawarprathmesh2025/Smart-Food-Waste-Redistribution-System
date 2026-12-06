
import { NavLink, Outlet } from "react-router-dom";
import "./RecipientPortal.css";

const links = [
  { to: "/recipient", label: "Dashboard", icon: "▦", end: true },
  { to: "/recipient/post-requirement", label: "Post Requirement", icon: "＋" },
  { to: "/recipient/browse", label: "Browse Food", icon: "⌕" },
  { to: "/recipient/requirements", label: "My Requirements", icon: "▤" },
  { to: "/recipient/pickups", label: "Pickup Requests", icon: "♧" },
  { to: "/recipient/profile", label: "My Profile", icon: "◎" },
];

export default function RecipientLayout() {
  return (
    <div className="rp-shell">
      <aside className="rp-sidebar">
        <NavLink to="/recipient" className="rp-brand">
          <span className="rp-brand-mark">S</span>
          <span>SharePlate</span>
        </NavLink>

        <p className="rp-sidebar-label">RECIPIENT MENU</p>

        <nav className="rp-nav">
          {links.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rp-nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="rp-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              <span className="rp-nav-arrow">›</span>
            </NavLink>
          ))}
        </nav>

        <div className="rp-sidebar-note">
          <span>✦</span>
          <h3>Good Food,</h3>
          <h3>Better Tomorrow.</h3>
          <p>Every meal shared makes a difference.</p>
        </div>

        <div className="rp-sidebar-footer">
          SharePlate © 2026
        </div>
      </aside>

      <div className="rp-main">
        <header className="rp-topbar">
          <div className="rp-top-heading">
            <span>SHAREPLATE / RECIPIENT</span>
            <h3>Recipient Dashboard</h3>
          </div>

          <div className="rp-top-actions">
            <button className="rp-notification">♧</button>

            <div className="rp-profile-avatar">R</div>

            <div className="rp-profile-info">
              <strong>Recipient Manager</strong>
              <span>Recipient</span>
            </div>
          </div>
        </header>

        <main className="rp-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
