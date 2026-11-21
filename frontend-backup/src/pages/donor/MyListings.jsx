import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { cancelDonorListing, getDonorListings } from "../../services/donorService";
import StatusBadge from "../../components/common/StatusBadge";
import FoodThumb from "../../components/common/FoodThumb";
import { formatDateTime, formatQuantity, statusLabel } from "../../utils/helpers";

const FILTERS = ["ALL", "AVAILABLE", "MATCHED", "PICKED_UP", "DELIVERED", "EXPIRED", "CANCELLED"];

export default function MyListings() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await getDonorListings());
    } catch (err) {
      setError(err.message || "Could not load your listings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return items.filter(
      (l) => (filter === "ALL" || l.status === filter) && (!text || l.name.toLowerCase().includes(text))
    );
  }, [items, filter, query]);

  async function handleCancel(item) {
    if (!window.confirm(`Cancel the listing for ${item.name}?`)) return;
    setBusyId(item.id);
    setActionError("");
    try {
      await cancelDonorListing(item.id);
      setItems((list) => list.map((l) => (l.id === item.id ? { ...l, status: "CANCELLED" } : l)));
    } catch (err) {
      setActionError(err.message || "Could not cancel the listing.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="state" role="status">Loading your listings...</p>;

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
      <header className="dash-head">
        <div>
          <h1 className="dash-title">My listings</h1>
          <p className="muted">All the food you have listed, with its current status.</p>
        </div>
        <Link to="/donor/create-listing" className="btn btn--primary">Create listing</Link>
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
          <input type="search" className="input search" aria-label="Search by food name"
            placeholder="Search food" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        {actionError && <p className="alert" role="alert">{actionError}</p>}

        {items.length === 0 ? (
          <div className="state">
            <p>You have not listed any food yet.</p>
            <Link to="/donor/create-listing" className="panel__link">Create your first listing</Link>
          </div>
        ) : visible.length === 0 ? (
          <p className="state">No listings match your filter.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Food item</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Available from</th>
                  <th>Safe until</th>
                  <th>Status</th>
                  <th><span style={{ position: "absolute", left: -9999 }}>Action</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="cell-food">
                        <FoodThumb category={l.category} size={40} />
                        {l.name}
                      </div>
                    </td>
                    <td className="muted">{l.category}</td>
                    <td>{formatQuantity(l.quantity, l.unit)}</td>
                    <td>{formatDateTime(l.availableFrom)}</td>
                    <td>{formatDateTime(l.safeUntil)}</td>
                    <td><StatusBadge status={l.status} /></td>
                    <td>
                      {l.status === "AVAILABLE" && (
                        <button type="button" className="btn btn--danger" disabled={busyId === l.id}
                          aria-label={`Cancel listing for ${l.name}`} onClick={() => handleCancel(l)}>
                          {busyId === l.id ? "Cancelling..." : "Cancel"}
                        </button>
                      )}
                    </td>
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