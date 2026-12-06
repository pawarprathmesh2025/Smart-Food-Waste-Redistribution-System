
import { useMemo, useState } from "react";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./DonorsManagement.css";

const initialDonors = [
  {
    id: 1,
    name: "Green Leaf Restaurant",
    contact: "greenleaf@example.com",
    type: "Restaurant",
    donations: 42,
    status: "Active",
  },
  {
    id: 2,
    name: "Sunrise Bakery",
    contact: "sunrise@example.com",
    type: "Bakery",
    donations: 28,
    status: "Active",
  },
  {
    id: 3,
    name: "Hotel Sunshine",
    contact: "hello@sunshine.example",
    type: "Hotel",
    donations: 19,
    status: "Pending",
  },
  {
    id: 4,
    name: "City Cafe",
    contact: "citycafe@example.com",
    type: "Cafe",
    donations: 15,
    status: "Inactive",
  },
];

const filters = ["All", "Active", "Pending", "Inactive"];

function getStatusClass(status) {
  if (status === "Active") return "dm-status-verified";
  if (status === "Pending") return "dm-status-pending";
  return "dm-status-rejected";
}

function getDonorInitial(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function DonorsManagement() {
  const [donors, setDonors] = useState(initialDonors);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [message, setMessage] = useState("");

  const filteredDonors = useMemo(() => {
    return donors.filter((donor) => {
      const matchesSearch = [
        donor.name,
        donor.contact,
        donor.type,
        donor.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || donor.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [donors, search, filter]);

  const totalDonations = donors.reduce(
    (total, donor) => total + donor.donations,
    0
  );

  const activeCount = donors.filter(
    (donor) => donor.status === "Active"
  ).length;

  const pendingCount = donors.filter(
    (donor) => donor.status === "Pending"
  ).length;

  const inactiveCount = donors.filter(
    (donor) => donor.status === "Inactive"
  ).length;

  const updateDonorStatus = (id, status) => {
    setDonors((previous) =>
      previous.map((donor) =>
        donor.id === id ? { ...donor, status } : donor
      )
    );

    setSelectedDonor((previous) =>
      previous?.id === id
        ? { ...previous, status }
        : previous
    );

    setMessage(
      status === "Active"
        ? "Donor approved successfully."
        : status === "Inactive"
        ? "Donor status updated successfully."
        : "Donor status updated."
    );
  };

  const resetFilters = () => {
    setSearch("");
    setFilter("All");
  };

  return (
    <AdminPageShell active="/admin/donors">
      <div className="dm-page">

        {/* PAGE HEADER */}
        <header className="dm-header">
          <div>
            <p className="dm-breadcrumb">
              SMART FOOD REDISTRIBUTION /{" "}
              <span>DONORS</span>
            </p>

            <h1>Donors Management</h1>

            <p className="dm-subtitle">
              Manage registered food donors, monitor their
              contributions and review donor account status.
            </p>
          </div>

          <span className="dm-demo-badge">
            <span className="dm-live-dot" />
            Donor Management
          </span>
        </header>

        {/* SUCCESS MESSAGE */}
        {message && (
          <div className="dm-message" role="status">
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

        {/* HERO SECTION */}
        <section className="dm-hero">
          <div className="dm-hero-content">
            <span className="dm-hero-eyebrow">
              OUR FOOD DONATION NETWORK
            </span>

            <h2>
              Every Donor Makes
              <br />
              A Difference.
            </h2>

            <p>
              Connect with restaurants, hotels, cafes and
              bakeries that help redistribute surplus food
              to people in need.
            </p>

            <div className="dm-hero-foot">
              <span>✓ Verified donor records</span>
              <span>✓ Contribution monitoring</span>
            </div>
          </div>

          <div className="dm-hero-image">
            <div className="dm-hero-photo">
              <span className="dm-hero-photo-fallback">
                🥗
              </span>

              <img
                src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80"
                alt="Fresh food donation"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>

            <span className="dm-float dm-float-a">🥕</span>
            <span className="dm-float dm-float-b">🍅</span>
            <span className="dm-float dm-float-c">🥬</span>

            <div className="dm-image-card">
              <span className="dm-image-card-icon">
                ♡
              </span>

              <div>
                <strong>Share More, Waste Less</strong>
                <span>Building a better food-sharing network</span>
              </div>
            </div>
          </div>

          <span className="dm-hero-decoration dm-decoration-one">
            ✦
          </span>

          <span className="dm-hero-decoration dm-decoration-two">
            ✧
          </span>
        </section>

        {/* STATISTICS */}
        <section className="dm-stats">

          <article className="dm-stat dm-tone-total">
            <div className="dm-stat-top">
              <span className="dm-stat-icon dm-total-icon">
                ♧
              </span>

              <span className="dm-stat-caption">
                All registered donors
              </span>
            </div>

            <h2>{donors.length}</h2>
            <p>Total Donors</p>

            <span className="dm-stat-art">🏢</span>
            <span className="dm-stat-accent dm-accent-total" />
          </article>

          <article className="dm-stat dm-tone-verified">
            <div className="dm-stat-top">
              <span className="dm-stat-icon dm-verified-icon">
                ✓
              </span>

              <span className="dm-stat-caption">
                Approved accounts
              </span>
            </div>

            <h2>{activeCount}</h2>
            <p>Active Donors</p>

            <span className="dm-stat-art">🏪</span>
            <span className="dm-stat-accent dm-accent-verified" />
          </article>

          <article className="dm-stat dm-tone-pending">
            <div className="dm-stat-top">
              <span className="dm-stat-icon dm-pending-icon">
                ◷
              </span>

              <span className="dm-stat-caption">
                Awaiting review
              </span>
            </div>

            <h2>{pendingCount}</h2>
            <p>Pending Donors</p>

            <span className="dm-stat-art">📋</span>
            <span className="dm-stat-accent dm-accent-pending" />
          </article>

          <article className="dm-stat dm-tone-rejected">
            <div className="dm-stat-top">
              <span className="dm-stat-icon dm-rejected-icon">
                ×
              </span>

              <span className="dm-stat-caption">
                Currently inactive
              </span>
            </div>

            <h2>{inactiveCount}</h2>
            <p>Inactive Donors</p>

            <span className="dm-stat-art">📦</span>
            <span className="dm-stat-accent dm-accent-rejected" />
          </article>

        </section>

        {/* DONOR RECORDS */}
        <section className="dm-panel">

          <div className="dm-panel-heading">
            <div>
              <span className="dm-section-eyebrow">
                DONOR DIRECTORY
              </span>

              <h2>Registered Donors</h2>

              <p>
                Search, review and manage all registered food
                donation organizations.
              </p>
            </div>

            <div className="dm-panel-right">
              <span className="dm-record-count">
                {filteredDonors.length} Records
              </span>

              <div className="dm-panel-photo">
                🥗
              </div>
            </div>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="dm-toolbar">

            <div className="dm-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search donor name, email or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search donors"
              />

              {search && (
                <button
                  type="button"
                  className="dm-clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="dm-filters">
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

          {/* DONOR TABLE */}
          <div className="dm-table-wrap">
            <table className="dm-table">
              <thead>
                <tr>
                  <th>Donor</th>
                  <th>Contact Email</th>
                  <th>Organization Type</th>
                  <th>Donations</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredDonors.map((donor) => (
                  <tr key={donor.id}>

                    <td>
                      <div className="dm-donor-cell">
                        <span className="dm-avatar">
                          {getDonorInitial(donor.name)}
                        </span>

                        <div>
                          <strong>{donor.name}</strong>
                          <small>Donor ID: #{donor.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>{donor.contact}</td>

                    <td>
                      <span className="dm-type">
                        {donor.type}
                      </span>
                    </td>

                    <td>
                      <strong>{donor.donations}</strong>
                    </td>

                    <td>
                      <span
                        className={`dm-status-badge ${getStatusClass(
                          donor.status
                        )}`}
                      >
                        <span className="dm-status-dot" />
                        {donor.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="dm-view"
                        onClick={() => setSelectedDonor(donor)}
                      >
                        View Details →
                      </button>
                    </td>

                  </tr>
                ))}

                {filteredDonors.length === 0 && (
                  <tr>
                    <td colSpan="6" className="dm-empty">
                      <span className="dm-empty-icon">🔎</span>

                      <strong>No donors found</strong>

                      <p>
                        Try another search term or change the
                        selected status filter.
                      </p>

                      <button
                        type="button"
                        className="dm-reset"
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

          <div className="dm-panel-footer">
            <span>
              <span className="dm-live-dot" />
              Showing {filteredDonors.length} of {donors.length} donors
            </span>

            <span>
              Total recorded donations: {totalDonations}
            </span>
          </div>

        </section>

        {/* DONOR DETAILS MODAL */}
        {selectedDonor && (
          <div
            className="dm-modal-backdrop"
            onClick={() => setSelectedDonor(null)}
          >
            <section
              className="dm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="donor-modal-title"
              onClick={(e) => e.stopPropagation()}
            >

              <div className="dm-modal-cover">
                <span className="dm-modal-cover-icon">
                  🏢
                </span>

                <span className="dm-modal-cover-art">
                  🥗 🍱 🥕
                </span>

                <button
                  type="button"
                  className="dm-close"
                  onClick={() => setSelectedDonor(null)}
                  aria-label="Close donor details"
                >
                  ×
                </button>
              </div>

              <div className="dm-modal-body">

                <span className="dm-section-eyebrow">
                  DONOR INFORMATION
                </span>

                <h2 id="donor-modal-title">
                  {selectedDonor.name}
                </h2>

                <p className="dm-modal-description">
                  Review the organization information and
                  donation contribution details.
                </p>

                <div className="dm-modal-status">
                  <span>Current Account Status</span>

                  <span
                    className={`dm-status-badge ${getStatusClass(
                      selectedDonor.status
                    )}`}
                  >
                    <span className="dm-status-dot" />
                    {selectedDonor.status}
                  </span>
                </div>

                <div className="dm-detail-list">

                  <div>
                    <span>Donor ID</span>
                    <strong>#{selectedDonor.id}</strong>
                  </div>

                  <div>
                    <span>Organization Name</span>
                    <strong>{selectedDonor.name}</strong>
                  </div>

                  <div>
                    <span>Contact Email</span>
                    <strong>{selectedDonor.contact}</strong>
                  </div>

                  <div>
                    <span>Organization Type</span>
                    <strong>{selectedDonor.type}</strong>
                  </div>

                  <div>
                    <span>Total Donations</span>
                    <strong>{selectedDonor.donations}</strong>
                  </div>

                </div>

                <div className="dm-modal-actions">

                  <button
                    type="button"
                    className="dm-secondary"
                    onClick={() => setSelectedDonor(null)}
                  >
                    Close
                  </button>

                  {selectedDonor.status !== "Active" && (
                    <button
                      type="button"
                      className="dm-approve-large"
                      onClick={() =>
                        updateDonorStatus(
                          selectedDonor.id,
                          "Active"
                        )
                      }
                    >
                      Approve Donor
                    </button>
                  )}

                  {selectedDonor.status === "Active" && (
                    <button
                      type="button"
                      className="dm-reject-large"
                      onClick={() =>
                        updateDonorStatus(
                          selectedDonor.id,
                          "Inactive"
                        )
                      }
                    >
                      Deactivate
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
