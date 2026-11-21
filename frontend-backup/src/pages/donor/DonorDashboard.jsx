import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDonorDashboard } from "../../services/donorService";
import StatusBadge from "../../components/common/StatusBadge";
import FoodThumb from "../../components/common/FoodThumb";

const ICONS = {
  list: <path d="M4 6h16M4 12h16M4 18h10" />,
  heart: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 12.5l2.5 2.5 4.5-5" />
    </>
  ),
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

function StatCard({ icon, value, label }) {
  return (
    <div className="kpi">
      <span className="kpi__icon"><Icon name={icon} /></span>
      <div>
        <div className="kpi__value">{value}</div>
        <div className="kpi__label">{label}</div>
      </div>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DonorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getDonorDashboard());
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="state" role="status">Loading your dashboard...</p>;

  if (error) {
    return (
      <div className="state state--error" role="alert">
        <p>{error}</p>
        <button type="button" className="btn btn--ghost" onClick={load}>Try again</button>
      </div>
    );
  }

  const { donorName, stats, prediction, pickupRequests, listings } = data;

  return (
    <>
      <header className="dash-head">
        <div>
          <h1 className="dash-title">{greeting()}, {donorName}</h1>
          <p className="muted">Here is what is happening with your donations today.</p>
        </div>
        <Link to="/donor/create-listing" className="btn btn--primary">Create listing</Link>
      </header>

      <section className="kpis" aria-label="Summary">
        <StatCard icon="list" value={stats.totalListings} label="Total listings" />
        <StatCard icon="heart" value={stats.mealsContributed.toLocaleString()} label="Meals contributed" />
        <StatCard icon="clock" value={stats.pendingPickups} label="Pending pickups" />
        <StatCard icon="check" value={stats.completedDonations} label="Completed donations" />
      </section>

      <section className="banner">
        <div>
          <h2>Your surplus is feeding people nearby</h2>
          <p>
            {stats.mealsContributed.toLocaleString()} meals contributed so far. Keep your
            listings up to date so recipients can match with them quickly.
          </p>
        </div>
        <FoodThumb category="Cooked meals" size={96} />
      </section>

      <div className="dash-row">
        {prediction ? (
          <section className="panel panel--soft panel--third predict">
            <div className="predict__top">
              <div>
                <h2>Surplus prediction for tonight</h2>
                <p className="muted">{prediction.foodType}, {prediction.timeSlot}</p>
              </div>
              <FoodThumb category={prediction.foodType} size={48} />
            </div>
            <div className="predict__value">
              {prediction.predictedQuantity} {prediction.unit}
            </div>
            <div>
              <div className="predict__conf">
                <span>Confidence</span>
                <strong>{prediction.confidence}%</strong>
              </div>
              <div className="progress" role="progressbar" aria-label="Prediction confidence"
                aria-valuemin="0" aria-valuemax="100" aria-valuenow={prediction.confidence}>
                <div className="progress__fill" style={{ width: `${prediction.confidence}%` }} />
              </div>
            </div>
            <p className="muted small">Based on your past listings for this day and time.</p>
            <Link to="/donor/create-listing" className="btn btn--light" style={{ alignSelf: "flex-start" }}>
              List this surplus
            </Link>
          </section>
        ) : (
          <section className="panel panel--third">
            <h2>Surplus prediction</h2>
            <p className="muted">Predictions are not available right now. You can still create listings.</p>
          </section>
        )}

        <section className="panel panel--twothirds">
          <div className="panel__head">
            <h2>Pickup requests</h2>
          </div>
          {pickupRequests.length === 0 ? (
            <p className="state">No pickup requests yet.</p>
          ) : (
            pickupRequests.map((r) => (
              <div className="req" key={r.id}>
                <div>
                  <div className="req__name">{r.recipient}</div>
                  <div className="muted small">{r.detail}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel__head">
          <h2>My listings</h2>
          <Link to="/donor/listings" className="panel__link">View all</Link>
        </div>
        {listings.length === 0 ? (
          <div className="state">
            <p>You have not listed any food yet.</p>
            <Link to="/donor/create-listing" className="panel__link">Create your first listing</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Food item</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Available until</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="cell-food">
                        <FoodThumb category={l.category} size={40} />
                        {l.name}
                      </div>
                    </td>
                    <td className="muted">{l.category}</td>
                    <td>{l.quantity}</td>
                    <td>{l.availableUntil}</td>
                    <td><StatusBadge status={l.status} /></td>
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