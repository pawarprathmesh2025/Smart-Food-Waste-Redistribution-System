import pool from "../config/db.js";
import { HttpError } from "./response.js";

const PROFILES = {
  donors: "food_donors",
  recipients: "recipient_organizations",
  volunteers: "volunteers",
};

export const getProfile = async (kind, userId) => {
  const table = PROFILES[kind];
  if (!table) throw new Error(`Unknown profile type: ${kind}`);
  const [rows] = await pool.query(
    `SELECT * FROM \`${table}\` WHERE user_id = ? LIMIT 1`,
    [userId]
  );
  if (!rows.length) throw new HttpError(404, `${kind.slice(0, -1)} profile not found.`);
  return rows[0];
};