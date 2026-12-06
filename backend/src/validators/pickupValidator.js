import { HttpError } from "../utils/response.js";

export const validatePickupRequest = (body = {}) => {
  const listing_id = Number(body.listing_id);
  if (!Number.isInteger(listing_id) || listing_id <= 0) throw new HttpError(400, "listing_id is required.");

  let quantity = null;
  if (body.quantity !== undefined && body.quantity !== null && body.quantity !== "") {
    quantity = Number(body.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) throw new HttpError(400, "Quantity must be greater than 0.");
  }
  const notes = String(body.notes || "").trim().slice(0, 255) || null;
  return { listing_id, quantity, notes };
};

export const validateDecision = (body = {}) => {
  const decision = String(body.decision || "").toUpperCase();
  if (!["ACCEPTED", "REJECTED"].includes(decision)) {
    throw new HttpError(400, "decision must be ACCEPTED or REJECTED.");
  }
  return decision;
};

export const validateDeliveryStatus = (body = {}) => {
  const status = String(body.status || "").toUpperCase();
  if (!["DELIVERED", "FAILED"].includes(status)) {
    throw new HttpError(400, "status must be DELIVERED or FAILED.");
  }
  const notes = String(body.notes || "").trim().slice(0, 255) || null;
  return { status, notes };
};