import { useCallback, useEffect, useMemo, useState } from "react";
import { getDonorPickupRequests } from "../../services/donorService";
import StatusBadge from "../../components/common/StatusBadge";
import { formatDateTime, formatQuantity, statusLabel } from "../../utils/helpers";

const FILTERS = ["ALL", "PENDING", "ASSIGNED", "PICKED_UP", "DELIVERED", "CANCELLED"];

export default function PickupRequests() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await getDonorPickupRequests());
    } catch (err) {
      setError(err.message || "Could not load pickup requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => items.filter((r) => filter === "ALL" || r.status === filter),
    [items, filter]
  );

  if (loading) return <p className="state" role="status">Loading pickup requests...</p>;

  if (error) {
    return (
      <div className="state state--error" role="alert">
        <p>{error}</p>
        <button type="button" className="btn btn--ghost" onClick={load}>Try again</button>
      </div>
    );
  }

  return (
    <>
      <header>
        <h1 className="dash-title">Pickup requests</h1>
        <p className="muted">Recipients request your food. The status changes as a volunteer is assigned and the food moves.</p>
      </header>

      <section className="panel">
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {statusLabel(f)}
              </button>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <p className="state">No pickup requests yet.</p>
        ) : visible.length === 0 ? (
          <p className="state">No requests match your filter.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Food</th>
                  <th>Recipient</th>
                  <th>Quantity</th>
                  <th>Pickup time</th>
                  <th>Requested</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td className="muted">PR-{r.id}</td>
                    <td style={{ fontWeight: 600 }}>{r.food}</td>
                    <td>{r.recipient}</td>
                    <td>{formatQuantity(r.quantity, r.unit)}</td>
                    <td>{formatDateTime(r.scheduledPickupAt)}</td>
                    <td className="muted">{formatDateTime(r.requestedAt)}</td>
                    <td><StatusBadge status={r.status} /></td>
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