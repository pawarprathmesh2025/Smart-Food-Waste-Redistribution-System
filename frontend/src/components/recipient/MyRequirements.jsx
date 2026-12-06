
import RecipientPageShell from "./RecipientPageShell";

const requirements = [
  {
    id: "REQ001",
    food: "Cooked Meals",
    quantity: "50 Meals",
    date: "24 Nov 2026",
    status: "Approved",
  },
  {
    id: "REQ002",
    food: "Bakery Items",
    quantity: "20 Packets",
    date: "23 Nov 2026",
    status: "Pending",
  },
  {
    id: "REQ003",
    food: "Fresh Fruits",
    quantity: "15 Kg",
    date: "22 Nov 2026",
    status: "Completed",
  },
  {
    id: "REQ004",
    food: "Vegetables",
    quantity: "25 Kg",
    date: "21 Nov 2026",
    status: "Cancelled",
  },
];

export default function MyRequirements() {
  return (
    <RecipientPageShell active="/recipient/requirements">
      <div className="rp-page">
        <h1 className="rp-page-title">My Requirements</h1>
        <p className="rp-page-subtitle">
          Track and manage all your submitted food requirements.
        </p>

        <div className="rp-stats">
          <div className="rp-stat-card">
            <div className="rp-stat-icon">▤</div>
            <p>Total Requirements</p>
            <h2>04</h2>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon">✓</div>
            <p>Approved</p>
            <h2>01</h2>
          </div>

          <div className="rp-stat-card">
            <div className="rp-stat-icon">⌛</div>
            <p>Pending</p>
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
            <h3>Requirement History</h3>
          </div>

          <div className="rp-table-wrap">
            <table className="rp-table">
              <thead>
                <tr>
                  <th>Requirement ID</th>
                  <th>Food Type</th>
                  <th>Quantity</th>
                  <th>Required Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {requirements.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.food}</td>
                    <td>{item.quantity}</td>
                    <td>{item.date}</td>
                    <td>
                      <span
                        className={`rp-status ${
                          item.status === "Completed"
                            ? "completed"
                            : item.status === "Pending"
                            ? "pending"
                            : item.status === "Cancelled"
                            ? "cancelled"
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
