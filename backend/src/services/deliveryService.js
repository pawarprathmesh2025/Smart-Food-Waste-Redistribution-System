
import pool from "../config/db.js";

import {
  calculateDistanceKm,
} from "./matchingService.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isPositiveId = (value) =>
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 2147483647;

const ASSIGNMENT_SELECT = `
  SELECT
    da.assignment_id,
    da.pickup_request_id,
    da.volunteer_id,
    da.assigned_at,
    da.pickup_started_at,
    da.picked_up_at,
    da.delivered_at,
    da.distance_km,
    da.status AS assignment_status,

    da.resolved_at,
    da.resolution_reason,
    da.resolved_by_user_id,

    pr.listing_id,
    pr.recipient_id,
    pr.requirement_id,
    pr.requested_quantity,
    pr.requested_at,
    pr.scheduled_pickup_at,
    pr.status AS pickup_status,

    v.user_id AS volunteer_user_id,
    v.vehicle_type,
    v.availability_status,
    v.verification_status AS volunteer_verification_status,

    vu.first_name AS volunteer_first_name,
    vu.last_name AS volunteer_last_name,
    vu.phone AS volunteer_phone,

    fl.status AS listing_status,
    fl.safe_until,
    fl.unit,

    fd.organization_name AS donor_name,

    ro.organization_name AS recipient_name,

    fi.food_name,
    fc.category_name

  FROM delivery_assignments da

  INNER JOIN pickup_requests pr
    ON pr.pickup_request_id = da.pickup_request_id

  INNER JOIN volunteers v
    ON v.volunteer_id = da.volunteer_id

  INNER JOIN users vu
    ON vu.user_id = v.user_id

  INNER JOIN food_listings fl
    ON fl.listing_id = pr.listing_id

  INNER JOIN food_donors fd
    ON fd.donor_id = fl.donor_id

  INNER JOIN recipient_organizations ro
    ON ro.recipient_id = pr.recipient_id

  INNER JOIN food_items fi
    ON fi.food_item_id = fl.food_item_id

  INNER JOIN food_categories fc
    ON fc.category_id = fi.category_id
`;

// Get one delivery assignment.
export const getDeliveryAssignmentById = async (
  assignmentId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(assignmentId)) {
    throw createError("Invalid delivery assignment ID.", 400);
  }

  const [rows] = await dbPool.execute(
    `${ASSIGNMENT_SELECT}
     WHERE da.assignment_id = ?
     LIMIT 1`,
    [assignmentId]
  );

  return rows[0] || null;
};

// ADMIN: Get all delivery assignments.
export const getAllDeliveryAssignments = async ({
  dbPool = pool,
} = {}) => {
  const [rows] = await dbPool.execute(
    `${ASSIGNMENT_SELECT}
     ORDER BY da.assigned_at DESC, da.assignment_id DESC`
  );

  return rows;
};

// VOLUNTEER: Get assignments belonging to an authenticated user.
export const getDeliveryAssignmentsByVolunteerUserId = async (
  userId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(userId)) {
    throw createError("Invalid authenticated user ID.", 401);
  }

  const [rows] = await dbPool.execute(
    `${ASSIGNMENT_SELECT}
     WHERE v.user_id = ?
     ORDER BY da.assigned_at DESC, da.assignment_id DESC`,
    [userId]
  );

  return rows;
};

