import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import "./AdminLayout.css";

/* Replace with your own image in /public if you like (e.g. "/images/salad.jpg").
   If it fails to load it is hidden and the gradient behind it shows instead. */
const SIDE_IMG =
  "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=70";

const NAV = [
  { label: "Admin Dashboard", to: "/admin", end: true },
  { label: "Donors", to: "/admin/donors" },
  { label: "Recipients", to: "/admin/recipients" },
  { label: "Volunteers", to: "/admin/volunteers" },
  { label: "Users and Roles", to: "/admin/users" },
  { label: "Delivery Tracking", to: "/admin/delivery-tracking" },
  { label: "AI Insights", to: "/admin/ai-insights" },
  { label: "Report and Analysis", to: "/admin/reports" },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="ad-shell">
      <div className={`ad-overlay ${open ? "show" : ""}`} onClick={close} />

      <aside className={`ad-sidebar ${open ? "open" : ""}`}>
        <div className="ad-brand">
          <span className="ad-brand-logo">R</span>
          <strong className="ad-brand-name">Replate</strong>
        </div>

        <nav className="ad-nav" aria-label="Admin navigation">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={close}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ad-side-bottom">
          <p>
            Good Food
            <br />
            Better Tomorrow
          </p>
          <div className="ad-side-photo">
            <span aria-hidden="true">🥗</span>
            <img src={SIDE_IMG} alt="" onError={(e) => (e.currentTarget.style.display = "none")} />
          </div>
        </div>
      </aside>

      <div className="ad-main">
        <div className="ad-topbar">
          <button className="ad-menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
            ☰
          </button>
          <input className="ad-search" placeholder="Search..." />
          <span className="ad-bell">
            🔔<i />
          </span>
          <div className="ad-admin">
            <span className="ad-avatar">A</span>
            <div>
              <strong>Admin</strong>
              <small>Administrator</small>
            </div>
          </div>
        </div>

        {/* the active admin page renders here */}
        <main className="ad-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
