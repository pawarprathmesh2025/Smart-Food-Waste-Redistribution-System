
import pool from "../config/db.js";

const PICKUP_SELECT = `
  SELECT
    pr.pickup_request_id,
    pr.listing_id,
    pr.recipient_id,
    pr.requirement_id,
    pr.requested_quantity,
    pr.requested_at,
    pr.scheduled_pickup_at,
    pr.status,

    ro.user_id AS recipient_user_id,
    ro.organization_name AS recipient_name,

    fl.status AS listing_status,
    fl.safe_until,

    fi.food_item_id,
    fi.food_name,
    fc.category_id,
    fc.category_name,

    fd.organization_name AS donor_name,

    rr.status AS requirement_status,
    rr.urgency,
    rr.needed_by

  FROM pickup_requests pr

  INNER JOIN recipient_organizations ro
    ON ro.recipient_id = pr.recipient_id

  INNER JOIN food_listings fl
    ON fl.listing_id = pr.listing_id

  INNER JOIN food_items fi
    ON fi.food_item_id = fl.food_item_id

  INNER JOIN food_categories fc
    ON fc.category_id = fi.category_id

  INNER JOIN food_donors fd
    ON fd.donor_id = fl.donor_id

  LEFT JOIN recipient_requirements rr
    ON rr.requirement_id = pr.requirement_id
`;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isPositiveSafeInteger = (value) =>
  Number.isSafeInteger(value) && value > 0;

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const roundToTwo = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const isValidQuantity = (value) => {
  const quantity = Number(value);

  return (
    Number.isFinite(quantity) &&
    quantity > 0 &&
    quantity <= 99999999.99 &&
    Math.abs(quantity * 100 - Math.round(quantity * 100)) <
      0.000001
  );
};

// Retrieve one pickup request with its related listing,
// donor, recipient and requirement details.
export const getPickupRequestById = async (
  pickupRequestId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveSafeInteger(pickupRequestId)) {
    throw createError("Invalid pickup request ID.", 400);
  }

  const [rows] = await dbPool.execute(
    `${PICKUP_SELECT}
     WHERE pr.pickup_request_id = ?
     LIMIT 1`,
    [pickupRequestId]
  );

  return rows[0] || null;
};

// Retrieve pickup requests belonging to the authenticated recipient.
export const getPickupRequestsByUserId = async (
  userId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveSafeInteger(userId)) {
    throw createError("Invalid authenticated user ID.", 401);
  }

  const [rows] = await dbPool.execute(
    `${PICKUP_SELECT}
     WHERE ro.user_id = ?
     ORDER BY pr.requested_at DESC, pr.pickup_request_id DESC`,
    [userId]
  );

  return rows;
};

