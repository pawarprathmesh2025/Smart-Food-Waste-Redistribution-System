
import { useEffect, useState } from "react";
import api from "../../services/api";

const initialForm = {
  food_name: "",
  category_id: "",
  description: "",
  is_perishable: true,
  quantity: "",
  unit: "KG",
  prepared_at: "",
  available_from: "",
  safe_until: ""
};

function FoodListings() {
  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [foodResponse, categoryResponse] = await Promise.all([
        api.get("/food"),
        api.get("/food/categories")
      ]);

      setListings(foodResponse.data.listings || []);
      setCategories(categoryResponse.data.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load food listings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      if (editingId) {
        await api.put(`/food/${editingId}`, form);
        setMessage("Food listing updated successfully!");
      } else {
        await api.post("/food", form);
        setMessage("Food donation added successfully!");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save food listing."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item) => {
    const toDateInput = (value) => {
      if (!value) return "";

      const date = new Date(value);
      const local = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
      );

      return local.toISOString().slice(0, 16);
    };

    setForm({
      food_name: item.food_name,
      category_id: String(item.category_id),
      description: item.description || "",
      is_perishable: Boolean(item.is_perishable),
      quantity: String(item.quantity),
      unit: item.unit?.toUpperCase() || "KG",
      prepared_at: toDateInput(item.prepared_at),
      available_from: toDateInput(item.available_from),
      safe_until: toDateInput(item.safe_until)
    });

    setEditingId(item.listing_id);
    setMessage("");
    setError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Cancel this food listing?")) return;

    try {
      setError("");
      setMessage("");

      await api.delete(`/food/${id}`);

      setMessage("Food listing cancelled successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to cancel listing."
      );
    }
  };

  const styles = {
    page: {
      padding: "24px",
      maxWidth: "1100px",
      margin: "0 auto"
    },
    card: {
      background: "#ffffff",
      padding: "24px",
      borderRadius: "12px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
      marginBottom: "24px"
    },
    input: {
      width: "100%",
      padding: "11px",
      border: "1px solid #d1d5db",
      borderRadius: "7px",
      boxSizing: "border-box",
      marginTop: "6px"
    },
    button: {
      padding: "11px 18px",
      background: "#15803d",
      color: "white",
      border: "none",
      borderRadius: "7px",
      cursor: "pointer"
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "16px"
    }
  };

  return (
    <div style={styles.page}>
      <h1>Food Management</h1>
      <p>Manage your food donations and available listings.</p>

      {message && (
        <p style={{ color: "green" }}>{message}</p>
      )}

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      <section style={styles.card}>
        <h2>{editingId ? "Edit Food Listing" : "Add Food Donation"}</h2>

        <form onSubmit={handleSubmit}>
          <div style={styles.grid}>
            <label>
              Food Name *
              <input
                style={styles.input}
                name="food_name"
                value={form.food_name}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Food Category *
              <select
                style={styles.input}
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option
                    key={category.category_id}
                    value={category.category_id}
                  >
                    {category.category_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Quantity *
              <input
                style={styles.input}
                type="number"
                name="quantity"
                min="0.01"
                step="0.01"
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Unit *
              <select
                style={styles.input}
                name="unit"
                value={form.unit}
                onChange={handleChange}
                required
              >
                <option value="KG">Kilograms</option>
                <option value="LITRE">Litres</option>
                <option value="PIECES">Pieces</option>
                <option value="PACKETS">Packets</option>
                <option value="PLATES">Plates</option>
              </select>
            </label>

            <label>
              Prepared At
              <input
                style={styles.input}
                type="datetime-local"
                name="prepared_at"
                value={form.prepared_at}
                onChange={handleChange}
              />
            </label>

            <label>
              Available From *
              <input
                style={styles.input}
                type="datetime-local"
                name="available_from"
                value={form.available_from}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Safe Until *
              <input
                style={styles.input}
                type="datetime-local"
                name="safe_until"
                value={form.safe_until}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <label style={{ display: "block", marginTop: "16px" }}>
            Description
            <textarea
              style={styles.input}
              name="description"
              value={form.description}
              onChange={handleChange}
              rows="3"
              maxLength="255"
            />
          </label>

          <label style={{ display: "block", marginTop: "16px" }}>
            <input
              type="checkbox"
              name="is_perishable"
              checked={form.is_perishable}
              onChange={handleChange}
            />
            {" "}This food is perishable
          </label>

          <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
            <button
              type="submit"
              style={styles.button}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Food"
                  : "Add Food"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={{ ...styles.button, background: "#64748b" }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section style={styles.card}>
        <h2>Your Food Listings</h2>

        {loading ? (
          <p>Loading food listings...</p>
        ) : listings.length === 0 ? (
          <p>No food listings available. Add your first donation!</p>
        ) : (
          <div style={styles.grid}>
            {listings.map((item) => (
              <article
                key={item.listing_id}
                style={{
                  border: "1px solid #e5e7eb",
                  padding: "16px",
                  borderRadius: "10px"
                }}
              >
                <h3>{item.food_name}</h3>
                <p>Category: {item.category_name}</p>
                <p>Quantity: {item.quantity} {item.unit}</p>
                <p>Donor: {item.organization_name}</p>
                <p>Status: <strong>{item.status}</strong></p>
                <p>
                  Safe until:{" "}
                  {item.safe_until
                    ? new Date(item.safe_until).toLocaleString()
                    : "Not specified"}
                </p>
                <p>{item.description}</p>

                {item.status === "AVAILABLE" && (
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      style={styles.button}
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>

                    <button
                      style={{
                        ...styles.button,
                        background: "#dc2626"
                      }}
                      onClick={() => handleDelete(item.listing_id)}
                    >
                      Cancel Listing
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default FoodListings;
