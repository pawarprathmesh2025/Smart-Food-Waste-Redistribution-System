
import { useEffect, useState } from "react";
import api from "../../services/api";
import "./AdminDashboard.css";
import AdminPageShell from "../../components/admin/AdminPageShell";

/* Dashboard images */
const IMG = {
  hero: "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=70",
  listings:
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=70",
  pickups:
    "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=600&q=70",
  activity:
    "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=70",
};

const hideOnError = (e) => {
  e.currentTarget.style.display = "none";
};

/* Dashboard statistics (labels/icons only; numbers come from GET /api/dashboard/stats) */
const baseStats = [
  {
    icon: "♧",
    art: "🥗",
    label: "Food Listings",
    value: "5",
    note: "3 delivered · 2 available",
    tone: "lavender",
  },
  {
    icon: "♡",
    art: "🍱",
    label: "Meals Redistributed",
    value: "190",
    note: "100 + 50 + 40 meals",
    tone: "rose",
  },
  {
    icon: "♧",
    art: "🚚",
    label: "Pickup Requests",
    value: "4",
    note: "3 delivered · 1 assigned",
    tone: "peach",
  },
  {
    icon: "♙",
    art: "🚴",
    label: "Active Volunteers",
    value: "1",
    note: "Rahul Jadhav",
    tone: "lavender",
  },
  {
    icon: "✓",
    art: "🛍️",
    label: "Completed Deliveries",
    value: "3",
    note: "All marked delivered",
    tone: "peach",
  },
  {
    icon: "♙",
    art: "🏢",
    label: "Registered Organizations",
    value: "2",
    note: "1 donor · 1 recipient",
    tone: "lavender",
  },
];

/* Recent activities */
const activities = [
  {
    icon: "♧",
    title: "Food listing available",
    detail: "Green Leaf Restaurant",
    time: "Listing #4 · 30 packets",
    tone: "lavender",
  },
  {
    icon: "♡",
    title: "Recipient requirement",
    detail: "Hope Community Kitchen",
    time: "100 meals · High urgency",
    tone: "rose",
  },
  {
    icon: "✓",
    title: "Delivery completed",
    detail: "Green Leaf Restaurant",
    time: "40 meals · Request #3",
    tone: "lavender",
  },
  {
    icon: "♙",
    title: "Volunteer assigned",
    detail: "Rahul Jadhav",
    time: "Pickup request #4",
    tone: "peach",
  },
];

/* Food listing data */
const foodCategories = [
  { name: "Food listing #1", quantity: 100, label: "100 meals" },
  { name: "Food listing #2", quantity: 60, label: "60 meals" },
  { name: "Food listing #3", quantity: 40, label: "40 meals" },
  { name: "Food listing #4", quantity: 30, label: "30 packets" },
  { name: "Food listing #5", quantity: 50, label: "50 pieces" },
];

/* AI predictions */
const predictions = [
  {
    icon: "✦",
    title: "Demand prediction",
    detail: "120 meals predicted for Hope Community Kitchen.",
    meta: "Confidence: 88%",
    tone: "lavender",
  },
  {
    icon: "♧",
    title: "Food waste risk",
    detail: "Listing #4 has a stored waste-risk score of 35/100.",
    meta: "Confidence: 90%",
    tone: "peach",
  },
  {
    icon: "↗",
    title: "Smart food matching",
    detail: "Green Leaf Restaurant → Hope Community Kitchen.",
    meta: "Match score: 94/100 · Confidence: 92%",
    tone: "lavender",
  },
];

/* Monthly and growth line chart */
function LineChart({ variant = "monthly" }) {
  const isGrowth = variant === "growth";

  const points = isGrowth
    ? "8,70 42,52 76,61 110,48 144,54 178,35 212,43 246,24 280,34 314,16"
    : "8,85 42,58 76,69 110,38 144,53 178,20 212,43 246,29 280,36 314,10";

  const months = isGrowth
    ? ["Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"]
    : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];

  const gradientId = isGrowth ? "growthFill" : "monthlyFill";

  const chartPoints = points
    .split(" ")
    .map((p) => p.split(",").map(Number));

  const polygonPoints = `8,100 ${points} 314,100`;

  return (
    <div className="ad-chart">
      <svg
        viewBox="0 0 322 112"
        className="ad-line-svg"
        role="img"
        aria-label={
          isGrowth
            ? "Illustrative redistribution growth chart"
            : "Illustrative monthly activity chart"
        }
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#B58BE0"
              stopOpacity=".48"
            />
            <stop
              offset="100%"
              stopColor="#B58BE0"
              stopOpacity=".03"
            />
          </linearGradient>
        </defs>

        {[20, 45, 70, 95].map((y) => (
          <line
            key={y}
            x1="5"
            y1={y}
            x2="317"
            y2={y}
            stroke="#EEE5EA"
            strokeDasharray="3 4"
          />
        ))}

        <polygon
          points={polygonPoints}
          fill={`url(#${gradientId})`}
        />

        <polyline
          points={points}
          fill="none"
          stroke="#9461C2"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {chartPoints.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="3"
            fill="#9461C2"
          />
        ))}
      </svg>

      <div className="ad-chart-months">
        {months
          .filter((_, i) => i % 2 === 0)
          .map((m) => (
            <span key={m}>{m}</span>
          ))}
      </div>

      <p className="ad-chart-note">
        Illustrative trend · Historical monthly totals not yet connected
      </p>
    </div>
  );
}