// ADMIN: Retrieve all pickup requests.
export const getAllPickupRequests = async (
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${PICKUP_SELECT}
     ORDER BY pr.requested_at DESC, pr.pickup_request_id DESC`
  );

  return rows;
};

// Create a pickup request and reserve quantity transactionally.
// The authenticated user must own an active, verified recipient profile.
export const createPickupRequest = async (
  {
    userId,
    listingId,
    requirementId,
    requestedQuantity,
    scheduledPickupAt = null,
  },
  { dbPool = pool } = {}
) => {
  if (!isPositiveSafeInteger(userId)) {
    throw createError("Authentication is required.", 401);
  }

  if (
    !isPositiveSafeInteger(listingId) ||
    !isPositiveSafeInteger(requirementId)
  ) {
    throw createError(
      "Listing ID and requirement ID must be positive integers.",
      400
    );
  }

  if (!isValidQuantity(requestedQuantity)) {
    throw createError("Invalid requested quantity.", 400);
  }

  const quantity = roundToTwo(Number(requestedQuantity));
  const connection = await dbPool.getConnection();

  let transactionStarted = false;
  let pickupRequestId;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Lock the listing first.
    // This serializes allocations for the same listing and
    // follows the listing-first locking convention of expiry maintenance.
    const [listings] = await connection.execute(
      `
        SELECT
          fl.listing_id,
          fl.donor_id,
          fl.food_item_id,
          fl.quantity,
          fl.unit,
          fl.available_from,
          fl.safe_until,
          fl.status,

          fi.category_id,

          fd.verification_status AS donor_verification_status,
          u.status AS donor_user_status,

          (fl.available_from <= NOW()) AS is_available_now,
          (fl.safe_until > NOW()) AS is_within_safety_window

        FROM food_listings fl

        INNER JOIN food_items fi
          ON fi.food_item_id = fl.food_item_id

        INNER JOIN food_donors fd
          ON fd.donor_id = fl.donor_id

        INNER JOIN users u
          ON u.user_id = fd.user_id

        WHERE fl.listing_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [listingId]
    );

    if (listings.length === 0) {
      throw createError("Food listing not found.", 404);
    }

    const listing = listings[0];

    if (
      listing.donor_verification_status !== "VERIFIED" ||
      listing.donor_user_status !== "ACTIVE"
    ) {
      throw createError(
        "Food listing does not belong to an active, verified donor.",
        403
      );
    }

    if (!["AVAILABLE", "MATCHED"].includes(listing.status)) {
      throw createError(
        "This food listing is not eligible for pickup.",
        409
      );
    }

    if (
      !Boolean(Number(listing.is_available_now)) ||
      !Boolean(Number(listing.is_within_safety_window))
    ) {
      throw createError(
        "This food listing is outside its availability or safety period.",
        409
      );
    }

    // 3. Lock and verify the selected recipient requirement.
    const [requirements] = await connection.execute(
      `
        SELECT
          rr.requirement_id,
          rr.recipient_id,
          rr.category_id,
          rr.food_item_id,
          rr.quantity_required,
          rr.unit,
          rr.needed_by,
          rr.status,

          (rr.needed_by > NOW()) AS is_within_need_window

        FROM recipient_requirements rr

        WHERE rr.requirement_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [requirementId]
    );

    if (requirements.length === 0) {
      throw createError("Recipient requirement not found.", 404);
    }

    const requirement = requirements[0];
    // 2. Lock and verify the recipient profile.
    const [recipients] = await connection.execute(
      `
        SELECT
          ro.recipient_id,
          ro.verification_status,
          u.status AS user_status

        FROM recipient_organizations ro

        INNER JOIN users u
          ON u.user_id = ro.user_id

        WHERE ro.user_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [userId]
    );

    if (recipients.length === 0) {
      throw createError(
        "Recipient profile not found.",
        404
      );
    }

    const recipient = recipients[0];

    if (recipient.user_status !== "ACTIVE") {
      throw createError(
        "An active recipient account is required.",
        403
      );
    }

    if (recipient.verification_status !== "VERIFIED") {
      throw createError(
        "Your recipient profile must be verified before requesting food.",
        403
      );
    }

    if (
      Number(requirement.recipient_id) !==
      Number(recipient.recipient_id)
    ) {
      throw createError(
        "This requirement does not belong to your recipient profile.",
        403
      );
    }

    if (
      !["OPEN", "PARTIALLY_FULFILLED"].includes(
        requirement.status
      )
    ) {
      throw createError(
        "This requirement is not open for additional pickup requests.",
        409
      );
    }

    if (!Boolean(Number(requirement.is_within_need_window))) {
      throw createError(
        "The recipient requirement deadline has passed.",
        409
      );
    }

    // Legacy partially fulfilled requirements must have at least
    // one linked delivered pickup request. Their historical
    // unlinked requests cannot safely establish fulfillment.
    if (requirement.status === "PARTIALLY_FULFILLED") {
      const [deliveredRequests] = await connection.execute(
        `
          SELECT pickup_request_id
          FROM pickup_requests
          WHERE requirement_id = ?
            AND status = 'DELIVERED'
          LIMIT 1
        `,
        [requirementId]
      );

      if (deliveredRequests.length === 0) {
        throw createError(
          "This partially fulfilled requirement needs verified linked delivery history before another allocation.",
          409
        );
      }
    }

    // 4. Check food compatibility.
    const exactItemMatches =
      requirement.food_item_id === null ||
      Number(requirement.food_item_id) ===
        Number(listing.food_item_id);

    if (
      Number(requirement.category_id) !==
        Number(listing.category_id) ||
      !exactItemMatches
    ) {
      throw createError(
        "The food listing does not match the selected recipient requirement.",
        400
      );
    }

    // 5. Units must be compatible before quantities are compared.
    if (
      String(requirement.unit).trim().toLowerCase() !==
      String(listing.unit).trim().toLowerCase()
    ) {
      throw createError(
        "The listing unit does not match the recipient requirement unit.",
        400
      );
    }

    // 6. Validate an optional scheduled pickup against both deadlines.
    if (scheduledPickupAt !== null) {
      const [listingScheduleChecks] = await connection.execute(
        `
          SELECT
            (
              ? > NOW()
              AND ? >= available_from
              AND ? < safe_until
            ) AS is_valid_schedule

          FROM food_listings
          WHERE listing_id = ?
        `,
        [
          scheduledPickupAt,
          scheduledPickupAt,
          scheduledPickupAt,
          listingId,
        ]
      );

      if (
        !Boolean(
          Number(listingScheduleChecks[0]?.is_valid_schedule)
        )
      ) {
        throw createError(
          "Scheduled pickup must be in the future, within the listing availability window, and before its food safety deadline.",
          400
        );
      }

      const [requirementScheduleChecks] =
        await connection.execute(
          `
            SELECT (? <= needed_by) AS is_valid_schedule
            FROM recipient_requirements
            WHERE requirement_id = ?
          `,
          [scheduledPickupAt, requirementId]
        );

      if (
        !Boolean(
          Number(requirementScheduleChecks[0]?.is_valid_schedule)
        )
      ) {
        throw createError(
          "Scheduled pickup must be on or before the recipient's required-by deadline.",
          400
        );
      }
    }

    // 7. Calculate the remaining listing quantity.
    // All non-cancelled requests reserve or consume quantity.
    const [listingAllocations] = await connection.execute(
      `
        SELECT
          COALESCE(SUM(requested_quantity), 0)
            AS reserved_quantity

        FROM pickup_requests

        WHERE listing_id = ?
          AND status <> 'CANCELLED'
      `,
      [listingId]
    );

    const listingQuantity = toNumber(listing.quantity);
    const listingReserved = toNumber(
      listingAllocations[0].reserved_quantity
    );

    const remainingListingQuantity = roundToTwo(
      listingQuantity - listingReserved
    );

    if (remainingListingQuantity <= 0) {
      throw createError(
        "No unallocated quantity remains in this food listing.",
        409
      );
    }

    if (quantity > remainingListingQuantity) {
      throw createError(
        `Requested quantity exceeds the remaining listing quantity of ${remainingListingQuantity} ${listing.unit}.`,
        409
      );
    }

    // 8. Calculate the remaining requirement quantity.
    const [requirementAllocations] = await connection.execute(
      `
        SELECT
          COALESCE(SUM(requested_quantity), 0)
            AS allocated_quantity

        FROM pickup_requests

        WHERE requirement_id = ?
          AND status <> 'CANCELLED'
      `,
      [requirementId]
    );

    const requiredQuantity = toNumber(
      requirement.quantity_required
    );

    const alreadyAllocated = toNumber(
      requirementAllocations[0].allocated_quantity
    );

    const remainingRequirementQuantity = roundToTwo(
      requiredQuantity - alreadyAllocated
    );

    if (remainingRequirementQuantity <= 0) {
      throw createError(
        "No unallocated quantity remains in this recipient requirement.",
        409
      );
    }

    if (quantity > remainingRequirementQuantity) {
      throw createError(
        `Requested quantity exceeds the remaining requirement quantity of ${remainingRequirementQuantity} ${requirement.unit}.`,
        409
      );
    }

    // 9. Create the pickup request.
    const [insertResult] = await connection.execute(
      `
        INSERT INTO pickup_requests (
          listing_id,
          recipient_id,
          requirement_id,
          requested_quantity,
          scheduled_pickup_at,
          status
        )
        VALUES (?, ?, ?, ?, ?, 'PENDING')
      `,
      [
        listingId,
        recipient.recipient_id,
        requirementId,
        quantity,
        scheduledPickupAt,
      ]
    );

    pickupRequestId = insertResult.insertId;

    // 10. Change AVAILABLE to MATCHED.
    // MATCHED may still have remaining quantity for another request.
    if (listing.status === "AVAILABLE") {
      const [updateResult] = await connection.execute(
        `
          UPDATE food_listings
          SET status = 'MATCHED'
          WHERE listing_id = ?
            AND status = 'AVAILABLE'
        `,
        [listingId]
      );

      if (updateResult.affectedRows !== 1) {
        throw new Error(
          "Could not update the food listing status."
        );
      }

      // Maintain the existing listing audit-history convention.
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
          listingId,
          "AVAILABLE",
          "MATCHED",
          "PICKUP_REQUEST_CREATED",
          userId,
        ]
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

  return getPickupRequestById(pickupRequestId, { dbPool });
};

