
import { useMemo, useState } from "react";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./DeliveryTracking.css";

const initialDeliveries = [
  {
    id: 1,
    listing: "Listing #1",
    food: "Fresh Vegetable Meals",
    donor: "Green Leaf Restaurant",
    recipient: "Hope Community Kitchen",
    volunteer: "Rahul Jadhav",
    phone: "9876543210",
    quantity: "40 meals",
    pickup: "Baner, Pune",
    destination: "Kothrud, Pune",
    status: "Delivered",
    date: "20 Nov 2026",
    time: "10:30 AM",
    progress: 100,
  },
  {
    id: 2,
    listing: "Listing #2",
    food: "Rice and Dal",
    donor: "Food Corner",
    recipient: "Helping Hands NGO",
    volunteer: "Amit Patil",
    phone: "9876543211",
    quantity: "30 meals",
    pickup: "Aundh, Pune",
    destination: "Shivajinagar, Pune",
    status: "In Transit",
    date: "20 Nov 2026",
    time: "11:15 AM",
    progress: 65,
  },
  {
    id: 3,
    listing: "Listing #3",
    food: "Fresh Fruit Packs",
    donor: "Healthy Bites",
    recipient: "Hope Community Kitchen",
    volunteer: "Sneha Sharma",
    phone: "9876543212",
    quantity: "25 packets",
    pickup: "Wakad, Pune",
    destination: "Baner, Pune",
    status: "Picked Up",
    date: "20 Nov 2026",
    time: "12:00 PM",
    progress: 40,
  },
  {
    id: 4,
    listing: "Listing #4",
    food: "Bread and Snacks",
    donor: "Daily Fresh Bakery",
    recipient: "Care Foundation",
    volunteer: "Not Assigned",
    phone: "N/A",
    quantity: "20 packets",
    pickup: "Pimple Saudagar, Pune",
    destination: "Akurdi, Pune",
    status: "Pending",
    date: "20 Nov 2026",
    time: "01:00 PM",
    progress: 10,
  },
];

const filters = [
  "All",
  "Pending",
  "Picked Up",
  "In Transit",
  "Delivered",
];

const statusProgress = {
  Pending: 10,
  "Picked Up": 40,
  "In Transit": 65,
  Delivered: 100,
};

function getStatusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