// ADMIN: Assign an eligible pickup request to a volunteer.
//
// Locking order:
// listing -> requirement -> recipient -> pickup requests
// -> delivery assignments -> volunteer.
//
// Existing failed/cancelled assignments are retained as history.
export const assignPickupRequestToVolunteer = async (
  {
    pickupRequestId,
    volunteerId,
  },
  { dbPool = pool } = {}
) => {
  if (
    !isPositiveId(pickupRequestId) ||
    !isPositiveId(volunteerId)
  ) {
    throw createError(
      "Pickup request ID and volunteer ID must be positive integers.",
      400
    );
  }

  // Read relationship IDs before opening the transaction.
  // These values are revalidated after locking the parent rows.
  const [initialRequests] = await dbPool.execute(
    `
      SELECT
        pickup_request_id,
        listing_id,
        requirement_id,
        recipient_id
      FROM pickup_requests
      WHERE pickup_request_id = ?
      LIMIT 1
    `,
    [pickupRequestId]
  );

  if (initialRequests.length === 0) {
    return null;
  }

  const initialRequest = initialRequests[0];

  const connection = await dbPool.getConnection();

  let transactionStarted = false;
  let assignmentId;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Lock the food listing first.
    const [listings] = await connection.execute(
      `
        SELECT
          listing_id,
          donor_id,
          status,
          safe_until,
          available_from,
          unit,

          (available_from <= NOW()) AS is_available_now,
          (safe_until > NOW()) AS is_within_safety_window

        FROM food_listings
        WHERE listing_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initialRequest.listing_id]
    );

    if (listings.length === 0) {
      throw createError("Food listing not found.", 404);
    }

    const listing = listings[0];

    if (
      !["MATCHED", "PICKED_UP"].includes(listing.status) ||
      !Boolean(Number(listing.is_available_now)) ||
      !Boolean(Number(listing.is_within_safety_window))
    ) {
      throw createError(
        "This food listing is not eligible for delivery assignment.",
        409
      );
    }

    // 2. Lock and verify the linked requirement, when present.
    if (initialRequest.requirement_id !== null) {
      const [requirements] = await connection.execute(
        `
          SELECT
            requirement_id,
            recipient_id,
            status,
            needed_by,
            (needed_by > NOW()) AS is_within_need_window

          FROM recipient_requirements
          WHERE requirement_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [initialRequest.requirement_id]
      );

      if (requirements.length === 0) {
        throw createError(
          "Recipient requirement not found.",
          404
        );
      }

      const requirement = requirements[0];

      if (
        Number(requirement.recipient_id) !==
        Number(initialRequest.recipient_id)
      ) {
        throw createError(
          "Pickup request and recipient requirement do not match.",
          409
        );
      }

      if (
        !["OPEN", "PARTIALLY_FULFILLED"].includes(
          requirement.status
        ) ||
        !Boolean(Number(requirement.is_within_need_window))
      ) {
        throw createError(
          "The linked recipient requirement is not eligible for delivery.",
          409
        );
      }
    }

    // 3. Lock and verify the recipient.
    const [recipients] = await connection.execute(
      `
        SELECT
          ro.recipient_id,
          ro.user_id,
          ro.location_id,
          ro.verification_status,
          u.status AS user_status

        FROM recipient_organizations ro

        INNER JOIN users u
          ON u.user_id = ro.user_id

        WHERE ro.recipient_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initialRequest.recipient_id]
    );

    if (recipients.length === 0) {
      throw createError("Recipient profile not found.", 404);
    }

    const recipient = recipients[0];

    if (
      recipient.user_status !== "ACTIVE" ||
      recipient.verification_status !== "VERIFIED"
    ) {
      throw createError(
        "An active, verified recipient is required.",
        403
      );
    }

    // Verify donor eligibility.
    const [donors] = await connection.execute(
      `
        SELECT
          fd.donor_id,
          fd.location_id,
          fd.verification_status,
          u.status AS user_status

        FROM food_donors fd

        INNER JOIN users u
          ON u.user_id = fd.user_id

        WHERE fd.donor_id = ?
        LIMIT 1
      `,
      [listing.donor_id]
    );

    if (
      donors.length === 0 ||
      donors[0].verification_status !== "VERIFIED" ||
      donors[0].user_status !== "ACTIVE"
    ) {
      throw createError(
        "The food listing does not belong to an active, verified donor.",
        403
      );
    }

    // 4. Lock all pickup requests belonging to the listing
    // in ascending order, following expiry scheduler conventions.
    const [listingRequests] = await connection.execute(
      `
        SELECT
          pickup_request_id,
          listing_id,
          recipient_id,
          requirement_id,
          status

        FROM pickup_requests

        WHERE listing_id = ?

        ORDER BY pickup_request_id

        FOR UPDATE
      `,
      [listing.listing_id]
    );

    const request = listingRequests.find(
      (item) =>
        Number(item.pickup_request_id) === pickupRequestId
    );

    if (!request) {
      throw createError("Pickup request not found.", 404);
    }

    if (
  Number(request.recipient_id) !==
    Number(initialRequest.recipient_id) ||
  Number(request.requirement_id ?? 0) !==
    Number(initialRequest.requirement_id ?? 0)
) {
  throw createError(
    "Pickup request recipient or requirement changed unexpectedly.",
    409
  );
}

    if (request.status !== "PENDING") {
      throw createError(
        "Only PENDING pickup requests can be assigned.",
        409
      );
    }

    // 5. Lock historical assignments for all requests
    // belonging to this listing.
    const requestIds = listingRequests.map(
      (item) => item.pickup_request_id
    );

    const placeholders = requestIds.map(() => "?").join(", ");

    const [listingAssignments] = await connection.execute(
      `
        SELECT
          assignment_id,
          pickup_request_id,
          volunteer_id,
          status,
          pickup_started_at,
          picked_up_at,
          delivered_at

        FROM delivery_assignments

        WHERE pickup_request_id IN (${placeholders})

        ORDER BY pickup_request_id, assignment_id

        FOR UPDATE
      `,
      requestIds
    );

    const requestAssignments = listingAssignments.filter(
      (assignment) =>
        Number(assignment.pickup_request_id) === pickupRequestId
    );

    const activeAssignment = requestAssignments.some(
      (assignment) =>
        ["ASSIGNED", "IN_TRANSIT"].includes(assignment.status)
    );

    if (activeAssignment) {
      throw createError(
        "This pickup request already has an active delivery assignment.",
        409
      );
    }

    // Do not reassign food that was already collected or delivered.
    const previouslyCollected = requestAssignments.some(
      (assignment) =>
        assignment.picked_up_at !== null ||
        assignment.delivered_at !== null
    );

    if (previouslyCollected) {
      throw createError(
        "This pickup request cannot be reassigned after food collection.",
        409
      );
    }

    // 6. Lock the volunteer after pickup and assignment rows.
    const [volunteers] = await connection.execute(
      `
        SELECT
          v.volunteer_id,
          v.user_id,
          v.location_id,
          v.vehicle_type,
          v.availability_status,
          v.verification_status,
          u.status AS user_status

        FROM volunteers v

        INNER JOIN users u
          ON u.user_id = v.user_id

        WHERE v.volunteer_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [volunteerId]
    );

    if (volunteers.length === 0) {
      throw createError("Volunteer profile not found.", 404);
    }

    const volunteer = volunteers[0];

    if (
      volunteer.user_status !== "ACTIVE" ||
      volunteer.verification_status !== "VERIFIED"
    ) {
      throw createError(
        "Only active, verified volunteers can receive assignments.",
        403
      );
    }

    if (volunteer.availability_status !== "AVAILABLE") {
      throw createError(
        "The selected volunteer is not available.",
        409
      );
    }

    // Non-locking read avoids acquiring assignment locks after
    // the volunteer row and creating reverse lock-order conflicts.
    // The volunteer row lock serializes new assignments to this volunteer.
    const [otherActiveAssignments] = await connection.execute(
      `
        SELECT assignment_id
        FROM delivery_assignments
        WHERE volunteer_id = ?
          AND status IN ('ASSIGNED', 'IN_TRANSIT')
        ORDER BY assignment_id
        LIMIT 1
      `,
      [volunteerId]
    );

    if (otherActiveAssignments.length > 0) {
      throw createError(
        "The selected volunteer already has an active delivery assignment.",
        409
      );
    }

    // Calculate straight-line distance between donor and recipient.
    const [locationRows] = await connection.execute(
      `
        SELECT
          donor_location.latitude AS donor_latitude,
          donor_location.longitude AS donor_longitude,
          recipient_location.latitude AS recipient_latitude,
          recipient_location.longitude AS recipient_longitude

        FROM locations donor_location

        INNER JOIN locations recipient_location
          ON recipient_location.location_id = ?

        WHERE donor_location.location_id = ?
        LIMIT 1
      `,
      [
        recipient.location_id,
        donors[0].location_id,
      ]
    );

    const locations = locationRows[0];

    const distanceKm = locations
      ? calculateDistanceKm(
          locations.donor_latitude,
          locations.donor_longitude,
          locations.recipient_latitude,
          locations.recipient_longitude
        )
      : null;

    // 7. Create the assignment.
    const [insertResult] = await connection.execute(
      `
        INSERT INTO delivery_assignments (
          pickup_request_id,
          volunteer_id,
          distance_km,
          status
        )
        VALUES (?, ?, ?, 'ASSIGNED')
      `,
      [
        pickupRequestId,
        volunteerId,
        distanceKm,
      ]
    );

    assignmentId = insertResult.insertId;

    // Move the pickup request into the assigned state.
    const [requestUpdate] = await connection.execute(
      `
        UPDATE pickup_requests
        SET status = 'ASSIGNED'
        WHERE pickup_request_id = ?
          AND status = 'PENDING'
      `,
      [pickupRequestId]
    );

    if (requestUpdate.affectedRows !== 1) {
      throw createError(
        "Pickup request could not be assigned.",
        409
      );
    }

    // Mark volunteer BUSY.
    const [volunteerUpdate] = await connection.execute(
      `
        UPDATE volunteers
        SET availability_status = 'BUSY'
        WHERE volunteer_id = ?
          AND availability_status = 'AVAILABLE'
          AND verification_status = 'VERIFIED'
      `,
      [volunteerId]
    );

    if (volunteerUpdate.affectedRows !== 1) {
      throw createError(
        "Volunteer availability changed during assignment.",
        409
      );
    }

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

  return getDeliveryAssignmentById(assignmentId, { dbPool });
};