// Cancel a recipient-owned PENDING pickup request.
// Assigned or started pickups must be handled through the
// operational delivery workflow rather than recipient cancellation.
export const cancelPickupRequest = async (
  pickupRequestId,
  userId,
  { dbPool = pool } = {}
) => {
  if (!isPositiveSafeInteger(pickupRequestId)) {
    throw createError("Invalid pickup request ID.", 400);
  }

  if (!isPositiveSafeInteger(userId)) {
    throw createError("Authentication is required.", 401);
  }

  // Read the listing and requirement IDs before locking rows.
  const [initialRequests] = await dbPool.execute(
    `
      SELECT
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

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Keep the same listing-first lock ordering used by
    // pickup creation and automatic listing expiry.
    const [listings] = await connection.execute(
      `
        SELECT listing_id, status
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

    // Lock the requirement too, so a concurrent allocation
    // cannot calculate a stale remaining requirement quantity.
    if (initialRequest.requirement_id !== null) {
      await connection.execute(
        `
          SELECT requirement_id
          FROM recipient_requirements
          WHERE requirement_id = ?
          LIMIT 1
          FOR UPDATE
        `,
        [initialRequest.requirement_id]
      );
    }

    // Lock the recipient profile after the requirement.
const [recipients] = await connection.execute(
  `
    SELECT recipient_id, user_id
    FROM recipient_organizations
    WHERE recipient_id = ?
    LIMIT 1
    FOR UPDATE
  `,
  [initialRequest.recipient_id]
);

if (recipients.length === 0) {
  throw createError("Recipient profile not found.", 404);
}

const recipientProfile = recipients[0];



    // Lock and re-read the pickup request after its parent rows.
    const [requests] = await connection.execute(
      `
        SELECT
          pr.pickup_request_id,
          pr.listing_id,
          pr.requirement_id,
          pr.recipient_id,
          pr.status,
          ro.user_id

        FROM pickup_requests pr

        INNER JOIN recipient_organizations ro
          ON ro.recipient_id = pr.recipient_id

        WHERE pr.pickup_request_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [pickupRequestId]
    );

    if (requests.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const request = requests[0];

    if (Number(recipientProfile.user_id) !== Number(userId)) {
  throw createError(
    "Pickup request not found for this recipient.",
    404
  );
}

    if (request.status !== "PENDING") {
      throw createError(
        "Only PENDING pickup requests can be cancelled by the recipient.",
        409
      );
    }

    // Release the reservation by cancelling the request.
    const [cancelResult] = await connection.execute(
      `
        UPDATE pickup_requests
        SET status = 'CANCELLED'
        WHERE pickup_request_id = ?
          AND status = 'PENDING'
      `,
      [pickupRequestId]
    );

    if (cancelResult.affectedRows !== 1) {
      throw createError(
        "Pickup request could not be cancelled.",
        409
      );
    }

    // Check whether any active requests remain for this listing.
    const [activeRequests] = await connection.execute(
      `
        SELECT COUNT(*) AS active_count
        FROM pickup_requests
        WHERE listing_id = ?
          AND status <> 'CANCELLED'
      `,
      [request.listing_id]
    );

    const listing = listings[0];

    // When all requests are cancelled, make a still-safe MATCHED
    // listing available again and record the reverse transition.
    if (
      Number(activeRequests[0].active_count) === 0 &&
      listing.status === "MATCHED"
    ) {
      const [reopenResult] = await connection.execute(
        `
          UPDATE food_listings
          SET status = 'AVAILABLE'
          WHERE listing_id = ?
            AND status = 'MATCHED'
            AND safe_until > NOW()
        `,
        [request.listing_id]
      );

      if (reopenResult.affectedRows === 1) {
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
            request.listing_id,
            "MATCHED",
            "AVAILABLE",
            "PICKUP_REQUEST_CANCELLED",
            userId,
          ]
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

  return getPickupRequestById(pickupRequestId, { dbPool });
};
