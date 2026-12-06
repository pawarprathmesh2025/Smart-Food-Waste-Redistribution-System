
import { useEffect, useState } from "react";
import { getDashboardStats } from "../services/dashboardService";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await getDashboardStats();

        if (response.success) {
          setStats(response.data);

          const token =
            sessionStorage.getItem("token") ||
            localStorage.getItem("token");

          const payload = JSON.parse(
            atob(token.split(".")[1])
          );

          setRole(Number(payload.role_id));
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Failed to load dashboard statistics"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p>{error}</p>;
  if (!stats) return <p>No dashboard data available.</p>;

  const cards = role === 1
    ? [
        ["Total Users", stats.totalUsers],
        ["Total Donors", stats.totalDonors],
        ["Available Food", stats.availableFood],
        ["AI Predictions", stats.totalPredictions],
        ["Pending Pickups", stats.pendingPickups],
        ["Successful Deliveries", stats.successfulDeliveries],
      ]
    : [
        ["Total Donations", stats.statistics.total_donations],
        ["Available Donations", stats.statistics.available_donations],
        ["Delivered Donations", stats.statistics.delivered_donations],
        ["Cancelled Donations", stats.statistics.cancelled_donations],
        ["Total Quantity", stats.statistics.total_quantity],
      ];

  return (
    <div>
      <h1>{role === 1 ? "Admin Dashboard" : "Donor Dashboard"}</h1>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: "20px"
      }}>
        {cards.map(([title, value]) => (
          <div
            key={title}
            style={{
              padding: "25px",
              border: "1px solid #ddd",
              borderRadius: "10px"
            }}
          >
            <h3>{title}</h3>
            <h2>{value ?? 0}</h2>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Dashboard;
