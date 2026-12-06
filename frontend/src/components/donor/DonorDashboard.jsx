
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDonorDashboard } from "../../services/donorService";
import { useAuth } from "../../hooks/useAuth";
import { formatDate, formatQuantity } from "../../utils/helpers";
import DonorPageShell from "./DonorPageShell";
import "./DonorDashboard.css";

const STATUS_LABELS = {
  AVAILABLE: "Available",
  MATCHED: "Matched",
  PICKED_UP: "In Progress",
  DELIVERED: "Completed",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export default function DonorDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getDonorDashboard()
      .then(setDashboard)
      .catch((err) => setError(err.message || "Could not load the dashboard."));
  }, []);

  const s = dashboard?.stats;
  const stats = [
    { icon: "♧", label: "Total Donations", value: s ? s.totalListings : "-" },
    { icon: "✓", label: "Completed Donations", value: s ? s.completedDonations : "-" },
    { icon: "◷", label: "Pending Pickups", value: s ? s.pendingPickups : "-" },
    { icon: "♡", label: "Food Donated", value: s ? formatQuantity(s.totalQuantity) : "-" },
  ];

  const donations = (dashboard?.listings || []).map((l) => ({
    id: `DON${String(l.id).padStart(3, "0")}`,
    food: l.name,
    quantity: formatQuantity(l.quantity, l.unit),
    date: formatDate(l.createdAt || l.availableFrom),
    status: STATUS_LABELS[l.status] || l.status,
  }));

  return (
    <DonorPageShell active="/donor">
      <div className="dd-page">

        <section className="dd-welcome">
          <div className="dd-welcome-content">
            <span className="dd-welcome-tag">✦ DONOR OVERVIEW</span>
            <h1>
              Welcome Back, <span>{dashboard?.donorName || user?.first_name || "Donor"}!</span>
            </h1>
            <p>
              Manage your food donations and make a meaningful
              difference. Track your contributions and help reduce
              food waste across SharePlate.
            </p>
          </div>

          <div className="dd-welcome-icon">♡</div>
        </section>

        <section className="dd-stats">
          {stats.map((item) => (
            <div className="dd-stat-card" key={item.label}>
              <div className="dd-stat-icon">{item.icon}</div>
              <div>
                <p>{item.label}</p>
                <h2>{item.value}</h2>
              </div>
            </div>
          ))}
        </section>

        <section className="dd-content-grid">
          <div className="dd-card">
            <div className="dd-card-header">
              <h2>Recent Donations</h2>
              <Link to="/donor/donations">View All →</Link>
            </div>

            {error && <p role="alert" style={{ color: "#c62828" }}>{error}</p>}
            {dashboard && donations.length === 0 && <p>No donations yet. Start by donating food.</p>}

            <div className="dp-table-wrap">
              <table className="dp-table">
                <thead>
                  <tr>
                    <th>Donation ID</th>
                    <th>Food Item</th>
                    <th>Quantity</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.food}</td>
                      <td>{item.quantity}</td>
                      <td>{item.date}</td>
                      <td>
                        <span className="dp-status">
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="dd-card">
            <div className="dd-card-header">
              <h2>Quick Actions</h2>
            </div>

            <div className="dd-actions">
              <Link to="/donor/donate" className="dd-action-link">
                <span>♧ &nbsp; Donate Food</span>
                <span>→</span>
              </Link>

              <Link to="/donor/donations" className="dd-action-link">
                <span>♡ &nbsp; My Donations</span>
                <span>→</span>
              </Link>

              <Link to="/donor/tracking" className="dd-action-link">
                <span>↗ &nbsp; Track Pickup</span>
                <span>→</span>
              </Link>

              <Link to="/donor/history" className="dd-action-link">
                <span>▤ &nbsp; Donation History</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </section>

        <section className="dd-impact">
          <div>
            <span className="dd-impact-icon">✦</span>
            <div>
              <h2>Your Donation Impact</h2>
              <p>
                Every meal donated is an opportunity to make
                someone's day better.
              </p>
            </div>
          </div>
          <Link to="/donor/history">Explore Impact →</Link>
        </section>

      </div>
    </DonorPageShell>
  );
}
