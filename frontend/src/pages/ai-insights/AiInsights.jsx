import { useCallback, useEffect, useMemo, useState } from "react";

import "./AiInsights.css";
import AdminPageShell from "../../components/admin/AdminPageShell";



/* ---------- config ---------- */

const RAW_BASE =

  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const CLEAN_BASE = RAW_BASE.replace(/\/+$/, "");
const BASE = CLEAN_BASE.endsWith("/api") ? CLEAN_BASE : `${CLEAN_BASE}/api`;



/* Built-in sample computed from phase2_seed_data.sql (food names are illustrative).

   Demo mode uses this, so the page works with no backend at all. */

const SAMPLE = {

  "as_of": "2026-09-20 19:30:00",

  "model_versions": {

    "waste": "waste-v2-rules",

    "demand": "demand-v2-blend",

    "match": "match-v2-weighted"

  },

  "kpis": {

    "by_unit": {

      "meals": {

        "listed_closed": 200.0,

        "redistributed": 190.0,

        "leftover_closed": 10.0,

        "in_flight": 0.0,

        "redistribution_rate": 95.0

      },

      "packets": {

        "listed_closed": 0.0,

        "redistributed": 0.0,

        "leftover_closed": 0.0,

        "in_flight": 20.0,

        "redistribution_rate": null

      },

      "pieces": {

        "listed_closed": 0.0,

        "redistributed": 0.0,

        "leftover_closed": 0.0,

        "in_flight": 0.0,

        "redistribution_rate": null

      }

    },

    "pickup_completion_pct": 75.0,

    "delivered_pickups": 3,

    "total_pickups": 4,

    "avg_assign_to_delivery_min": 40.0,

    "avg_transit_min": 20.0,

    "avg_distance_km": 4.2,

    "available_volunteers": 1,

    "open_requirements": 1,

    "active_listings": 2,

    "at_risk_listings": 1

  },

  "insights": [

    {

      "severity": "warning",

      "title": "Listing #5 (Bakery Items) is at medium waste risk",

      "detail": "Score 55.0: 100% of the quantity is unclaimed; No open recipient requirement for this item/category. Push to best-matched recipient and monitor."

    },

    {

      "severity": "warning",

      "title": "10 meals of listing #2 went unclaimed",

      "detail": "Dal Rice is marked closed but only part of it was redistributed. Encourage donors to list realistic quantities or allow split pickups."

    },

    {

      "severity": "info",

      "title": "Requirement #1 status looks stale",

      "detail": "It is PARTIALLY_FULFILLED but pickups already cover 100 of 100 meals. Consider marking it FULFILLED."

    },

    {

      "severity": "info",

      "title": "Expected demand at Hope Community Kitchen",

      "detail": "About 125 meals next cycle (1 day(s) of history weighted 7%, rest from capacity/open-need prior)."

    },

    {

      "severity": "info",

      "title": "Best match: listing #4 -> Hope Community Kitchen",

      "detail": "Score 77.82 (4.6 km, ~24 min). Suggested volunteer: Rahul Jadhav (23 min away)."

    },

    {

      "severity": "success",

      "title": "95.0% of closed meals listings were redistributed",

      "detail": "190 of 200 meals reached recipients."

    }

  ],

  "waste_risk": [

    {

      "listing_id": 5,

      "donor_id": 1,

      "donor_name": "Green Leaf Restaurant",

      "food_name": "Bakery Items",

      "quantity": 50.0,

      "remaining_qty": 50.0,

      "unit": "pieces",

      "hours_left": 12.5,

      "risk_score": 55.0,

      "risk_level": "MEDIUM",

      "confidence": 70,

      "reasons": [

        "100% of the quantity is unclaimed",

        "No open recipient requirement for this item/category"

      ],

      "recommended_action": "Push to best-matched recipient and monitor"

    },

    {

      "listing_id": 4,

      "donor_id": 1,

      "donor_name": "Green Leaf Restaurant",

      "food_name": "Packaged Snacks",

      "quantity": 30.0,

      "remaining_qty": 10.0,

      "unit": "packets",

      "hours_left": 14.5,

      "risk_score": 14.5,

      "risk_level": "LOW",

      "confidence": 70,

      "reasons": [

        "Comfortable time window and demand exists"

      ],

      "recommended_action": "No action needed"

    }

  ],

  "demand_forecast": [

    {

      "recipient_id": 1,

      "recipient_name": "Hope Community Kitchen",

      "unit": "meals",

      "predicted_quantity": 125.0,

      "history_days": 1,

      "avg_daily_received": 190.0,

      "open_need": 0.0,

      "capacity": 300.0,

      "capacity_utilisation_pct": 41.7,

      "confidence": 45.0,

      "basis": "1 day(s) of history weighted 7%, rest from capacity/open-need prior"

    },

    {

      "recipient_id": 1,

      "recipient_name": "Hope Community Kitchen",

      "unit": "packets",

      "predicted_quantity": 10.0,

      "history_days": 0,

      "avg_daily_received": 0.0,

      "open_need": 10.0,

      "capacity": 300.0,

      "capacity_utilisation_pct": null,

      "confidence": 40.0,

      "basis": "0 day(s) of history weighted 0%, rest from capacity/open-need prior"

    }

  ],

  "matches": [

    {

      "listing_id": 4,

      "food_name": "Packaged Snacks",

      "donor_name": "Green Leaf Restaurant",

      "available_qty": 10.0,

      "unit": "packets",

      "recipient_id": 1,

      "recipient_name": "Hope Community Kitchen",

      "requirement_id": 3,

      "urgency": "LOW",

      "match_score": 77.82,

      "distance_km": 4.6,

      "eta_min": 24,

      "confidence": 85.0,

      "components": {

        "item": 100,

        "quantity": 100,

        "urgency": 25,

        "distance": 52,

        "time": 100

      },

      "volunteer": {

        "volunteer_id": 1,

        "name": "Rahul Jadhav",

        "vehicle_type": "BIKE",

        "distance_to_donor_km": 7.5,

        "eta_to_donor_min": 23

      }

    },

    {

      "listing_id": 5,

      "food_name": "Bakery Items",

      "donor_name": "Green Leaf Restaurant",

      "available_qty": 50.0,

      "unit": "pieces",

      "recipient_id": 1,

      "recipient_name": "Hope Community Kitchen",

      "requirement_id": null,

      "urgency": null,

      "match_score": 29.32,

      "distance_km": 4.6,

      "eta_min": 24,

      "confidence": 60.0,

      "components": {

        "item": 10,

        "quantity": 30,

        "urgency": 10,

        "distance": 52,

        "time": 100

      },

      "volunteer": {

        "volunteer_id": 1,

        "name": "Rahul Jadhav",

        "vehicle_type": "BIKE",

        "distance_to_donor_km": 7.5,

        "eta_to_donor_min": 23

      }

    }

  ],

  "volunteers": [

    {

      "volunteer_id": 1,

      "name": "Rahul Jadhav",

      "vehicle_type": "BIKE",

      "availability_status": "AVAILABLE",

      "delivered": 3,

      "active": 1,

      "total_km": 12.6

    }

  ],

  "source": "ai-service"

};



