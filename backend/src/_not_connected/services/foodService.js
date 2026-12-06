import pool from "../config/db.js";
import { HttpError, ROLES } from "../utils/response.js";

const SELECT = `
  SELECT fl.listing_id, fl.donor_id, fl.category_id, fc.category_name,
         d.organization_name, fl.food_name, fl.description, fl.is_perishable,
         fl.quantity, fl.unit, fl.prepared_at, fl.available_from, fl.safe_until,
         fl.status, fl.created_at, fl.updated_at
    FROM food_listings fl
    JOIN food_categories fc ON fc.category_id = fl.category_id
    JOIN donors d ON d.donor_id = fl.donor_id`;

const getDonorId = async (userId) => {
  const [rows] = await pool.query("SELECT donor_id FROM donors WHERE user_id = ?", [userId]);
  if (!rows.length) throw new HttpError(403, "Only registered donors can manage food listings.");
  return rows[0].donor_id;
};

const assertCategory = async (categoryId) => {
  const [rows] = await pool.query("SELECT 1 FROM food_categories WHERE category_id = ?", [categoryId]);
  if (!rows.length) throw new HttpError(400, "Selected food category does not exist.");
};

export const listCategories = async () => {
  const [rows] = await pool.query(
    "SELECT category_id, category_name FROM food_categories ORDER BY category_name"
  );
  return rows;
};

export const listFood = async (user) => {
  // Expire listings whose safe-until time has passed.
  await pool.query(
    "UPDATE food_listings SET status = 'EXPIRED' WHERE status = 'AVAILABLE' AND safe_until < UTC_TIMESTAMP()"
  );

  if (Number(user.role_id) === ROLES.DONOR) {
    const donorId = await getDonorId(user.user_id);
    const [rows] = await pool.query(`${SELECT} WHERE fl.donor_id = ? ORDER BY fl.created_at DESC`, [donorId]);
    return rows;
  }
  if (Number(user.role_id) === ROLES.ADMIN) {
    const [rows] = await pool.query(`${SELECT} ORDER BY fl.created_at DESC`);
    return rows;
  }
  const [rows] = await pool.query(`${SELECT} WHERE fl.status = 'AVAILABLE' ORDER BY fl.safe_until ASC`);
  return rows;
};

const getOwned = async (listingId, user) => {
  const donorId = await getDonorId(user.user_id);
  const [rows] = await pool.query(`${SELECT} WHERE fl.listing_id = ?`, [listingId]);
  if (!rows.length) throw new HttpError(404, "Food listing not found.");
  if (rows[0].donor_id !== donorId) throw new HttpError(403, "You can only modify your own listings.");
  return rows[0];
};

export const createFood = async (data, user) => {
  const donorId = await getDonorId(user.user_id);
  await assertCategory(data.category_id);

  const [result] = await pool.query(
    `INSERT INTO food_listings
       (donor_id, category_id, food_name, description, is_perishable, quantity, unit,
        prepared_at, available_from, safe_until)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [donorId, data.category_id, data.food_name, data.description, data.is_perishable ? 1 : 0,
     data.quantity, data.unit, data.prepared_at, data.available_from, data.safe_until]
  );

  const [rows] = await pool.query(`${SELECT} WHERE fl.listing_id = ?`, [result.insertId]);
  return rows[0];
};

export const updateFood = async (listingId, data, user) => {
  const existing = await getOwned(listingId, user);
  if (existing.status !== "AVAILABLE") {
    throw new HttpError(409, `Only AVAILABLE listings can be edited (current status: ${existing.status}).`);
  }
  await assertCategory(data.category_id);

  await pool.query(
    `UPDATE food_listings
        SET category_id = ?, food_name = ?, description = ?, is_perishable = ?, quantity = ?,
            unit = ?, prepared_at = ?, available_from = ?, safe_until = ?
      WHERE listing_id = ?`,
    [data.category_id, data.food_name, data.description, data.is_perishable ? 1 : 0, data.quantity,
     data.unit, data.prepared_at, data.available_from, data.safe_until, listingId]
  );

  const [rows] = await pool.query(`${SELECT} WHERE fl.listing_id = ?`, [listingId]);
  return rows[0];
};

// "Delete" in the UI cancels the listing (soft delete) so history is kept.
export const cancelFood = async (listingId, user) => {
  const existing = await getOwned(listingId, user);
  if (existing.status !== "AVAILABLE") {
    throw new HttpError(409, `Only AVAILABLE listings can be cancelled (current status: ${existing.status}).`);
  }
  await pool.query("UPDATE food_listings SET status = 'CANCELLED' WHERE listing_id = ?", [listingId]);
};
