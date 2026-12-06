import pool from "../config/db.js";

// Convert datetime-local values into MySQL datetime format
const pad = (n) => String(n).padStart(2, "0");

const formatDate = (value) => {
  if (!value) return null;

  // Date objects (from the validator) -> MySQL DATETIME in UTC
  if (value instanceof Date) {
    return (
      `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())} ` +
      `${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())}:${pad(value.getUTCSeconds())}`
    );
  }

  const text = String(value);
  return text.replace("T", " ").slice(0, 19) + (text.length === 16 ? ":00" : "");
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.status = statusCode;
  error.statusCode = statusCode;
  return error;
};

// Get all food categories
export const fetchFoodCategories = async () => {
  const [rows] = await pool.query(
    `SELECT category_id, category_name
     FROM food_categories
     ORDER BY category_name`
  );

  return rows;
};

// Get listings according to logged-in user's role
export const fetchFoodListings = async (user) => {
  let sql = `
    SELECT
      fl.listing_id,
      fl.donor_id,
      fl.food_item_id,
      fl.quantity,
      fl.unit,
      fl.prepared_at,
      fl.available_from,
      fl.safe_until,
      fl.status,
      fl.created_at,
      fi.food_name,
      fi.description,
      fi.is_perishable,
      fc.category_id,
      fc.category_name,
      fd.organization_name
    FROM food_listings fl
    JOIN food_items fi ON fl.food_item_id = fi.food_item_id
    JOIN food_categories fc ON fi.category_id = fc.category_id
    JOIN food_donors fd ON fl.donor_id = fd.donor_id
  `;

  const params = [];

  if (Number(user.role_id) === 2) {
    sql += ` WHERE fd.user_id = ?`;
    params.push(user.user_id);
  } else if (Number(user.role_id) !== 1) {
    sql += ` WHERE fl.status = 'AVAILABLE'`;
  }

  sql += ` ORDER BY fl.created_at DESC`;

  const [rows] = await pool.query(sql, params);
  return rows;
};

// Add a new food listing
export const createFoodListing = async (userId, data) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Find donor profile
    const [donors] = await connection.query(
      `SELECT donor_id, verification_status
       FROM food_donors
       WHERE user_id = ?`,
      [userId]
    );

    if (donors.length === 0) {
      throw createError("Donor profile not found.", 404);
    }

    const donor = donors[0];

    if (donor.verification_status !== "VERIFIED") {
      throw createError(
        "Your donor account must be verified before adding food listings.",
        403
      );
    }

    // Check category
    const [categories] = await connection.query(
      `SELECT category_id
       FROM food_categories
       WHERE category_id = ?`,
      [data.category_id]
    );

    if (categories.length === 0) {
      throw createError("Invalid food category.", 400);
    }

    // Insert food item
    const [foodResult] = await connection.query(
      `INSERT INTO food_items
       (food_name, category_id, description, is_perishable)
       VALUES (?, ?, ?, ?)`,
      [
        data.food_name,
        data.category_id,
        data.description || null,
        data.is_perishable === undefined ? 1 : data.is_perishable
      ]
    );

    // Insert listing
    const [listingResult] = await connection.query(
      `INSERT INTO food_listings
       (donor_id, food_item_id, quantity, unit,
        prepared_at, available_from, safe_until, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'AVAILABLE')`,
      [
        donor.donor_id,
        foodResult.insertId,
        data.quantity,
        data.unit,
        formatDate(data.prepared_at),
        formatDate(data.available_from),
        formatDate(data.safe_until)
      ]
    );

    await connection.commit();

    return listingResult.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Update an existing food listing
export const editFoodListing = async (userId, listingId, data) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Verify listing ownership and status
    const [listings] = await connection.query(
      `SELECT fl.listing_id, fl.food_item_id
       FROM food_listings fl
       JOIN food_donors fd ON fl.donor_id = fd.donor_id
       WHERE fl.listing_id = ?
         AND fd.user_id = ?
         AND fl.status = 'AVAILABLE'`,
      [listingId, userId]
    );

    if (listings.length === 0) {
      throw createError(
        "Listing not found, not owned by you, or no longer available.",
        404
      );
    }

    // Verify category
    const [categories] = await connection.query(
      `SELECT category_id
       FROM food_categories
       WHERE category_id = ?`,
      [data.category_id]
    );

    if (categories.length === 0) {
      throw createError("Invalid food category.", 400);
    }

    const foodItemId = listings[0].food_item_id;

    await connection.query(
      `UPDATE food_items
       SET food_name = ?,
           category_id = ?,
           description = ?,
           is_perishable = ?
       WHERE food_item_id = ?`,
      [
        data.food_name,
        data.category_id,
        data.description || null,
        data.is_perishable === undefined ? 1 : data.is_perishable,
        foodItemId
      ]
    );

    await connection.query(
      `UPDATE food_listings
       SET quantity = ?,
           unit = ?,
           prepared_at = ?,
           available_from = ?,
           safe_until = ?
       WHERE listing_id = ?`,
      [
        data.quantity,
        data.unit,
        formatDate(data.prepared_at),
        formatDate(data.available_from),
        formatDate(data.safe_until),
        listingId
      ]
    );

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Cancel a listing (soft delete)
export const cancelFoodListing = async (userId, listingId) => {
  const [result] = await pool.query(
    `UPDATE food_listings fl
     JOIN food_donors fd ON fl.donor_id = fd.donor_id
     SET fl.status = 'CANCELLED'
     WHERE fl.listing_id = ?
       AND fd.user_id = ?
       AND fl.status = 'AVAILABLE'`,
    [listingId, userId]
  );

  if (result.affectedRows === 0) {
    throw createError(
      "Listing not found, not owned by you, or no longer available.",
      404
    );
  }

  return true;
};

// Categories with the food names donors already used (for the "Create listing" dropdowns)
export const fetchFoodCatalog = async () => {
  const [categories] = await pool.query(
    `SELECT category_id, category_name FROM food_categories ORDER BY category_name`
  );

  const [items] = await pool.query(
    `SELECT DISTINCT category_id, food_name FROM food_items ORDER BY food_name`
  );

  return categories.map((c) => ({
    id: c.category_id,
    name: c.category_name,
    items: items.filter((i) => i.category_id === c.category_id).map((i) => i.food_name)
  }));
};