// VOLUNTEER: Start travelling to collect the assigned food.
// The assignment remains ASSIGNED until the food is collected.
export const startPickup = async (
  assignmentId,
  userId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(assignmentId)) {
    throw createError("Invalid delivery assignment ID.", 400);
  }

  if (!isPositiveId(userId)) {
    throw createError("Authentication is required.", 401);
  }

  // Read relationship IDs before starting the transaction.
  // Ownership and all statuses are revalidated after acquiring locks.
  const [initialAssignments] = await dbPool.execute(
    `
      SELECT
        da.assignment_id,
        da.pickup_request_id,
        da.volunteer_id,
        da.status AS assignment_status,

        pr.listing_id,
        pr.requirement_id,
        pr.recipient_id,

        v.user_id AS volunteer_user_id

      FROM delivery_assignments da

      INNER JOIN pickup_requests pr
        ON pr.pickup_request_id = da.pickup_request_id

      INNER JOIN volunteers v
        ON v.volunteer_id = da.volunteer_id

      WHERE da.assignment_id = ?
      LIMIT 1
    `,
    [assignmentId]
  );

  if (initialAssignments.length === 0) {
    return null;
  }

  const initial = initialAssignments[0];

  // Hide assignments belonging to another volunteer.
  if (Number(initial.volunteer_user_id) !== Number(userId)) {
    throw createError("Delivery assignment not found.", 404);
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Lock the food listing first.
    const [listings] = await connection.execute(
      `
        SELECT
          listing_id,
          status,
          available_from,
          safe_until,

          (available_from <= NOW()) AS is_available_now,
          (safe_until > NOW()) AS is_within_safety_window

        FROM food_listings

        WHERE listing_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.listing_id]
    );

    if (listings.length === 0) {
      throw createError("Food listing not found.", 404);
    }

    const listing = listings[0];

    if (
      !["MATCHED", "PICKED_UP"].includes(listing.status) ||
      !Boolean(Number(listing.is_available_now)) ||
      !Boolean(Number(listing.is_within_safety_window))
    ) {
      throw createError(
        "The food listing is no longer eligible for pickup.",
        409
      );
    }

    // 2. Lock the linked requirement, if present.
    if (initial.requirement_id !== null) {
      const [requirements] = await connection.execute(
        `
          SELECT
            requirement_id,
            recipient_id,
            status,
            (needed_by > NOW()) AS is_within_need_window

          FROM recipient_requirements

          WHERE requirement_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [initial.requirement_id]
      );

      if (requirements.length === 0) {
        throw createError("Recipient requirement not found.", 404);
      }

      const requirement = requirements[0];

      if (
        Number(requirement.recipient_id) !==
        Number(initial.recipient_id)
      ) {
        throw createError(
          "Pickup request and recipient requirement do not match.",
          409
        );
      }

      if (
        !["OPEN", "PARTIALLY_FULFILLED"].includes(requirement.status) ||
        !Boolean(Number(requirement.is_within_need_window))
      ) {
        throw createError(
          "The recipient requirement is no longer eligible.",
          409
        );
      }
    }

    // 3. Lock and verify recipient profile.
    const [recipients] = await connection.execute(
      `
        SELECT
          ro.recipient_id,
          ro.verification_status,
          u.status AS user_status

        FROM recipient_organizations ro

        INNER JOIN users u
          ON u.user_id = ro.user_id

        WHERE ro.recipient_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.recipient_id]
    );

    if (recipients.length === 0) {
      throw createError("Recipient profile not found.", 404);
    }

    if (
      recipients[0].user_status !== "ACTIVE" ||
      recipients[0].verification_status !== "VERIFIED"
    ) {
      throw createError(
        "The recipient must have an active, verified profile.",
        403
      );
    }

    // 4. Lock every pickup request for this listing
    // in ascending ID order, following expiry conventions.
    const [listingRequests] = await connection.execute(
      `
        SELECT
          pickup_request_id,
          listing_id,
          recipient_id,
          requirement_id,
          status

        FROM pickup_requests

        WHERE listing_id = ?

        ORDER BY pickup_request_id

        FOR UPDATE
      `,
      [listing.listing_id]
    );

    const request = listingRequests.find(
      (item) =>
        Number(item.pickup_request_id) ===
        Number(initial.pickup_request_id)
    );

    if (!request) {
      throw createError("Pickup request not found.", 404);
    }

    if (
  request.status !== "ASSIGNED" ||
  Number(request.recipient_id) !==
    Number(initial.recipient_id) ||
  Number(request.requirement_id ?? 0) !==
    Number(initial.requirement_id ?? 0)
) {
      throw createError(
        "Only a valid ASSIGNED pickup request can be started.",
        409
      );
    }

    // 5. Lock all delivery assignments for the listing's
    // requests in the same order used by the expiry scheduler.
    const requestIds = listingRequests.map(
      (item) => item.pickup_request_id
    );

    const placeholders = requestIds.map(() => "?").join(", ");

    const [assignments] = await connection.execute(
      `
        SELECT
          assignment_id,
          pickup_request_id,
          volunteer_id,
          status,
          pickup_started_at,
          picked_up_at,
          delivered_at

        FROM delivery_assignments

        WHERE pickup_request_id IN (${placeholders})

        ORDER BY pickup_request_id, assignment_id

        FOR UPDATE
      `,
      requestIds
    );

    const assignment = assignments.find(
      (item) =>
        Number(item.assignment_id) === Number(assignmentId)
    );

    if (!assignment) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      Number(assignment.volunteer_id) !==
      Number(initial.volunteer_id)
    ) {
      throw createError(
        "Delivery assignment volunteer changed unexpectedly.",
        409
      );
    }

    if (
      assignment.status !== "ASSIGNED" ||
      assignment.pickup_started_at !== null ||
      assignment.picked_up_at !== null ||
      assignment.delivered_at !== null
    ) {
      throw createError(
        "This pickup assignment has already started or is no longer active.",
        409
      );
    }

    // 6. Lock the assigned volunteer after assignment rows.
    const [volunteers] = await connection.execute(
      `
        SELECT
          v.volunteer_id,
          v.user_id,
          v.availability_status,
          v.verification_status,
          u.status AS user_status

        FROM volunteers v

        INNER JOIN users u
          ON u.user_id = v.user_id

        WHERE v.volunteer_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [assignment.volunteer_id]
    );

    if (volunteers.length === 0) {
      throw createError("Volunteer profile not found.", 404);
    }

    const volunteer = volunteers[0];

    if (
      Number(volunteer.user_id) !== Number(userId)
    ) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      volunteer.user_status !== "ACTIVE" ||
      volunteer.verification_status !== "VERIFIED"
    ) {
      throw createError(
        "An active, verified volunteer account is required.",
        403
      );
    }

    if (volunteer.availability_status !== "BUSY") {
      throw createError(
        "Volunteer availability is inconsistent with this active assignment. Administrative review is required.",
        409
      );
    }

    // Record the pickup start timestamp.
    // Keep the assignment status ASSIGNED until collection.
    const [updateResult] = await connection.execute(
      `
        UPDATE delivery_assignments

        SET pickup_started_at = NOW()

        WHERE assignment_id = ?
          AND status = 'ASSIGNED'
          AND pickup_started_at IS NULL
          AND picked_up_at IS NULL
          AND delivered_at IS NULL
      `,
      [assignmentId]
    );

    if (updateResult.affectedRows !== 1) {
      throw createError(
        "Pickup could not be started.",
        409
      );
    }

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

  return getDeliveryAssignmentById(assignmentId, { dbPool });
};

