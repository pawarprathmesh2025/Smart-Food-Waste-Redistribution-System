
import VolunteerPageShell from "./VolunteerPageShell";

const history = [
  {
    id: "HIS001",
    donor: "City Bakery",
    recipient: "Care Foundation",
    food: "Bakery Items",
    quantity: "25 Packets",
    date: "23 Nov 2026",
    status: "Completed",
  },
  {
    id: "HIS002",
    donor: "Fresh Mart",
    recipient: "Hope Shelter",
    food: "Fresh Fruits",
    quantity: "30 kg",
    date: "21 Nov 2026",
    status: "Completed",
  },
  {
    id: "HIS003",
    donor: "Sunrise Hotel",
    recipient: "Helping Hands Foundation",
    food: "Cooked Meals",
    quantity: "40 Meals",
    date: "19 Nov 2026",
    status: "Completed",
  },
  {
    id: "HIS004",
    donor: "Food Corner",
    recipient: "Care Foundation",
    food: "Packed Meals",
    quantity: "35 Meals",
    date: "17 Nov 2026",
    status: "Completed",
  },
];

export default function DeliveryHistory() {
  return (
    <VolunteerPageShell active="/volunteer/history">
      <div className="vp-page">
        <h1 className="vp-page-title">Delivery History</h1>
        <p className="vp-page-subtitle">
          Review your completed food delivery activities.
        </p>

        <div className="vp-stats">
          <div className="vp-stat-card">
            <div className="vp-stat-icon">✓</div>
            <h3>Completed Deliveries</h3>
            <strong>{history.length}</strong>
          </div>

          <div className="vp-stat-card">
            <div className="vp-stat-icon">♧</div>
            <h3>Food Distributed</h3>
            <strong>130 kg</strong>
          </div>

          <div className="vp-stat-card">
            <div className="vp-stat-icon">♡</div>
            <h3>Organizations Helped</h3>
            <strong>3</strong>
          </div>

          <div className="vp-stat-card">
            <div className="vp-stat-icon">✦</div>
            <h3>Volunteer Rating</h3>
            <strong>4.9/5</strong>
          </div>
        </div>

        <div className="vp-card">
          <div className="vp-card-heading">
            <div>
              <h3>Completed Delivery Records</h3>
              <p>Your contribution to reducing food waste.</p>
            </div>
          </div>

          <div className="vp-table-wrap">
            <table className="vp-table">
              <thead>
                <tr>
                  <th>Delivery ID</th>
                  <th>Donor</th>
                  <th>Recipient</th>
                  <th>Food Type</th>
                  <th>Quantity</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.donor}</td>
                    <td>{item.recipient}</td>
                    <td>{item.food}</td>
                    <td>{item.quantity}</td>
                    <td>{item.date}</td>
                    <td>
                      <span className="vp-status completed">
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
    </VolunteerPageShell>
  );
}
