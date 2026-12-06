
import pool from "../config/db.js";

// Get all deliveries
export const getAllDeliveries = async () => {
  const [rows] = await pool.query(`
    SELECT
      da.*,
      pr.listing_id,
      pr.recipient_id,
      pr.requested_quantity,
      pr.scheduled_pickup_at,
      pr.status AS pickup_status,
      v.user_id,
      v.vehicle_type,
      v.availability_status,
      v.verification_status
    FROM delivery_assignments da
    JOIN pickup_requests pr
      ON da.pickup_request_id = pr.pickup_request_id
    JOIN volunteers v
      ON da.volunteer_id = v.volunteer_id
    ORDER BY da.assigned_at DESC
  `);

  return rows;
};

// Get delivery by ID
export const getDeliveryById = async (id) => {
  const [rows] = await pool.query(`
    SELECT
      da.*,
      pr.listing_id,
      pr.recipient_id,
      pr.requested_quantity,
      pr.scheduled_pickup_at,
      pr.status AS pickup_status,
      v.user_id,
      v.vehicle_type,
      v.availability_status,
      v.verification_status
    FROM delivery_assignments da
    JOIN pickup_requests pr
      ON da.pickup_request_id = pr.pickup_request_id
    JOIN volunteers v
      ON da.volunteer_id = v.volunteer_id
    WHERE da.assignment_id = ?
  `, [id]);

  return rows[0] || null;
};

// Create delivery assignment
export const createDelivery = async ({
  pickup_request_id,
  volunteer_id,
  distance_km
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check pickup request
    const [requests] = await connection.query(
      `SELECT * FROM pickup_requests
       WHERE pickup_request_id = ?
       FOR UPDATE`,
      [pickup_request_id]
    );

    if (!requests.length) {
      throw new Error("Pickup request not found");
    }

    if (requests[0].status !== "PENDING") {
      throw new Error("Pickup request is not available for assignment");
    }

    // Check volunteer
    const [volunteers] = await connection.query(
      `SELECT * FROM volunteers
       WHERE volunteer_id = ?
       FOR UPDATE`,
      [volunteer_id]
    );

    if (!volunteers.length) {
      throw new Error("Volunteer not found");
    }

    if (volunteers[0].verification_status !== "VERIFIED") {
      throw new Error("Volunteer is not verified");
    }

    if (volunteers[0].availability_status !== "AVAILABLE") {
      throw new Error("Volunteer is not available");
    }

    // Create assignment
    const [result] = await connection.query(
      `INSERT INTO delivery_assignments
       (pickup_request_id, volunteer_id, distance_km, status)
       VALUES (?, ?, ?, 'ASSIGNED')`,
      [pickup_request_id, volunteer_id, distance_km ?? null]
    );

    // Update pickup request
    await connection.query(
      `UPDATE pickup_requests
       SET status = 'ASSIGNED'
       WHERE pickup_request_id = ?`,
      [pickup_request_id]
    );

    // Mark volunteer busy
    await connection.query(
      `UPDATE volunteers
       SET availability_status = 'BUSY'
       WHERE volunteer_id = ?`,
      [volunteer_id]
    );

    await connection.commit();

    return getDeliveryById(result.insertId);

  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Update delivery status
export const updateDeliveryStatus = async (id, status) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT * FROM delivery_assignments
       WHERE assignment_id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw new Error("Delivery not found");
    }

    const delivery = rows[0];

    const transitions = {
      ASSIGNED: ["IN_TRANSIT", "CANCELLED", "FAILED"],
      IN_TRANSIT: ["DELIVERED", "FAILED"],
      DELIVERED: [],
      FAILED: [],
      CANCELLED: []
    };

    if (!transitions[delivery.status]?.includes(status)) {
      throw new Error(
        `Cannot change status from ${delivery.status} to ${status}`
      );
    }

    if (status === "IN_TRANSIT") {
      await connection.query(
        `UPDATE delivery_assignments
         SET status = 'IN_TRANSIT',
             pickup_started_at = COALESCE(pickup_started_at, NOW()),
             picked_up_at = COALESCE(picked_up_at, NOW())
         WHERE assignment_id = ?`,
        [id]
      );

      await connection.query(
        `UPDATE pickup_requests
         SET status = 'PICKED_UP'
         WHERE pickup_request_id = ?`,
        [delivery.pickup_request_id]
      );
    }

    if (status === "DELIVERED") {
      await connection.query(
        `UPDATE delivery_assignments
         SET status = 'DELIVERED',
             delivered_at = NOW()
         WHERE assignment_id = ?`,
        [id]
      );

      await connection.query(
        `UPDATE pickup_requests
         SET status = 'DELIVERED'
         WHERE pickup_request_id = ?`,
        [delivery.pickup_request_id]
      );

      await connection.query(
        `UPDATE volunteers
         SET availability_status = 'AVAILABLE'
         WHERE volunteer_id = ?`,
        [delivery.volunteer_id]
      );
    }

    if (status === "FAILED" || status === "CANCELLED") {
      await connection.query(
        `UPDATE delivery_assignments
         SET status = ?
         WHERE assignment_id = ?`,
        [status, id]
      );

      if (status === "CANCELLED") {
        await connection.query(
          `UPDATE pickup_requests
           SET status = 'CANCELLED'
           WHERE pickup_request_id = ?`,
          [delivery.pickup_request_id]
        );
      }

      await connection.query(
        `UPDATE volunteers
         SET availability_status = 'AVAILABLE'
         WHERE volunteer_id = ?`,
        [delivery.volunteer_id]
      );
    }

    await connection.commit();

    return getDeliveryById(id);

  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Reassign volunteer
export const assignVolunteer = async (id, newVolunteerId) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [deliveries] = await connection.query(
      `SELECT * FROM delivery_assignments
       WHERE assignment_id = ?
       FOR UPDATE`,
      [id]
    );

    if (!deliveries.length) {
      throw new Error("Delivery not found");
    }

    const delivery = deliveries[0];

    if (delivery.status !== "ASSIGNED") {
      throw new Error("Only assigned deliveries can be reassigned");
    }

    const [volunteers] = await connection.query(
      `SELECT * FROM volunteers
       WHERE volunteer_id = ?
       FOR UPDATE`,
      [newVolunteerId]
    );

    if (!volunteers.length) {
      throw new Error("Volunteer not found");
    }

    if (
      volunteers[0].verification_status !== "VERIFIED" ||
      volunteers[0].availability_status !== "AVAILABLE"
    ) {
      throw new Error("Volunteer must be verified and available");
    }

    await connection.query(
      `UPDATE volunteers
       SET availability_status = 'BUSY'
       WHERE volunteer_id = ?`,
      [newVolunteerId]
    );

    await connection.query(
      `UPDATE delivery_assignments
       SET volunteer_id = ?
       WHERE assignment_id = ?`,
      [newVolunteerId, id]
    );

    await connection.query(
      `UPDATE volunteers
       SET availability_status = 'AVAILABLE'
       WHERE volunteer_id = ?`,
      [delivery.volunteer_id]
    );

    await connection.commit();

    return getDeliveryById(id);

  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
