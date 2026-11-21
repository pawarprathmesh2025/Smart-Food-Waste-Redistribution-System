import { useCallback, useEffect, useState } from "react";
import { getDonorHistory } from "../../services/donorService";
import StatusBadge from "../../components/common/StatusBadge";
import { formatDateTime, formatQuantity } from "../../utils/helpers";

const TYPE_LABEL = { DONATION: "Donation", REDISTRIBUTION: "Redistribution" };

export default function DonationHistory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await getDonorHistory());
    } catch (err) {
      setError(err.message || "Could not load your donation history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="state" role="status">Loading your donation history...</p>;

  if (error) {
    return (
      <div className="state state--error" role="alert">
        <p>{error}</p>
        <button type="button" className="btn btn--ghost" onClick={load}>Try again</button>
      </div>
    );
  }

  const completed = items.filter((t) => t.status === "COMPLETED");
  const recipients = new Set(completed.map((t) => t.recipient)).size;

  return (
    <>
      <header>
        <h1 className="dash-title">Donation history</h1>
        <p className="muted">Every finished donation and where your food went.</p>
      </header>

      <section className="kpis kpis--3" aria-label="Summary">
        <div className="kpi">
          <div>
            <div className="kpi__value">{completed.length}</div>
            <div className="kpi__label">Completed donations</div>
          </div>
        </div>
        <div className="kpi">
          <div>
            <div className="kpi__value">{items.length - completed.length}</div>
            <div className="kpi__label">Failed or cancelled</div>
          </div>
        </div>
        <div className="kpi">
          <div>
            <div className="kpi__value">{recipients}</div>
            <div className="kpi__label">Recipients helped</div>
          </div>
        </div>
      </section>

      <section className="panel">
        {items.length === 0 ? (
          <p className="state">No donations yet. Finished donations will appear here.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Food</th>
                  <th>Recipient</th>
                  <th>Quantity</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id}>
                    <td>{formatDateTime(t.completedAt)}</td>
                    <td style={{ fontWeight: 600 }}>{t.food}</td>
                    <td>{t.recipient}</td>
                    <td>{formatQuantity(t.quantity, t.unit)}</td>
                    <td className="muted">{TYPE_LABEL[t.type] || t.type}</td>
                    <td><StatusBadge status={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}