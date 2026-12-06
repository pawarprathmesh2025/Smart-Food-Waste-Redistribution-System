
import { NavLink, useLocation } from "react-router-dom";
import "./AdminPageShell.css";

const navigation = [
  { label: "Dashboard", path: "/admin", icon: "▦" },
  { label: "Donors", path: "/admin/donors", icon: "♧" },
  { label: "Recipients", path: "/admin/recipients", icon: "♡" },
  { label: "Volunteers", path: "/admin/volunteers", icon: "♙" },
  { label: "Delivery Tracking", path: "/admin/delivery-tracking", icon: "🚚" },
  { label: "Users and Roles", path: "/admin/users", icon: "♧" },
  { label: "Transactions", path: "/admin/transactions", icon: "₹" },
  { label: "AI Insights", path: "/admin/ai-insights", icon: "✧" },
  { label: "Reports", path: "/admin/reports", icon: "▤" },
];

export default function AdminPageShell({
  active,
  children,
}) {
  const location = useLocation();

  return (
    <div className="sp-admin-shell">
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

      <div className="sp-admin-main">
        <header className="sp-admin-topbar">
          <div className="sp-admin-breadcrumb">
            <span>SharePlate</span>
            <span>/</span>
            <strong>
              {navigation.find((item) => item.path === active)?.label ||
                "Dashboard"}
            </strong>
          </div>

          <div className="sp-admin-profile">
            <span className="sp-admin-notification">♧</span>
            <div className="sp-admin-avatar">A</div>
            <div>
              <strong>Admin Manager</strong>
              <small>Administrator</small>
            </div>
          </div>
        </header>

        <main className="sp-admin-content">
          {children}
        </main>
      </div>
    </div>
  );
}
