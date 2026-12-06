
import { useMemo, useState } from "react";
import AdminPageShell from "../../components/admin/AdminPageShell";
import "./Recipient.css";

const initialRecipients = [
  {
    id: 1,
    name: "Hope Community Kitchen",
    email: "hopecommunity@example.com",
    type: "Community Kitchen",
    location: "Baner, Pune",
    requiredMeals: 100,
    receivedMeals: 70,
    urgency: "High",
    status: "Active",
  },
  {
    id: 2,
    name: "Helping Hands NGO",
    email: "helpinghands@example.com",
    type: "NGO",
    location: "Aundh, Pune",
    requiredMeals: 80,
    receivedMeals: 45,
    urgency: "Medium",
    status: "Active",
  },
  {
    id: 3,
    name: "Care Foundation",
    email: "carefoundation@example.com",
    type: "Charitable Trust",
    location: "Wakad, Pune",
    requiredMeals: 60,
    receivedMeals: 20,
    urgency: "High",
    status: "Pending",
  },
  {
    id: 4,
    name: "Sunshine Shelter",
    email: "sunshineshelter@example.com",
    type: "Shelter Home",
    location: "Kothrud, Pune",
    requiredMeals: 50,
    receivedMeals: 50,
    urgency: "Low",
    status: "Inactive",
  },
];

const filters = ["All", "Active", "Pending", "Inactive"];

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function getStatusClass(status) {
  if (status === "Active") return "rm-status-active";
  if (status === "Pending") return "rm-status-pending";
  return "rm-status-inactive";
}

function getUrgencyClass(urgency) {
  return `rm-urgency-${urgency.toLowerCase()}`;
}