const SEVERITY = {

  critical: { icon: "🚨", label: "Critical" },

  warning: { icon: "⚠️", label: "Warning" },

  info: { icon: "💡", label: "Insight" },

  success: { icon: "✅", label: "Good news" },

};

const RISK_COLORS = { LOW: "#3f9d62", MEDIUM: "#f5a623", HIGH: "#e5484d" };



/* ---------- helpers ---------- */

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

const fmt = (v, d = 0) => num(v).toLocaleString("en-IN", { maximumFractionDigits: d });

const levelFromScore = (s) => (s >= 75 ? "High" : s >= 50 ? "Medium" : "Low");



function authHeaders() {

  const t = localStorage.getItem("token");

  return t ? { Authorization: `Bearer ${t}` } : {};

}



/* ---------- small components ---------- */

function Kpi({ tone, icon, label, value, sub }) {

  return (

    <div className={`aii-kpi aii-kpi--${tone}`}>

      <div className="aii-kpi__top">

        <span className="aii-kpi__icon">{icon}</span>

        <span className="aii-kpi__label">{label}</span>

      </div>

      <div className="aii-kpi__value">{value}</div>

      <div className="aii-kpi__sub">{sub}</div>

    </div>

  );

}



function Mini({ label, value, hint }) {

  return (

    <div className="aii-mini">

      <span className="aii-mini__label">{label}</span>

      <strong className="aii-mini__value">{value}</strong>

      {hint && <span className="aii-mini__hint">{hint}</span>}

    </div>

  );

}



