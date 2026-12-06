import pool from "../config/db.js";
import { HttpError } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";

const SELECT = `
  SELECT v.volunteer_id, v.user_id, v.vehicle_type, v.is_available, v.created_at,
         u.full_name, u.email, u.phone
    FROM volunteers v JOIN users u ON u.user_id = v.user_id`;

const shape = (row) => ({ ...row, is_available: Boolean(row.is_available) });

export const getMyProfile = async (userId) => {
  const vol = await getProfile("volunteers", userId);
  const [rows] = await pool.query(`${SELECT} WHERE v.volunteer_id = ?`, [vol.volunteer_id]);
  return shape(rows[0]);
};

export const updateMyProfile = async (userId, { vehicle_type, is_available }) => {
  const vol = await getProfile("volunteers", userId);
  await pool.query("UPDATE volunteers SET vehicle_type = ?, is_available = ? WHERE volunteer_id = ?", [
    vehicle_type, is_available ? 1 : 0, vol.volunteer_id,
  ]);
  return getMyProfile(userId);
};

export const listVolunteers = async ({ available }, { limit, offset }) => {
  const where = available === "true" ? "WHERE v.is_available = 1" : "";
  const [rows] = await pool.query(
    `${SELECT} ${where} ORDER BY v.created_at DESC, v.volunteer_id DESC LIMIT ? OFFSET ?`, [limit, offset]);
  return rows.map(shape);
};

export const getVolunteer = async (volunteerId) => {
  const [rows] = await pool.query(`${SELECT} WHERE v.volunteer_id = ?`, [volunteerId]);
  if (!rows.length) throw new HttpError(404, "Volunteer not found.");
  return shape(rows[0]);
};