export default function Recipient() {
  const [recipients, setRecipients] = useState(initialRecipients);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  const [message, setMessage] = useState("");

  const filteredRecipients = useMemo(() => {
    return recipients.filter((recipient) => {
      const matchesSearch = [
        recipient.name,
        recipient.email,
        recipient.type,
        recipient.location,
        recipient.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || recipient.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [recipients, search, filter]);

  const totalMealsRequired = recipients.reduce(
    (sum, recipient) => sum + recipient.requiredMeals,
    0
  );

  const totalMealsReceived = recipients.reduce(
    (sum, recipient) => sum + recipient.receivedMeals,
    0
  );

  const activeCount = recipients.filter(
    (recipient) => recipient.status === "Active"
  ).length;

  const pendingCount = recipients.filter(
    (recipient) => recipient.status === "Pending"
  ).length;

  const inactiveCount = recipients.filter(
    (recipient) => recipient.status === "Inactive"
  ).length;

  const updateStatus = (id, status) => {
    setRecipients((previous) =>
      previous.map((recipient) =>
        recipient.id === id
          ? { ...recipient, status }
          : recipient
      )
    );

    setSelectedRecipient((previous) =>
      previous?.id === id
        ? { ...previous, status }
        : previous
    );

    setMessage(
      status === "Active"
        ? "Recipient approved successfully."
        : "Recipient status updated successfully."
    );
  };

  const resetFilters = () => {
    setSearch("");
    setFilter("All");
  };

  return (
    <AdminPageShell active="/admin/recipients">
      <div className="rm-page">

        {/* PAGE HEADER */}
        <header className="rm-header">
          <div>
            <span className="rm-eyebrow">
              SMART FOOD REDISTRIBUTION
            </span>

            <h1>Recipients Management</h1>

            <p>
              Manage recipient organizations, monitor food
              requirements and track meal distribution.
            </p>
          </div>

          <span className="rm-header-badge">
            <span className="rm-live-dot" />
            Recipient Management
          </span>
        </header>

        {/* MESSAGE */}
        {message && (
          <div className="rm-message" role="status">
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

        {/* HERO */}
        <section className="rm-hero">
          <div className="rm-hero-content">
            <span className="rm-hero-label">
              FOOD SUPPORT NETWORK
            </span>

            <h2>
              Every Meal Shared
              <br />
              Brings Hope.
            </h2>

            <p>
              Connect surplus food with community kitchens,
              NGOs and shelters that need support.
            </p>

            <div className="rm-hero-points">
              <span>✓ Monitor food requirements</span>
              <span>✓ Track recipient contributions</span>
            </div>
          </div>

          <div className="rm-hero-art">
            <div className="rm-hero-photo">
              <span className="rm-photo-fallback">🍱</span>

              <img
                src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=900&q=80"
                alt="Community food support"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>

            <span className="rm-floating rm-float-one">♡</span>
            <span className="rm-floating rm-float-two">🥗</span>

            <div className="rm-hero-note">
              <span>✦</span>
              <div>
                <strong>Food for Everyone</strong>
                <small>Making a difference together</small>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="rm-stats">

          <article className="rm-stat-card rm-stat-total">
            <div className="rm-stat-top">
              <span className="rm-stat-icon">♡</span>
              <span className="rm-stat-caption">
                All registered organizations
              </span>
            </div>

            <h2>{recipients.length}</h2>
            <p>Total Recipients</p>
            <small>Registered food support organizations</small>
          </article>

          <article className="rm-stat-card rm-stat-active">
            <div className="rm-stat-top">
              <span className="rm-stat-icon">✓</span>
              <span className="rm-stat-caption">
                Currently receiving support
              </span>
            </div>

            <h2>{activeCount}</h2>
            <p>Active Recipients</p>
            <small>Approved organizations</small>
          </article>

          <article className="rm-stat-card rm-stat-pending">
            <div className="rm-stat-top">
              <span className="rm-stat-icon">◷</span>
              <span className="rm-stat-caption">
                Awaiting verification
              </span>
            </div>

            <h2>{pendingCount}</h2>
            <p>Pending Requests</p>
            <small>Require admin review</small>
          </article>

          <article className="rm-stat-card rm-stat-meals">
            <div className="rm-stat-top">
              <span className="rm-stat-icon">🍱</span>
              <span className="rm-stat-caption">
                Total meals received
              </span>
            </div>

            <h2>{totalMealsReceived}</h2>
            <p>Meals Received</p>
            <small>Across all recipient records</small>
          </article>

        </section>

        {/* MEAL REQUIREMENT SUMMARY */}
        <section className="rm-requirement-card">
          <div className="rm-requirement-heading">
            <div>
              <span className="rm-section-label">
                FOOD DISTRIBUTION OVERVIEW
              </span>

              <h2>Meal Requirements</h2>

              <p>
                Overview of requested and distributed meals.
              </p>
            </div>

            <span className="rm-requirement-icon">🥘</span>
          </div>

          <div className="rm-requirement-numbers">
            <div>
              <strong>{totalMealsRequired}</strong>
              <span>Total Meals Required</span>
            </div>

            <div>
              <strong>{totalMealsReceived}</strong>
              <span>Meals Received</span>
            </div>

            <div>
              <strong>
                {Math.max(totalMealsRequired - totalMealsReceived, 0)}
              </strong>
              <span>Remaining Requirement</span>
            </div>
          </div>

          <div className="rm-progress-track">
            <div
              className="rm-progress-fill"
              style={{
                width: `${
                  totalMealsRequired
                    ? Math.min(
                        (totalMealsReceived / totalMealsRequired) * 100,
                        100
                      )
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="rm-progress-footer">
            <span>Overall meal fulfillment</span>

            <strong>
              {totalMealsRequired
                ? Math.round(
                    (totalMealsReceived / totalMealsRequired) * 100
                  )
                : 0}
              %
            </strong>
          </div>
        </section>

        {/* RECIPIENT DIRECTORY */}
        <section className="rm-panel">

          <div className="rm-panel-heading">
            <div>
              <span className="rm-section-label">
                RECIPIENT DIRECTORY
              </span>

              <h2>Registered Recipients</h2>

              <p>
                Search, review and manage recipient organizations.
              </p>
            </div>

            <span className="rm-record-count">
              {filteredRecipients.length} Records
            </span>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="rm-toolbar">

            <div className="rm-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search name, email or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search recipients"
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

            <div className="rm-filters">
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

          {/* RECIPIENT TABLE */}
          <div className="rm-table-wrap">
            <table className="rm-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Organization Type</th>
                  <th>Location</th>
                  <th>Meals Required</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecipients.map((recipient) => (
                  <tr key={recipient.id}>

                    <td>
                      <div className="rm-recipient-cell">
                        <span className="rm-avatar">
                          {getInitials(recipient.name)}
                        </span>

                        <div>
                          <strong>{recipient.name}</strong>
                          <small>
                            ID: #REC{String(recipient.id).padStart(3, "0")}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="rm-type">
                        {recipient.type}
                      </span>
                    </td>

                    <td>{recipient.location}</td>

                    <td>
                      <div className="rm-meal-cell">
                        <strong>{recipient.requiredMeals}</strong>
                        <small>
                          {recipient.receivedMeals} received
                        </small>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`rm-urgency ${getUrgencyClass(
                          recipient.urgency
                        )}`}
                      >
                        {recipient.urgency}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`rm-status ${getStatusClass(
                          recipient.status
                        )}`}
                      >
                        <span />
                        {recipient.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="rm-view-button"
                        onClick={() => setSelectedRecipient(recipient)}
                      >
                        View →
                      </button>
                    </td>

                  </tr>
                ))}

                {filteredRecipients.length === 0 && (
                  <tr>
                    <td colSpan="7" className="rm-empty">
                      <span>🔎</span>
                      <strong>No recipients found</strong>

                      <p>
                        Try another search term or status filter.
                      </p>

                      <button
                        type="button"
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

          <div className="rm-panel-footer">
            <span>
              <span className="rm-live-dot" />
              Showing {filteredRecipients.length} of {recipients.length} recipients
            </span>

            <span>
              Inactive recipients: {inactiveCount}
            </span>
          </div>

        </section>

        {/* RECIPIENT DETAILS */}
        {selectedRecipient && (
          <div
            className="rm-modal-backdrop"
            onClick={() => setSelectedRecipient(null)}
          >
            <section
              className="rm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rm-modal-title"
              onClick={(e) => e.stopPropagation()}
            >

              <div className="rm-modal-cover">
                <span>♡</span>

                <button
                  type="button"
                  onClick={() => setSelectedRecipient(null)}
                  aria-label="Close details"
                >
                  ×
                </button>
              </div>

              <div className="rm-modal-body">

                <span className="rm-section-label">
                  RECIPIENT INFORMATION
                </span>

                <h2 id="rm-modal-title">
                  {selectedRecipient.name}
                </h2>

                <p className="rm-modal-description">
                  Review organization details, food requirements
                  and account status.
                </p>

                <div className="rm-detail-list">

                  <div>
                    <span>Recipient ID</span>
                    <strong>
                      #REC{String(selectedRecipient.id).padStart(3, "0")}
                    </strong>
                  </div>

                  <div>
                    <span>Email Address</span>
                    <strong>{selectedRecipient.email}</strong>
                  </div>

                  <div>
                    <span>Organization Type</span>
                    <strong>{selectedRecipient.type}</strong>
                  </div>

                  <div>
                    <span>Location</span>
                    <strong>{selectedRecipient.location}</strong>
                  </div>

                  <div>
                    <span>Meals Required</span>
                    <strong>{selectedRecipient.requiredMeals}</strong>
                  </div>

                  <div>
                    <span>Meals Received</span>
                    <strong>{selectedRecipient.receivedMeals}</strong>
                  </div>

                  <div>
                    <span>Remaining Meals</span>
                    <strong>
                      {Math.max(
                        selectedRecipient.requiredMeals -
                          selectedRecipient.receivedMeals,
                        0
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Urgency</span>
                    <strong>{selectedRecipient.urgency}</strong>
                  </div>

                </div>

                <div className="rm-modal-actions">

                  <button
                    type="button"
                    className="rm-secondary-button"
                    onClick={() => setSelectedRecipient(null)}
                  >
                    Close
                  </button>

                  {selectedRecipient.status !== "Active" && (
                    <button
                      type="button"
                      className="rm-approve-button"
                      onClick={() =>
                        updateStatus(selectedRecipient.id, "Active")
                      }
                    >
                      Approve Recipient
                    </button>
                  )}

                  {selectedRecipient.status === "Active" && (
                    <button
                      type="button"
                      className="rm-deactivate-button"
                      onClick={() =>
                        updateStatus(selectedRecipient.id, "Inactive")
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
