
import pool from "../config/db.js";

// Shared query to retrieve recipient information from the
// normalized recipient, users and locations tables.
const RECIPIENT_SELECT = `
  SELECT
    ro.recipient_id,
    ro.user_id,
    ro.location_id,
    ro.organization_name,
    ro.organization_type,
    ro.capacity,
    ro.verification_status,
    ro.registration_date,
    ro.created_at,

    u.first_name,
    u.last_name,
    u.email,
    u.phone,
    u.status AS user_status,

    l.address,
    l.area,
    l.city,
    l.state,
    l.pincode,
    l.latitude,
    l.longitude

  FROM recipient_organizations ro
  INNER JOIN users u
    ON u.user_id = ro.user_id
  INNER JOIN locations l
    ON l.location_id = ro.location_id
`;

// Get all recipient profiles.
// ADMIN access will be enforced in the route.
export const getAllRecipients = async ({
  dbPool = pool,
} = {}) => {
  const [rows] = await dbPool.execute(
    `${RECIPIENT_SELECT}
     ORDER BY ro.recipient_id DESC`
  );

  return rows;
};

// Get one recipient profile by recipient ID.
export const getRecipientById = async (
  recipientId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${RECIPIENT_SELECT}
     WHERE ro.recipient_id = ?
     LIMIT 1`,
    [recipientId]
  );

  return rows[0] || null;
};

// Get recipient profile belonging to an authenticated user.
export const getRecipientByUserId = async (
  userId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${RECIPIENT_SELECT}
     WHERE ro.user_id = ?
     LIMIT 1`,
    [userId]
  );

  return rows[0] || null;
};

// Create recipient organization and location in one transaction.
export const createRecipient = async (
  {
    userId,
    organizationName,
    organizationType,
    capacity,
    location,
  },
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();

  let transactionStarted = false;
  let recipientId;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock and verify the authenticated user account.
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
      String(user.role_name).toUpperCase() !== "RECIPIENT"
    ) {
      const error = new Error(
        "An active RECIPIENT account is required to create a recipient profile."
      );

      error.statusCode = 403;
      throw error;
    }

    // Ensure one recipient profile per user account.
    const [existingRecipients] = await connection.execute(
      `SELECT recipient_id
       FROM recipient_organizations
       WHERE user_id = ?
       LIMIT 1`,
      [userId]
    );

    if (existingRecipients.length > 0) {
      const error = new Error(
        "A recipient profile already exists for this account."
      );

      error.statusCode = 409;
      throw error;
    }

    // Create the recipient's location.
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

    // Create the recipient organization.
    // Verification defaults to PENDING.
    const [recipientResult] = await connection.execute(
      `INSERT INTO recipient_organizations (
         user_id,
         location_id,
         organization_name,
         organization_type,
         capacity,
         verification_status,
         registration_date
       )
       VALUES (?, ?, ?, ?, ?, 'PENDING', CURRENT_DATE)`,
      [
        userId,
        locationResult.insertId,
        organizationName,
        organizationType,
        capacity ?? null,
      ]
    );

    recipientId = recipientResult.insertId;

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

  return getRecipientById(recipientId, { dbPool });
};

// Update recipient organization and location details.
// A non-admin recipient can update only their own profile.
export const updateRecipient = async (
  recipientId,
  {
    userId,
    isAdmin = false,
    organizationName,
    organizationType,
    capacity,
    location,
  },
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock recipient record during update.
    const [recipients] = await connection.execute(
      `SELECT
         recipient_id,
         user_id,
         location_id
       FROM recipient_organizations
       WHERE recipient_id = ?
       FOR UPDATE`,
      [recipientId]
    );

    if (recipients.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const recipient = recipients[0];

    // Enforce ownership unless the requester is ADMIN.
    if (
      !isAdmin &&
      Number(recipient.user_id) !== Number(userId)
    ) {
      const error = new Error(
        "You are not allowed to update this recipient profile."
      );

      error.statusCode = 403;
      throw error;
    }

    // Update organization details.
    await connection.execute(
      `UPDATE recipient_organizations
       SET organization_name = ?,
           organization_type = ?,
           capacity = ?
       WHERE recipient_id = ?`,
      [
        organizationName,
        organizationType,
        capacity ?? null,
        recipientId,
      ]
    );

    // Update associated location.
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
        recipient.location_id,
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

  return getRecipientById(recipientId, { dbPool });
};

// ADMIN: Approve or reject a pending recipient profile.
export const updateRecipientVerificationStatus = async (
  recipientId,
  verificationStatus,
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock recipient record during verification.
    const [recipients] = await connection.execute(
      `SELECT
         recipient_id,
         verification_status
       FROM recipient_organizations
       WHERE recipient_id = ?
       FOR UPDATE`,
      [recipientId]
    );

    if (recipients.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    // Only pending profiles can be reviewed.
    if (recipients[0].verification_status !== "PENDING") {
      const error = new Error(
        "This recipient profile has already been reviewed."
      );

      error.statusCode = 409;
      throw error;
    }

    await connection.execute(
      `UPDATE recipient_organizations
       SET verification_status = ?
       WHERE recipient_id = ?`,
      [verificationStatus, recipientId]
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

  return getRecipientById(recipientId, { dbPool });
};
