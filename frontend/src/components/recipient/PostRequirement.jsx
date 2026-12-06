
import { useState } from "react";
import RecipientPageShell from "./RecipientPageShell";

export default function PostRequirement() {
  const [form, setForm] = useState({
    foodType: "",
    quantity: "",
    people: "",
    date: "",
    time: "",
    address: "",
    reason: "",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage("Your requirement has been submitted successfully!");
    setForm({
      foodType: "",
      quantity: "",
      people: "",
      date: "",
      time: "",
      address: "",
      reason: "",
    });
  };

  return (
    <RecipientPageShell active="/recipient/post-requirement">
      <div className="rp-page">
        <h1 className="rp-page-title">Post Food Requirement</h1>
        <p className="rp-page-subtitle">
          Tell us what food support you need. We will help connect you with donors.
        </p>

        <form className="rp-form-card" onSubmit={handleSubmit}>
          <div className="rp-card-heading">
            <h3>Requirement Details</h3>
          </div>

          <div className="rp-form-grid">
            <div className="rp-field">
              <label>Food Type</label>
              <select
                name="foodType"
                value={form.foodType}
                onChange={handleChange}
                required
              >
                <option value="">Select food type</option>
                <option>Cooked Meals</option>
                <option>Bakery Items</option>
                <option>Fresh Fruits</option>
                <option>Vegetables</option>
                <option>Packaged Food</option>
                <option>Other</option>
              </select>
            </div>

            <div className="rp-field">
              <label>Required Quantity</label>
              <input
                name="quantity"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Example: 50 meals"
                required
              />
            </div>

            <div className="rp-field">
              <label>Number of People</label>
              <input
                type="number"
                name="people"
                min="1"
                value={form.people}
                onChange={handleChange}
                placeholder="Enter number of people"
                required
              />
            </div>

            <div className="rp-field">
              <label>Required Date</label>
              <input
                type="date"
                name="date"
                min={new Date().toISOString().split("T")[0]}
                value={form.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="rp-field">
              <label>Preferred Time</label>
              <input
                type="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                required
              />
            </div>

            <div className="rp-field">
              <label>Delivery Address</label>
              <input
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Enter complete address"
                required
              />
            </div>

            <div className="rp-field full">
              <label>Reason for Requirement</label>
              <textarea
                name="reason"
                value={form.reason}
                onChange={handleChange}
                placeholder="Explain your food requirement..."
                required
              />
            </div>
          </div>

          <div className="rp-form-actions">
            <button className="rp-button" type="submit">
              Submit Requirement
            </button>
            <button
              className="rp-button rp-button-outline"
              type="reset"
              onClick={() => {
                setForm({
                  foodType: "",
                  quantity: "",
                  people: "",
                  date: "",
                  time: "",
                  address: "",
                  reason: "",
                });
                setMessage("");
              }}
            >
              Clear Form
            </button>
          </div>

          {message && <div className="rp-success">{message}</div>}
        </form>
      </div>
    </RecipientPageShell>
  );
}
