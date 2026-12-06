
import { Link } from "react-router-dom";
import RecipientPageShell from "./RecipientPageShell";
import "./RecipientDashboard.css";

const stats = [
  {
    title: "Total Requirements",
    value: "12",
    description: "All food requirements",
    icon: "📋",
  },
  {
    title: "Approved Requests",
    value: "08",
    description: "Successfully approved",
    icon: "✓",
  },
  {
    title: "Pending Requests",
    value: "03",
    description: "Awaiting confirmation",
    icon: "⏳",
  },
  {
    title: "Food Received",
    value: "25 kg",
    description: "Food received so far",
    icon: "🍱",
  },
];

const quickActions = [
  {
    title: "Post Requirement",
    description: "Share your food requirements with available donors.",
    icon: "＋",
    path: "/recipient/post-requirement",
  },
  {
    title: "Browse Available Food",
    description: "Explore food donations available near you.",
    icon: "🍲",
    path: "/recipient/browse",
  },
  {
    title: "My Requirements",
    description: "Track and manage your submitted requirements.",
    icon: "📋",
    path: "/recipient/requirements",
  },
  {
    title: "Pickup Requests",
    description: "Check your food pickup requests and updates.",
    icon: "🚚",
    path: "/recipient/pickups",
  },
];

const availableFood = [
  {
    id: 1,
    name: "Fresh Vegetable Rice",
    donor: "Sunrise Restaurant",
    quantity: "15 kg",
    location: "Pune",
    emoji: "🍚",
  },
  {
    id: 2,
    name: "Fresh Bread & Buns",
    donor: "City Bakery",
    quantity: "10 kg",
    location: "Pune",
    emoji: "🍞",
  },
  {
    id: 3,
    name: "Mixed Vegetable Curry",
    donor: "Food Corner",
    quantity: "12 kg",
    location: "Pune",
    emoji: "🍛",
  },
];

const recentRequests = [
  {
    id: "REQ001",
    food: "Vegetable Rice",
    quantity: "10 kg",
    date: "24 Nov 2026",
    status: "Approved",
  },
  {
    id: "REQ002",
    food: "Fresh Bread",
    quantity: "5 kg",
    date: "23 Nov 2026",
    status: "In Progress",
  },
  {
    id: "REQ003",
    food: "Dal & Chapati",
    quantity: "8 kg",
    date: "22 Nov 2026",
    status: "Delivered",
  },
];

export default function RecipientDashboard() {
  return (
    <RecipientPageShell active="/recipient">
      <div className="rd-page">

       

        {/* WELCOME BACK SECTION - DONOR STYLE */}
        <section className="rd-welcome">
          <div className="rd-welcome-content">
            <span className="rd-welcome-tag">
              ✦ RECIPIENT OVERVIEW
            </span>

            <h1>
              Welcome Back, <span>Recipient!</span>
            </h1>

            <p>
              Manage your food requirements and make a meaningful difference.
              Browse available food donations, track your requests and help
              reduce food waste across SharePlate.
            </p>
          </div>

          <div className="rd-welcome-icon">
            ♡
          </div>
        </section>

        {/* STATISTICS */}
        <section className="rd-stats">
          {stats.map((stat) => (
            <div className="rd-stat-card" key={stat.title}>
              <div className="rd-stat-top">
                <span>{stat.title}</span>

                <div className="rd-stat-icon">
                  {stat.icon}
                </div>
              </div>

              <h2>{stat.value}</h2>

              <p>{stat.description}</p>
            </div>
          ))}
        </section>

        {/* QUICK ACTIONS */}
        <section className="rd-section">
          <div className="rd-section-heading">
            <div>
              <span className="rd-eyebrow">
                GET STARTED
              </span>

              <h2>Quick Actions</h2>

              <p>
                Access your important recipient activities.
              </p>
            </div>
          </div>

          <div className="rd-quick-grid">
            {quickActions.map((action) => (
              <Link
                to={action.path}
                className="rd-quick-card"
                key={action.title}
              >
                <span>{action.icon}</span>

                <div>
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>
                </div>

                <b>→</b>
              </Link>
            ))}
          </div>
        </section>

        {/* AVAILABLE FOOD DONATIONS */}
        <section className="rd-section">
          <div className="rd-section-heading">
            <div>
              <span className="rd-eyebrow">
                FOOD DISCOVERY
              </span>

              <h2>Available Food Donations</h2>

              <p>
                Explore some of the food donations available.
              </p>
            </div>

            <Link
              to="/recipient/browse"
              className="rd-view-all"
            >
              View All →
            </Link>
          </div>

          <div className="rd-food-grid">
            {availableFood.map((food) => (
              <div className="rd-food-card" key={food.id}>
                <div className="rd-food-art">
                  {food.emoji}
                </div>

                <div className="rd-food-body">
                  <h3>{food.name}</h3>

                  <p>Donated by {food.donor}</p>

                  <div className="rd-food-info">
                    <span>📦 Quantity: {food.quantity}</span>
                    <span>📍 Location: {food.location}</span>
                  </div>

                  <Link
                    to="/recipient/browse"
                    className="rd-request-btn"
                  >
                    View Donation
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* RECENT REQUIREMENTS */}
        <section className="rd-section">
          <div className="rd-section-heading">
            <div>
              <span className="rd-eyebrow">
                REQUEST ACTIVITY
              </span>

              <h2>Recent Requirements</h2>

              <p>
                Keep track of your latest food requests.
              </p>
            </div>

            <Link
              to="/recipient/requirements"
              className="rd-view-all"
            >
              View All →
            </Link>
          </div>

          <div className="rd-table-wrap">
            <table className="rd-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Food Item</th>
                  <th>Quantity</th>
                  <th>Request Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.id}</td>
                    <td>{request.food}</td>
                    <td>{request.quantity}</td>
                    <td>{request.date}</td>

                    <td>
                      <span
                        className={`rd-status ${
                          request.status === "Approved"
                            ? "approved"
                            : request.status === "In Progress"
                            ? "in-progress"
                            : "delivered"
                        }`}
                      >
                        {request.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </RecipientPageShell>
  );
}
