
import pool from "../config/db.js";

// ==========================================
// GET DONOR PROFILE
// ==========================================

export const getDonorProfile = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT
        donor_id,
        user_id,
        location_id,
        organization_name,
        donor_type,
        verification_status
     FROM food_donors
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new Error("Donor profile not found");
  }

  return rows[0];
};


// ==========================================
// GET DONOR DASHBOARD STATISTICS
// ==========================================

export const getDonorDashboard = async (userId) => {
  const donor = await getDonorProfile(userId);

  const [stats] = await pool.execute(
    `SELECT
        COUNT(*) AS total_donations,

        SUM(CASE
          WHEN status = 'AVAILABLE' THEN 1
          ELSE 0
        END) AS available_donations,

        SUM(CASE
          WHEN status = 'DELIVERED' THEN 1
          ELSE 0
        END) AS delivered_donations,

        SUM(CASE
          WHEN status = 'CANCELLED' THEN 1
          ELSE 0
        END) AS cancelled_donations,

        COALESCE(SUM(quantity), 0) AS total_quantity

     FROM food_listings
     WHERE donor_id = ?`,
    [donor.donor_id]
  );

  return {
    donor,
    statistics: stats[0]
  };
};


// ==========================================
// GET ALL DONOR FOOD LISTINGS
// ==========================================

export const getDonorListings = async (userId) => {
  const donor = await getDonorProfile(userId);

  const [listings] = await pool.execute(
    `SELECT
        fl.listing_id,
        fl.donor_id,
        fl.food_item_id,
        fi.food_name,
        fi.description,
        fc.category_name,
        fl.quantity,
        fl.unit,
        fl.prepared_at,
        fl.available_from,
        fl.safe_until,
        fl.status

     FROM food_listings fl

     INNER JOIN food_items fi
       ON fl.food_item_id = fi.food_item_id

     INNER JOIN food_categories fc
       ON fi.category_id = fc.category_id

     WHERE fl.donor_id = ?

     ORDER BY fl.listing_id DESC`,
    [donor.donor_id]
  );

  return listings;
};


// ==========================================
// CREATE FOOD DONATION
// ==========================================

export const createDonation = async (userId, data) => {
  const donor = await getDonorProfile(userId);

  const {
    food_item_id,
    quantity,
    unit,
    prepared_at,
    available_from,
    safe_until
  } = data;

  // Check food item
  const [food] = await pool.execute(
    `SELECT food_item_id
     FROM food_items
     WHERE food_item_id = ?`,
    [food_item_id]
  );

  if (food.length === 0) {
    throw new Error("Invalid food item ID");
  }

  // Validate quantity
  if (!Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0) {
    throw new Error("Quantity must be greater than zero");
  }

  // Validate dates
  const availableDate = new Date(available_from);
  const safeDate = new Date(safe_until);

  if (
    Number.isNaN(availableDate.getTime()) ||
    Number.isNaN(safeDate.getTime()) ||
    safeDate <= availableDate
  ) {
    throw new Error("Invalid availability or expiry dates");
  }

  // Insert donation
  const [result] = await pool.execute(
    `INSERT INTO food_listings
      (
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
      food_item_id,
      quantity,
      unit,
      prepared_at || available_from,
      available_from,
      safe_until
    ]
  );

  return {
    listing_id: result.insertId,
    message: "Food donation created successfully"
  };
};


// ==========================================
// UPDATE DONATION
// ==========================================

export const updateDonation = async (
  userId,
  listingId,
  data
) => {
  const donor = await getDonorProfile(userId);

  const {
    food_item_id,
    quantity,
    unit,
    prepared_at,
    available_from,
    safe_until
  } = data;

  if (
    !Number.isFinite(Number(quantity)) ||
    Number(quantity) <= 0
  ) {
    throw new Error("Invalid donation quantity");
  }

  if (safe_until && available_from) {
    const availableDate = new Date(available_from);
    const safeDate = new Date(safe_until);

    if (
      Number.isNaN(availableDate.getTime()) ||
      Number.isNaN(safeDate.getTime()) ||
      safeDate <= availableDate
    ) {
      throw new Error("Invalid availability or expiry dates");
    }
  }

  const [result] = await pool.execute(
    `UPDATE food_listings
     SET
       food_item_id = ?,
       quantity = ?,
       unit = ?,
       prepared_at = ?,
       available_from = ?,
       safe_until = ?
     WHERE listing_id = ?
       AND donor_id = ?
       AND status = 'AVAILABLE'`,
    [
      food_item_id,
      quantity,
      unit,
      prepared_at,
      available_from,
      safe_until,
      listingId,
      donor.donor_id
    ]
  );

  if (result.affectedRows === 0) {
    throw new Error(
      "Donation not found or cannot be updated"
    );
  }

  return {
    message: "Donation updated successfully"
  };
};


// ==========================================
// DELETE DONATION (SOFT DELETE)
// ==========================================

export const deleteDonation = async (
  userId,
  listingId
) => {
  const donor = await getDonorProfile(userId);

  const [result] = await pool.execute(
    `UPDATE food_listings
     SET status = 'CANCELLED'
     WHERE listing_id = ?
       AND donor_id = ?
       AND status = 'AVAILABLE'`,
    [listingId, donor.donor_id]
  );

  if (result.affectedRows === 0) {
    throw new Error(
      "Donation not found or cannot be cancelled"
    );
  }

  return {
    message: "Donation cancelled successfully"
  };
};


// ==========================================
// PICKUP REQUESTS RECEIVED FOR MY LISTINGS
// ==========================================

export const getDonorPickupRequests = async (userId) => {
  const donor = await getDonorProfile(userId);

  const [rows] = await pool.execute(
    `SELECT
        pr.pickup_request_id,
        pr.listing_id,
        pr.recipient_id,
        pr.requested_quantity,
        pr.scheduled_pickup_at,
        pr.status,
        fi.food_name,
        fl.unit
     FROM pickup_requests pr
     JOIN food_listings fl ON pr.listing_id = fl.listing_id
     JOIN food_items fi ON fl.food_item_id = fi.food_item_id
     WHERE fl.donor_id = ?
     ORDER BY pr.pickup_request_id DESC`,
    [donor.donor_id]
  );

  return rows;
};
