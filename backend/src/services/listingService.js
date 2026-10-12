import pool from "../config/db.js";

const VALID_STATUSES = [
  "AVAILABLE",
  "MATCHED",
  "PICKED_UP",
  "DELIVERED",
  "EXPIRED",
  "CANCELLED",
];

export async function getListings({ status, availableNow = false } = {}) {
  const conditions = [];
  const values = [];

  // Filter by listing status when requested.
  if (status) {
    conditions.push("fl.status = ?");
    values.push(status);
  }

  // Return only listings that are available right now
  // and have not passed their food safety deadline.
  if (availableNow) {
    conditions.push(`
      fl.status = 'AVAILABLE'
      AND fl.available_from <= NOW()
      AND fl.safe_until > NOW()
    `);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const sql = `
    SELECT
      fl.listing_id,
      fl.donor_id,
      fd.organization_name,
      fd.donor_type,
      fd.verification_status,

      fl.food_item_id,
      fi.food_name,
      fi.description AS food_description,
      fi.is_perishable,

      fc.category_id,
      fc.category_name,

      fl.quantity,
      fl.unit,
      fl.prepared_at,
      fl.available_from,
      fl.safe_until,
      fl.status,
      fl.created_at,

      l.location_id,
      l.address,
      l.area,
      l.city,
      l.state,
      l.pincode,

      CASE
        WHEN fl.status IN ('AVAILABLE', 'MATCHED')
          AND fl.safe_until <= NOW()
        THEN TRUE
        ELSE FALSE
      END AS should_mark_expired,

      CASE
        WHEN fl.status = 'AVAILABLE'
          AND fl.available_from <= NOW()
          AND fl.safe_until > NOW()
        THEN TRUE
        ELSE FALSE
      END AS is_currently_available

    FROM food_listings AS fl

    INNER JOIN food_items AS fi
      ON fi.food_item_id = fl.food_item_id

    INNER JOIN food_categories AS fc
      ON fc.category_id = fi.category_id

    INNER JOIN food_donors AS fd
      ON fd.donor_id = fl.donor_id

    INNER JOIN locations AS l
      ON l.location_id = fd.location_id

    ${whereClause}

    ORDER BY fl.created_at DESC, fl.listing_id DESC
  `;

  const [rows] = await pool.execute(sql, values);

  return rows;
}

export async function getListingById(
  listingId,
  { dbPool = pool } = {}
) {
  const sql = `
    SELECT
      fl.listing_id,
      fl.donor_id,
      fd.organization_name,
      fd.donor_type,
      fl.food_item_id,
      fi.food_name,
      fi.description AS food_description,
      fc.category_name,
      fl.quantity,
      fl.unit,
      fl.prepared_at,
      fl.available_from,
      fl.safe_until,
      fl.status,
      fl.created_at,
      l.address,
      l.area,
      l.city,
      l.state,
      l.pincode
    FROM food_listings AS fl
    INNER JOIN food_items AS fi
      ON fi.food_item_id = fl.food_item_id
    INNER JOIN food_categories AS fc
      ON fc.category_id = fi.category_id
    INNER JOIN food_donors AS fd
      ON fd.donor_id = fl.donor_id
    INNER JOIN locations AS l
      ON l.location_id = fd.location_id
    WHERE fl.listing_id = ?
    LIMIT 1
  `;

  const [rows] = await dbPool.execute(sql, [listingId]);

  return rows.length > 0 ? rows[0] : null;
}



export async function createListing(
  {
    userId,
    foodItemId,
    quantity,
    unit,
    preparedAt = null,
    availableFrom,
    safeUntil,
  },
  { dbPool = pool } = {}
) {
  const connection = await dbPool.getConnection();
  let listingId;

  try {
    await connection.beginTransaction();

    // Resolve the donor profile from the authenticated user.
    const [donors] = await connection.execute(
      `SELECT
         fd.donor_id,
         fd.verification_status,
         u.status AS user_status
       FROM food_donors AS fd
       INNER JOIN users AS u
         ON u.user_id = fd.user_id
       WHERE fd.user_id = ?
       LIMIT 1`,
      [userId]
    );

    if (donors.length === 0) {
      const error = new Error(
        "The authenticated user does not have a donor profile."
      );
      error.statusCode = 403;
      throw error;
    }

    const donor = donors[0];

    if (donor.user_status !== "ACTIVE") {
      const error = new Error("Your user account is not active.");
      error.statusCode = 403;
      throw error;
    }

    if (donor.verification_status !== "VERIFIED") {
      const error = new Error(
        "Only verified donors can create food listings."
      );
      error.statusCode = 403;
      throw error;
    }

    // Verify that the requested food item exists.
    const [foodItems] = await connection.execute(
      `SELECT food_item_id
       FROM food_items
       WHERE food_item_id = ?`,
      [foodItemId]
    );

    if (foodItems.length === 0) {
      const error = new Error("Food item not found.");
      error.statusCode = 400;
      throw error;
    }

    // Insert the listing with an explicit initial status.
    const [result] = await connection.execute(
      `INSERT INTO food_listings (
         donor_id,
         food_item_id,
         quantity,
         unit,
         prepared_at,
         available_from,
         safe_until,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 'AVAILABLE')`,
      [
        donor.donor_id,
        foodItemId,
        quantity,
        unit,
        preparedAt,
        availableFrom,
        safeUntil,
      ]
    );

    listingId = result.insertId;

    // Record listing creation in the same transaction.
    await connection.execute(
      `INSERT INTO food_listing_status_history (
         listing_id,
         previous_status,
         new_status,
         reason,
         changed_by_user_id
       )
       VALUES (?, ?, ?, ?, ?)`,
      [
        listingId,
        null,
        "AVAILABLE",
        "LISTING_CREATED",
        userId,
      ]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  // Return the created listing after the transaction commits.
  return getListingById(listingId, { dbPool });
}
export { VALID_STATUSES };