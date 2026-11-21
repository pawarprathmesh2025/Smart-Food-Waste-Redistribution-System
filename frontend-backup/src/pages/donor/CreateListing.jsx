import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createListing, getFoodCatalog } from "../../services/donorService";
import Field from "../../components/common/Field";
import { inputProps, toLocalInput } from "../../utils/helpers";

const UNITS = ["portions", "kg", "pieces", "litres", "packets"];
const OTHER = "__other__";

const makeEmptyForm = () => ({
  category: "",
  foodItem: "",
  otherName: "",
  quantity: "",
  unit: UNITS[0],
  preparedAt: "",
  availableFrom: toLocalInput(),
  safeUntil: "",
});

function validate(form) {
  const errors = {};
  const isOther = form.foodItem === OTHER;
  const foodName = isOther ? form.otherName.trim() : form.foodItem;

  if (!foodName) {
    errors[isOther ? "otherName" : "foodItem"] = isOther ? "Enter the food name." : "Choose a food item.";
  }
  if (!form.quantity || !(Number(form.quantity) > 0)) errors.quantity = "Enter a quantity greater than 0.";
  if (!form.unit) errors.unit = "Choose a unit.";

  const from = Date.parse(form.availableFrom);
  const until = Date.parse(form.safeUntil);
  if (!form.availableFrom) errors.availableFrom = "Choose when the food becomes available.";
  if (!form.safeUntil) errors.safeUntil = "Choose the time until which the food is safe to eat.";
  else if (!Number.isNaN(from) && until <= from) {
    errors.safeUntil = "Safe-until time must be later than the available-from time.";
  }
  if (form.preparedAt && !Number.isNaN(until) && Date.parse(form.preparedAt) >= until) {
    errors.preparedAt = "Preparation time must be earlier than the safe-until time.";
  }
  return { errors, foodName };
}

export default function CreateListing() {
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(makeEmptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdName, setCreatedName] = useState("");

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setCatalog(await getFoodCatalog());
    } catch (err) {
      setLoadError(err.message || "Could not load the food list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const activeCategory = catalog.find((c) => c.name === form.category) || catalog[0];
  const setField = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  function reset() {
    setForm(makeEmptyForm());
    setErrors({});
    setSubmitError("");
    setCreatedName("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const { errors: found, foodName } = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      await createListing({
        category: activeCategory.name,
        foodName,
        quantity: form.quantity,
        unit: form.unit,
        preparedAt: form.preparedAt,
        availableFrom: form.availableFrom,
        safeUntil: form.safeUntil,
      });
      setCreatedName(foodName);
    } catch (err) {
      setSubmitError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="state" role="status">Loading...</p>;

  if (loadError) {
    return (
      <div className="state state--error" role="alert">
        <p>{loadError}</p>
        <button type="button" className="btn btn--ghost" onClick={loadCatalog}>Try again</button>
      </div>
    );
  }

  if (createdName) {
    return (
      <section className="panel success" role="status">
        <h1 className="dash-title">Listing published</h1>
        <p className="muted">{createdName} is now listed with the status Available.</p>
        <div className="form-actions">
          <Link to="/donor/listings" className="btn btn--primary">View my listings</Link>
          <button type="button" className="btn btn--ghost" onClick={reset}>Create another listing</button>
        </div>
      </section>
    );
  }

  return (
    <>
      <header>
        <p className="crumbs"><Link to="/donor">Overview</Link> / Create listing</p>
        <h1 className="dash-title">Create a food listing</h1>
        <p className="muted">Each listing is one food item. Create a separate listing for each item.</p>
      </header>

      <form className="form-layout" onSubmit={handleSubmit} noValidate>
        <div className="form-main">
          <section className="panel">
            <h2 style={{ marginBottom: 16 }}>Food</h2>
            <div className="form-grid">
              <Field id="category" label="Category">
                <select {...inputProps("category")} value={activeCategory.name}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, foodItem: "", otherName: "" }))}>
                  {catalog.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </Field>

              <Field id="foodItem" label="Food item" error={errors.foodItem}>
                <select {...inputProps("foodItem", errors.foodItem)} value={form.foodItem} onChange={setField("foodItem")}>
                  <option value="">Choose a food item</option>
                  {activeCategory.items.map((name) => <option key={name} value={name}>{name}</option>)}
                  <option value={OTHER}>Other (add a new item)</option>
                </select>
              </Field>

              {form.foodItem === OTHER && (
                <Field id="otherName" label="New food name" error={errors.otherName}>
                  <input type="text" {...inputProps("otherName", errors.otherName)}
                    value={form.otherName} onChange={setField("otherName")} />
                </Field>
              )}

              <Field id="quantity" label="Quantity" error={errors.quantity}>
                <input type="number" min="0" step="any" inputMode="decimal"
                  {...inputProps("quantity", errors.quantity)}
                  value={form.quantity} onChange={setField("quantity")} />
              </Field>

              <Field id="unit" label="Unit" error={errors.unit}>
                <select {...inputProps("unit", errors.unit)} value={form.unit} onChange={setField("unit")}>
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </Field>
            </div>
          </section>

          <section className="panel">
            <h2 style={{ marginBottom: 16 }}>Timing</h2>
            <div className="form-grid form-grid--3">
              <Field id="preparedAt" label="Prepared at (optional)" error={errors.preparedAt}>
                <input type="datetime-local" {...inputProps("preparedAt", errors.preparedAt)}
                  value={form.preparedAt} onChange={setField("preparedAt")} />
              </Field>
              <Field id="availableFrom" label="Available from" error={errors.availableFrom}>
                <input type="datetime-local" {...inputProps("availableFrom", errors.availableFrom)}
                  value={form.availableFrom} onChange={setField("availableFrom")} />
              </Field>
              <Field id="safeUntil" label="Safe until" error={errors.safeUntil}>
                <input type="datetime-local" {...inputProps("safeUntil", errors.safeUntil)}
                  value={form.safeUntil} onChange={setField("safeUntil")} />
              </Field>
            </div>
          </section>

          {submitError && <p className="alert" role="alert">{submitError}</p>}

          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? "Publishing..." : "Publish listing"}
            </button>
            <Link to="/donor" className="btn btn--ghost">Cancel</Link>
          </div>
        </div>

        <aside className="form-aside">
          <section className="panel panel--soft">
            <h2>Before you publish</h2>
            <ul className="tips">
              <li>Safe until is the last time the food can be eaten safely. Be strict with it.</li>
              <li>Safe until must be later than available from.</li>
              <li>The listing starts with the status Available.</li>
            </ul>
          </section>
        </aside>
      </form>
    </>
  );
}