// VOLUNTEER: Confirm that the food has actually been collected.
// Moves the assignment into IN_TRANSIT and updates pickup/listing history.
export const confirmPickup = async (
  assignmentId,
  userId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(assignmentId)) {
    throw createError("Invalid delivery assignment ID.", 400);
  }

  if (!isPositiveId(userId)) {
    throw createError("Authentication is required.", 401);
  }

  // Read relationship IDs before opening the transaction.
  // All ownership and status information is revalidated after locking.
  const [initialAssignments] = await dbPool.execute(
    `
      SELECT
        da.assignment_id,
        da.pickup_request_id,
        da.volunteer_id,

        pr.listing_id,
        pr.requirement_id,
        pr.recipient_id,

        v.user_id AS volunteer_user_id

      FROM delivery_assignments da

      INNER JOIN pickup_requests pr
        ON pr.pickup_request_id = da.pickup_request_id

      INNER JOIN volunteers v
        ON v.volunteer_id = da.volunteer_id

      WHERE da.assignment_id = ?
      LIMIT 1
    `,
    [assignmentId]
  );

  if (initialAssignments.length === 0) {
    return null;
  }

  const initial = initialAssignments[0];

  if (Number(initial.volunteer_user_id) !== Number(userId)) {
    throw createError("Delivery assignment not found.", 404);
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Lock the food listing first.
    const [listings] = await connection.execute(
      `
        SELECT
          listing_id,
          status,
          safe_until,
          (safe_until > NOW()) AS is_within_safety_window

        FROM food_listings

        WHERE listing_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.listing_id]
    );

    if (listings.length === 0) {
      throw createError("Food listing not found.", 404);
    }

    const listing = listings[0];

    if (
      !["MATCHED", "PICKED_UP"].includes(listing.status) ||
      !Boolean(Number(listing.is_within_safety_window))
    ) {
      throw createError(
        "Food cannot be collected because the listing is outside its eligible safety period.",
        409
      );
    }

    // 2. Lock the linked recipient requirement, when present.
    if (initial.requirement_id !== null) {
      const [requirements] = await connection.execute(
        `
          SELECT
            requirement_id,
            recipient_id,
            status

          FROM recipient_requirements

          WHERE requirement_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [initial.requirement_id]
      );

      if (requirements.length === 0) {
        throw createError("Recipient requirement not found.", 404);
      }

      if (
        Number(requirements[0].recipient_id) !==
          Number(initial.recipient_id) ||
        !["OPEN", "PARTIALLY_FULFILLED"].includes(
          requirements[0].status
        )
      ) {
        throw createError(
          "The linked recipient requirement is no longer eligible.",
          409
        );
      }
    }

    // 3. Lock and verify the recipient.
    const [recipients] = await connection.execute(
      `
        SELECT
          ro.recipient_id,
          ro.verification_status,
          u.status AS user_status

        FROM recipient_organizations ro

        INNER JOIN users u
          ON u.user_id = ro.user_id

        WHERE ro.recipient_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.recipient_id]
    );

    if (recipients.length === 0) {
      throw createError("Recipient profile not found.", 404);
    }

    if (
      recipients[0].user_status !== "ACTIVE" ||
      recipients[0].verification_status !== "VERIFIED"
    ) {
      throw createError(
        "An active, verified recipient is required.",
        403
      );
    }

    // 4. Lock all pickup requests for the listing in ascending order.
    const [listingRequests] = await connection.execute(
      `
        SELECT
          pickup_request_id,
          listing_id,
          recipient_id,
          requirement_id,
          status

        FROM pickup_requests

        WHERE listing_id = ?

        ORDER BY pickup_request_id

        FOR UPDATE
      `,
      [listing.listing_id]
    );

    const request = listingRequests.find(
      (item) =>
        Number(item.pickup_request_id) ===
        Number(initial.pickup_request_id)
    );

    if (!request) {
      throw createError("Pickup request not found.", 404);
    }

    if (
        request.status !== "ASSIGNED" ||
        Number(request.recipient_id) !==
            Number(initial.recipient_id) ||
        Number(request.requirement_id ?? 0) !==
            Number(initial.requirement_id ?? 0)
        ) {
      throw createError(
        "Only an ASSIGNED pickup request can be collected.",
        409
      );
    }

    // 5. Lock delivery assignments in the expiry scheduler's order.
    const requestIds = listingRequests.map(
      (item) => item.pickup_request_id
    );

    const placeholders = requestIds.map(() => "?").join(", ");

    const [assignments] = await connection.execute(
      `
        SELECT
          assignment_id,
          pickup_request_id,
          volunteer_id,
          status,
          pickup_started_at,
          picked_up_at,
          delivered_at

        FROM delivery_assignments

        WHERE pickup_request_id IN (${placeholders})

        ORDER BY pickup_request_id, assignment_id

        FOR UPDATE
      `,
      requestIds
    );

    const assignment = assignments.find(
      (item) =>
        Number(item.assignment_id) === Number(assignmentId)
    );

    if (!assignment) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      Number(assignment.volunteer_id) !==
      Number(initial.volunteer_id)
    ) {
      throw createError(
        "Delivery assignment volunteer changed unexpectedly.",
        409
      );
    }

    if (
      assignment.status !== "ASSIGNED" ||
      assignment.pickup_started_at === null ||
      assignment.picked_up_at !== null ||
      assignment.delivered_at !== null
    ) {
      throw createError(
        "Pickup must be started before confirming food collection.",
        409
      );
    }

    // 6. Lock and verify the assigned volunteer.
    const [volunteers] = await connection.execute(
      `
        SELECT
          v.volunteer_id,
          v.user_id,
          v.availability_status,
          v.verification_status,
          u.status AS user_status

        FROM volunteers v

        INNER JOIN users u
          ON u.user_id = v.user_id

        WHERE v.volunteer_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [assignment.volunteer_id]
    );

    if (volunteers.length === 0) {
      throw createError("Volunteer profile not found.", 404);
    }

    const volunteer = volunteers[0];

    if (Number(volunteer.user_id) !== Number(userId)) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      volunteer.user_status !== "ACTIVE" ||
      volunteer.verification_status !== "VERIFIED"
    ) {
      throw createError(
        "An active, verified volunteer is required.",
        403
      );
    }

    if (volunteer.availability_status !== "BUSY") {
      throw createError(
        "Volunteer availability is inconsistent with this assignment.",
        409
      );
    }

    // 7. Record successful food collection.
    const [assignmentUpdate] = await connection.execute(
      `
        UPDATE delivery_assignments

        SET status = 'IN_TRANSIT',
            picked_up_at = NOW()

        WHERE assignment_id = ?
          AND status = 'ASSIGNED'
          AND pickup_started_at IS NOT NULL
          AND picked_up_at IS NULL
          AND delivered_at IS NULL
      `,
      [assignmentId]
    );

    if (assignmentUpdate.affectedRows !== 1) {
      throw createError(
        "Food collection could not be confirmed.",
        409
      );
    }

    // 8. Update the pickup request.
    const [requestUpdate] = await connection.execute(
      `
        UPDATE pickup_requests

        SET status = 'PICKED_UP'

        WHERE pickup_request_id = ?
          AND status = 'ASSIGNED'
      `,
      [initial.pickup_request_id]
    );

    if (requestUpdate.affectedRows !== 1) {
      throw createError(
        "Pickup request status could not be updated.",
        409
      );
    }

    // 9. Change MATCHED listing to PICKED_UP only once.
    // Other pickup requests for this listing retain their own states.
    if (listing.status === "MATCHED") {
      const [listingUpdate] = await connection.execute(
        `
          UPDATE food_listings

          SET status = 'PICKED_UP'

          WHERE listing_id = ?
            AND status = 'MATCHED'
        `,
        [listing.listing_id]
      );

      if (listingUpdate.affectedRows !== 1) {
        throw createError(
          "Food listing status could not be updated.",
          409
        );
      }

      // Record listing status history in the same transaction.
      await connection.execute(
        `
          INSERT INTO food_listing_status_history (
            listing_id,
            previous_status,
            new_status,
            reason,
            changed_by_user_id
          )

          VALUES (?, ?, ?, ?, ?)
        `,
        [
          listing.listing_id,
          "MATCHED",
          "PICKED_UP",
          "FOOD_COLLECTED",
          userId,
        ]
      );
    }

    // Volunteer remains BUSY during transportation.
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

  return getDeliveryAssignmentById(assignmentId, { dbPool });
};

