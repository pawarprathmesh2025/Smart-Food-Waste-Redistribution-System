
import { useState } from "react";
import RecipientPageShell from "./RecipientPageShell";

const foodItems = [
  {
    id: 1,
    name: "Fresh Cooked Meals",
    category: "Cooked Food",
    quantity: "40 Meals",
    donor: "Sunrise Hotel",
    location: "Pune",
    icon: "🍱",
  },
  {
    id: 2,
    name: "Bakery Food Packets",
    category: "Bakery",
    quantity: "25 Packets",
    donor: "City Bakery",
    location: "Pune",
    icon: "🥐",
  },
  {
    id: 3,
    name: "Fresh Fruits",
    category: "Fruits",
    quantity: "20 Kg",
    donor: "Fresh Mart",
    location: "Pune",
    icon: "🍎",
  },
  {
    id: 4,
    name: "Vegetable Meals",
    category: "Cooked Food",
    quantity: "30 Meals",
    donor: "Food Corner",
    location: "Pune",
    icon: "🥗",
  },
  {
    id: 5,
    name: "Packaged Snacks",
    category: "Packaged Food",
    quantity: "50 Packets",
    donor: "Daily Needs Store",
    location: "Pune",
    icon: "🥪",
  },
  {
    id: 6,
    name: "Fresh Bread",
    category: "Bakery",
    quantity: "35 Pieces",
    donor: "Morning Bakers",
    location: "Pune",
    icon: "🍞",
  },
];

export default function BrowseFood() {
  const [requested, setRequested] = useState([]);

  const handleRequest = (id) => {
    setRequested((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );
  };

  return (
    <RecipientPageShell active="/recipient/browse">
      <div className="rp-page">
        <h1 className="rp-page-title">Browse Available Food</h1>
        <p className="rp-page-subtitle">
          Explore food donations available from nearby donors.
        </p>

        <div className="rp-food-grid">
          {foodItems.map((food) => (
            <div className="rp-food-card" key={food.id}>
              <div className="rp-food-image">{food.icon}</div>

              <div className="rp-food-body">
                <h3>{food.name}</h3>
                <p><strong>Category:</strong> {food.category}</p>
                <p><strong>Quantity:</strong> {food.quantity}</p>
                <p><strong>Donor:</strong> {food.donor}</p>
                <p><strong>Location:</strong> {food.location}</p>

                <button
                  className="rp-button"
                  onClick={() => handleRequest(food.id)}
                  disabled={requested.includes(food.id)}
                >
                  {requested.includes(food.id)
                    ? "Request Submitted"
                    : "Request Pickup"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </RecipientPageShell>
  );
}