export default function DeliveryTracking() {
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [message, setMessage] = useState("");

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((item) => {
      const matchesSearch = [
        item.listing,
        item.food,
        item.donor,
        item.recipient,
        item.volunteer,
        item.pickup,
        item.destination,
        item.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || item.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [deliveries, search, filter]);

  const deliveredCount = deliveries.filter(
    (item) => item.status === "Delivered"
  ).length;

  const transitCount = deliveries.filter(
    (item) => item.status === "In Transit"
  ).length;

  const pendingCount = deliveries.filter(
    (item) => item.status === "Pending"
  ).length;

  const pickedUpCount = deliveries.filter(
    (item) => item.status === "Picked Up"
  ).length;

  const updateDeliveryStatus = (id, status) => {
    const updatedDelivery = {
      ...deliveries.find((item) => item.id === id),
      status,
      progress: statusProgress[status],
    };

    setDeliveries((previous) =>
      previous.map((item) =>
        item.id === id ? updatedDelivery : item
      )
    );

    setSelectedDelivery(updatedDelivery);
    setMessage(`Delivery status updated to ${status}.`);
  };

  const resetFilters = () => {
    setSearch("");
    setFilter("All");
    setSelectedDelivery(null);
  };

  const getTimeline = (status) => [
    {
      label: "Request Created",
      description: "Food delivery request registered.",
      completed: true,
    },
    {
      label: "Food Picked Up",
      description: "Food collected from the donor.",
      completed: ["Picked Up", "In Transit", "Delivered"].includes(status),
    },
    {
      label: "Out for Delivery",
      description: "Volunteer is on the way to the recipient.",
      completed: ["In Transit", "Delivered"].includes(status),
    },
    {
      label: "Successfully Delivered",
      description: "Food received by the recipient.",
      completed: status === "Delivered",
    },
  ];

  return (
    <AdminPageShell active="/admin/delivery-tracking">
      <div className="dt-page">

        {/* PAGE HEADER */}
        <div className="dt-heading">
          <div>
            <span className="dt-eyebrow">
              SMART FOOD REDISTRIBUTION
            </span>

            <h1>Delivery Tracking</h1>

            <p>
              Monitor food pickups, deliveries and volunteer activities.
            </p>
          </div>

          <button
            type="button"
            className="dt-refresh"
            onClick={resetFilters}
          >
            ↻ Refresh
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="dt-message" role="status">
            <span>✓ {message}</span>

            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <section className="dt-stats">

          <article className="dt-stat-card">
            <div className="dt-stat-icon orange">🚚</div>
            <span>Total Deliveries</span>
            <h2>{deliveries.length}</h2>
            <small>All delivery requests</small>
          </article>

          <article className="dt-stat-card">
            <div className="dt-stat-icon green">✓</div>
            <span>Delivered</span>
            <h2>{deliveredCount}</h2>
            <small>Successfully completed</small>
          </article>

          <article className="dt-stat-card">
            <div className="dt-stat-icon purple">📦</div>
            <span>In Transit</span>
            <h2>{transitCount}</h2>
            <small>Currently on the way</small>
          </article>

          <article className="dt-stat-card">
            <div className="dt-stat-icon yellow">◷</div>
            <span>Pending</span>
            <h2>{pendingCount}</h2>
            <small>Awaiting pickup</small>
          </article>

        </section>

        {/* DELIVERY RECORDS */}
        <section className="dt-panel">

          <div className="dt-panel-header">
            <div>
              <span className="dt-eyebrow">DELIVERY MANAGEMENT</span>
              <h2>Delivery Records</h2>
              <p>
                Track and manage all food delivery requests.
              </p>
            </div>

            <span className="dt-highlight-badge">
              {filteredDeliveries.length} Records
            </span>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="dt-toolbar">

            <div className="dt-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search deliveries, donors, recipients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search deliveries"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="dt-filters">
              {filters.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={filter === item ? "selected" : ""}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>

          </div>

          {/* DELIVERY TABLE */}
          <div className="dt-table-wrapper">
            <table className="dt-table">
              <thead>
                <tr>
                  <th>LISTING</th>
                  <th>DONOR</th>
                  <th>RECIPIENT</th>
                  <th>QUANTITY</th>
                  <th>VOLUNTEER</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {filteredDeliveries.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.listing}</strong>
                      <small>{item.food}</small>
                    </td>

                    <td>{item.donor}</td>
                    <td>{item.recipient}</td>
                    <td>{item.quantity}</td>
                    <td>{item.volunteer}</td>

                    <td>
                      <span
                        className={`dt-status ${getStatusClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="dt-view-btn"
                        onClick={() => setSelectedDelivery(item)}
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredDeliveries.length === 0 && (
                  <tr>
                    <td colSpan="7" className="dt-empty">
                      No matching delivery records found.
                      <button type="button" onClick={resetFilters}>
                        Reset Filters
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="dt-table-footer">
            <span>
              Showing {filteredDeliveries.length} of {deliveries.length} deliveries
            </span>

            <span>
              {pickedUpCount} picked up · {transitCount} in transit
            </span>
          </div>

        </section>

        {/* DELIVERY DETAILS */}
        {selectedDelivery && (
          <section className="dt-panel dt-details">

            <div className="dt-panel-header">
              <div>
                <span className="dt-eyebrow">
                  DELIVERY INFORMATION
                </span>

                <h2>{selectedDelivery.listing} Details</h2>

                <p>
                  Review delivery information and update its progress.
                </p>
              </div>

              <button
                type="button"
                className="dt-close"
                onClick={() => setSelectedDelivery(null)}
                aria-label="Close delivery details"
              >
                ✕
              </button>
            </div>

            {/* DELIVERY INFORMATION */}
            <div className="dt-detail-grid">

              <div>
                <small>Food Item</small>
                <strong>{selectedDelivery.food}</strong>
              </div>

              <div>
                <small>Donor</small>
                <strong>{selectedDelivery.donor}</strong>
              </div>

              <div>
                <small>Recipient</small>
                <strong>{selectedDelivery.recipient}</strong>
              </div>

              <div>
                <small>Volunteer</small>
                <strong>{selectedDelivery.volunteer}</strong>
              </div>

              <div>
                <small>Volunteer Phone</small>
                <strong>{selectedDelivery.phone}</strong>
              </div>

              <div>
                <small>Quantity</small>
                <strong>{selectedDelivery.quantity}</strong>
              </div>

              <div>
                <small>Pickup Location</small>
                <strong>{selectedDelivery.pickup}</strong>
              </div>

              <div>
                <small>Delivery Location</small>
                <strong>{selectedDelivery.destination}</strong>
              </div>

              <div>
                <small>Scheduled Date</small>
                <strong>{selectedDelivery.date}</strong>
              </div>

              <div>
                <small>Scheduled Time</small>
                <strong>{selectedDelivery.time}</strong>
              </div>

            </div>

            {/* DELIVERY PROGRESS */}
            <div className="dt-progress-section">
              <div className="dt-progress-heading">
                <strong>Delivery Progress</strong>
                <strong>{selectedDelivery.progress}%</strong>
              </div>

              <div className="dt-progress-track">
                <div
                  className="dt-progress-fill"
                  style={{
                    width: `${selectedDelivery.progress}%`,
                  }}
                />
              </div>

              <div className="dt-progress-labels">
                <span>Request</span>
                <span>Picked Up</span>
                <span>In Transit</span>
                <span>Delivered</span>
              </div>
            </div>

            {/* TRACKING TIMELINE */}
            <div className="dt-timeline-section">
              <h3>Tracking Timeline</h3>

              <div className="dt-timeline">
                {getTimeline(selectedDelivery.status).map((step) => (
                  <div
                    className={`dt-timeline-step ${
                      step.completed ? "completed" : ""
                    }`}
                    key={step.label}
                  >
                    <span className="dt-timeline-dot">
                      {step.completed ? "✓" : ""}
                    </span>

                    <div>
                      <strong>{step.label}</strong>
                      <small>{step.description}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* UPDATE STATUS */}
            <div className="dt-update-status">
              <label htmlFor="delivery-status">
                Update Delivery Status
              </label>

              <select
                id="delivery-status"
                value={selectedDelivery.status}
                onChange={(e) =>
                  updateDeliveryStatus(
                    selectedDelivery.id,
                    e.target.value
                  )
                }
              >
                {filters
                  .filter((item) => item !== "All")
                  .map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
              </select>
            </div>

          </section>
        )}

        {/* RECENT ACTIVITY */}
        <section className="dt-panel dt-activity">

          <div className="dt-panel-header">
            <div>
              <h2>Recent Delivery Activity</h2>
              <p>
                Latest updates from your delivery workflow.
              </p>
            </div>

            <span className="dt-highlight-badge">
              {deliveries.length} Records
            </span>
          </div>

          <div className="dt-activity-grid">
            {deliveries.slice(0, 4).map((item) => (
              <article className="dt-activity-card" key={item.id}>
                <div className="dt-activity-icon">🚚</div>

                <div>
                  <strong>
                    {item.listing} - {item.status}
                  </strong>

                  <p>{item.recipient}</p>

                  <small>
                    {item.quantity} · {item.date} · {item.time}
                  </small>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDelivery(item)}
                  aria-label={`View ${item.listing}`}
                >
                  →
                </button>
              </article>
            ))}
          </div>

        </section>

        <footer className="dt-footer">
          SharePlate © 2026 | Good Food, Better Tomorrow
        </footer>

      </div>
    </AdminPageShell>
  );
}
