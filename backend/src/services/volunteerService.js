import pool from "../config/db.js";
import { HttpError } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";

const VEHICLES = ["BIKE", "CAR", "VAN", "OTHER"];

const SELECT = `
  SELECT v.volunteer_id, v.user_id, v.vehicle_type, v.availability_status,
         v.verification_status, v.joined_at,
         CONCAT(u.first_name, ' ', COALESCE(u.last_name, '')) AS full_name,
         u.email, u.phone
    FROM volunteers v JOIN users u ON u.user_id = v.user_id`;

const shape = (row) => ({ ...row, is_available: row.availability_status === "AVAILABLE" });

export const getMyProfile = async (userId) => {
  const vol = await getProfile("volunteers", userId);
  const [rows] = await pool.query(`${SELECT} WHERE v.volunteer_id = ?`, [vol.volunteer_id]);
  return shape(rows[0]);
};

export const updateMyProfile = async (userId, { vehicle_type, is_available }) => {
  const vol = await getProfile("volunteers", userId);
  const vehicle = vehicle_type ? String(vehicle_type).toUpperCase() : null;
  if (vehicle && !VEHICLES.includes(vehicle)) {
    throw new HttpError(400, `vehicle_type must be one of ${VEHICLES.join(", ")}.`);
  }
  const status = is_available === undefined ? null : is_available ? "AVAILABLE" : "OFFLINE";
  await pool.query(
    `UPDATE volunteers
        SET vehicle_type = COALESCE(?, vehicle_type),
            availability_status = COALESCE(?, availability_status)
      WHERE volunteer_id = ?`,
    [vehicle, status, vol.volunteer_id]
  );
  return getMyProfile(userId);
};

export const listVolunteers = async ({ available }, { limit, offset }) => {
  const where = available === "true" ? "WHERE v.availability_status = 'AVAILABLE'" : "";
  const [rows] = await pool.query(
    `${SELECT} ${where} ORDER BY v.joined_at DESC, v.volunteer_id DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  return rows.map(shape);
};

export const getVolunteer = async (volunteerId) => {
  const [rows] = await pool.query(`${SELECT} WHERE v.volunteer_id = ?`, [volunteerId]);
  if (!rows.length) throw new HttpError(404, "Volunteer not found.");
  return shape(rows[0]);
};