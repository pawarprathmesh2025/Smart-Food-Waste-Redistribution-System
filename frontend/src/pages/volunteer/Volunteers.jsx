
import { useMemo, useState } from "react";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./Volunteers.css";

const initialVolunteers = [
  {
    id: 1,
    name: "Rahul Jadhav",
    email: "rahul@example.com",
    phone: "9876543210",
    area: "Pune Central",
    deliveries: 34,
    availability: "Available",
    status: "Verified",
  },
  {
    id: 2,
    name: "Aditi Sharma",
    email: "aditi@example.com",
    phone: "9876543211",
    area: "Kothrud",
    deliveries: 26,
    availability: "Busy",
    status: "Verified",
  },
  {
    id: 3,
    name: "Neha Patil",
    email: "neha@example.com",
    phone: "9876543212",
    area: "Hadapsar",
    deliveries: 18,
    availability: "Available",
    status: "Pending",
  },
  {
    id: 4,
    name: "Arjun Mehta",
    email: "arjun@example.com",
    phone: "9876543213",
    area: "Baner",
    deliveries: 12,
    availability: "Offline",
    status: "Rejected",
  },
];

const filters = ["All", "Verified", "Pending", "Rejected"];

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function getStatusClass(status) {
  if (status === "Verified") return "vm-status--verified";
  if (status === "Pending") return "vm-status--pending";
  return "vm-status--rejected";
}