// VOLUNTEER: Confirm successful delivery to the recipient.
// Assignment, pickup request, transaction, requirement and listing
// updates are committed atomically.
export const completeDelivery = async (
  assignmentId,
  userId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveId(assignmentId)) {
    throw createError("Invalid delivery assignment ID.", 400);
  }

  if (!isPositiveId(userId)) {
    throw createError("Authentication is required.", 401);
  }

  // Read relationship IDs before opening the transaction.
  // Ownership and all statuses are revalidated after acquiring locks.
  const [initialAssignments] = await dbPool.execute(
    `
      SELECT
        da.assignment_id,
        da.pickup_request_id,
        da.volunteer_id,

        pr.listing_id,
        pr.requirement_id,
        pr.recipient_id,

        v.user_id AS volunteer_user_id

      FROM delivery_assignments da

      INNER JOIN pickup_requests pr
        ON pr.pickup_request_id = da.pickup_request_id

      INNER JOIN volunteers v
        ON v.volunteer_id = da.volunteer_id

      WHERE da.assignment_id = ?
      LIMIT 1
    `,
    [assignmentId]
  );

  if (initialAssignments.length === 0) {
    return null;
  }

  const initial = initialAssignments[0];

  if (Number(initial.volunteer_user_id) !== Number(userId)) {
    throw createError("Delivery assignment not found.", 404);
  }

  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Lock the listing first.
    const [listings] = await connection.execute(
      `
        SELECT
        listing_id,
        status

        FROM food_listings

        WHERE listing_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.listing_id]
    );

    if (listings.length === 0) {
      throw createError("Food listing not found.", 404);
    }

    const listing = listings[0];

    if (listing.status !== "PICKED_UP") {
        throw createError(
        "Delivery cannot be completed because the food listing is not in PICKED_UP status.",
            409
        );
    }

    // 2. Lock the associated requirement, when present.
    let requirement = null;

    if (initial.requirement_id !== null) {
      const [requirements] = await connection.execute(
        `
          SELECT
            requirement_id,
            recipient_id,
            quantity_required,
            status

          FROM recipient_requirements

          WHERE requirement_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [initial.requirement_id]
      );

      if (requirements.length === 0) {
        throw createError(
          "Recipient requirement not found.",
          404
        );
      }

      requirement = requirements[0];

      if (
        Number(requirement.recipient_id) !==
          Number(initial.recipient_id) ||
        !["OPEN", "PARTIALLY_FULFILLED"].includes(
          requirement.status
        )
      ) {
        throw createError(
          "The linked recipient requirement is not eligible for delivery completion.",
          409
        );
      }
    }

    // 3. Lock and verify the recipient.
    const [recipients] = await connection.execute(
      `
        SELECT
          ro.recipient_id,
          ro.verification_status,
          u.status AS user_status

        FROM recipient_organizations ro

        INNER JOIN users u
          ON u.user_id = ro.user_id

        WHERE ro.recipient_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.recipient_id]
    );

    if (recipients.length === 0) {
      throw createError("Recipient profile not found.", 404);
    }

    if (
      recipients[0].user_status !== "ACTIVE" ||
      recipients[0].verification_status !== "VERIFIED"
    ) {
      throw createError(
        "An active, verified recipient is required.",
        403
      );
    }

    // 4. Lock every pickup request for this listing.
    const [listingRequests] = await connection.execute(
      `
        SELECT
          pickup_request_id,
          listing_id,
          recipient_id,
          requirement_id,
          requested_quantity,
          status

        FROM pickup_requests

        WHERE listing_id = ?

        ORDER BY pickup_request_id

        FOR UPDATE
      `,
      [listing.listing_id]
    );

    const request = listingRequests.find(
      (item) =>
        Number(item.pickup_request_id) ===
        Number(initial.pickup_request_id)
    );

    if (!request) {
      throw createError("Pickup request not found.", 404);
    }

   if (
        request.status !== "PICKED_UP" ||
        Number(request.recipient_id) !==
            Number(initial.recipient_id) ||
        Number(request.requirement_id ?? 0) !==
            Number(initial.requirement_id ?? 0)
        ) {
      throw createError(
        "Only a PICKED_UP request can be marked DELIVERED.",
        409
      );
    }

    // 5. Lock all delivery assignments for the listing,
    // maintaining the established expiry scheduler order.
    const requestIds = listingRequests.map(
      (item) => item.pickup_request_id
    );

    const placeholders = requestIds.map(() => "?").join(", ");

    const [assignments] = await connection.execute(
      `
        SELECT
          assignment_id,
          pickup_request_id,
          volunteer_id,
          status,
          pickup_started_at,
          picked_up_at,
          delivered_at

        FROM delivery_assignments

        WHERE pickup_request_id IN (${placeholders})

        ORDER BY pickup_request_id, assignment_id

        FOR UPDATE
      `,
      requestIds
    );

    const assignment = assignments.find(
      (item) =>
        Number(item.assignment_id) === Number(assignmentId)
    );

    if (!assignment) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      Number(assignment.volunteer_id) !==
      Number(initial.volunteer_id)
    ) {
      throw createError(
        "Delivery assignment volunteer changed unexpectedly.",
        409
      );
    }

    if (
      assignment.status !== "IN_TRANSIT" ||
      assignment.pickup_started_at === null ||
      assignment.picked_up_at === null ||
      assignment.delivered_at !== null
    ) {
      throw createError(
        "Only an IN_TRANSIT delivery with recorded food collection can be completed.",
        409
      );
    }

    // 6. Lock and verify the assigned volunteer.
    const [volunteers] = await connection.execute(
      `
        SELECT
          v.volunteer_id,
          v.user_id,
          v.availability_status,
          v.verification_status,
          u.status AS user_status

        FROM volunteers v

        INNER JOIN users u
          ON u.user_id = v.user_id

        WHERE v.volunteer_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [assignment.volunteer_id]
    );

    if (volunteers.length === 0) {
      throw createError("Volunteer profile not found.", 404);
    }

    const volunteer = volunteers[0];

    if (Number(volunteer.user_id) !== Number(userId)) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      volunteer.user_status !== "ACTIVE" ||
      volunteer.verification_status !== "VERIFIED"
    ) {
      throw createError(
        "An active, verified volunteer account is required.",
        403
      );
    }

    if (volunteer.availability_status !== "BUSY") {
      throw createError(
        "Volunteer availability is inconsistent with the active delivery.",
        409
      );
    }

    // 7. Prevent duplicate transactions for the pickup request.
    const [existingTransactions] = await connection.execute(
      `
        SELECT transaction_id

        FROM transactions

        WHERE pickup_request_id = ?

        LIMIT 1
        FOR UPDATE
      `,
      [request.pickup_request_id]
    );

    if (existingTransactions.length > 0) {
      throw createError(
        "A transaction already exists for this pickup request.",
        409
      );
    }

    // 8. Mark the delivery assignment DELIVERED.
    const [assignmentUpdate] = await connection.execute(
      `
        UPDATE delivery_assignments

        SET status = 'DELIVERED',
            delivered_at = NOW()

        WHERE assignment_id = ?
          AND status = 'IN_TRANSIT'
          AND picked_up_at IS NOT NULL
          AND delivered_at IS NULL
      `,
      [assignmentId]
    );

    if (assignmentUpdate.affectedRows !== 1) {
      throw createError(
        "Delivery assignment could not be completed.",
        409
      );
    }

    // 9. Mark the pickup request DELIVERED.
    const [requestUpdate] = await connection.execute(
      `
        UPDATE pickup_requests

        SET status = 'DELIVERED'

        WHERE pickup_request_id = ?
          AND status = 'PICKED_UP'
      `,
      [request.pickup_request_id]
    );

    if (requestUpdate.affectedRows !== 1) {
      throw createError(
        "Pickup request could not be marked delivered.",
        409
      );
    }

    // 10. Create exactly one completed redistribution transaction.
    const [transactionInsert] = await connection.execute(
      `
        INSERT INTO transactions (
          listing_id,
          recipient_id,
          pickup_request_id,
          quantity,
          unit,
          transaction_type,
          status,
          completed_at
        )

        SELECT
          fl.listing_id,
          pr.recipient_id,
          pr.pickup_request_id,
          pr.requested_quantity,
          fl.unit,
          'REDISTRIBUTION',
          'COMPLETED',
          NOW()

        FROM pickup_requests pr

        INNER JOIN food_listings fl
          ON fl.listing_id = pr.listing_id

        WHERE pr.pickup_request_id = ?
          AND pr.status = 'DELIVERED'
      `,
      [request.pickup_request_id]
    );
        if (transactionInsert.affectedRows !== 1) {
      throw createError(
        "Redistribution transaction could not be recorded.",
        409
      );
    }

    // 11. Recalculate linked recipient requirement fulfillment.
    if (requirement !== null) {
      const [deliveredQuantities] = await connection.execute(
        `
          SELECT
            COALESCE(SUM(requested_quantity), 0)
              AS delivered_quantity

          FROM pickup_requests

          WHERE requirement_id = ?
            AND status = 'DELIVERED'
        `,
        [requirement.requirement_id]
      );

      const deliveredQuantity = Number(
        deliveredQuantities[0]?.delivered_quantity || 0
      );

      const requiredQuantity = Number(
        requirement.quantity_required
      );

      const newRequirementStatus =
        deliveredQuantity >= requiredQuantity
          ? "FULFILLED"
          : "PARTIALLY_FULFILLED";

      // Avoid unnecessary updates when the requirement already
     // has the correct fulfillment status.
        if (requirement.status !== newRequirementStatus) {
            const [requirementUpdate] = await connection.execute(
                `
                UPDATE recipient_requirements

                SET status = ?

                WHERE requirement_id = ?
                    AND status IN ('OPEN', 'PARTIALLY_FULFILLED')
                `,
                [
                newRequirementStatus,
                requirement.requirement_id,
                ]
            );

            if (requirementUpdate.affectedRows !== 1) {
                throw createError(
                "Recipient requirement status could not be updated.",
                409
                );
            }
        }
    }

    // 12. Determine whether all non-cancelled pickup requests
    // for this listing have now been delivered.
    const allListingRequestsDelivered = listingRequests
      .filter((item) => item.status !== "CANCELLED")
      .every((item) =>
        Number(item.pickup_request_id) ===
        Number(request.pickup_request_id)
          ? true
          : item.status === "DELIVERED"
      );

    if (allListingRequestsDelivered) {
      const [listingUpdate] = await connection.execute(
        `
          UPDATE food_listings

          SET status = 'DELIVERED'

          WHERE listing_id = ?
            AND status = 'PICKED_UP'
        `,
        [listing.listing_id]
      );

      if (listingUpdate.affectedRows !== 1) {
        throw createError(
          "Food listing could not be marked delivered.",
          409
        );
      }

      // Record the final listing transition atomically.
      await connection.execute(
        `
          INSERT INTO food_listing_status_history (
            listing_id,
            previous_status,
            new_status,
            reason,
            changed_by_user_id
          )

          VALUES (?, ?, ?, ?, ?)
        `,
        [
          listing.listing_id,
          "PICKED_UP",
          "DELIVERED",
          "ALL_PICKUP_REQUESTS_DELIVERED",
          userId,
        ]
      );
    }

    // 13. Recalculate volunteer availability.
    // Do not mark the volunteer AVAILABLE if another active
    // assignment exists, including assignments on other listings.
    const [otherActiveAssignments] = await connection.execute(
      `
        SELECT assignment_id

        FROM delivery_assignments

        WHERE volunteer_id = ?
          AND assignment_id <> ?
          AND status IN ('ASSIGNED', 'IN_TRANSIT')

        ORDER BY assignment_id
        LIMIT 1
      `,
      [
        volunteer.volunteer_id,
        assignmentId,
      ]
    );

    const newAvailabilityStatus =
      otherActiveAssignments.length > 0
        ? "BUSY"
        : "AVAILABLE";

    // Update only when availability actually changes.
        if (volunteer.availability_status !== newAvailabilityStatus) {
        const [availabilityUpdate] = await connection.execute(
            `
            UPDATE volunteers

            SET availability_status = ?

            WHERE volunteer_id = ?
            `,
            [
            newAvailabilityStatus,
            volunteer.volunteer_id,
            ]
        );

        if (availabilityUpdate.affectedRows !== 1) {
            throw createError(
            "Volunteer availability could not be updated.",
            409
        );
    }
}

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }

    if (error.code === "ER_DUP_ENTRY") {
      throw createError(
        "A transaction already exists for this pickup request.",
        409
      );
    }

    throw error;
  } finally {
    connection.release();
  }

  return getDeliveryAssignmentById(assignmentId, { dbPool });
};

