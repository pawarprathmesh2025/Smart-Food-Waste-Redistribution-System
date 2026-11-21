import { useState } from "react";
import "./Volunteers.css";

/* Images: replace with your own files. If one fails to load it hides and the gradient shows. */
const IMG = {
  hero: "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1000&q=80",
  panel: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=70",
};
const hideOnError = (e) => { e.currentTarget.style.display = "none"; };
const VEHICLE_ICON = { BIKE: "🚲", CAR: "🚗", VAN: "🚐", OTHER: "🛺" };

// Demo record based on your Phase 2 SQL data
const INITIAL = [
  {
    id: 1,
    name: "Rahul Jadhav",
    vehicle: "BIKE",
    area: "Baner, Pune",
    availability: "AVAILABLE",
    deliveries: 3,
    status: "VERIFIED",
  },
];

const FILTERS = [
  ["ALL", "All volunteers"],
  ["PENDING", "Pending"],
  ["VERIFIED", "Verified"],
  ["REJECTED", "Rejected"],
];

function label(value) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export default function Volunteers() {
  const [rows, setRows] = useState(INITIAL);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  const count = (status) => rows.filter((row) => row.status === status).length;
  const availableNow = rows.filter((row) => row.availability === "AVAILABLE").length;

  const visible = rows.filter((row) => {
    const matchesFilter = filter === "ALL" || row.status === filter;
    const searchableText = [row.name, row.area, row.vehicle, row.availability]
      .join(" ")
      .toLowerCase();
    return matchesFilter && searchableText.includes(query.trim().toLowerCase());
  });

  const decide = (id, status) => {
    setRows((previousRows) =>
      previousRows.map((row) => (row.id === id ? { ...row, status } : row))
    );
    setSelected(null);
  };

  const stats = [
    { icon: "◎", art: "🧑‍🤝‍🧑", tone: "total", label: "Total volunteers", note: "All registrations", value: rows.length },
    { icon: "●", art: "🚴", tone: "verified", label: "Available now", note: "Ready for pickups", value: availableNow },
    { icon: "◷", art: "⏳", tone: "pending", label: "Pending approvals", note: "Needs review", value: count("PENDING") },
    { icon: "✓", art: "✅", tone: "verified", label: "Verified volunteers", note: "Approved", value: count("VERIFIED") },
  ];

  return (
    <div className="vm-page">
      <header className="vm-top">
        <div>
          <span className="vm-crumb">Dashboard / Volunteers</span>
          <h1>Volunteer Management</h1>
          <p>Review volunteer registrations and manage verification status.</p>
        </div>
        <span className="vm-chip">
          <span className="vm-demo-dot" />
          Demo mode
        </span>
      </header>

      {/* Hero banner */}
      <section className="vm-hero">
        <div className="vm-hero-text">
          <span className="vm-hero-tag">♡ FOOD HEROES</span>
          <h2>Every delivery<br />starts with a volunteer.</h2>
          <p>Verified riders carry rescued meals from donors to kitchens, fast and fresh.</p>
          <div className="vm-hero-foot">
            <span>🚴 Quick pickups</span>
            <span>📍 Local routes</span>
            <span>🤝 Community heroes</span>
          </div>
        </div>
        <div className="vm-hero-image">
          <div className="vm-hero-photo">
            <span aria-hidden="true">🚴</span>
            <img src={IMG.hero} alt="Volunteers handing over food" onError={hideOnError} />
          </div>
          <span className="vm-float vm-float-a" aria-hidden="true">📦</span>
          <span className="vm-float vm-float-b" aria-hidden="true">🍱</span>
          <span className="vm-float vm-float-c" aria-hidden="true">🛍️</span>
        </div>
      </section>

      {/* Summary cards */}
      <section className="vm-stats">
        {stats.map((stat) => (
          <div className={`vm-stat vm-tone-${stat.tone}`} key={stat.label}>
            <div className="vm-stat-head">
              <span className="vm-icon" style={{ "--bg": stat.tone === "pending" ? "#fff0d8" : stat.tone === "verified" ? "#dff3e4" : "#EADCF8", "--fg": stat.tone === "pending" ? "#b77916" : stat.tone === "verified" ? "#2f7d46" : "#7B4DB0" }}>
                {stat.icon}
              </span>
              <span>{stat.note}</span>
            </div>
            <strong>{stat.value}</strong>
            <span className="vm-label">{stat.label}</span>
            <span className="vm-stat-art" aria-hidden="true">{stat.art}</span>
          </div>
        ))}
      </section>

      {/* Volunteers table */}
      <section className="vm-card">
        <div className="vm-card-head">
          <div>
            <h2>Registered volunteers</h2>
            <p>Search volunteers and review their verification status.</p>
          </div>
          <div className="vm-head-right">
            <span className="vm-count">
              {visible.length} {visible.length === 1 ? "record" : "records"}
            </span>
            <div className="vm-panel-photo">
              <span aria-hidden="true">🚲</span>
              <img src={IMG.panel} alt="" onError={hideOnError} />
            </div>
          </div>
        </div>

        <div className="vm-tools">
          <input
            className="vm-search"
            type="search"
            placeholder="Search volunteer, vehicle, area..."
            aria-label="Search volunteers"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="vm-filters">
            {FILTERS.map(([key, text]) => (
              <button
                key={key}
                type="button"
                className={`vm-filter ${filter === key ? "vm-filter--on" : ""}`}
                onClick={() => setFilter(key)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <div className="vm-table-wrap">
          <table className="vm-table">
            <thead>
              <tr>
                <th>Volunteer</th>
                <th>Vehicle</th>
                <th>Location</th>
                <th>Availability</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="vm-empty">
                    🔍 No volunteers match your search.
                  </td>
                </tr>
              ) : (
                visible.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="vm-org">
                        <span className="vm-avatar">{VEHICLE_ICON[row.vehicle] || "🛺"}</span>
                        <div>
                          <strong>{row.name}</strong>
                          <small>{row.deliveries} deliveries completed</small>
                        </div>
                      </div>
                    </td>
                    <td><span className="vm-type">{row.vehicle}</span></td>
                    <td>{row.area}</td>
                    <td>
                      <span className={`vm-avail vm-avail--${row.availability.toLowerCase()}`}>
                        {row.availability}
                      </span>
                    </td>
                    <td>
                      <span className={`vm-status vm-status--${row.status.toLowerCase()}`}>
                        {row.status}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="vm-btn" onClick={() => setSelected(row)}>
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="vm-foot">
          <span>🌿 Less Waste · More Hope</span>
          <span>Volunteer verification overview</span>
        </div>
      </section>

      {/* Review modal */}
      {selected && (
        <div className="vm-overlay" onClick={() => setSelected(null)}>
          <section
            className="vm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vm-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="vm-modal-cover">
              <span className="vm-modal-icon">{VEHICLE_ICON[selected.vehicle] || "🛺"}</span>
              <span className="vm-modal-art" aria-hidden="true">📦 🍱 🚴</span>
            </div>
            <div className="vm-modal-body">
              <h2 id="vm-modal-title">{selected.name}</h2>
              <p className="vm-modal-subtitle">Volunteer registration details</p>

              <dl>
                <div><dt>🚲 Vehicle type</dt><dd>{label(selected.vehicle)}</dd></div>
                <div><dt>📍 Location</dt><dd>{selected.area}</dd></div>
                <div><dt>🟢 Availability</dt><dd>{label(selected.availability)}</dd></div>
                <div><dt>📦 Deliveries completed</dt><dd>{selected.deliveries}</dd></div>
                <div><dt>● Verification status</dt><dd>{label(selected.status)}</dd></div>
              </dl>

              <div className="vm-modal-actions">
                <button type="button" className="vm-btn vm-btn--ok" onClick={() => decide(selected.id, "VERIFIED")}>
                  ✓ Approve
                </button>
                <button type="button" className="vm-btn vm-btn--danger" onClick={() => decide(selected.id, "REJECTED")}>
                  Reject
                </button>
                <button type="button" className="vm-btn vm-btn--ghost" onClick={() => setSelected(null)}>
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
