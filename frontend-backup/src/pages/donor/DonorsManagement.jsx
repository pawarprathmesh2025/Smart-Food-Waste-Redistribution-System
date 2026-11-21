import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./DonorsManagement.css";

/* Images: replace with your own files (e.g. /images/donors-hero.jpg). If one fails to load it hides and the gradient shows. */
const IMG = {
  hero: "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1000&q=80",
  panel: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=70",
};
const hideOnError = (e) => { e.currentTarget.style.display = "none"; };

const TYPE_ICON = { RESTAURANT: "🍽️", HOTEL: "🏨", HOSTEL: "🛏️", CANTEEN: "🥘", EVENT: "🎉", OTHER: "🧺" };

const initialDonors = [
  { id: 1, name: "Amit Sharma", organization: "Green Leaf Restaurant", type: "RESTAURANT", area: "Deccan, Pune", registered: "15 Aug 2026", status: "VERIFIED", email: "amit@example.com" },
];

const filters = ["ALL", "PENDING", "VERIFIED", "REJECTED"];

function DonorStatus({ status }) {
  return (
    <span className={`dm-status-badge dm-status-${status.toLowerCase()}`}>
      <span className="dm-status-dot" />
      {status}
    </span>
  );
}

function StatCard({ icon, art, label, value, caption, tone }) {
  return (
    <article className={`dm-stat dm-tone-${tone}`}>
      <div className="dm-stat-top">
        <span className={`dm-stat-icon dm-${tone}-icon`}>{icon}</span>
        <span className="dm-stat-caption">{caption}</span>
      </div>
      <h2>{value}</h2>
      <p>{label}</p>
      <span className="dm-stat-art" aria-hidden="true">{art}</span>
      <div className={`dm-stat-accent dm-accent-${tone}`} />
    </article>
  );
}