function getAvailabilityClass(availability) {
  return `vm-avail--${availability.toLowerCase()}`;
}

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState(initialVolunteers);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [message, setMessage] = useState("");

  const filteredVolunteers = useMemo(() => {
    return volunteers.filter((volunteer) => {
      const matchesSearch = [
        volunteer.name,
        volunteer.email,
        volunteer.phone,
        volunteer.area,
        volunteer.availability,
        volunteer.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || volunteer.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [volunteers, search, filter]);

  const verifiedCount = volunteers.filter(
    (volunteer) => volunteer.status === "Verified"
  ).length;

  const pendingCount = volunteers.filter(
    (volunteer) => volunteer.status === "Pending"
  ).length;

  const rejectedCount = volunteers.filter(
    (volunteer) => volunteer.status === "Rejected"
  ).length;

  const totalDeliveries = volunteers.reduce(
    (sum, volunteer) => sum + volunteer.deliveries,
    0
  );

  const availableCount = volunteers.filter(
    (volunteer) => volunteer.availability === "Available"
  ).length;

  const updateStatus = (id, status) => {
    setVolunteers((previous) =>
      previous.map((volunteer) =>
        volunteer.id === id
          ? { ...volunteer, status }
          : volunteer
      )
    );

    setSelectedVolunteer((previous) =>
      previous?.id === id
        ? { ...previous, status }
        : previous
    );

    setMessage(
      status === "Verified"
        ? "Volunteer verified successfully."
        : "Volunteer status updated successfully."
    );
  };

  const updateAvailability = (id, availability) => {
    setVolunteers((previous) =>
      previous.map((volunteer) =>
        volunteer.id === id
          ? { ...volunteer, availability }
          : volunteer
      )
    );

    setSelectedVolunteer((previous) =>
      previous?.id === id
        ? { ...previous, availability }
        : previous
    );

    setMessage("Volunteer availability updated.");
  };

  const resetFilters = () => {
    setSearch("");
    setFilter("All");
  };

  return (
    <AdminPageShell active="/admin/volunteers">
      <div className="vm-page">

        {/* PAGE HEADER */}
        <header className="vm-top">
          <div>
            <span className="vm-crumb">
              SMART FOOD REDISTRIBUTION
            </span>

            <h1>Volunteers Management</h1>

            <p>
              Manage volunteers, verify registrations and
              monitor delivery participation.
            </p>
          </div>

          <span className="vm-chip">
            <span className="vm-demo-dot" />
            Volunteer Management
          </span>
        </header>

        {/* SUCCESS MESSAGE */}
        {message && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "13px 16px",
              marginBottom: "20px",
              borderRadius: "12px",
              border: "1px solid #ecd7c3",
              background: "#fff8ed",
              color: "#956027",
              fontSize: "13px",
            }}
            role="status"
          >
            <span>✓ {message}</span>

            <button
              type="button"
              onClick={() => setMessage("")}
              style={{
                border: 0,
                background: "transparent",
                color: "inherit",
                fontSize: "20px",
                cursor: "pointer",
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* HERO SECTION */}
        <section
          className="vm-hero"
          style={{
            display: "grid",
            gridTemplateColumns: "1.1fr 0.9fr",
            alignItems: "center",
            gap: "25px",
            position: "relative",
            overflow: "hidden",
            padding: "28px 32px",
            marginBottom: "24px",
            border: "1px solid #F0D9C3",
            borderRadius: "22px",
            background: "linear-gradient(120deg, #FFF7EF, #F5D5B8)",
          }}
        >
          <div className="vm-hero-text">
            <span className="vm-crumb">
              OUR VOLUNTEER NETWORK
            </span>

            <h2
              style={{
                margin: "12px 0",
                fontSize: "clamp(25px, 3vw, 37px)",
                lineHeight: 1.2,
                fontWeight: 800,
                color: "#333333",
              }}
            >
              Together We Deliver
              <br />
              Hope & Happiness.
            </h2>

            <p>
              Our volunteers make food redistribution possible.
              Manage registrations, check availability and
              recognize every delivery contribution.
            </p>

            <div className="vm-hero-foot">
              <span>✓ Volunteer verification</span>
              <span>✓ Delivery contribution tracking</span>
            </div>
          </div>

          <div className="vm-hero-image">
            <div className="vm-hero-photo">
              🧑‍🤝‍🧑

              <img
                src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=800&q=80"
                alt="Community volunteers working together"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>

            <span className="vm-float vm-float-a">♡</span>
            <span className="vm-float vm-float-b">✦</span>
            <span className="vm-float vm-float-c">🥗</span>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="vm-stats">

          <article className="vm-stat vm-tone-total">
            <div className="vm-stat-head">
              <span
                className="vm-icon"
                style={{ "--bg": "#F5D5B8", "--fg": "#CC6B02" }}
              >
                ♟
              </span>
              <span>All registered volunteers</span>
            </div>

            <strong>{volunteers.length}</strong>
            <span className="vm-label">Total Volunteers</span>
            <span className="vm-stat-art">🧑‍🤝‍🧑</span>
          </article>

          <article className="vm-stat vm-tone-verified">
            <div className="vm-stat-head">
              <span
                className="vm-icon"
                style={{ "--bg": "#E3F2E6", "--fg": "#477C53" }}
              >
                ✓
              </span>
              <span>Approved registrations</span>
            </div>

            <strong>{verifiedCount}</strong>
            <span className="vm-label">Verified Volunteers</span>
            <span className="vm-stat-art">⭐</span>
          </article>

          <article className="vm-stat vm-tone-pending">
            <div className="vm-stat-head">
              <span
                className="vm-icon"
                style={{ "--bg": "#FFE9CF", "--fg": "#A66B0C" }}
              >
                ◷
              </span>
              <span>Awaiting verification</span>
            </div>

            <strong>{pendingCount}</strong>
            <span className="vm-label">Pending Volunteers</span>
            <span className="vm-stat-art">📋</span>
          </article>

          <article className="vm-stat vm-tone-rejected">
            <div className="vm-stat-head">
              <span
                className="vm-icon"
                style={{ "--bg": "#FBE2E4", "--fg": "#B02A3F" }}
              >
                ↗
              </span>
              <span>Completed delivery tasks</span>
            </div>

            <strong>{totalDeliveries}</strong>
            <span className="vm-label">Total Deliveries</span>
            <span className="vm-stat-art">🚚</span>
          </article>

        </section>

        {/* AVAILABILITY OVERVIEW */}
        <section
          className="vm-card"
          style={{ marginBottom: "24px" }}
        >
          <div className="vm-card-head">
            <div>
              <h2>Volunteer Availability</h2>
              <p>
                Check how many verified volunteers are currently
                available for food deliveries.
              </p>
            </div>

            <span className="vm-count">
              {availableCount} Available
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "14px",
            }}
          >
            <div
              style={{
                padding: "18px",
                borderRadius: "14px",
                background: "#E1F4E7",
                color: "#2F7D46",
              }}
            >
              <strong style={{ display: "block", fontSize: "26px" }}>
                {availableCount}
              </strong>
              <span style={{ fontSize: "12px" }}>Available</span>
            </div>

            <div
              style={{
                padding: "18px",
                borderRadius: "14px",
                background: "#FFECCF",
                color: "#A66B0C",
              }}
            >
              <strong style={{ display: "block", fontSize: "26px" }}>
                {volunteers.filter((v) => v.availability === "Busy").length}
              </strong>
              <span style={{ fontSize: "12px" }}>Busy</span>
            </div>

            <div
              style={{
                padding: "18px",
                borderRadius: "14px",
                background: "#EFE8E1",
                color: "#6F645A",
              }}
            >
              <strong style={{ display: "block", fontSize: "26px" }}>
                {volunteers.filter((v) => v.availability === "Offline").length}
              </strong>
              <span style={{ fontSize: "12px" }}>Offline</span>
            </div>
          </div>
        </section>

        {/* VOLUNTEER DIRECTORY */}
        <section className="vm-card">

          <div className="vm-card-head">
            <div>
              <h2>Registered Volunteers</h2>
              <p>
                Search, review and manage volunteer accounts
                and their delivery contributions.
              </p>
            </div>

            <div className="vm-head-right">
              <span className="vm-count">
                {filteredVolunteers.length} Records
              </span>
            </div>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="vm-tools">

            <input
              className="vm-search"
              type="text"
              placeholder="⌕  Search name, email, phone or area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search volunteers"
            />

            <div className="vm-filters">
              {filters.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={`vm-filter ${
                    filter === item ? "vm-filter--on" : ""
                  }`}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>

          </div>

          {/* VOLUNTEER TABLE */}
          <div className="vm-table-wrap">
            <table className="vm-table">
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Area</th>
                  <th>Deliveries</th>
                  <th>Availability</th>
                  <th>Verification</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredVolunteers.map((volunteer) => (
                  <tr key={volunteer.id}>

                    <td>
                      <div className="vm-org">
                        <span className="vm-avatar">
                          {getInitials(volunteer.name)}
                        </span>

                        <div>
                          <strong>{volunteer.name}</strong>
                          <small>{volunteer.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>{volunteer.area}</td>

                    <td>
                      <strong>{volunteer.deliveries}</strong>
                    </td>

                    <td>
                      <span
                        className={`vm-avail ${getAvailabilityClass(
                          volunteer.availability
                        )}`}
                      >
                        {volunteer.availability}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`vm-status ${getStatusClass(
                          volunteer.status
                        )}`}
                      >
                        {volunteer.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="vm-btn vm-btn--ghost"
                        onClick={() => setSelectedVolunteer(volunteer)}
                      >
                        View Details
                      </button>
                    </td>

                  </tr>
                ))}

                {filteredVolunteers.length === 0 && (
                  <tr>
                    <td colSpan="6" className="vm-empty">
                      <div style={{ fontSize: "28px" }}>🔎</div>

                      <strong>No volunteers found</strong>

                      <p>
                        Try another search term or change the
                        selected verification filter.
                      </p>

                      <button
                        type="button"
                        className="vm-btn"
                        onClick={resetFilters}
                      >
                        Reset Filters
                      </button>
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>

          <div className="vm-foot">
            <span>
              Showing {filteredVolunteers.length} of {volunteers.length} volunteers
            </span>

            <span>
              {verifiedCount} verified · {pendingCount} pending · {rejectedCount} rejected
            </span>
          </div>

        </section>

        {/* VOLUNTEER DETAILS MODAL */}
        {selectedVolunteer && (
          <div
            className="vm-overlay"
            onClick={() => setSelectedVolunteer(null)}
          >
            <section
              className="vm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="vm-modal-title"
              onClick={(e) => e.stopPropagation()}
            >

              <div className="vm-modal-cover">
                <span className="vm-modal-icon">
                  ♟
                </span>

                <span className="vm-modal-art">
                  🥗 🚚 ♡
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedVolunteer(null)}
                  aria-label="Close details"
                  style={{
                    position: "absolute",
                    top: "12px",
                    right: "14px",
                    width: "32px",
                    height: "32px",
                    border: 0,
                    borderRadius: "50%",
                    background: "#fff",
                    fontSize: "20px",
                    cursor: "pointer",
                  }}
                >
                  ×
                </button>
              </div>

              <div className="vm-modal-body">

                <span className="vm-crumb">
                  VOLUNTEER INFORMATION
                </span>

                <h2 id="vm-modal-title">
                  {selectedVolunteer.name}
                </h2>

                <p className="vm-modal-subtitle">
                  Review volunteer contact details, delivery
                  contribution and account verification.
                </p>

                <dl>
                  <div>
                    <dt>Volunteer ID</dt>
                    <dd>
                      #VOL{String(selectedVolunteer.id).padStart(3, "0")}
                    </dd>
                  </div>

                  <div>
                    <dt>Email Address</dt>
                    <dd>{selectedVolunteer.email}</dd>
                  </div>

                  <div>
                    <dt>Phone Number</dt>
                    <dd>{selectedVolunteer.phone}</dd>
                  </div>

                  <div>
                    <dt>Assigned Area</dt>
                    <dd>{selectedVolunteer.area}</dd>
                  </div>

                  <div>
                    <dt>Total Deliveries</dt>
                    <dd>{selectedVolunteer.deliveries}</dd>
                  </div>

                  <div>
                    <dt>Verification Status</dt>
                    <dd>{selectedVolunteer.status}</dd>
                  </div>

                  <div>
                    <dt>Availability</dt>
                    <dd>{selectedVolunteer.availability}</dd>
                  </div>
                </dl>

                <div style={{ marginBottom: "20px" }}>
                  <label
                    htmlFor="volunteer-availability"
                    style={{
                      display: "block",
                      marginBottom: "8px",
                      color: "#6F645A",
                      fontSize: "12px",
                      fontWeight: 700,
                    }}
                  >
                    Update Availability
                  </label>

                  <select
                    id="volunteer-availability"
                    value={selectedVolunteer.availability}
                    onChange={(e) =>
                      updateAvailability(
                        selectedVolunteer.id,
                        e.target.value
                      )
                    }
                    style={{
                      width: "100%",
                      padding: "11px",
                      border: "1px solid #F0D9C3",
                      borderRadius: "9px",
                      background: "#FFFBF7",
                      color: "#333",
                    }}
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>

                <div className="vm-modal-actions">

                  <button
                    type="button"
                    className="vm-btn vm-btn--ghost"
                    onClick={() => setSelectedVolunteer(null)}
                  >
                    Close
                  </button>

                  {selectedVolunteer.status !== "Verified" && (
                    <button
                      type="button"
                      className="vm-btn"
                      onClick={() =>
                        updateStatus(selectedVolunteer.id, "Verified")
                      }
                    >
                      Verify Volunteer
                    </button>
                  )}

                  {selectedVolunteer.status === "Verified" && (
                    <button
                      type="button"
                      className="vm-btn vm-btn--danger"
                      onClick={() =>
                        updateStatus(selectedVolunteer.id, "Rejected")
                      }
                    >
                      Revoke Verification
                    </button>
                  )}

                </div>

              </div>
            </section>
          </div>
        )}

      </div>
    </AdminPageShell>
  );
}
