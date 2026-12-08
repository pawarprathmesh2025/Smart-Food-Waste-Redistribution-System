import bcrypt from "bcrypt";
import pool from "../config/db.js";
import { generateToken } from "../utils/generateToken.js";
import { HttpError, ROLES } from "../utils/response.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Roles that may self-register (Admin accounts are created directly in the database)
const SELF_REGISTER_ROLES = [ROLES.DONOR, ROLES.RECIPIENT, ROLES.VOLUNTEER];

export const validateRegistration = (body = {}) => {
  const first_name = String(body.first_name || "").trim();
  const last_name = String(body.last_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").trim();
  const password = String(body.password || "");
  const role_id = Number(body.role_id);

  if (!first_name) throw new HttpError(400, "First name is required.");
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "A valid email is required.");
  if (password.length < 8) throw new HttpError(400, "Password must be at least 8 characters.");
  if (!SELF_REGISTER_ROLES.includes(role_id)) {
    throw new HttpError(400, "You can register as a donor, recipient or volunteer.");
  }

  return {
    first_name,
    last_name: last_name || null,
    email,
    phone: phone || null,
    password,
    role_id,
    organization_name: String(body.organization_name || "").trim() || `${first_name} ${last_name}`.trim(),
    donor_type: String(body.donor_type || "HOTEL").trim().toUpperCase(),
    address: String(body.address || "").trim() || "Not provided",
    area: String(body.area || "").trim() || null,
    city: String(body.city || "").trim() || "Pune",
    state: String(body.state || "").trim() || "Maharashtra",
    pincode: String(body.pincode || "").trim() || null,
    organization_type: String(body.organization_type || "OTHER").trim().toUpperCase(),
    vehicle_type: String(body.vehicle_type || "BIKE").trim().toUpperCase()
  };
};

export const registerUser = async (input) => {
  const data = validateRegistration(input);

  const [existing] = await pool.query("SELECT user_id FROM users WHERE email = ? LIMIT 1", [data.email]);
  if (existing.length) throw new HttpError(409, "An account with this email already exists.");

  const password_hash = await bcrypt.hash(data.password, 10);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [userResult] = await conn.query(
      `INSERT INTO users (role_id, first_name, last_name, email, password_hash, phone, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [data.role_id, data.first_name, data.last_name, data.email, password_hash, data.phone]
    );

    const autoVerify = String(process.env.AUTO_VERIFY_DONORS ?? "true").toLowerCase() !== "false";
    const verification = autoVerify ? "VERIFIED" : "PENDING";

    const [locResult] = await conn.query(
      `INSERT INTO locations (address, area, city, state, pincode) VALUES (?, ?, ?, ?, ?)`,
      [data.address, data.area, data.city, data.state, data.pincode]
    );

    if (data.role_id === ROLES.DONOR) {
      await conn.query(
        `INSERT INTO food_donors (user_id, location_id, organization_name, donor_type, registration_date, verification_status)
         VALUES (?, ?, ?, ?, CURDATE(), ?)`,
        [userResult.insertId, locResult.insertId, data.organization_name, data.donor_type, verification]
      );
    } else if (data.role_id === ROLES.RECIPIENT) {
      await conn.query(
        `INSERT INTO recipient_organizations (user_id, location_id, organization_name, organization_type, verification_status, registration_date)
         VALUES (?, ?, ?, ?, ?, CURDATE())`,
        [userResult.insertId, locResult.insertId, data.organization_name, data.organization_type, verification]
      );
    } else if (data.role_id === ROLES.VOLUNTEER) {
      await conn.query(
        `INSERT INTO volunteers (user_id, location_id, vehicle_type, verification_status)
         VALUES (?, ?, ?, ?)`,
        [userResult.insertId, locResult.insertId, data.vehicle_type, verification]
      );
    }

    await conn.commit();

    return {
      user_id: userResult.insertId,
      role_id: data.role_id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      status: "ACTIVE"
    };
  } catch (err) {
    await conn.rollback();
    if (err.code === "ER_DUP_ENTRY") throw new HttpError(409, "An account with this email already exists.");
    throw err;
  } finally {
    conn.release();
  }
};

export const getCurrentUser = async (userId) => {
  const [rows] = await pool.query(
    `SELECT user_id, role_id, first_name, last_name, email, phone, status
       FROM users WHERE user_id = ? LIMIT 1`,
    [userId]
  );
  if (!rows.length) throw new HttpError(404, "User not found.");
  return rows[0];
};

export { generateToken };