
import pool from "../config/db.js";

const VEHICLE_TYPES = ["BIKE", "CAR", "VAN", "OTHER"];
const MANUAL_AVAILABILITY_STATUSES = ["AVAILABLE", "OFFLINE"];

const VOLUNTEER_SELECT = `
  SELECT
    v.volunteer_id,
    v.user_id,
    v.location_id,
    v.vehicle_type,
    v.availability_status,
    v.verification_status,
    v.joined_at,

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

  FROM volunteers v
  INNER JOIN users u
    ON u.user_id = v.user_id
  INNER JOIN locations l
    ON l.location_id = v.location_id
`;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isPositiveId = (value) =>
  Number.isSafeInteger(value) && value > 0;

// Get all volunteer profiles.
// ADMIN access is enforced by the route.
export const getAllVolunteers = async ({
  dbPool = pool,
} = {}) => {
  const [rows] = await dbPool.execute(
    `${VOLUNTEER_SELECT}
     ORDER BY v.volunteer_id DESC`
  );

  return rows;
};

// Get a volunteer profile by volunteer ID.
export const getVolunteerById = async (
  volunteerId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${VOLUNTEER_SELECT}
     WHERE v.volunteer_id = ?
     LIMIT 1`,
    [volunteerId]
  );

  return rows[0] || null;
};

// Get a volunteer profile belonging to an authenticated user.
export const getVolunteerByUserId = async (
  userId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${VOLUNTEER_SELECT}
     WHERE v.user_id = ?
     LIMIT 1`,
    [userId]
  );

  return rows[0] || null;
};

// Create a volunteer profile and location transactionally.
// New profiles always start OFFLINE and PENDING.
export const createVolunteer = async (
  {
    userId,
    vehicleType,
    location,
  },
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(userId)) {
    throw new TypeError("A valid user ID is required.");
  }

  if (!VEHICLE_TYPES.includes(vehicleType)) {
    throw new TypeError("A valid vehicle type is required.");
  }

  if (!location || typeof location !== "object") {
    throw new TypeError("A valid volunteer location is required.");
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;
  let volunteerId;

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
      throw createError("User account not found.", 404);
    }

    const user = users[0];

    if (
      user.status !== "ACTIVE" ||
      String(user.role_name).trim().toUpperCase() !== "VOLUNTEER"
    ) {
      throw createError(
        "An active VOLUNTEER account is required to create a volunteer profile.",
        403
      );
    }

    // One volunteer profile per user account.
    const [existingVolunteers] = await connection.execute(
      `SELECT volunteer_id
       FROM volunteers
       WHERE user_id = ?
       LIMIT 1`,
      [userId]
    );

    if (existingVolunteers.length > 0) {
      throw createError(
        "A volunteer profile already exists for this account.",
        409
      );
    }

    // Create the volunteer's location.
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

    // Database defaults establish OFFLINE and PENDING.
    const [volunteerResult] = await connection.execute(
      `INSERT INTO volunteers (
         user_id,
         location_id,
         vehicle_type
       )
       VALUES (?, ?, ?)`,
      [
        userId,
        locationResult.insertId,
        vehicleType,
      ]
    );

    volunteerId = volunteerResult.insertId;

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

  return getVolunteerById(volunteerId, { dbPool });
};

