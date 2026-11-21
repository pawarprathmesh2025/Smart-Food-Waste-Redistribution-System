import { useState } from "react";
import "./Recipient.css";

/* Images: replace with your own files. If one fails to load it hides and the gradient shows. */
const IMG = {
  hero: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1000&q=80",
  panel: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=70",
};
const hideOnError = (e) => { e.currentTarget.style.display = "none"; };
const TYPE_ICON = { "Community Kitchen": "🍲", NGO: "🤝", Shelter: "🏠", "Food Bank": "🏦", Orphanage: "🧒", Other: "🧺" };

// Demo record based on your Phase 2 SQL data
const INITIAL = [
  {
    id: 1,
    org: "Hope Community Kitchen",
    contact: "Sneha Patil",
    type: "Community Kitchen",
    area: "Kothrud, Pune",
    capacity: 300,
    registered: "10 Aug 2026",
    status: "VERIFIED",
  },
];

const FILTERS = [
  ["ALL", "All recipients"],
  ["PENDING", "Pending"],
  ["VERIFIED", "Verified"],
  ["REJECTED", "Rejected"],
];

function statusLabel(status) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export default function Recipient() {
  const [rows, setRows] = useState(INITIAL);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  const count = (status) =>
    rows.filter((row) => row.status === status).length;

  const visible = rows.filter((row) => {
    const matchesFilter =
      filter === "ALL" || row.status === filter;

    const searchableText = [
      row.org,
      row.contact,
      row.area,
      row.type,
    ]
      .join(" ")
      .toLowerCase();

    return (
      matchesFilter &&
      searchableText.includes(query.trim().toLowerCase())
    );
  });

  const decide = (id, status) => {
    setRows((previousRows) =>
      previousRows.map((row) =>
        row.id === id ? { ...row, status } : row
      )
    );

    setSelected(null);
  };

  const stats = [
    {
      icon: "◎",
      label: "Total recipients",
      art: "🏘️",
      tone: "total",
      note: "All registrations",
      value: rows.length,
    },
    {
      icon: "◷",
      label: "Pending approvals",
      art: "⏳",
      tone: "pending",
      note: "Needs review",
      value: count("PENDING"),
      bg: "#fff0d8",
      fg: "#b77916",
    },
    {
      icon: "✓",
      label: "Verified recipients",
      art: "✅",
      tone: "verified",
      note: "Approved",
      value: count("VERIFIED"),
      bg: "#dff3e4",
      fg: "#2f7d46",
    },
    {
      icon: "✕",
      label: "Rejected recipients",
      art: "🚫",
      tone: "rejected",
      note: "Not approved",
      value: count("REJECTED"),
      bg: "#f9d7dc",
      fg: "#b02a3f",
    },
  ];

  return (
    <div className="rm-page">
      <header className="rm-top">
        <div>
          <span className="rm-crumb">
            Dashboard / Recipients
          </span>

          <h1>Recipient Management</h1>

          <p>
            Review recipient registrations and manage
            verification status.
          </p>
        </div>

        <span className="rm-chip">
          <span className="rm-demo-dot" />
          Demo mode
        </span>
      </header>

      {/* Hero banner */}
      <section className="rm-hero">
        <div className="rm-hero-text">
          <span className="rm-hero-tag">♡ COMMUNITY IMPACT</span>
          <h2>Good food reaches<br />the people who need it.</h2>
          <p>Verify kitchens, shelters and NGOs so every rescued meal finds the right table.</p>
          <div className="rm-hero-foot">
            <span>🍲 Community kitchens</span>
            <span>🤝 Trusted partners</span>
            <span>🚚 Fast delivery</span>
          </div>
        </div>
        <div className="rm-hero-image">
          <div className="rm-hero-photo">
            <span aria-hidden="true">🍲</span>
            <img src={IMG.hero} alt="Food being served to the community" onError={hideOnError} />
          </div>
          <span className="rm-float rm-float-a" aria-hidden="true">🍱</span>
          <span className="rm-float rm-float-b" aria-hidden="true">🥕</span>
          <span className="rm-float rm-float-c" aria-hidden="true">🍞</span>
        </div>
      </section>

      {/* Summary cards */}
      <section className="rm-stats">
        {stats.map((stat) => (
          <div className={`rm-stat rm-tone-${stat.tone}`} key={stat.label}>
            <div className="rm-stat-head">
              <span
                className="rm-icon"
                style={{
                  "--bg": stat.bg || "#EADCF8",
                  "--fg": stat.fg || "#7B4DB0",
                }}
              >
                {stat.icon}
              </span>

              <span>{stat.note}</span>
            </div>

            <strong>{stat.value}</strong>

            <span className="rm-label">
              {stat.label}
            </span>
            <span className="rm-stat-art" aria-hidden="true">{stat.art}</span>
          </div>
        ))}
      </section>

      {/* Recipients table */}
      <section className="rm-card">
        <div className="rm-card-head">
          <div>
            <h2>Registered recipients</h2>
            <p>
              Search organizations and review their
              verification status.
            </p>
          </div>

          <div className="rm-head-right">
            <span className="rm-count">
              {visible.length}{" "}
              {visible.length === 1 ? "record" : "records"}
            </span>
            <div className="rm-panel-photo">
              <span aria-hidden="true">🥘</span>
              <img src={IMG.panel} alt="" onError={hideOnError} />
            </div>
          </div>
        </div>

        <div className="rm-tools">
          <input
            className="rm-search"
            type="search"
            placeholder="Search recipient, organization, area..."
            aria-label="Search recipients"
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
          />

          <div className="rm-filters">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`rm-filter ${
                  filter === key ? "rm-filter--on" : ""
                }`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rm-table-wrap">
          <table className="rm-table">
            <thead>
              <tr>
                <th>Recipient / Organization</th>
                <th>Type</th>
                <th>Location</th>
                <th>Registered</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="rm-empty">
                    🔍 No recipients match your search.
                  </td>
                </tr>
              ) : (
                visible.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="rm-org">
                        <span className="rm-avatar">
                          {TYPE_ICON[row.type] || "🧺"}
                        </span>

                        <div>
                          <strong>{row.org}</strong>
                          <small>{row.contact}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="rm-type">
                        {row.type}
                      </span>
                    </td>

                    <td>{row.area}</td>
                    <td>{row.registered}</td>

                    <td>
                      <span
                        className={`rm-status rm-status--${row.status.toLowerCase()}`}
                      >
                        {row.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="rm-btn"
                        onClick={() => setSelected(row)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="rm-foot">
          <span>🌿 Less Waste · More Hope</span>
          <span>Recipient verification overview</span>
        </div>
      </section>

      {/* Review modal */}
      {selected && (
        <div
          className="rm-overlay"
          onClick={() => setSelected(null)}
        >
          <section
            className="rm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rm-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rm-modal-cover">
              <span className="rm-modal-icon">{TYPE_ICON[selected.type] || "🧺"}</span>
              <span className="rm-modal-art" aria-hidden="true">🥗 🍱 🍞</span>
            </div>
            <div className="rm-modal-body">
            <h2 id="rm-modal-title">{selected.org}</h2>

            <p className="rm-modal-subtitle">
              Recipient registration details
            </p>

            <dl>
              <div>
                <dt>👤 Contact person</dt>
                <dd>{selected.contact}</dd>
              </div>

              <div>
                <dt>🏷️ Organization type</dt>
                <dd>{selected.type}</dd>
              </div>

              <div>
                <dt>📍 Location</dt>
                <dd>{selected.area}</dd>
              </div>

              <div>
                <dt>🍽️ Capacity</dt>
                <dd>{selected.capacity} meals per day</dd>
              </div>

              <div>
                <dt>📅 Registered on</dt>
                <dd>{selected.registered}</dd>
              </div>

              <div>
                <dt>● Current status</dt>
                <dd>{statusLabel(selected.status)}</dd>
              </div>
            </dl>

            <div className="rm-modal-actions">
              <button
                type="button"
                className="rm-btn rm-btn--ok"
                onClick={() =>
                  decide(selected.id, "VERIFIED")
                }
              >
                ✓ Approve
              </button>

              <button
                type="button"
                className="rm-btn rm-btn--danger"
                onClick={() =>
                  decide(selected.id, "REJECTED")
                }
              >
                Reject
              </button>

              <button
                type="button"
                className="rm-btn rm-btn--ghost"
                onClick={() => setSelected(null)}
              >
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