// Resolve a delivery assignment before food has been collected.
// Used by volunteer failure reports and ADMIN cancellations.
const resolveDeliveryAssignment = async (
  {
    assignmentId,
    userId,
    reason,
    resolutionStatus,
    isAdmin = false,
    dbPool = pool,
  }
) => {
  if (!isPositiveId(assignmentId)) {
    throw createError("Invalid delivery assignment ID.", 400);
  }

  if (!isPositiveId(userId)) {
    throw createError("Authentication is required.", 401);
  }

  const resolutionReason =
    typeof reason === "string" ? reason.trim() : "";

  if (
    resolutionReason.length < 5 ||
    resolutionReason.length > 255
  ) {
    throw createError(
      "Resolution reason must contain between 5 and 255 characters.",
      400
    );
  }

  if (!["FAILED", "CANCELLED"].includes(resolutionStatus)) {
    throw createError("Invalid assignment resolution status.", 400);
  }

  // Read relationship IDs before starting the transaction.
  const [initialAssignments] = await dbPool.execute(
    `
      SELECT
        da.assignment_id,
        da.pickup_request_id,
        da.volunteer_id,
        da.status AS assignment_status,
        da.picked_up_at,
        da.delivered_at,

        pr.listing_id,
        pr.requirement_id,
        pr.recipient_id,
        pr.status AS pickup_status,

        v.user_id AS volunteer_user_id

      FROM delivery_assignments da

      INNER JOIN pickup_requests pr
        ON pr.pickup_request_id = da.pickup_request_id

      INNER JOIN volunteers v
        ON v.volunteer_id = da.volunteer_id

      WHERE da.assignment_id = ?
      LIMIT 1
    `,
    [assignmentId]
  );

  if (initialAssignments.length === 0) {
    return null;
  }

  const initial = initialAssignments[0];

  // Volunteers can resolve only their own assignments.
  if (
    !isAdmin &&
    Number(initial.volunteer_user_id) !== Number(userId)
  ) {
    throw createError("Delivery assignment not found.", 404);
  }

  const connection = await dbPool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Lock the food listing first.
    const [listings] = await connection.execute(
      `
        SELECT
          listing_id,
          donor_id,
          status,
          safe_until,
          (safe_until > NOW()) AS is_within_safety_window

        FROM food_listings

        WHERE listing_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.listing_id]
    );

    if (listings.length === 0) {
      throw createError("Food listing not found.", 404);
    }

    const listing = listings[0];

    // 2. Lock the linked requirement, if present.
    let requirement = null;

    if (initial.requirement_id !== null) {
      const [requirements] = await connection.execute(
        `
          SELECT
            requirement_id,
            recipient_id,
            status,
            needed_by,
            (needed_by > NOW()) AS is_within_need_window

          FROM recipient_requirements

          WHERE requirement_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [initial.requirement_id]
      );

      if (requirements.length === 0) {
        throw createError("Recipient requirement not found.", 404);
      }

      requirement = requirements[0];

      if (
        Number(requirement.recipient_id) !==
        Number(initial.recipient_id)
      ) {
        throw createError(
          "Pickup request requirement relationship is inconsistent.",
          409
        );
      }
    }

    // 3. Lock and inspect the recipient.
    const [recipients] = await connection.execute(
      `
        SELECT
          ro.recipient_id,
          ro.verification_status,
          u.status AS user_status

        FROM recipient_organizations ro

        INNER JOIN users u
          ON u.user_id = ro.user_id

        WHERE ro.recipient_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [initial.recipient_id]
    );

    if (recipients.length === 0) {
      throw createError("Recipient profile not found.", 404);
    }

    const recipient = recipients[0];

    // 4. Lock and verify the donor.
    const [donors] = await connection.execute(
      `
        SELECT
          fd.donor_id,
          fd.verification_status,
          u.status AS user_status

        FROM food_donors fd

        INNER JOIN users u
          ON u.user_id = fd.user_id

        WHERE fd.donor_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [listing.donor_id]
    );

    if (donors.length === 0) {
      throw createError("Food donor profile not found.", 404);
    }

    const donor = donors[0];

    // 5. Lock all pickup requests belonging to the listing.
    const [listingRequests] = await connection.execute(
      `
        SELECT
          pickup_request_id,
          listing_id,
          recipient_id,
          requirement_id,
          status

        FROM pickup_requests

        WHERE listing_id = ?

        ORDER BY pickup_request_id

        FOR UPDATE
      `,
      [listing.listing_id]
    );

    const request = listingRequests.find(
      (item) =>
        Number(item.pickup_request_id) ===
        Number(initial.pickup_request_id)
    );

    if (!request) {
      throw createError("Pickup request not found.", 404);
    }

    if (
      Number(request.recipient_id) !==
        Number(initial.recipient_id) ||
      Number(request.requirement_id ?? 0) !==
        Number(initial.requirement_id ?? 0)
    ) {
      throw createError(
        "Pickup request relationship changed unexpectedly.",
        409
      );
    }

    if (request.status !== "ASSIGNED") {
      throw createError(
        "Only an ASSIGNED pickup request can be resolved.",
        409
      );
    }

    // 6. Lock all assignments for the listing.
    const requestIds = listingRequests.map(
      (item) => item.pickup_request_id
    );

    const placeholders = requestIds.map(() => "?").join(", ");

    const [assignments] = await connection.execute(
      `
        SELECT
          assignment_id,
          pickup_request_id,
          volunteer_id,
          status,
          pickup_started_at,
          picked_up_at,
          delivered_at

        FROM delivery_assignments

        WHERE pickup_request_id IN (${placeholders})

        ORDER BY pickup_request_id, assignment_id

        FOR UPDATE
      `,
      requestIds
    );

    const assignment = assignments.find(
      (item) =>
        Number(item.assignment_id) === Number(assignmentId)
    );

    if (!assignment) {
      throw createError("Delivery assignment not found.", 404);
    }

    if (
      Number(assignment.volunteer_id) !==
      Number(initial.volunteer_id)
    ) {
      throw createError(
        "Delivery assignment volunteer changed unexpectedly.",
        409
      );
    }

    // Food must not have been collected.
    // pickup_started_at is permitted because travel can fail
    // before actual collection.
    if (
      assignment.status !== "ASSIGNED" ||
      assignment.picked_up_at !== null ||
      assignment.delivered_at !== null
    ) {
      throw createError(
        "Only an ASSIGNED delivery without food collection can be resolved.",
        409
      );
    }

    // 7. Lock the volunteer after assignment records.
    const [volunteers] = await connection.execute(
      `
        SELECT
          volunteer_id,
          user_id,
          availability_status

        FROM volunteers

        WHERE volunteer_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [assignment.volunteer_id]
    );

    if (volunteers.length === 0) {
      throw createError("Volunteer profile not found.", 404);
    }

    const volunteer = volunteers[0];

    if (
      Number(volunteer.user_id) !==
      Number(initial.volunteer_user_id)
    ) {
      throw createError(
        "Delivery assignment volunteer changed unexpectedly.",
        409
      );
    }

    if (
      !isAdmin &&
      Number(volunteer.user_id) !== Number(userId)
    ) {
      throw createError("Delivery assignment not found.", 404);
    }

    // 8. Update assignment status and resolution metadata.
    const [assignmentUpdate] = await connection.execute(
      `
        UPDATE delivery_assignments

        SET status = ?,
            resolved_at = NOW(),
            resolution_reason = ?,
            resolved_by_user_id = ?

        WHERE assignment_id = ?
          AND status = 'ASSIGNED'
          AND picked_up_at IS NULL
          AND delivered_at IS NULL
          AND resolved_at IS NULL
      `,
      [
        resolutionStatus,
        resolutionReason,
        userId,
        assignmentId,
      ]
    );

    if (assignmentUpdate.affectedRows !== 1) {
      throw createError(
        "Delivery assignment could not be resolved.",
        409
      );
    }

    // 9. Decide whether the pickup request can be reassigned.
    const listingEligible =
      ["MATCHED", "PICKED_UP"].includes(listing.status) &&
      Number(listing.is_within_safety_window) === 1;

    const requirementEligible =
      requirement === null ||
      (
        ["OPEN", "PARTIALLY_FULFILLED"].includes(
          requirement.status
        ) &&
        Number(requirement.is_within_need_window) === 1
      );

    const recipientEligible =
      recipient.user_status === "ACTIVE" &&
      recipient.verification_status === "VERIFIED";

    const donorEligible =
      donor.user_status === "ACTIVE" &&
      donor.verification_status === "VERIFIED";

    const canReassign =
      listingEligible &&
      requirementEligible &&
      recipientEligible &&
      donorEligible;

    const nextPickupStatus = canReassign
      ? "PENDING"
      : "CANCELLED";

    // A failed/cancelled assignment is historical.
    // The pickup request itself remains active when reassignment
    // is possible; otherwise its reservation is released.
    const [requestUpdate] = await connection.execute(
      `
        UPDATE pickup_requests

        SET status = ?

        WHERE pickup_request_id = ?
          AND status = 'ASSIGNED'
      `,
      [
        nextPickupStatus,
        request.pickup_request_id,
      ]
    );

    if (requestUpdate.affectedRows !== 1) {
      throw createError(
        "Pickup request could not be updated after assignment resolution.",
        409
      );
    }

    // 10. If the request was cancelled, check whether a safe
    // MATCHED listing can be reopened.
    if (
      nextPickupStatus === "CANCELLED" &&
      listing.status === "MATCHED" &&
      Number(listing.is_within_safety_window) === 1
    ) {
      const [activeRequests] = await connection.execute(
        `
          SELECT COUNT(*) AS active_count

          FROM pickup_requests

          WHERE listing_id = ?
            AND status <> 'CANCELLED'
        `,
        [listing.listing_id]
      );

      if (Number(activeRequests[0]?.active_count || 0) === 0) {
        const [listingUpdate] = await connection.execute(
          `
            UPDATE food_listings

            SET status = 'AVAILABLE'

            WHERE listing_id = ?
              AND status = 'MATCHED'
              AND safe_until > NOW()
          `,
          [listing.listing_id]
        );

        if (listingUpdate.affectedRows === 1) {
          await connection.execute(
            `
              INSERT INTO food_listing_status_history (
                listing_id,
                previous_status,
                new_status,
                reason,
                changed_by_user_id
              )

              VALUES (?, ?, ?, ?, ?)
            `,
            [
              listing.listing_id,
              "MATCHED",
              "AVAILABLE",
              resolutionStatus === "FAILED"
                ? "DELIVERY_ASSIGNMENT_FAILED"
                : "DELIVERY_ASSIGNMENT_CANCELLED",
              userId,
            ]
          );
        }
      }
    }

    // 11. Recalculate volunteer availability.
    const [otherActiveAssignments] = await connection.execute(
      `
        SELECT assignment_id

        FROM delivery_assignments

        WHERE volunteer_id = ?
          AND status IN ('ASSIGNED', 'IN_TRANSIT')

        ORDER BY assignment_id
        LIMIT 1
      `,
      [volunteer.volunteer_id]
    );

    const newAvailabilityStatus =
      otherActiveAssignments.length > 0
        ? "BUSY"
        : volunteer.availability_status === "BUSY"
          ? "AVAILABLE"
          : volunteer.availability_status;

    if (
      volunteer.availability_status !== newAvailabilityStatus
    ) {
      const [availabilityUpdate] = await connection.execute(
        `
          UPDATE volunteers

          SET availability_status = ?

          WHERE volunteer_id = ?
        `,
        [
          newAvailabilityStatus,
          volunteer.volunteer_id,
        ]
      );

      if (availabilityUpdate.affectedRows !== 1) {
        throw createError(
          "Volunteer availability could not be updated.",
          409
        );
      }
    }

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

  return getDeliveryAssignmentById(assignmentId, { dbPool });
};


// VOLUNTEER: Report that an assigned pickup cannot be completed.
// The food must not have been collected.
export const failDeliveryAssignment = async (
  assignmentId,
  userId,
  reason,
  { dbPool = pool } = {}
) => {
  return resolveDeliveryAssignment({
    assignmentId,
    userId,
    reason,
    resolutionStatus: "FAILED",
    isAdmin: false,
    dbPool,
  });
};


// ADMIN: Cancel an assignment before food collection.
export const cancelDeliveryAssignment = async (
  assignmentId,
  adminUserId,
  reason,
  { dbPool = pool, isAdmin = false } = {}
) => {
  if (!isAdmin) {
    throw createError(
      "Administrator access is required to cancel an assignment.",
      403
    );
  }

  return resolveDeliveryAssignment({
    assignmentId,
    userId: adminUserId,
    reason,
    resolutionStatus: "CANCELLED",
    isAdmin: true,
    dbPool,
  });
};