// Update vehicle and location details.
// A volunteer can update only their own profile.
// ADMIN can update any volunteer profile.
export const updateVolunteer = async (
  volunteerId,
  {
    userId,
    isAdmin = false,
    vehicleType,
    location,
  },
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(volunteerId)) {
    throw new TypeError("A valid volunteer ID is required.");
  }

  if (!VEHICLE_TYPES.includes(vehicleType)) {
    throw new TypeError("A valid vehicle type is required.");
  }

  if (!location || typeof location !== "object") {
    throw new TypeError("A valid volunteer location is required.");
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock the volunteer profile during the update.
    const [volunteers] = await connection.execute(
      `SELECT
         volunteer_id,
         user_id,
         location_id
       FROM volunteers
       WHERE volunteer_id = ?
       FOR UPDATE`,
      [volunteerId]
    );

    if (volunteers.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const volunteer = volunteers[0];

    // Enforce ownership unless requester is ADMIN.
    if (
      !isAdmin &&
      Number(volunteer.user_id) !== Number(userId)
    ) {
      throw createError(
        "You are not allowed to update this volunteer profile.",
        403
      );
    }

    // Update vehicle information.
    await connection.execute(
      `UPDATE volunteers
       SET vehicle_type = ?
       WHERE volunteer_id = ?`,
      [vehicleType, volunteerId]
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
        volunteer.location_id,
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

  return getVolunteerById(volunteerId, { dbPool });
};

// ADMIN: Approve or reject a pending volunteer profile.
export const updateVolunteerVerificationStatus = async (
  volunteerId,
  verificationStatus,
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(volunteerId)) {
    throw new TypeError("A valid volunteer ID is required.");
  }

  if (!["VERIFIED", "REJECTED"].includes(verificationStatus)) {
    throw new TypeError(
      "Verification status must be VERIFIED or REJECTED."
    );
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock the volunteer profile during verification.
    const [volunteers] = await connection.execute(
      `SELECT
         volunteer_id,
         verification_status
       FROM volunteers
       WHERE volunteer_id = ?
       FOR UPDATE`,
      [volunteerId]
    );

    if (volunteers.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    // Only pending profiles can be reviewed.
    if (volunteers[0].verification_status !== "PENDING") {
      throw createError(
        "This volunteer profile has already been reviewed.",
        409
      );
    }

    await connection.execute(
      `UPDATE volunteers
       SET verification_status = ?,
           availability_status = CASE
             WHEN ? = 'REJECTED' THEN 'OFFLINE'
             ELSE availability_status
           END
       WHERE volunteer_id = ?`,
      [
        verificationStatus,
        verificationStatus,
        volunteerId,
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

  return getVolunteerById(volunteerId, { dbPool });
};

// Volunteer: Change manual availability.
// BUSY is system-controlled by delivery assignment operations.
export const updateVolunteerAvailability = async (
  volunteerId,
  {
    userId,
    isAdmin = false,
    availabilityStatus,
  },
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(volunteerId)) {
    throw new TypeError("A valid volunteer ID is required.");
  }

  if (
    !MANUAL_AVAILABILITY_STATUSES.includes(availabilityStatus)
  ) {
    throw new TypeError(
      "Availability status must be AVAILABLE or OFFLINE. BUSY is system-controlled."
    );
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock the volunteer profile.
    // Delivery operations should also update the volunteer after
    // locking their listing, pickup request and assignment.
    const [volunteers] = await connection.execute(
      `SELECT
         volunteer_id,
         user_id,
         verification_status,
         availability_status
       FROM volunteers
       WHERE volunteer_id = ?
       FOR UPDATE`,
      [volunteerId]
    );

    if (volunteers.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const volunteer = volunteers[0];

    if (
      !isAdmin &&
      Number(volunteer.user_id) !== Number(userId)
    ) {
      throw createError(
        "You are not allowed to change this volunteer's availability.",
        403
      );
    }

    // Check account status.
    const [users] = await connection.execute(
      `SELECT status
       FROM users
       WHERE user_id = ?
       LIMIT 1`,
      [volunteer.user_id]
    );

    if (users.length === 0 || users[0].status !== "ACTIVE") {
      throw createError(
        "An active user account is required to change volunteer availability.",
        403
      );
    }

    // AVAILABLE or OFFLINE cannot override an active assignment.
    // This is a non-locking read so the availability operation does
    // not acquire delivery-assignment locks in reverse order.
    const [activeAssignments] = await connection.execute(
      `SELECT assignment_id
       FROM delivery_assignments
       WHERE volunteer_id = ?
         AND status IN ('ASSIGNED', 'IN_TRANSIT')
       ORDER BY assignment_id
       LIMIT 1`,
      [volunteerId]
    );

    if (activeAssignments.length > 0) {
      throw createError(
        "Volunteer availability cannot be changed while an active delivery assignment exists.",
        409
      );
    }

    if (
      availabilityStatus === "AVAILABLE" &&
      volunteer.verification_status !== "VERIFIED"
    ) {
      throw createError(
        "Only verified volunteers can become available for delivery assignments.",
        403
      );
    }

    await connection.execute(
      `UPDATE volunteers
       SET availability_status = ?
       WHERE volunteer_id = ?`,
      [availabilityStatus, volunteerId]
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

  return getVolunteerById(volunteerId, { dbPool });
};
