import pool from "../config/db.js";
import { HttpError, ROLES } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";

const SELECT = `
  SELECT rq.requirement_id, rq.recipient_id, r.organization_name, rq.category_id, fc.category_name,
         rq.required_quantity, rq.unit, rq.needed_by, rq.notes, rq.status, rq.created_at
    FROM requirements rq
    JOIN recipients r ON r.recipient_id = rq.recipient_id
    JOIN food_categories fc ON fc.category_id = rq.category_id`;

export const listRequirements = async (user, { status, category_id }) => {
  const where = [];
  const params = [];
  if (Number(user.role_id) === ROLES.RECIPIENT) {
    const rec = await getProfile("recipients", user.user_id);
    where.push("rq.recipient_id = ?"); params.push(rec.recipient_id);
  } else if (!status) {
    where.push("rq.status = 'OPEN'"); // others browse open needs by default
  }
  if (status) { where.push("rq.status = ?"); params.push(String(status).toUpperCase()); }
  if (category_id) { where.push("rq.category_id = ?"); params.push(Number(category_id)); }

  const [rows] = await pool.query(
    `${SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY rq.created_at DESC, rq.requirement_id DESC`,
    params
  );
  return rows;
};

export const getRequirement = async (id) => {
  const [rows] = await pool.query(`${SELECT} WHERE rq.requirement_id = ?`, [id]);
  if (!rows.length) throw new HttpError(404, "Requirement not found.");
  return rows[0];
};

const getOwned = async (id, user) => {
  const rec = await getProfile("recipients", user.user_id);
  const req = await getRequirement(id);
  if (req.recipient_id !== rec.recipient_id) throw new HttpError(403, "You can only modify your own requirements.");
  return req;
};

const assertCategory = async (categoryId) => {
  const [rows] = await pool.query("SELECT 1 FROM food_categories WHERE category_id = ?", [categoryId]);
  if (!rows.length) throw new HttpError(400, "Selected food category does not exist.");
};

export const createRequirement = async (data, user) => {
  const rec = await getProfile("recipients", user.user_id);
  await assertCategory(data.category_id);
  const [result] = await pool.query(
    `INSERT INTO requirements (recipient_id, category_id, required_quantity, unit, needed_by, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [rec.recipient_id, data.category_id, data.required_quantity, data.unit, data.needed_by, data.notes]
  );
  return getRequirement(result.insertId);
};

export const updateRequirement = async (id, data, user) => {
  const req = await getOwned(id, user);
  if (req.status !== "OPEN") throw new HttpError(409, `Only OPEN requirements can be edited (current: ${req.status}).`);
  await assertCategory(data.category_id);
  await pool.query(
    `UPDATE requirements SET category_id = ?, required_quantity = ?, unit = ?, needed_by = ?, notes = ?
      WHERE requirement_id = ?`,
    [data.category_id, data.required_quantity, data.unit, data.needed_by, data.notes, id]
  );
  return getRequirement(id);
};

export const cancelRequirement = async (id, user) => {
  const req = await getOwned(id, user);
  if (req.status !== "OPEN") throw new HttpError(409, `Only OPEN requirements can be cancelled (current: ${req.status}).`);
  await pool.query("UPDATE requirements SET status = 'CANCELLED' WHERE requirement_id = ?", [id]);
};
