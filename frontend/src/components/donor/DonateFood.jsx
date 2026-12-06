
import { useEffect, useState } from "react";
import DonorPageShell from "./DonorPageShell";
import { createListing, getFoodCategories } from "../../services/donorService";

export default function DonateFood() {
  const EMPTY_FORM = {
    foodName: "",
    categoryId: "",
    quantity: "",
    unit: "kg",
    preparedDate: "",
    expiryDate: "",
    pickupAddress: "",
    pickupTime: "",
    description: "",
  };

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getFoodCategories()
      .then(setCategories)
      .catch((err) => setError(err.message || "Could not load food categories."));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSuccess("");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Backend stores date + time. Food is available from the preferred pickup time
    // on the preparation date and is safe until the end of the expiry date.
    const availableFrom = `${form.preparedDate}T${form.pickupTime || "00:00"}`;
    const safeUntil = `${form.expiryDate}T23:59`;

    if (new Date(safeUntil) <= new Date(availableFrom)) {
      setError("Expiry date must be after the preparation date and pickup time.");
      return;
    }

    setSubmitting(true);

    try {
      await createListing({
        foodName: form.foodName.trim(),
        categoryId: form.categoryId,
        description: [form.description.trim(), form.pickupAddress ? `Pickup: ${form.pickupAddress.trim()}` : ""]
          .filter(Boolean)
          .join(" | "),
        quantity: form.quantity,
        unit: form.unit,
        preparedAt: `${form.preparedDate}T${form.pickupTime || "00:00"}`,
        availableFrom,
        safeUntil,
      });

      setSuccess("Your donation has been submitted successfully!");
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message || "Could not submit the donation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DonorPageShell active="/donor/donate">
      <div className="dp-page">
        <h1 className="dp-page-title">Donate Food</h1>
        <p className="dp-page-subtitle">
          Share surplus food with people and organizations that need it.
        </p>

        <div className="dp-card">
          <h2>Food Donation Details</h2>

          <form className="dp-form" onSubmit={handleSubmit}>
            <div className="dp-form-group">
              <label>Food Name *</label>
              <input
                name="foodName"
                value={form.foodName}
                onChange={handleChange}
                placeholder="e.g. Vegetable Rice"
                required
              />
            </div>

            <div className="dp-form-group">
              <label>Food Category *</label>
              <select
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="dp-form-group">
              <label>Quantity *</label>
              <input
                type="number"
                name="quantity"
                min="0.1"
                step="0.1"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div className="dp-form-group">
              <label>Unit</label>
              <select
                name="unit"
                value={form.unit}
                onChange={handleChange}
              >
                <option value="kg">Kilograms</option>
                <option value="packets">Packets</option>
                <option value="litres">Litres</option>
                <option value="portions">Portions (plates)</option>
                <option value="pieces">Pieces</option>
              </select>
            </div>

            <div className="dp-form-group">
              <label>Preparation Date *</label>
              <input
                type="date"
                name="preparedDate"
                value={form.preparedDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="dp-form-group">
              <label>Expiry Date *</label>
              <input
                type="date"
                name="expiryDate"
                value={form.expiryDate}
                onChange={handleChange}
                min={form.preparedDate || undefined}
                required
              />
            </div>

            <div className="dp-form-group dp-full-width">
              <label>Pickup Address *</label>
              <input
                name="pickupAddress"
                value={form.pickupAddress}
                onChange={handleChange}
                placeholder="Enter complete pickup address"
                required
              />
            </div>

            <div className="dp-form-group">
              <label>Preferred Pickup Time *</label>
              <input
                type="time"
                name="pickupTime"
                value={form.pickupTime}
                onChange={handleChange}
                required
              />
            </div>

            <div className="dp-form-group dp-full-width">
              <label>Additional Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="4"
                placeholder="Add food condition, storage details or other instructions..."
              />
            </div>

            <div className="dp-form-actions">
              <button type="submit" className="dp-button" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Donation"}
              </button>
              <button
                type="reset"
                className="dp-button-outline"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setSuccess("");
                  setError("");
                }}
              >
                Clear Form
              </button>
            </div>
          </form>

          {success && <div className="dp-success">{success}</div>}
          {error && (
            <div className="dp-success" role="alert" style={{ background: "#fdecea", color: "#b71c1c" }}>
              {error}
            </div>
          )}
        </div>
      </div>
    </DonorPageShell>
  );
}
