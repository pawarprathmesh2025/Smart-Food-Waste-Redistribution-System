
import RecipientPageShell from "./RecipientPageShell";

const pickups = [
  {
    id: "PK001",
    food: "Cooked Meals",
    donor: "Sunrise Hotel",
    volunteer: "Rahul Jadhav",
    date: "24 Nov 2026",
    status: "Approved",
  },
  {
    id: "PK002",
    food: "Bakery Items",
    donor: "City Bakery",
    volunteer: "Priya Patil",
    date: "25 Nov 2026",
    status: "Pending",
  },
  {
    id: "PK003",
    food: "Fresh Fruits",
    donor: "Fresh Mart",
    volunteer: "Amit Shah",
    date: "22 Nov 2026",
    status: "Completed",
  },
];

export default function PickupRequests() {
  return (
    <RecipientPageShell active="/recipient/pickups">
      <div className="rp-page">
        <h1 className="rp-page-title">Pickup Requests</h1>
        <p className="rp-page-subtitle">
          View your food pickup requests and delivery progress.
        </p>

        <div className="rp-stats">
          <div className="rp-stat-card">
            <div className="rp-stat-icon">🚚</div>
            <p>Total Pickups</p>
            <h2>03</h2>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon">⌛</div>
            <p>Pending</p>
            <h2>01</h2>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon">✓</div>
            <p>Approved</p>
            <h2>01</h2>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon">♡</div>
            <p>Completed</p>
            <h2>01</h2>
          </div>
        </div>

        <div className="rp-card">
          <div className="rp-card-heading">
            <h3>Pickup History</h3>
          </div>

          <div className="rp-table-wrap">
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Pickup ID</th>
                  <th>Food</th>
                  <th>Donor</th>
                  <th>Volunteer</th>
                  <th>Pickup Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {pickups.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.food}</td>
                    <td>{item.donor}</td>
                    <td>{item.volunteer}</td>
                    <td>{item.date}</td>
                    <td>
                      <span
                        className={`rp-status ${
                          item.status === "Completed"
                            ? "completed"
                            : item.status === "Pending"
                            ? "pending"
                            : ""
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </RecipientPageShell>
  );
}
