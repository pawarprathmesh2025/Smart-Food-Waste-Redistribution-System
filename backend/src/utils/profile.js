
import pool from "../config/db.js";
import { HttpError } from "./response.js";

const PROFILE_TABLES = {
  donors: "donor_id",
  recipients: "recipient_id",
  volunteers: "volunteer_id"
};

export const getProfile = async (table, userId, db = pool) => {
  const primaryKey = PROFILE_TABLES[table];

  if (!primaryKey) {
    throw new HttpError(400, "Invalid profile type.");
  }

  const id = Number(userId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "Invalid user ID.");
  }

  const [rows] = await db.query(
    `SELECT * FROM ${table} WHERE user_id = ? LIMIT 1`,
    [id]
  );

  if (!rows.length) {
    throw new HttpError(404, `${table} profile not found.`);
  }

  return rows[0];
};
