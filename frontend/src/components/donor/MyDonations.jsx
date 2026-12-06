
import { useCallback, useEffect, useState } from "react";
import DonorPageShell from "./DonorPageShell";
import { cancelDonorListing, getDonorListings } from "../../services/donorService";
import { formatDate, formatQuantity } from "../../utils/helpers";
import "./MyDonations.css";
const STATUS_LABELS = {
  AVAILABLE: "Available",
  MATCHED: "Matched",
  PICKED_UP: "In Progress",
  DELIVERED: "Completed",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export default function MyDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const listings = await getDonorListings();
      setDonations(
        listings.map((l) => ({
          id: l.id,
          code: `DON${String(l.id).padStart(3, "0")}`,
          food: l.name,
          category: l.category,
          quantity: formatQuantity(l.quantity, l.unit),
          date: formatDate(l.createdAt || l.availableFrom),
          rawStatus: l.status,
          status: STATUS_LABELS[l.status] || l.status,
        }))
      );
    } catch (err) {
      setError(err.message || "Could not load your donations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this donation?")) return;
    try {
      await cancelDonorListing(id);
      await load();
    } catch (err) {
      setError(err.message || "Could not cancel the donation.");
    }
  };

  const filteredDonations = donations.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch =
      item.code.toLowerCase().includes(q) ||
      item.food.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    const matchesFilter = filter === "All" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  return (
    <DonorPageShell active="/donor/donations">
      <div className="dp-page">
        <h1 className="dp-page-title">My Donations</h1>
        <p className="dp-page-subtitle">
          View and manage all your food donation records.
        </p>

        <div className="dp-card">
          <div className="dp-donation-toolbar">
            <input
              type="text"
              placeholder="Search by donation ID or food..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>All</option>
              <option>Available</option>
              <option>Matched</option>
              <option>In Progress</option>
              <option>Completed</option>
              <option>Expired</option>
              <option>Cancelled</option>
            </select>
          </div>

          <div className="dp-table-wrap">
            <table className="dp-table">
              <thead>
                <tr>
                  <th>Donation ID</th>
                  <th>Food Item</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredDonations.length > 0 ? (
                  filteredDonations.map((item) => (
                    <tr key={item.id}>
                      <td>{item.code}</td>
                      <td>{item.food}</td>
                      <td>{item.category}</td>
                      <td>{item.quantity}</td>
                      <td>{item.date}</td>
                      <td>
                        <span className="dp-status">
                          {item.status}
                        </span>
                      </td>
                      <td>
                        {item.rawStatus === "AVAILABLE" ? (
                          <button type="button" onClick={() => handleCancel(item.id)}>
                            Cancel
                          </button>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="dp-empty">
                      {loading ? "Loading..." : error || "No donations found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DonorPageShell>
  );
}
