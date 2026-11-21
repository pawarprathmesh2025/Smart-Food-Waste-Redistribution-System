import pool from "../config/db.js";

/**
 * Find expired listings and safely expire those that have not
 * entered pickup/delivery in progress.
 *
 * dryRun defaults to true: inspect the planned changes without
 * modifying any database records.
 */
export function assessExpirySafety({
  requests = [],
  assignments = [],
} = {}) {
  const pickupInProgressOrComplete = requests.some((request) =>
    ["PICKED_UP", "DELIVERED"].includes(request.status)
  );

        const deliveryInProgressOrComplete = assignments.some(
        (assignment) =>
          ["IN_TRANSIT", "DELIVERED"].includes(assignment.status) ||
          (
            assignment.status === "ASSIGNED" &&
            assignment.pickup_started_at != null
          ) ||
          assignment.picked_up_at != null ||
          assignment.delivered_at != null
      );

  if (pickupInProgressOrComplete || deliveryInProgressOrComplete) {
    return {
      canExpire: false,
      reason:
        "Pickup or delivery has started/completed; manual review required.",
    };
  }

  return {
    canExpire: true,
    reason: null,
  };
}


export async function expireStaleListings({
  dryRun = true,
  dbPool = pool,
  listingIds,
} = {}) {
  // Reject invalid filters before acquiring a database connection.
  if (
    listingIds !== undefined &&
    (!Array.isArray(listingIds) ||
      listingIds.some(
        (id) => !Number.isSafeInteger(id) || id <= 0
      ))
  ) {
    throw new TypeError(
      "listingIds must be an array of positive safe integers."
    );
  }

  const connection = await dbPool.getConnection();
  const planned = [];
  const skipped = [];
  const expired = [];

  try {
    await connection.beginTransaction();

    let candidatesSql = `
      SELECT listing_id, status, safe_until
      FROM food_listings
      WHERE status IN ('AVAILABLE', 'MATCHED')
        AND safe_until <= NOW()
    `;
    const listingParams = [];

    if (listingIds !== undefined) {
      if (listingIds.length === 0) {
        candidatesSql += " AND 1 = 0";
      } else {
        const placeholders = listingIds.map(() => "?").join(", ");
        candidatesSql += ` AND listing_id IN (${placeholders})`;
        listingParams.push(...listingIds);
      }
    }

    candidatesSql += " ORDER BY listing_id FOR UPDATE";

    const [listings] =
      listingParams.length > 0
        ? await connection.execute(candidatesSql, listingParams)
        : await connection.query(candidatesSql);


    for (const listing of listings) {
      const [requests] = await connection.execute(
        `SELECT pickup_request_id, status
         FROM pickup_requests
         WHERE listing_id = ?
         ORDER BY pickup_request_id
         FOR UPDATE`,
        [listing.listing_id]
      );

      const assignments = [];

      for (const request of requests) {
        const [rows] = await connection.execute(
         `SELECT
            assignment_id,
            volunteer_id,
            status,
            pickup_started_at,
            picked_up_at,
            delivered_at
           FROM delivery_assignments
           WHERE pickup_request_id = ?
           ORDER BY assignment_id
           FOR UPDATE`,
          [request.pickup_request_id]
        );

        assignments.push(...rows);
}
      // Never automatically expire a listing if pickup or delivery
      // has started or completed.
      const expirySafety = assessExpirySafety({
        requests,
        assignments,
      });

      if (!expirySafety.canExpire) {
        skipped.push({
          listingId: listing.listing_id,
          reason: expirySafety.reason,
        });
        continue;
      }
      const pickupRequestIds = requests
        .filter((request) =>
          ["PENDING", "ASSIGNED"].includes(request.status)
        )
        .map((request) => request.pickup_request_id);

      const assignmentIds = assignments
        .filter(
          (assignment) =>
            assignment.status === "ASSIGNED" &&
            assignment.pickup_started_at === null &&
            assignment.picked_up_at === null &&
            assignment.delivered_at === null
        )
        .map((assignment) => assignment.assignment_id);

      const plan = {
        listingId: listing.listing_id,
        previousStatus: listing.status,
        safeUntil: listing.safe_until,
        pickupRequestIdsToCancel: pickupRequestIds,
        assignmentIdsToCancel: assignmentIds,
        newStatus: "EXPIRED",
      };

      planned.push(plan);

      if (dryRun) {
        continue;
      }

    // Cancel only assignments that have not started.
    // Preserve resolution metadata for system-generated cancellation.
        for (const assignmentId of assignmentIds) {
          const [assignmentUpdate] = await connection.execute(
            `UPDATE delivery_assignments
            SET status = 'CANCELLED',
                resolved_at = NOW(),
                resolution_reason = 'LISTING_EXPIRED',
                resolved_by_user_id = NULL
            WHERE assignment_id = ?
              AND status = 'ASSIGNED'
              AND pickup_started_at IS NULL
              AND picked_up_at IS NULL
              AND delivered_at IS NULL`,
            [assignmentId]
          );

          if (assignmentUpdate.affectedRows !== 1) {
            throw new Error(
              `Could not cancel delivery assignment ${assignmentId}.`
            );
          }
        }

      // Recalculate availability for volunteers whose assignments
// were automatically cancelled.
const affectedVolunteerIds = [
  ...new Set(
    assignments
      .filter((assignment) =>
        assignmentIds.includes(assignment.assignment_id)
      )
      .map((assignment) => Number(assignment.volunteer_id))
  ),
].sort((a, b) => a - b);

for (const volunteerId of affectedVolunteerIds) {
  // Lock volunteer after listing, pickup requests and assignments.
  const [volunteers] = await connection.execute(
    `SELECT volunteer_id, availability_status
     FROM volunteers
     WHERE volunteer_id = ?
     LIMIT 1
     FOR UPDATE`,
    [volunteerId]
  );

  if (volunteers.length === 0) {
    throw new Error(
      `Volunteer ${volunteerId} not found during expiry processing.`
    );
  }

  const volunteer = volunteers[0];

  // Check whether the volunteer has another active assignment.
  // This is deliberately a non-locking read after locking the
  // volunteer row.
  const [otherActiveAssignments] = await connection.execute(
    `SELECT assignment_id
     FROM delivery_assignments
     WHERE volunteer_id = ?
       AND status IN ('ASSIGNED', 'IN_TRANSIT')
     ORDER BY assignment_id
     LIMIT 1`,
    [volunteerId]
  );

  // Preserve OFFLINE status when there are no other assignments.
      const newAvailabilityStatus =
        otherActiveAssignments.length > 0
          ? "BUSY"
          : volunteer.availability_status === "BUSY"
            ? "AVAILABLE"
            : volunteer.availability_status;

      if (volunteer.availability_status !== newAvailabilityStatus) {
        const [availabilityUpdate] = await connection.execute(
          `UPDATE volunteers
          SET availability_status = ?
          WHERE volunteer_id = ?`,
          [newAvailabilityStatus, volunteerId]
        );

        if (availabilityUpdate.affectedRows !== 1) {
          throw new Error(
            `Could not update availability for volunteer ${volunteerId}.`
          );
        }
      }
    }

      // Cancel pending/unstarted pickup requests.
      for (const requestId of pickupRequestIds) {
        await connection.execute(
          `UPDATE pickup_requests
           SET status = 'CANCELLED'
           WHERE pickup_request_id = ?
             AND status IN ('PENDING', 'ASSIGNED')`,
          [requestId]
        );
      }
      // Expire the listing while retaining its history.
      const [updateResult] = await connection.execute(
        `UPDATE food_listings
         SET status = 'EXPIRED'
         WHERE listing_id = ?
           AND status IN ('AVAILABLE', 'MATCHED')
           AND safe_until <= NOW()`,
        [listing.listing_id]
      );

      if (updateResult.affectedRows !== 1) {
        throw new Error(
          `Could not expire listing ${listing.listing_id}; transaction rolled back.`
        );
      }

      // Record the status transition in the same transaction.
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
          listing.listing_id,
          listing.status,
          "EXPIRED",
          "SAFE_UNTIL_PASSED",
          null,
        ]
      );

      expired.push(listing.listing_id);
    } // End of the listing loop

    if (dryRun) {
      // No data changes are retained during a dry run.
      await connection.rollback();
    } else {
      await connection.commit();
    }

    return {
      dryRun,
      candidatesFound: listings.length,
      eligibleListings: planned,
      expiredListingIds: expired,
      skippedListings: skipped,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
