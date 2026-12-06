
import { useEffect, useState } from "react";
import DonorPageShell from "./DonorPageShell";
import { getDonorPickupRequests } from "../../services/donorService";
import { formatDateTime, formatQuantity } from "../../utils/helpers";
import "./PickupTracking.css";

const STATUS_TEXT = {
  PENDING: { label: "Pending", progress: 25 },
  ACCEPTED: { label: "In Progress", progress: 45 },
  ASSIGNED: { label: "In Progress", progress: 65 },
  PICKED_UP: { label: "In Progress", progress: 80 },
  IN_TRANSIT: { label: "In Progress", progress: 85 },
  DELIVERED: { label: "Completed", progress: 100 },
  COMPLETED: { label: "Completed", progress: 100 },
};

export default function PickupTracking() {
  const [requests, setRequests] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getDonorPickupRequests()
      .then(setRequests)
      .catch((err) => setError(err.message || "Could not load pickups."))
      .finally(() => setLoaded(true));
  }, []);

  const pickups = requests.map((r) => {
    const info = STATUS_TEXT[r.status] || { label: r.status, progress: 0 };
    return {
      id: `PR${String(r.id).padStart(3, "0")}`,
      food: r.food,
      quantity: formatQuantity(r.quantity, r.unit),
      recipient: r.recipient,
      volunteer: "Not assigned yet",
      time: formatDateTime(r.scheduledPickupAt),
      status: info.label,
      progress: info.progress,
    };
  });

  return (
    <DonorPageShell active="/donor/tracking">
      <div className="dp-page dp-tracking-page">

        {/* PAGE HEADING */}
        <div className="dp-tracking-heading">
          <h1 className="dp-page-title">Pickup Tracking</h1>
          <p className="dp-page-subtitle">
            Monitor the collection and redistribution progress of your donations.
          </p>
        </div>

        {/* PICKUP CARDS */}
        <div className="dp-tracking-list">
          {error && <p role="alert" style={{ color: "#c62828" }}>{error}</p>}
          {loaded && !error && pickups.length === 0 && <p>No pickup requests for your listings yet.</p>}

          {pickups.map((item) => (
            <div className="dp-card dp-tracking-card" key={item.id}>

              {/* CARD TOP */}
              <div className="dp-tracking-top">
                <div>
                  <span className="dp-tracking-id">{item.id}</span>
                  <h2>{item.food}</h2>
                  <p>{item.quantity}</p>
                </div>

                <span className={`dp-status dp-status-${item.status.toLowerCase().replace(" ", "-")}`}>
                  {item.status}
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
                  <strong>{item.volunteer}</strong>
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
                  <strong>{item.progress}%</strong>
                </div>

                <div className="dp-progress-bar">
                  <div
                    className="dp-progress-fill"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>

                <div className="dp-progress-labels">
                  <span>Donation Received</span>
                  <span>Pickup</span>
                  <span>Delivered</span>
                </div>

              </div>

            </div>
          ))}

        </div>
      </div>
    </DonorPageShell>
  );
}