function Donut({ counts }) {

  const total = counts.LOW + counts.MEDIUM + counts.HIGH;

  const R = 54;

  const C = 2 * Math.PI * R;

  let offset = 0;

  return (

    <div className="aii-donut">

      <svg viewBox="0 0 140 140" role="img" aria-label="Waste risk distribution">

        <circle cx="70" cy="70" r={R} fill="none" stroke="#f3e3d3" strokeWidth="20" />

        {total > 0 &&

          ["LOW", "MEDIUM", "HIGH"].map((k) => {

            const len = (counts[k] / total) * C;

            const el = (

              <circle

                key={k}

                cx="70"

                cy="70"

                r={R}

                fill="none"

                stroke={RISK_COLORS[k]}

                strokeWidth="20"

                strokeDasharray={`${len} ${C - len}`}

                strokeDashoffset={-offset}

                transform="rotate(-90 70 70)"

              />

            );

            offset += len;

            return el;

          })}

        <text x="70" y="66" textAnchor="middle" className="aii-donut__big">

          {total}

        </text>

        <text x="70" y="84" textAnchor="middle" className="aii-donut__small">

          live listings

        </text>

      </svg>

      <ul className="aii-legend">

        {["LOW", "MEDIUM", "HIGH"].map((k) => (

          <li key={k}>

            <i style={{ background: RISK_COLORS[k] }} />

            {k[0] + k.slice(1).toLowerCase()}

            <b>{total ? Math.round((counts[k] / total) * 100) : 0}%</b>

          </li>

        ))}

      </ul>

    </div>

  );

}



/* ---------- page ---------- */

