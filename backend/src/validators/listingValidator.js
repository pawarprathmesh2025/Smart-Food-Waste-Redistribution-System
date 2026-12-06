import { HttpError } from "../utils/response.js";

export const UNITS = ["KG", "LITRE", "PIECES", "PACKETS", "PLATES"];

const toDate = (value, label, required) => {
  if (value === undefined || value === null || value === "") {
    if (required) throw new HttpError(400, `${label} is required.`);
    return null;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, `${label} is not a valid date.`);
  return d;
};

export const validateListing = (body = {}) => {
  const food_name = String(body.food_name || "").trim();
  const category_id = Number(body.category_id);
  const description = String(body.description || "").trim().slice(0, 255) || null;
  const is_perishable = body.is_perishable === undefined ? true : Boolean(body.is_perishable);
  const quantity = Number(body.quantity);
  const unit = String(body.unit || "KG").toUpperCase();

  if (!food_name) throw new HttpError(400, "Food name is required.");
  if (!Number.isInteger(category_id) || category_id <= 0) {
    throw new HttpError(400, "Food category is required.");
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new HttpError(400, "Quantity must be greater than 0.");
  }
  if (!UNITS.includes(unit)) throw new HttpError(400, "Invalid unit.");

  const prepared_at = toDate(body.prepared_at, "Prepared at", false);
  const available_from = toDate(body.available_from, "Available from", true);
  const safe_until = toDate(body.safe_until, "Safe until", true);

  if (safe_until <= available_from) {
    throw new HttpError(400, "Safe until must be after available from.");
  }
  if (prepared_at && prepared_at > available_from) {
    throw new HttpError(400, "Prepared at cannot be after available from.");
  }

  return {
    food_name, category_id, description, is_perishable,
    quantity, unit, prepared_at, available_from, safe_until,
  };
};