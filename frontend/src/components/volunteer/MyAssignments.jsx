import { useState } from "react";
import VolunteerPageShell from "./VolunteerPageShell";
import "./MyAssignments.css";
const initialAssignments = [
  {
    id: "ASN001",
    donor: "Sunrise Hotel",
    recipient: "Helping Hands Foundation",
    food: "Cooked Meals",
    quantity: "50 Meals",
    date: "24 Nov 2026",
    status: "In Progress",
  },
  {
    id: "ASN002",
    donor: "City Bakery",
    recipient: "Care Foundation",
    food: "Bakery Items",
    quantity: "25 Packets",
    date: "24 Nov 2026",
    status: "Accepted",
  },
  {
    id: "ASN003",
    donor: "Fresh Mart",
    recipient: "Hope Shelter",
    food: "Fresh Fruits",
    quantity: "30 kg",
    date: "23 Nov 2026",
    status: "Completed",
  },
];

export default function MyAssignments() {
  const [assignments, setAssignments] = useState(initialAssignments);

  const completeAssignment = (id) => {
    setAssignments((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "Completed" } : item
      )
    );
  };

  return (
    <VolunteerPageShell active="/volunteer/assignments">
      <div className="vp-page">
        <h1 className="vp-page-title">My Assignments</h1>
        <p className="vp-page-subtitle">
          View and manage your accepted food delivery assignments.
        </p>

        <div className="vp-stats">
          <div className="vp-stat-card">
            <div className="vp-stat-icon">▤</div>
            <h3>Total Assignments</h3>
            <strong>{assignments.length}</strong>
          </div>

          <div className="vp-stat-card">
            <div className="vp-stat-icon">◷</div>
            <h3>Active Assignments</h3>
            <strong>
              {assignments.filter((a) => a.status !== "Completed").length}
            </strong>
          </div>

          <div className="vp-stat-card">
            <div className="vp-stat-icon">✓</div>
            <h3>Completed</h3>
            <strong>
              {assignments.filter((a) => a.status === "Completed").length}
            </strong>
          </div>

          <div className="vp-stat-card">
            <div className="vp-stat-icon">♧</div>
            <h3>Food Quantity</h3>
            <strong>105</strong>
          </div>
        </div>

        <div className="vp-card">
          <div className="vp-card-heading">
            <div>
              <h3>Assignment Details</h3>
              <p>Manage your current delivery tasks.</p>
            </div>
          </div>

          <div className="vp-table-wrap">
            <table className="vp-table">
              <thead>
                <tr>
                  <th>Assignment ID</th>
                  <th>Donor</th>
                  <th>Recipient</th>
                  <th>Food Type</th>
                  <th>Quantity</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {assignments.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.donor}</td>
                    <td>{item.recipient}</td>
                    <td>{item.food}</td>
                    <td>{item.quantity}</td>
                    <td>{item.date}</td>
                    <td>
                      <span
                        className={`vp-status ${
                          item.status === "Completed" ? "completed" : ""
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      {item.status !== "Completed" ? (
                        <button
                          className="vp-button-outline"
                          onClick={() => completeAssignment(item.id)}
                        >
                          Complete
                        </button>
                      ) : (
                        <span className="vp-status completed">Done</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </VolunteerPageShell>
  );
}
