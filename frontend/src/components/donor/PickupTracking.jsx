import { useState } from "react";
import DonorPageShell from "./DonorPageShell";
import "./PickupTracking.css";

// Sample data for the UI prototype. No API calls.
const STAGES = [
  { label: "Pending", progress: 25 },
  { label: "In Progress", progress: 45 },
  { label: "In Progress", progress: 65 },
  { label: "In Progress", progress: 80 },
  { label: "Completed", progress: 100 },
];

const SAMPLE_PICKUPS = [
  { id: "PR001", food: "Veg biryani", quantity: "20 plates", recipient: "Sample Organization A", time: "08 Dec 2026, 12:30 PM", stage: 0 },
  { id: "PR002", food: "Chapati and sabzi", quantity: "15 plates", recipient: "Sample Organization B", time: "08 Dec 2026, 1:00 PM", stage: 2 },
  { id: "PR003", food: "Dal rice", quantity: "25 plates", recipient: "Sample Organization A", time: "07 Dec 2026, 7:00 PM", stage: 4 },
];

export default function PickupTracking() {
  const [pickups, setPickups] = useState(SAMPLE_PICKUPS);

  const advance = (id) =>
    setPickups((list) =>
      list.map((p) => (p.id === id ? { ...p, stage: Math.min(p.stage + 1, STAGES.length - 1) } : p))
    );

  return (
    <DonorPageShell active="/donor/tracking">
      <div className="dp-page dp-tracking-page">

        {/* PAGE HEADING */}
        <div className="dp-tracking-heading">
          <h1 className="dp-page-title">Pickup Tracking</h1>
          <p className="dp-page-subtitle">
            Monitor the collection and redistribution progress of your donations. Showing sample data.
          </p>
        </div>

        {/* PICKUP CARDS */}
        <div className="dp-tracking-list">
          {pickups.map((item) => {
            const { label, progress } = STAGES[item.stage];
            return (
              <div className="dp-card dp-tracking-card" key={item.id}>

                {/* CARD TOP */}
                <div className="dp-tracking-top">
                  <div>
                    <span className="dp-tracking-id">{item.id}</span>
                    <h2>{item.food}</h2>
                    <p>{item.quantity}</p>
                  </div>

                  <span className={`dp-status dp-status-${label.toLowerCase().replace(" ", "-")}`}>
                    {label}
                  </span>
                </div>

                {/* PICKUP DETAILS */}
                <div className="dp-tracking-details">
                  <div>
                    <small>Recipient</small>
                    <strong>{item.recipient}</strong>
                  </div>
                  <div>
                    <small>Assigned Volunteer</small>
                    <strong>{item.stage >= 2 ? "Sample Volunteer" : "Not assigned yet"}</strong>
                  </div>
                  <div>
                    <small>Pickup Time</small>
                    <strong>{item.time}</strong>
                  </div>
                </div>

                {/* PROGRESS */}
                <div className="dp-progress-section">
                  <div className="dp-progress-heading">
                    <span>Pickup Progress</span>
                    <strong>{progress}%</strong>
                  </div>

                  <div className="dp-progress-bar">
                    <div className="dp-progress-fill" style={{ width: `${progress}%` }} />
                  </div>

                  <div className="dp-progress-labels">
                    <span>Donation Received</span>
                    <span>Pickup</span>
                    <span>Delivered</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => advance(item.id)}
                  disabled={item.stage === STAGES.length - 1}
                  style={{ marginTop: 16, padding: "8px 16px", cursor: "pointer" }}
                >
                  Simulate next step
                </button>

              </div>
            );
          })}
        </div>
      </div>
    </DonorPageShell>
  );
}
