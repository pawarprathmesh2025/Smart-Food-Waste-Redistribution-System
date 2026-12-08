import { HttpError, UNITS } from "../utils/response.js";

export const validateRequirement = (body = {}) => {
  const category_id = Number(body.category_id);
  const required_quantity = Number(body.required_quantity);
  const unit = String(body.unit || "KG").toUpperCase();
  const notes = String(body.notes || "").trim().slice(0, 255) || null;

  if (!Number.isInteger(category_id) || category_id <= 0) throw new HttpError(400, "Food category is required.");
  if (!Number.isFinite(required_quantity) || required_quantity <= 0) {
    throw new HttpError(400, "Required quantity must be greater than 0.");
  }
  if (!UNITS.includes(unit)) throw new HttpError(400, "Invalid unit.");

  let needed_by = null;
  if (body.needed_by) {
    needed_by = new Date(body.needed_by);
    if (Number.isNaN(needed_by.getTime())) throw new HttpError(400, "Needed by is not a valid date.");
  }
  return { category_id, required_quantity, unit, needed_by, notes };
};