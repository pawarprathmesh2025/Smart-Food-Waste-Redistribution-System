
import { Link } from "react-router-dom";
import VolunteerPageShell from "./VolunteerPageShell";
import "./VolunteerDashboard.css";

const stats = [
  {
    icon: "♧",
    label: "Total Deliveries",
    value: "28",
  },
  {
    icon: "✓",
    label: "Completed Deliveries",
    value: "21",
  },
  {
    icon: "◷",
    label: "Pending Deliveries",
    value: "04",
  },
  {
    icon: "♡",
    label: "Food Delivered",
    value: "185 kg",
  },
];

const recentDeliveries = [
  {
    id: "DLV001",
    donor: "Sunrise Hotel",
    recipient: "Hope Foundation",
    date: "24 Nov 2026",
    status: "Completed",
  },
  {
    id: "DLV002",
    donor: "City Bakery",
    recipient: "Helping Hands",
    date: "23 Nov 2026",
    status: "Completed",
  },
  {
    id: "DLV003",
    donor: "Fresh Mart",
    recipient: "Care Centre",
    date: "22 Nov 2026",
    status: "Pending",
  },
];

export default function VolunteerDashboard() {
  return (
    <VolunteerPageShell active="/volunteer">
      <div className="vd-page">

        {/* WELCOME BANNER */}
        <section className="vd-welcome">
          <div className="vd-welcome-content">
            <span className="vd-welcome-tag">
              ✦ VOLUNTEER OVERVIEW
            </span>

            <h1>
              <span>Volunteer!</span>
            </h1>

            <p>
              Track donations, deliveries and food redistribution
              performance across SharePlate. Your contribution helps
              connect surplus food with people who need it.
            </p>
          </div>

          <div className="vd-welcome-icon">♧</div>
        </section>

        {/* STATISTICS */}
        <section className="vd-stats">
          {stats.map((item) => (
            <div className="vd-stat-card" key={item.label}>
              <div className="vd-stat-icon">{item.icon}</div>

              <div className="vd-stat-info">
                <p>{item.label}</p>
                <h2>{item.value}</h2>
              </div>
            </div>
          ))}
        </section>

        {/* DASHBOARD CONTENT */}
        <section className="vd-content-grid">

          {/* RECENT DELIVERIES */}
          <div className="vd-card">
            <div className="vd-card-header">
              <h2>Recent Deliveries</h2>
              <Link to="/volunteer/history">View All →</Link>
            </div>

            <div className="vd-table-wrap">
              <table className="vd-table">
                <thead>
                  <tr>
                    <th>Delivery ID</th>
                    <th>Donor</th>
                    <th>Recipient</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentDeliveries.map((delivery) => (
                    <tr key={delivery.id}>
                      <td>{delivery.id}</td>
                      <td>{delivery.donor}</td>
                      <td>{delivery.recipient}</td>
                      <td>{delivery.date}</td>
                      <td>
                        <span
                          className={`vd-status ${
                            delivery.status === "Completed"
                              ? "vd-completed"
                              : "vd-pending"
                          }`}
                        >
                          {delivery.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* QUICK ACTIONS */}
          <div className="vd-card">
            <div className="vd-card-header">
              <h2>Quick Actions</h2>
            </div>

            <div className="vd-quick-actions">
              <Link
                to="/volunteer/available"
                className="vd-action-link"
              >
                <span>♧ &nbsp; Browse Available Deliveries</span>
                <span>→</span>
              </Link>

              <Link
                to="/volunteer/assignments"
                className="vd-action-link"
              >
                <span>▤ &nbsp; View My Assignments</span>
                <span>→</span>
              </Link>

              <Link
                to="/volunteer/history"
                className="vd-action-link"
              >
                <span>✓ &nbsp; Delivery History</span>
                <span>→</span>
              </Link>

              <Link
                to="/volunteer/profile"
                className="vd-action-link"
              >
                <span>♙ &nbsp; Update My Profile</span>
                <span>→</span>
              </Link>
            </div>
          </div>

        </section>
      </div>
    </VolunteerPageShell>
  );
}
