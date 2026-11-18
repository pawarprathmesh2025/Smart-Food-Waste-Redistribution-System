
import pool from "../config/db.js";

// Shared query for donor details across the three normalized tables.
const DONOR_SELECT = `
  SELECT
    fd.donor_id,
    fd.user_id,
    fd.location_id,
    fd.organization_name,
    fd.organization_name AS name,
    fd.donor_type,
    fd.donor_type AS type,
    fd.registration_date,
    fd.verification_status,

    u.first_name,
    u.last_name,
    u.email,
    u.phone,
    u.phone AS contact_no,
    u.status AS user_status,

    l.address,
    l.area,
    l.city,
    l.state,
    l.pincode,
    l.latitude,
    l.longitude

  FROM food_donors fd
  INNER JOIN users u
    ON u.user_id = fd.user_id
  INNER JOIN locations l
    ON l.location_id = fd.location_id
`;

// Get all donor profiles.
export const getAllDonors = async ({ dbPool = pool } = {}) => {
  const [rows] = await dbPool.execute(
    `${DONOR_SELECT} ORDER BY fd.donor_id DESC`
  );

  return rows;
};

// Create a donor profile and its location in one transaction.
export const createDonor = async (
  {
    userId,
    organizationName,
    donorType,
    location,
  },
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();
  let transactionStarted = false;
  let donorId;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock and verify the authenticated account.
    const [users] = await connection.execute(
      `SELECT
         u.user_id,
         u.status,
         r.role_name
       FROM users u
       INNER JOIN roles r
         ON r.role_id = u.role_id
       WHERE u.user_id = ?
       FOR UPDATE`,
      [userId]
    );

    if (users.length === 0) {
      const error = new Error("User account not found.");
      error.statusCode = 404;
      throw error;
    }

    const user = users[0];

    if (
      user.status !== "ACTIVE" ||
      String(user.role_name).toUpperCase() !== "DONOR"
    ) {
      const error = new Error(
        "An active DONOR account is required to create a donor profile."
      );
      error.statusCode = 403;
      throw error;
    }

    // A user can have only one donor profile.
    const [existingDonors] = await connection.execute(
      `SELECT donor_id
       FROM food_donors
       WHERE user_id = ?
       LIMIT 1`,
      [userId]
    );

    if (existingDonors.length > 0) {
      const error = new Error(
        "A donor profile already exists for this account."
      );
      error.statusCode = 409;
      throw error;
    }

    // Create the required location.
    const [locationResult] = await connection.execute(
      `INSERT INTO locations (
         address,
         area,
         city,
         state,
         pincode,
         latitude,
         longitude
       )
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        location.address,
        location.area || null,
        location.city,
        location.state,
        location.pincode || null,
        location.latitude ?? null,
        location.longitude ?? null,
      ]
    );

    // Create the donor profile.
    // Verification defaults to PENDING in our database.
    const [donorResult] = await connection.execute(
      `INSERT INTO food_donors (
         user_id,
         location_id,
         organization_name,
         donor_type,
         registration_date,
         verification_status
       )
       VALUES (?, ?, ?, ?, CURRENT_DATE, 'PENDING')`,
      [
        userId,
        locationResult.insertId,
        organizationName,
        donorType,
      ]
    );

    donorId = donorResult.insertId;

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    throw error;
  } finally {
    connection.release();
  }

  return getDonorById(donorId, { dbPool });
};

// Get one donor profile by donor ID.
export const getDonorById = async (
  donorId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${DONOR_SELECT} WHERE fd.donor_id = ? LIMIT 1`,
    [donorId]
  );

  return rows[0] || null;
};

// Update organization and location details.
// A non-admin user can update only their own donor profile.
export const updateDonor = async (
  donorId,
  {
    userId,
    isAdmin = false,
    organizationName,
    donorType,
    location,
  },
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [donors] = await connection.execute(
      `SELECT donor_id, user_id, location_id
       FROM food_donors
       WHERE donor_id = ?
       FOR UPDATE`,
      [donorId]
    );

    if (donors.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const donor = donors[0];

    if (!isAdmin && donor.user_id !== userId) {
      const error = new Error(
        "You are not allowed to update this donor profile."
      );
      error.statusCode = 403;
      throw error;
    }

    await connection.execute(
      `UPDATE food_donors
       SET organization_name = ?,
           donor_type = ?
       WHERE donor_id = ?`,
      [organizationName, donorType, donorId]
    );

    await connection.execute(
      `UPDATE locations
       SET address = ?,
           area = ?,
           city = ?,
           state = ?,
           pincode = ?,
           latitude = ?,
           longitude = ?
       WHERE location_id = ?`,
      [
        location.address,
        location.area || null,
        location.city,
        location.state,
        location.pincode || null,
        location.latitude ?? null,
        location.longitude ?? null,
        donor.location_id,
      ]
    );

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    throw error;
  } finally {
    connection.release();
  }

  return getDonorById(donorId, { dbPool });
};

// Delete a donor profile only when no protected records depend on it.
// The associated user and location records are deliberately preserved.
export const deleteDonor = async (
  donorId,
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [donors] = await connection.execute(
      `SELECT donor_id
       FROM food_donors
       WHERE donor_id = ?
       FOR UPDATE`,
      [donorId]
    );

    if (donors.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return false;
    }

    // Check direct donor references before deletion.
    const [references] = await connection.execute(
      `SELECT
         EXISTS (
           SELECT 1
           FROM food_listings
           WHERE donor_id = ?
         ) AS has_listings,

         EXISTS (
           SELECT 1
           FROM ai_predictions
           WHERE donor_id = ?
         ) AS has_predictions`,
      [donorId, donorId]
    );

    if (
      references[0].has_listings ||
      references[0].has_predictions
    ) {
      const error = new Error(
        "This donor cannot be deleted because existing food listings or AI predictions reference the donor."
      );
      error.statusCode = 409;
      throw error;
    }

    await connection.execute(
      "DELETE FROM food_donors WHERE donor_id = ?",
      [donorId]
    );

    await connection.commit();
    transactionStarted = false;

    return true;
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    throw error;
  } finally {
    connection.release();
  }
};

// ADMIN: Approve or reject a pending donor profile.
export const updateDonorVerificationStatus = async (
  donorId,
  verificationStatus,
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock the donor record while reviewing it.
    const [donors] = await connection.execute(
      `SELECT donor_id, verification_status
       FROM food_donors
       WHERE donor_id = ?
       FOR UPDATE`,
      [donorId]
    );

    if (donors.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    // Only pending profiles can be reviewed.
    if (donors[0].verification_status !== "PENDING") {
      const error = new Error(
        "This donor profile has already been reviewed."
      );
      error.statusCode = 409;
      throw error;
    }

    await connection.execute(
      `UPDATE food_donors
       SET verification_status = ?
       WHERE donor_id = ?`,
      [verificationStatus, donorId]
    );

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }

    throw error;
  } finally {
    connection.release();
  }

  return getDonorById(donorId, { dbPool });
};