export default function DonorsManagement() {
  const [donors, setDonors] = useState(initialDonors);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [message, setMessage] = useState("");

  const stats = useMemo(() => ({
    total: donors.length,
    pending: donors.filter((d) => d.status === "PENDING").length,
    verified: donors.filter((d) => d.status === "VERIFIED").length,
    rejected: donors.filter((d) => d.status === "REJECTED").length,
  }), [donors]);

  const filteredDonors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return donors.filter((donor) => {
      const matchesFilter = filter === "ALL" || donor.status === filter;
      const matchesSearch = [donor.name, donor.organization, donor.type, donor.area, donor.email]
        .some((value) => value.toLowerCase().includes(query));
      return matchesFilter && matchesSearch;
    });
  }, [donors, filter, search]);

  function updateStatus(id, status) {
    const donor = donors.find((item) => item.id === id);
    if (!donor) return;
    setDonors((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    setMessage(`${donor.organization} ${status === "VERIFIED" ? "approved" : "rejected"} successfully in demo mode.`);
    setSelectedDonor(null);
  }

  return (
    <div className="dm-page">
      <header className="dm-header">
        <div>
          <p className="dm-breadcrumb"><Link to="/admin">DASHBOARD</Link> / DONORS</p>
          <h1>Donor Management</h1>
          <p className="dm-subtitle">Manage food donors, verify organizations and grow your food redistribution network.</p>
        </div>
        <span className="dm-demo-badge"><span className="dm-live-dot" />Demo mode</span>
      </header>

      {/* Hero banner */}
      <section className="dm-hero">
        <div className="dm-hero-content">
          <span className="dm-hero-eyebrow">♡ FOOD WASTE REDUCTION</span>
          <h2>Every meal saved<br />makes a difference.</h2>
          <p>Connect food donors with communities in need. Together, we can reduce waste and create impact.</p>
          <a href="#registered-donors" className="dm-hero-button">Explore donors <span>↗</span></a>
          <div className="dm-hero-foot">
            <span>♻ Sustainable food sharing</span>
            <span>♡ Community impact</span>
            <span>🚚 Fast pickups</span>
          </div>
        </div>

        <div className="dm-hero-image">
          <div className="dm-hero-photo">
            <span className="dm-hero-photo-fallback" aria-hidden="true">🥗</span>
            <img src={IMG.hero} alt="Food being shared with the community" onError={hideOnError} />
          </div>
          <span className="dm-float dm-float-a" aria-hidden="true">🍱</span>
          <span className="dm-float dm-float-b" aria-hidden="true">🥕</span>
          <span className="dm-float dm-float-c" aria-hidden="true">🍎</span>
          <div className="dm-image-card">
            <span className="dm-image-card-icon">✦</span>
            <div><strong>Food with purpose</strong><span>Small actions. Real impact.</span></div>
          </div>
        </div>
        <span className="dm-hero-decoration dm-decoration-one">✳</span>
        <span className="dm-hero-decoration dm-decoration-two">✦</span>
      </section>

      {message && (
        <div className="dm-message" role="status">
          <span>✓ {message}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {/* Summary cards */}
      <section className="dm-stats">
        <StatCard icon="◎" art="🏪" label="Total donors" value={stats.total} caption="All registrations" tone="total" />
        <StatCard icon="◷" art="⏳" label="Pending approvals" value={stats.pending} caption="Needs review" tone="pending" />
        <StatCard icon="✓" art="✅" label="Verified donors" value={stats.verified} caption="Approved" tone="verified" />
        <StatCard icon="×" art="🚫" label="Rejected donors" value={stats.rejected} caption="Not approved" tone="rejected" />
      </section>

      {/* Donor list */}
      <section className="dm-panel" id="registered-donors">
        <div className="dm-panel-heading">
          <div>
            <span className="dm-section-eyebrow">DONOR DIRECTORY</span>
            <h2>Registered donors</h2>
            <p>Search organizations and review their verification status.</p>
          </div>
          <div className="dm-panel-right">
            <span className="dm-record-count">{filteredDonors.length} records</span>
            <div className="dm-panel-photo"><span aria-hidden="true">🍲</span><img src={IMG.panel} alt="" onError={hideOnError} /></div>
          </div>
        </div>

        <div className="dm-toolbar">
          <label className="dm-search">
            <span aria-hidden="true">⌕</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search donor, organization, area..." aria-label="Search donors" />
            {search && (
              <button type="button" className="dm-clear-search" onClick={() => setSearch("")} aria-label="Clear search">×</button>
            )}
          </label>
          <div className="dm-filters" aria-label="Filter donors by status">
            {filters.map((item) => (
              <button type="button" key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>
                {item === "ALL" ? "All donors" : item.charAt(0) + item.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="dm-table-wrap">
          <table className="dm-table">
            <thead>
              <tr><th>Donor / Organization</th><th>Donor type</th><th>Location</th><th>Registered</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filteredDonors.map((donor) => (
                <tr key={donor.id}>
                  <td>
                    <div className="dm-donor-cell">
                      <span className="dm-avatar">{TYPE_ICON[donor.type] || "🧺"}</span>
                      <div><strong>{donor.organization}</strong><small>{donor.name}</small></div>
                    </div>
                  </td>
                  <td><span className="dm-type">{donor.type.replace("_", " ")}</span></td>
                  <td><span className="dm-location"><span>⌖</span> {donor.area}</span></td>
                  <td>{donor.registered}</td>
                  <td><DonorStatus status={donor.status} /></td>
                  <td>
                    <button type="button" className="dm-view" onClick={() => setSelectedDonor(donor)}>Review <span>↗</span></button>
                  </td>
                </tr>
              ))}
              {filteredDonors.length === 0 && (
                <tr>
                  <td className="dm-empty" colSpan={6}>
                    <span className="dm-empty-icon">🔍</span>
                    <strong>No donors found</strong>
                    <p>Try another search or status filter.</p>
                    <button type="button" className="dm-reset" onClick={() => { setSearch(""); setFilter("ALL"); }}>Clear filters</button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="dm-panel-footer">
          <span><span className="dm-live-dot" />Donor verification overview</span>
          <span>🌿 Less Waste · More Hope</span>
        </div>
      </section>

      {/* Review modal */}
      {selectedDonor && (
        <div className="dm-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedDonor(null); }}>
          <section className="dm-modal" role="dialog" aria-modal="true" aria-labelledby="dm-modal-title">
            <div className="dm-modal-cover">
              <span className="dm-modal-cover-icon">{TYPE_ICON[selectedDonor.type] || "🧺"}</span>
              <span className="dm-modal-cover-art" aria-hidden="true">🥗 🍱 🥕</span>
              <button type="button" className="dm-close" onClick={() => setSelectedDonor(null)} aria-label="Close donor details">×</button>
            </div>
            <div className="dm-modal-body">
              <p className="dm-section-eyebrow">DONOR VERIFICATION</p>
              <h2 id="dm-modal-title">{selectedDonor.organization}</h2>
              <p className="dm-modal-description">Review the organization details before changing its status.</p>
              <div className="dm-modal-status"><span>Current status</span><DonorStatus status={selectedDonor.status} /></div>
              <div className="dm-detail-list">
                <div><span>👤 Contact person</span><strong>{selectedDonor.name}</strong></div>
                <div><span>✉️ Email address</span><strong>{selectedDonor.email}</strong></div>
                <div><span>🏷️ Donor type</span><strong>{selectedDonor.type.replace("_", " ")}</strong></div>
                <div><span>📍 Location</span><strong>{selectedDonor.area}</strong></div>
                <div><span>📅 Registration date</span><strong>{selectedDonor.registered}</strong></div>
              </div>
              <div className="dm-modal-actions">
                <button type="button" className="dm-secondary" onClick={() => setSelectedDonor(null)}>Close</button>
                <button type="button" className="dm-reject-large" onClick={() => updateStatus(selectedDonor.id, "REJECTED")}>Reject</button>
                <button type="button" className="dm-approve-large" onClick={() => updateStatus(selectedDonor.id, "VERIFIED")}>✓ Approve donor</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