/* Registered users donut chart */
function DonutChart() {
  return (
    <div className="ad-donut-layout">
      <div
        className="ad-donut"
        role="img"
        aria-label="One donor, one recipient, and one volunteer registered"
      >
        <div className="ad-donut-center">
          <strong>3</strong>
          <span>Users</span>
        </div>
      </div>

      <div className="ad-legend">
        <div>
          <i className="ad-dot dot-plum" />
          <span>Donors</span>
          <strong>1</strong>
        </div>

        <div>
          <i className="ad-dot dot-rose" />
          <span>Recipients</span>
          <strong>1</strong>
        </div>

        <div>
          <i className="ad-dot dot-peach" />
          <span>Volunteers</span>
          <strong>1</strong>
        </div>
      </div>
    </div>
  );
}

/* Food category bar chart */
function FoodCategoryChart() {
  const max = Math.max(
    ...foodCategories.map((item) => item.quantity)
  );

  return (
    <div className="ad-category-chart">
      {foodCategories.map((item) => (
        <div
          className="ad-category-item"
          key={item.name}
        >
          <div className="ad-category-bar-area">
            <div
              className="ad-category-bar"
              style={{
                height: `${Math.max(
                  (item.quantity / max) * 100,
                  8
                )}%`,
              }}
              title={item.label}
            />
          </div>

          <strong>{item.quantity}</strong>

          <span>
            {item.name.replace("Food listing ", "#")}
          </span>
        </div>
      ))}
    </div>
  );
}

