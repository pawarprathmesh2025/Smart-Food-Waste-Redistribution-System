import { useState } from "react";
import VolunteerPageShell from "./VolunteerPageShell";
import "./AvailableDeliveries.css";

const initialDeliveries = [
  {
    id: "AVL001",
    donor: "Sunrise Hotel",
    location: "FC Road, Pune",
    recipient: "Helping Hands Foundation",
    food: "Cooked Meals",
    quantity: "50 Meals",
    time: "11:30 AM",
  },
  {
    id: "AVL002",
    donor: "City Bakery",
    location: "Kothrud, Pune",
    recipient: "Care Foundation",
    food: "Bakery Items",
    quantity: "25 Packets",
    time: "12:30 PM",
  },
  {
    id: "AVL003",
    donor: "Fresh Mart",
    location: "Baner, Pune",
    recipient: "Hope Shelter",
    food: "Fresh Fruits",
    quantity: "30 kg",
    time: "02:00 PM",
  },
  {
    id: "AVL004",
    donor: "Green Leaf Restaurant",
    location: "Aundh, Pune",
    recipient: "Helping Hands Foundation",
    food: "Vegetable Meals",
    quantity: "40 Meals",
    time: "03:00 PM",
  },
];

export default function AvailableDeliveries() {
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [accepted, setAccepted] = useState([]);

  const acceptDelivery = (id) => {
    const selected = deliveries.find((item) => item.id === id);

    if (!selected) return;

    setAccepted((prev) => [...prev, selected]);
    setDeliveries((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <VolunteerPageShell active="/volunteer/available">
      <div className="vp-page">
        <h1 className="vp-page-title">Available Deliveries</h1>
        <p className="vp-page-subtitle">
          Find food donations near you and accept delivery assignments.
        </p>

        {accepted.length > 0 && (
          <div className="vp-success">
            You accepted {accepted.length} delivery assignment(s).
            Check My Assignments to view them.
          </div>
        )}

        <div className="vp-delivery-grid">
          {deliveries.map((item) => (
            <div className="vp-delivery-card" key={item.id}>
              <div className="vp-card-heading">
                <h3>{item.food}</h3>
                <span className="vp-status">Available</span>
              </div>

              <p>
                <strong>Delivery ID:</strong> {item.id}
              </p>
              <p>
                <strong>Donor:</strong> {item.donor}
              </p>
              <p>
                <strong>Pickup Location:</strong> {item.location}
              </p>
              <p>
                <strong>Recipient:</strong> {item.recipient}
              </p>

              <div className="vp-delivery-meta">
                <span>Quantity: {item.quantity}</span>
                <span>Pickup: {item.time}</span>
              </div>

              <button
                className="vp-button"
                onClick={() => acceptDelivery(item.id)}
              >
                Accept Delivery
              </button>
            </div>
          ))}
        </div>

        {deliveries.length === 0 && (
          <div className="vp-card">
            <h3>All deliveries accepted!</h3>
            <p>There are currently no more available deliveries.</p>
          </div>
        )}
      </div>
    </VolunteerPageShell>
  );
}