export default function AiInsights() {

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [demo, setDemo] = useState(true);

  const [showAll, setShowAll] = useState(false);



  const load = useCallback(async () => {

    setLoading(true);

    setError("");

    try {

      if (demo) {

        await new Promise((r) => setTimeout(r, 350));

        setData(SAMPLE);

        return;

      }

      const res = await fetch(`${BASE}/ai/insights`, { headers: authHeaders() });

      const json = await res.json();

      if (!res.ok || !json.success) throw new Error(json.message || `Request failed (${res.status})`);

      setData(json.data);

    } catch (e) {

      setData(null);

      setError(e.message || "Could not load AI insights");

    } finally {

      setLoading(false);

    }

  }, [demo]);



  useEffect(() => {

    load();

  }, [load]);



  const live = data && data.source === "ai-service";

  const k = live ? data.kpis : null;

  const forecasts = live ? data.demand_forecast : [];

  const risks = live ? data.waste_risk : [];

  const matches = live ? data.matches : [];



  const derived = useMemo(() => {

    if (!live) return null;

    const meals = forecasts.filter((f) => f.unit === "meals");

    const demandRows = meals.length ? meals : forecasts;

    const demandTotal = demandRows.reduce((s, f) => s + num(f.predicted_quantity), 0);

    const util = meals.length ? meals[0].capacity_utilisation_pct : null;

    const demandLevel = util == null ? "Medium" : util >= 70 ? "High" : util >= 40 ? "Medium" : "Low";



    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0 };

    risks.forEach((r) => (counts[r.risk_level] += 1));

    const topRisk = counts.HIGH ? "High" : counts.MEDIUM ? "Medium" : risks.length ? "Low" : "None";



    // grouped bars: predicted demand vs live supply per unit

    const units = new Set([...forecasts.map((f) => f.unit), ...risks.map((r) => r.unit)]);

    const bars = [...units].map((u) => ({

      unit: u,

      demand: forecasts.filter((f) => f.unit === u).reduce((s, f) => s + num(f.predicted_quantity), 0),

      supply: risks.filter((r) => r.unit === u).reduce((s, r) => s + num(r.remaining_qty), 0),

    }));

    const maxBar = Math.max(1, ...bars.flatMap((b) => [b.demand, b.supply]));

    return { demandTotal, demandUnit: demandRows[0]?.unit || "units", demandLevel, util, counts, topRisk, bars, maxBar };

  }, [live, forecasts, risks]);



  const meals = k ? k.by_unit.meals || Object.values(k.by_unit)[0] : null;

  const shownMatches = showAll ? matches : matches.slice(0, 5);



  return (

    <AdminPageShell active="/admin/ai-insights">
      <div className="aii">

      <div className="aii-bg" aria-hidden="true" />



      {/* ---------- header ---------- */}

      <header className="aii-head">

        <div>

          <p className="aii-crumb">DASHBOARD / AI INSIGHTS</p>

          <h1 className="aii-title">AI Insights</h1>

          <p className="aii-sub">Predict demand, spot waste risk early and match surplus food to the right recipient.</p>

        </div>

        <div className="aii-actions">

          <button

            type="button"

            className={`aii-pill ${demo ? "is-on" : ""}`}

            onClick={() => setDemo((d) => !d)}

            title="Demo mode uses built-in sample data. Turn off to load live data from the backend."

          >

            <span className="aii-dot" /> Demo mode {demo ? "on" : "off"}

          </button>

          <button type="button" className="aii-btn aii-btn--ghost" onClick={load} disabled={loading}>

            ↻ Refresh

          </button>

        </div>

      </header>



      {/* ---------- hero ---------- */}

      <section className="aii-hero">

        <div className="aii-hero__text">

          <span className="aii-badge">✨ SMART PREDICTIONS</span>

          <h2>

            Rescue food <br />

            before it is wasted.

          </h2>

          <p>

            Risk scores, demand forecasts and match suggestions are computed from live listings, requirements,

            pickups and deliveries.

          </p>

          <div className="aii-hero__tags">

            <span>📈 Demand forecast</span>

            <span>🛡️ Waste risk</span>

            <span>🤝 Smart matching</span>

          </div>

        </div>

        <div className="aii-hero__art" aria-hidden="true">

          <div className="aii-orb">🍲</div>

          <span className="aii-chip aii-chip--a">🥕</span>

          <span className="aii-chip aii-chip--b">📦</span>

          <span className="aii-chip aii-chip--c">🚲</span>

        </div>

      </section>



      {/* ---------- states ---------- */}

      {loading && <div className="aii-state">Analysing operational data…</div>}



      {!loading && error && (

        <div className="aii-state aii-state--error">

          <strong>Could not load insights.</strong>

          <span>{error}</span>

          <button type="button" className="aii-btn" onClick={load}>

            Try again

          </button>

        </div>

      )}



      {!loading && data && data.source === "stored-fallback" && (

        <section className="aii-card">

          <div className="aii-banner">

            AI service is offline, showing the last stored predictions. <small>{data.warning}</small>

          </div>

          <h3 className="aii-card__title">Stored predictions</h3>

          <div className="aii-tablewrap">

            <table className="aii-table">

              <thead>

                <tr>

                  <th>Type</th>

                  <th>Listing</th>

                  <th>Recipient</th>

                  <th>Value</th>

                  <th>Confidence</th>

                  <th>Model</th>

                </tr>

              </thead>

              <tbody>

                {data.stored.length === 0 && (

                  <tr>

                    <td colSpan="6" className="aii-empty">

                      No stored predictions yet.

                    </td>

                  </tr>

                )}

                {data.stored.map((p) => (

                  <tr key={p.prediction_id}>

                    <td>{p.prediction_type}</td>

                    <td>{p.listing_id ?? "-"}</td>

                    <td>{p.recipient_id ?? "-"}</td>

                    <td>{p.predicted_quantity ?? p.risk_score ?? p.match_score ?? "-"}</td>

                    <td>{p.confidence_score ?? "-"}%</td>

                    <td>{p.model_version}</td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </section>

      )}



      {!loading && live && derived && (

        <>

          {/* ---------- KPI cards ---------- */}

          <section className="aii-grid3">

            <Kpi

              tone="green"

              icon="🥘"

              label="Predicted food demand"

              value={derived.demandLevel}

              sub={`${fmt(derived.demandTotal)} ${derived.demandUnit} expected next cycle`}

            />

            <Kpi

              tone="amber"

              icon="⏳"

              label="Food waste risk"

              value={derived.topRisk}

              sub={`${k.at_risk_listings} of ${k.active_listings} live listings need attention`}

            />

            <Kpi

              tone="purple"

              icon="🎯"

              label="Best matching score"

              value={matches[0] ? `${fmt(matches[0].match_score)}%` : "N/A"}

              sub={matches[0] ? `${matches[0].food_name} → ${matches[0].recipient_name}` : "No feasible match right now"}

            />

          </section>



          {/* ---------- operational strip ---------- */}

          <section className="aii-strip">

            <Mini

              label="Redistribution rate"

              value={meals && meals.redistribution_rate != null ? `${meals.redistribution_rate}%` : "N/A"}

              hint={meals ? `${fmt(meals.redistributed)} of ${fmt(meals.listed_closed)} closed` : ""}

            />

            <Mini

              label="Pickup completion"

              value={k.pickup_completion_pct != null ? `${k.pickup_completion_pct}%` : "N/A"}

              hint={`${k.delivered_pickups} of ${k.total_pickups} pickups`}

            />

            <Mini

              label="Avg delivery time"

              value={k.avg_assign_to_delivery_min != null ? `${fmt(k.avg_assign_to_delivery_min)} min` : "N/A"}

              hint={k.avg_distance_km != null ? `${k.avg_distance_km} km avg distance` : ""}

            />

            <Mini label="Volunteers available" value={k.available_volunteers} hint={`${k.open_requirements} open requirements`} />

          </section>



          {/* ---------- charts ---------- */}

          <section className="aii-grid2">

            <div className="aii-card">

              <h3 className="aii-card__title">Predicted demand vs live supply</h3>

              <div className="aii-key">

                <span>

                  <i className="aii-key__d" /> Predicted demand

                </span>

                <span>

                  <i className="aii-key__s" /> Live supply

                </span>

              </div>

              {derived.bars.length === 0 ? (

                <p className="aii-empty">Not enough data to chart yet.</p>

              ) : (

                <div className="aii-bars">

                  {derived.bars.map((b) => (

                    <div className="aii-bargroup" key={b.unit}>

                      <div className="aii-bargroup__cols">

                        <div className="aii-bar aii-bar--d" style={{ height: `${(b.demand / derived.maxBar) * 100}%` }}>

                          <em>{fmt(b.demand)}</em>

                        </div>

                        <div className="aii-bar aii-bar--s" style={{ height: `${(b.supply / derived.maxBar) * 100}%` }}>

                          <em>{fmt(b.supply)}</em>

                        </div>

                      </div>

                      <span className="aii-bargroup__label">{b.unit}</span>

                    </div>

                  ))}

                </div>

              )}

              {forecasts.length > 0 && (

                <p className="aii-foot">

                  Confidence {Math.min(...forecasts.map((f) => num(f.confidence)))}% – grows as more daily history is

                  recorded.

                </p>

              )}

            </div>



            <div className="aii-card">

              <h3 className="aii-card__title">Food waste risk</h3>

              <Donut counts={derived.counts} />

              {risks.slice(0, 2).map((r) => (

                <div className="aii-risk" key={r.listing_id}>

                  <span className={`aii-tag aii-tag--${r.risk_level.toLowerCase()}`}>{r.risk_level}</span>

                  <div>

                    <strong>

                      #{r.listing_id} {r.food_name}

                    </strong>

                    <small>

                      {fmt(r.remaining_qty)} {r.unit} · {r.hours_left} h left · score {r.risk_score}

                    </small>

                  </div>

                </div>

              ))}

            </div>

          </section>



          {/* ---------- recommendations + insights ---------- */}

          <section className="aii-grid2 aii-grid2--wide">

            <div className="aii-card">

              <div className="aii-card__row">

                <h3 className="aii-card__title">Matching recommendations</h3>

                {matches.length > 5 && (

                  <button type="button" className="aii-link" onClick={() => setShowAll((s) => !s)}>

                    {showAll ? "Show less" : "View all"}

                  </button>

                )}

              </div>

              <div className="aii-tablewrap">

                <table className="aii-table">

                  <thead>

                    <tr>

                      <th>Food item</th>

                      <th>Best match</th>

                      <th>Volunteer</th>

                      <th>Score</th>

                    </tr>

                  </thead>

                  <tbody>

                    {shownMatches.length === 0 && (

                      <tr>

                        <td colSpan="4" className="aii-empty">

                          No feasible matches right now.

                        </td>

                      </tr>

                    )}

                    {shownMatches.map((m) => {

                      const lvl = levelFromScore(m.match_score);

                      return (

                        <tr key={`${m.listing_id}-${m.recipient_id}`}>

                          <td>

                            <strong>{m.food_name}</strong>

                            <small>

                              {fmt(m.available_qty)} {m.unit} · {m.distance_km} km

                            </small>

                          </td>

                          <td>{m.recipient_name}</td>

                          <td>

                            {m.volunteer ? (

                              <>

                                {m.volunteer.name}

                                <small>{m.volunteer.eta_to_donor_min} min away</small>

                              </>

                            ) : (

                              <small>None available</small>

                            )}

                          </td>

                          <td>

                            <div className="aii-score">

                              <span>{fmt(m.match_score)}%</span>

                              <span className={`aii-tag aii-tag--${lvl.toLowerCase()}`}>{lvl}</span>

                            </div>

                          </td>

                        </tr>

                      );

                    })}

                  </tbody>

                </table>

              </div>

            </div>



            <div className="aii-card">

              <h3 className="aii-card__title">AI insights</h3>

              <ul className="aii-feed">

                {data.insights.length === 0 && <li className="aii-empty">Nothing notable right now.</li>}

                {data.insights.slice(0, 8).map((i, idx) => (

                  <li key={idx} className={`aii-feed__item aii-feed__item--${i.severity}`}>

                    <span className="aii-feed__icon">{SEVERITY[i.severity].icon}</span>

                    <div>

                      <strong>{i.title}</strong>

                      <p>{i.detail}</p>

                    </div>

                  </li>

                ))}

              </ul>

            </div>

          </section>



          <p className="aii-foot aii-foot--center">

            Evaluated as of {data.as_of} · models: {Object.values(data.model_versions).join(", ")}

          </p>

        </>

      )}

      </div>
    </AdminPageShell>
  );

}