/* Main Admin Dashboard */
function AdminDashboard() {
  const [live, setLive] = useState(null);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard/stats")
      .then(({ data }) => setLive(data.data))
      .catch((err) => setStatsError(err.message || "Could not load live statistics."));
  }, []);

  const show = (key) => (live ? String(live[key]) : "-");

  const stats = baseStats.map((stat, i) => {
    const overrides = [
      { label: "Food Listings", value: show("availableFood"), note: "available right now" },
      { label: "AI Predictions", value: show("totalPredictions"), note: "stored predictions" },
      { label: "Pickup Requests", value: show("pendingPickups"), note: "waiting for approval" },
      { label: "Registered Users", value: show("totalUsers"), note: "all roles" },
      { label: "Completed Deliveries", value: show("successfulDeliveries"), note: "marked delivered" },
      { label: "Registered Donors", value: show("totalDonors"), note: statsError || "food donors" },
    ];
    return { ...stat, ...overrides[i] };
  });

  return (
    <AdminPageShell active="/admin">
      <div className="admin-page">

        {/* Hero banner */}
        <header className="admin-header ad-hero">
          <div className="ad-hero-text">
            <span className="ad-eyebrow">
              SMART FOOD REDISTRIBUTION
            </span>

            <h1>Dashboard</h1>

            <p>
              Track donations, deliveries and AI-powered food matching.
            </p>

            <span className="ad-demo-badge">
              <span />
              Demo data
            </span>
          </div>

          <div className="ad-hero-art">
            <img
              src={IMG.hero}
              alt="Food donation"
              onError={hideOnError}
            />

            <div className="ad-hero-quote">
              Food Connects People
            </div>
          </div>
        </header>

        {/* Statistics */}
        <section
          className="stat-grid"
          aria-label="System statistics"
        >
          {stats.map((stat) => (
            <article
              className={`card stat-card tone-${stat.tone}`}
              key={stat.label}
            >
              <div className="ad-stat-top">
                <span
                  className={`ad-stat-icon ${stat.tone}`}
                >
                  {stat.icon}
                </span>

                <span className="ad-stat-caption">
                  {stat.note}
                </span>
              </div>

              <strong className="stat-value">
                {stat.value}
              </strong>

              <span className="stat-label">
                {stat.label}
              </span>

              <span
                className="ad-stat-art"
                aria-hidden="true"
              >
                {stat.art}
              </span>
            </article>
          ))}
        </section>

        {/* Monthly overview and registered users */}
        <section className="two-col ad-chart-row">
          <article className="card">
            <div className="card-head">
              <div>
                <h2>Monthly Overview</h2>
                <p className="ad-subtitle">
                  Food redistribution activity
                </p>
              </div>

              <span className="ad-mini-badge">
                Trend
              </span>
            </div>

            <LineChart />
          </article>

          <article className="card">
            <div className="card-head">
              <div>
                <h2>Registered Users</h2>
                <p className="ad-subtitle">
                  By role · Demo records
                </p>
              </div>
            </div>

            <DonutChart />
          </article>
        </section>

        {/* Food listings and redistribution growth */}
        <section className="two-col two-col--wide-left">
          <article className="card">
            <div className="card-head">
              <div>
                <h2>Food Listings</h2>
                <p className="ad-subtitle">
                  Quantities in the sample dataset
                </p>
              </div>

              <span className="ad-mini-badge">
                5 listings
              </span>

              <div className="ad-card-photo">
                <img
                  src={IMG.listings}
                  alt="Food listings"
                  onError={hideOnError}
                />
              </div>
            </div>

            <FoodCategoryChart />

            <div className="ad-chart-legend">
              <span>
                <i className="ad-dot dot-plum" />
                Meals
              </span>

              <span>
                <i className="ad-dot dot-rose" />
                Other units
              </span>
            </div>
          </article>

          <article className="card">
            <div className="card-head">
              <div>
                <h2>Redistribution Growth</h2>
                <p className="ad-subtitle">
                  Completed transactions
                </p>
              </div>

              <span className="ad-mini-badge">
                3 completed
              </span>
            </div>

            <LineChart variant="growth" />

            <div className="ad-growth-summary">
              <div>
                <strong>190</strong>
                <span>Meals redistributed</span>
              </div>

              <div>
                <strong>3</strong>
                <span>Completed transactions</span>
              </div>
            </div>
          </article>
        </section>

        {/* Pending pickups and AI insights */}
        <section className="two-col two-col--wide-left">
          <article className="card ad-table-card">
            <div className="card-head">
              <div>
                <h2>Pending Pickups</h2>
                <p className="ad-subtitle">
                  Pickup requests requiring attention
                </p>
              </div>

              <span className="ad-mini-badge">
                1 assigned
              </span>

              <div className="ad-card-photo">
                <img
                  src={IMG.pickups}
                  alt="Food pickup"
                  onError={hideOnError}
                />
              </div>
            </div>

            <div className="ad-table-wrap">
              <table className="table ad-table">
                <thead>
                  <tr>
                    <th>Food listing</th>
                    <th>Recipient</th>
                    <th>Quantity</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <td className="strong">
                      Listing #4
                    </td>

                    <td>
                      Hope Community Kitchen
                    </td>

                    <td>
                      20 packets
                    </td>

                    <td>
                      <span className="badge badge--pending">
                        Assigned
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="ad-table-footer">
              <span>
                Volunteer: Rahul Jadhav
              </span>

              <span className="ad-location">
                Baner, Pune
              </span>
            </div>

            <div className="ad-completed-strip">
              <span className="ad-completed-icon">
                ✓
              </span>

              <div>
                <strong>
                  3 deliveries completed
                </strong>

                <span>
                  Listings #1, #2 and #3 · 190 meals
                </span>
              </div>
            </div>
          </article>

          {/* AI Insights */}
          <article className="card insights">
            <div className="card-head">
              <div>
                <h2>AI Insights &amp; Alerts</h2>
                <p className="ad-subtitle">
                  Stored prediction results
                </p>
              </div>

              <span className="ad-ai-sparkle">
                ✦
              </span>
            </div>

            <div className="ad-prediction-list">
              {predictions.map((p) => (
                <div
                  className="insight"
                  key={p.title}
                >
                  <div
                    className={`ad-prediction-icon ${p.tone}`}
                  >
                    {p.icon}
                  </div>

                  <div className="ad-prediction-content">
                    <strong>{p.title}</strong>

                    <span>{p.detail}</span>

                    <small>{p.meta}</small>
                  </div>
                </div>
              ))}
            </div>

            <p className="ad-ai-footnote">
              Predictions use the sample records in your SQL seed data.
            </p>

            <span
              className="ad-ai-art"
              aria-hidden="true"
            >
              🧠
            </span>
          </article>
        </section>

        {/* Recent activity */}
        <section className="card ad-activity-card">
          <div className="card-head">
            <div>
              <h2>Recent Activity</h2>
              <p className="ad-subtitle">
                Highlights from your demo workflow
              </p>
            </div>

            <span className="ad-mini-badge">
              4 highlights
            </span>

            <div className="ad-card-photo">
              <img
                src={IMG.activity}
                alt="Fresh food"
                onError={hideOnError}
              />
            </div>
          </div>

          <div className="ad-activity-grid">
            {activities.map((a) => (
              <div
                className="ad-activity"
                key={a.title}
              >
                <span
                  className={`ad-activity-icon ${a.tone}`}
                >
                  {a.icon}
                </span>

                <div>
                  <strong>{a.title}</strong>
                  <span>{a.detail}</span>
                  <small>{a.time}</small>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="ad-footer">
          <span>
            Less Waste · More Hope
          </span>

          <span>
            Together we can reduce food waste and fight hunger.
          </span>
        </footer>

      </div>
    </AdminPageShell>
  );
}

export default AdminDashboard;
