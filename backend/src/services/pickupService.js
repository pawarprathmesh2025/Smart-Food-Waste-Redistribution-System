import pool from "../config/db.js";
import { HttpError, ROLES } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";

const SELECT = `
  SELECT p.pickup_id, p.listing_id, p.recipient_id, p.volunteer_id, p.quantity, p.status, p.notes,
         p.created_at, p.updated_at,
         fl.food_name, fl.unit, fl.safe_until, fl.donor_id, d.organization_name AS donor_name,
         r.organization_name AS recipient_name, fc.category_name
    FROM pickups p
    JOIN food_listings fl ON fl.listing_id = p.listing_id
    JOIN donors d ON d.donor_id = fl.donor_id
    JOIN recipients r ON r.recipient_id = p.recipient_id
    JOIN food_categories fc ON fc.category_id = fl.category_id`;

export const listPickups = async (user) => {
  const role = Number(user.role_id);
  let where = "";
  let params = [];

  if (role === ROLES.RECIPIENT) {
    const rec = await getProfile("recipients", user.user_id);
    where = "WHERE p.recipient_id = ?"; params = [rec.recipient_id];
  } else if (role === ROLES.DONOR) {
    const donor = await getProfile("donors", user.user_id);
    where = "WHERE fl.donor_id = ?"; params = [donor.donor_id];
  } else if (role === ROLES.VOLUNTEER) {
    const vol = await getProfile("volunteers", user.user_id);
    // Approved pickups waiting for a volunteer, plus the volunteer's own jobs.
    where = "WHERE (p.status = 'ACCEPTED' AND p.volunteer_id IS NULL) OR p.volunteer_id = ?";
    params = [vol.volunteer_id];
  }

  const [rows] = await pool.query(`${SELECT} ${where} ORDER BY p.created_at DESC, p.pickup_id DESC`, params);
  return rows;
};

export const getPickup = async (pickupId, user, db = pool) => {
  const [rows] = await db.query(`${SELECT} WHERE p.pickup_id = ?`, [pickupId]);
  if (!rows.length) throw new HttpError(404, "Pickup not found.");
  const pickup = rows[0];

  if (user) {
    const role = Number(user.role_id);
    let allowed = role === ROLES.ADMIN;
    if (role === ROLES.RECIPIENT) allowed = (await getProfile("recipients", user.user_id)).recipient_id === pickup.recipient_id;
    if (role === ROLES.DONOR) allowed = (await getProfile("donors", user.user_id)).donor_id === pickup.donor_id;
    if (role === ROLES.VOLUNTEER) {
      const vol = await getProfile("volunteers", user.user_id);
      allowed = pickup.volunteer_id === vol.volunteer_id || (pickup.status === "ACCEPTED" && !pickup.volunteer_id);
    }
    if (!allowed) throw new HttpError(403, "You do not have access to this pickup.");
  }
  return pickup;
};

export const createPickup = async ({ listing_id, quantity, notes }, user) => {
  const rec = await getProfile("recipients", user.user_id);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query("SELECT * FROM food_listings WHERE listing_id = ? FOR UPDATE", [listing_id]);
    const listing = rows[0];
    if (!listing) throw new HttpError(404, "Food listing not found.");
    if (listing.status !== "AVAILABLE") throw new HttpError(409, `This listing is no longer available (${listing.status}).`);
    if (new Date(listing.safe_until).getTime() <= Date.now()) throw new HttpError(409, "This food is past its safe-until time.");

    const qty = quantity ?? Number(listing.quantity);
    if (qty > Number(listing.quantity)) throw new HttpError(400, `Requested quantity exceeds available ${listing.quantity} ${listing.unit}.`);

    const [result] = await conn.query(
      "INSERT INTO pickups (listing_id, recipient_id, quantity, notes) VALUES (?, ?, ?, ?)",
      [listing_id, rec.recipient_id, qty, notes]
    );
    await conn.query("UPDATE food_listings SET status = 'RESERVED' WHERE listing_id = ?", [listing_id]);

    await conn.commit();
    return getPickup(result.insertId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// Donor accepts or rejects a PENDING pickup request for their own listing.
export const decidePickup = async (pickupId, decision, user) => {
  const donor = await getProfile("donors", user.user_id);
  const pickup = await getPickup(pickupId);
  if (pickup.donor_id !== donor.donor_id) throw new HttpError(403, "You can only respond to requests for your own listings.");
  if (pickup.status !== "PENDING") throw new HttpError(409, `Only PENDING requests can be answered (current: ${pickup.status}).`);

  await pool.query("UPDATE pickups SET status = ? WHERE pickup_id = ?", [decision, pickupId]);
  if (decision === "REJECTED") {
    await pool.query("UPDATE food_listings SET status = 'AVAILABLE' WHERE listing_id = ?", [pickup.listing_id]);
  }
  return getPickup(pickupId);
};

// Recipient (or admin) cancels a pickup that has not been delivered yet.
export const cancelPickup = async (pickupId, user) => {
  const pickup = await getPickup(pickupId, user);
  if (Number(user.role_id) === ROLES.DONOR || Number(user.role_id) === ROLES.VOLUNTEER) {
    throw new HttpError(403, "Only the recipient can cancel a pickup.");
  }
  if (!["PENDING", "ACCEPTED"].includes(pickup.status)) {
    throw new HttpError(409, `A ${pickup.status} pickup cannot be cancelled.`);
  }
  const [active] = await pool.query(
    "SELECT 1 FROM deliveries WHERE pickup_id = ? AND status = 'IN_TRANSIT'", [pickupId]);
  if (active.length) throw new HttpError(409, "Delivery is already in transit and cannot be cancelled.");

  await pool.query("UPDATE pickups SET status = 'CANCELLED', volunteer_id = NULL WHERE pickup_id = ?", [pickupId]);
  await pool.query("UPDATE food_listings SET status = 'AVAILABLE' WHERE listing_id = ?", [pickup.listing_id]);
  return getPickup(pickupId);
};
