import pool from "../config/db.js";
import { HttpError, ROLES } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";

const SELECT = `
  SELECT t.transaction_id, t.delivery_id, t.pickup_id, t.listing_id, t.donor_id, t.recipient_id,
         t.quantity, t.unit, t.created_at, fl.food_name, fc.category_name,
         d.organization_name AS donor_name, r.organization_name AS recipient_name
    FROM transactions t
    JOIN food_listings fl ON fl.listing_id = t.listing_id
    JOIN food_categories fc ON fc.category_id = fl.category_id
    JOIN donors d ON d.donor_id = t.donor_id
    JOIN recipients r ON r.recipient_id = t.recipient_id`;

const scope = async (user) => {
  const role = Number(user.role_id);
  if (role === ROLES.DONOR) return ["WHERE t.donor_id = ?", [(await getProfile("donors", user.user_id)).donor_id]];
  if (role === ROLES.RECIPIENT) return ["WHERE t.recipient_id = ?", [(await getProfile("recipients", user.user_id)).recipient_id]];
  if (role === ROLES.VOLUNTEER) {
    const vol = await getProfile("volunteers", user.user_id);
    return ["WHERE t.delivery_id IN (SELECT delivery_id FROM deliveries WHERE volunteer_id = ?)", [vol.volunteer_id]];
  }
  return ["", []]; // admin
};

export const listTransactions = async (user) => {
  const [where, params] = await scope(user);
  const [rows] = await pool.query(`${SELECT} ${where} ORDER BY t.created_at DESC, t.transaction_id DESC`, params);
  return rows;
};

export const getTransaction = async (id, user) => {
  const [where, params] = await scope(user);
  const clause = where ? `${where} AND t.transaction_id = ?` : "WHERE t.transaction_id = ?";
  const [rows] = await pool.query(`${SELECT} ${clause}`, [...params, id]);
  if (!rows.length) throw new HttpError(404, "Transaction not found.");
  return rows[0];
};
