
import { useEffect, useState } from "react";
import DonorPageShell from "./DonorPageShell";
import { getDonorHistory } from "../../services/donorService";
import { formatDate, formatQuantity } from "../../utils/helpers";

export default function DonationHistory() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getDonorHistory()
      .then(setRows)
      .catch((err) => setError(err.message || "Could not load donation history."));
  }, []);

  const completed = rows.filter((r) => r.status === "DELIVERED" || r.status === "COMPLETED");
  const history = completed.map((r) => ({
    id: `PR${String(r.id).padStart(3, "0")}`,
    food: r.food,
    recipient: r.recipient,
    quantity: formatQuantity(r.quantity, r.unit),
    date: formatDate(r.scheduledPickupAt),
  }));
  const organizations = new Set(completed.map((r) => r.recipientId)).size;
  const totalFood = completed.reduce((sum, r) => sum + r.quantity, 0);

  return (
    <DonorPageShell active="/donor/history">
      <div className="dp-page">
        <h1 className="dp-page-title">Donation History</h1>
        <p className="dp-page-subtitle">
          Review your completed donations and the impact of your contributions.
        </p>

        <div className="dp-history-stats">
          <div className="dp-card">
            <span>♡</span>
            <p>Total Completed Donations</p>
            <h2>{history.length}</h2>
          </div>

          <div className="dp-card">
            <span>♧</span>
            <p>Total Food Donated</p>
            <h2>{formatQuantity(totalFood)}</h2>
          </div>

          <div className="dp-card">
            <span>♙</span>
            <p>Organizations Supported</p>
            <h2>{organizations}</h2>
          </div>
        </div>

        <div className="dp-card">
          <h2>Completed Donation Records</h2>

          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>
                  <th>Donation ID</th>
                  <th>Food Item</th>
                  <th>Recipient</th>
                  <th>Quantity</th>
                  <th>Completed Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {history.length === 0 && (
                  <tr>
                    <td colSpan="6" className="dp-empty">{error || "No completed donations yet."}</td>
                  </tr>
                )}
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.food}</td>
                    <td>{item.recipient}</td>
                    <td>{item.quantity}</td>
                    <td>{item.date}</td>
                    <td>
                      <span className="dp-status">Completed</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dp-history-message">
          <span>✦</span>
          <div>
            <h3>Thank You for Making a Difference!</h3>
            <p>
              Your food donations help connect surplus food with
              communities that need it.
            </p>
          </div>
        </div>
      </div>
    </DonorPageShell>
  );
}
