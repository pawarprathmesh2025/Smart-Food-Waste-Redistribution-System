import bcrypt from "bcrypt";
import pool from "../config/db.js";
import { generateToken } from "../utils/generateToken.js";
import { HttpError, ROLES, ROLE_NAMES } from "../utils/response.js";

const publicUser = (row) => ({
  user_id: row.user_id,
  full_name: row.full_name,
  email: row.email,
  phone: row.phone ?? null,
  role_id: row.role_id,
  role_name: ROLE_NAMES[row.role_id],
  organization_name: row.organization_name ?? null,
});

export const registerUser = async (data) => {
  const [existing] = await pool.query("SELECT user_id FROM users WHERE email = ?", [data.email]);
  if (existing.length) throw new HttpError(409, "An account with this email already exists.");

  const password_hash = await bcrypt.hash(data.password, 10);
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      "INSERT INTO users (role_id, full_name, email, password_hash, phone) VALUES (?, ?, ?, ?, ?)",
      [data.role_id, data.full_name, data.email, password_hash, data.phone]
    );

    if (data.role_id === ROLES.DONOR) {
      await conn.query(
        "INSERT INTO donors (user_id, organization_name, address) VALUES (?, ?, ?)",
        [result.insertId, data.organization_name, data.address]
      );
    } else if (data.role_id === ROLES.RECIPIENT) {
      await conn.query(
        "INSERT INTO recipients (user_id, organization_name, address) VALUES (?, ?, ?)",
        [result.insertId, data.organization_name, data.address]
      );
    } else if (data.role_id === ROLES.VOLUNTEER) {
      await conn.query("INSERT INTO volunteers (user_id) VALUES (?)", [result.insertId]);
    }

    await conn.commit();

    return publicUser({
      user_id: result.insertId,
      full_name: data.full_name,
      email: data.email,
      phone: data.phone,
      role_id: data.role_id,
      organization_name: data.organization_name,
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === "ER_DUP_ENTRY") {
      throw new HttpError(409, "An account with this email already exists.");
    }
    throw err;
  } finally {
    conn.release();
  }
};

export const loginUser = async ({ email, password }) => {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.role_id, u.full_name, u.email, u.phone, u.password_hash,
            u.is_active, COALESCE(d.organization_name, r.organization_name) AS organization_name
       FROM users u
       LEFT JOIN donors d ON d.user_id = u.user_id
       LEFT JOIN recipients r ON r.user_id = u.user_id
      WHERE u.email = ?`,
    [email]
  );

  const row = rows[0];
  const valid = row && (await bcrypt.compare(password, row.password_hash));
  if (!valid) throw new HttpError(401, "Invalid email or password.");
  if (!row.is_active) throw new HttpError(403, "This account has been deactivated.");

  const user = publicUser(row);
  return { token: generateToken(user), user };
};

export const getUserById = async (userId) => {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.role_id, u.full_name, u.email, u.phone,
            COALESCE(d.organization_name, r.organization_name) AS organization_name
       FROM users u
       LEFT JOIN donors d ON d.user_id = u.user_id
       LEFT JOIN recipients r ON r.user_id = u.user_id
      WHERE u.user_id = ? AND u.is_active = 1`,
    [userId]
  );
  if (!rows.length) throw new HttpError(404, "User not found.");
  return publicUser(rows[0]);
};
