import DonorPageShell from "./DonorPageShell";

// Sample data for the UI prototype. No API calls.
const history = [
  { id: "PR003", food: "Dal rice", recipient: "Sample Organization A", plates: 25, date: "08 Dec 2026" },
  { id: "PR004", food: "Veg biryani", recipient: "Sample Organization B", plates: 30, date: "08 Dec 2026" },
  { id: "PR005", food: "Chapati and sabzi", recipient: "Sample Organization A", plates: 15, date: "08 Dec 2026" },
];

export default function DonationHistory() {
  const organizations = new Set(history.map((r) => r.recipient)).size;
  const totalPlates = history.reduce((sum, r) => sum + r.plates, 0);

  return (
    <DonorPageShell active="/donor/history">
      <div className="dp-page">
        <h1 className="dp-page-title">Donation History</h1>
        <p className="dp-page-subtitle">
          Review your completed donations and the impact of your contributions. Showing sample data.
        </p>

        <div
          className="dp-history-stats"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20, marginBottom: 24 }}
        >
          <div className="dp-card">
            <span>♡</span>
            <p>Total Completed Donations</p>
            <h2>{history.length}</h2>
          </div>

          <div className="dp-card">
            <span>♧</span>
            <p>Total Food Donated</p>
            <h2>{totalPlates} plates</h2>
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
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.food}</td>
                    <td>{item.recipient}</td>
                    <td>{item.plates} plates</td>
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
