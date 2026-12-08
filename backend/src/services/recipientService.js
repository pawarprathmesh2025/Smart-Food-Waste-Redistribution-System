import pool from "../config/db.js";
import { HttpError } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";

const SELECT = `
  SELECT r.recipient_id, r.user_id, r.organization_name, r.address, r.capacity_kg,
         r.people_served, r.created_at, u.full_name, u.email, u.phone
    FROM recipients r JOIN users u ON u.user_id = r.user_id`;

export const getMyProfile = async (userId) => {
  const rec = await getProfile("recipients", userId);
  const [rows] = await pool.query(`${SELECT} WHERE r.recipient_id = ?`, [rec.recipient_id]);
  return rows[0];
};

export const updateMyProfile = async (userId, data) => {
  const rec = await getProfile("recipients", userId);
  await pool.query(
    "UPDATE recipients SET organization_name = ?, address = ?, capacity_kg = ?, people_served = ? WHERE recipient_id = ?",
    [data.organization_name, data.address, data.capacity_kg, data.people_served, rec.recipient_id]
  );
  return getMyProfile(userId);
};

export const listRecipients = async ({ limit, offset }) => {
  const [rows] = await pool.query(`${SELECT} ORDER BY r.created_at DESC, r.recipient_id DESC LIMIT ? OFFSET ?`, [limit, offset]);
  return rows;
};

export const getRecipient = async (recipientId) => {
  const [rows] = await pool.query(`${SELECT} WHERE r.recipient_id = ?`, [recipientId]);
  if (!rows.length) throw new HttpError(404, "Recipient not found.");
  return rows[0];
};
