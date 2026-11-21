
import pool from "../config/db.js";

const URGENCY_RANK = {
  CRITICAL: 1,
  HIGH: 2,
  MEDIUM: 3,
  LOW: 4,
};

const EARTH_RADIUS_KM = 6371;

// Convert database numeric values into safe JavaScript numbers.
const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const roundToTwo = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isPositiveSafeInteger = (value) =>
  Number.isSafeInteger(value) && value > 0;

// Calculate straight-line distance between two coordinates.
// Returns null when either location has incomplete coordinates.
export const calculateDistanceKm = (
  latitude1,
  longitude1,
  latitude2,
  longitude2
) => {
  const coordinates = [
    latitude1,
    longitude1,
    latitude2,
    longitude2,
  ];

  if (
    coordinates.some(
      (coordinate) =>
        coordinate === null ||
        coordinate === undefined ||
        !Number.isFinite(Number(coordinate))
    )
  ) {
    return null;
  }

  const lat1 = Number(latitude1);
  const lon1 = Number(longitude1);
  const lat2 = Number(latitude2);
  const lon2 = Number(longitude2);

  if (
    Math.abs(lat1) > 90 ||
    Math.abs(lat2) > 90 ||
    Math.abs(lon1) > 180 ||
    Math.abs(lon2) > 180
  ) {
    return null;
  }

  const toRadians = (degrees) =>
    (degrees * Math.PI) / 180;

  const deltaLatitude = toRadians(lat2 - lat1);
  const deltaLongitude = toRadians(lon2 - lon1);

  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(deltaLongitude / 2) ** 2;

  const boundedA = Math.min(1, Math.max(0, a));

  const centralAngle =
    2 *
    Math.atan2(
      Math.sqrt(boundedA),
      Math.sqrt(1 - boundedA)
    );

  return roundToTwo(EARTH_RADIUS_KM * centralAngle);
};

// Sort recommendations by urgency, distance and required deadline.
// Missing distance values are placed after known distances.
const sortRecommendations = (first, second) => {
  const urgencyDifference =
    URGENCY_RANK[first.urgency] -
    URGENCY_RANK[second.urgency];

  if (urgencyDifference !== 0) {
    return urgencyDifference;
  }

  if (first.distanceKm !== null && second.distanceKm === null) {
    return -1;
  }

  if (first.distanceKm === null && second.distanceKm !== null) {
    return 1;
  }

  if (
    first.distanceKm !== null &&
    second.distanceKm !== null &&
    first.distanceKm !== second.distanceKm
  ) {
    return first.distanceKm - second.distanceKm;
  }

  return (
    new Date(first.neededBy).getTime() -
    new Date(second.neededBy).getTime()
  );
};

// Find suitable recipient requirements for a food listing.
// This function only retrieves and calculates recommendations.
// It does not create pickup requests or modify database records.
export const getMatchingRecommendations = async (
  listingId,
  {
    dbPool = pool,
    limit = 20,
    userId,
    role,
  } = {}
) => {
  if (!isPositiveSafeInteger(listingId)) {
    throw createError(
      "Listing ID must be a positive safe integer.",
      400
    );
  }

  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw createError(
      "Matching result limit must be between 1 and 100.",
      400
    );
  }

  // Step 1: Retrieve the listing and calculate its remaining quantity.
  const [listings] = await dbPool.execute(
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

        fd.organization_name AS donor_name,
        fd.user_id AS donor_user_id,
        fd.verification_status AS donor_verification_status,
        du.status AS donor_user_status,

        fi.food_name,
        fi.category_id,
        fc.category_name,

        dl.latitude AS donor_latitude,
        dl.longitude AS donor_longitude,

        COALESCE(allocation.reserved_quantity, 0)
          AS reserved_quantity,

        fl.quantity -
          COALESCE(allocation.reserved_quantity, 0)
          AS remaining_quantity,

        (fl.available_from <= NOW())
          AS is_available_now,

        (fl.safe_until > NOW())
          AS is_within_safety_window

      FROM food_listings fl

      INNER JOIN food_donors fd
        ON fd.donor_id = fl.donor_id

      INNER JOIN users du
        ON du.user_id = fd.user_id

      INNER JOIN food_items fi
        ON fi.food_item_id = fl.food_item_id

      INNER JOIN food_categories fc
        ON fc.category_id = fi.category_id

      INNER JOIN locations dl
        ON dl.location_id = fd.location_id

      LEFT JOIN (
        SELECT
          listing_id,
          SUM(requested_quantity) AS reserved_quantity
        FROM pickup_requests
        WHERE status <> 'CANCELLED'
        GROUP BY listing_id
      ) allocation
        ON allocation.listing_id = fl.listing_id

      WHERE fl.listing_id = ?
      LIMIT 1
    `,
    [listingId]
  );

  if (listings.length === 0) {
    throw createError("Food listing not found.", 404);
  }

  const listing = listings[0];

  // Enforce access when recommendations are requested through the API.
// ADMIN can inspect any listing.
// DONOR can inspect only their own listing.
if (role !== undefined) {
  const normalizedRole = String(role).trim().toUpperCase();

  if (!["ADMIN", "DONOR"].includes(normalizedRole)) {
    throw createError(
      "You are not allowed to access matching recommendations.",
      403
    );
  }

  if (!isPositiveSafeInteger(userId)) {
    throw createError(
      "Authentication is required.",
      401
    );
  }

  if (
    normalizedRole === "DONOR" &&
    Number(listing.donor_user_id) !== Number(userId)
  ) {
    throw createError(
      "Matching recommendations not found for this listing.",
      404
    );
  }
}

  // Step 2: Check donor eligibility.
  if (
    listing.donor_verification_status !== "VERIFIED" ||
    listing.donor_user_status !== "ACTIVE"
  ) {
    throw createError(
      "Only listings from active, verified donors can be matched.",
      403
    );
  }

  // Step 3: Check listing lifecycle and expiry.
  if (!["AVAILABLE", "MATCHED"].includes(listing.status)) {
    throw createError(
      "This food listing is not eligible for matching.",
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

  const listingQuantity = toNumber(listing.quantity);
  const reservedQuantity = toNumber(
    listing.reserved_quantity
  );

  const remainingQuantity = roundToTwo(
    listingQuantity - reservedQuantity
  );

  if (
    !Number.isFinite(listingQuantity) ||
    listingQuantity <= 0 ||
    remainingQuantity <= 0
  ) {
    throw createError(
      "This food listing has no unallocated quantity remaining.",
      409
    );
  }

  // Step 4: Retrieve compatible, active recipient requirements.
  //
  // Existing PARTIALLY_FULFILLED requirements are included only
  // when at least one linked request has been delivered.
  // This avoids guessing fulfillment quantities for legacy records.
  const [requirements] = await dbPool.execute(
    `
      SELECT
        rr.requirement_id,
        rr.recipient_id,
        rr.category_id,
        rr.food_item_id,
        rr.quantity_required,
        rr.unit,
        rr.urgency,
        rr.needed_by,
        rr.status AS requirement_status,

        ro.organization_name AS recipient_name,
        ro.verification_status AS recipient_verification_status,

        ru.status AS recipient_user_status,

        rc.category_name AS requirement_category,
        rfi.food_name AS required_food_name,

        rl.address AS recipient_address,
        rl.area AS recipient_area,
        rl.city AS recipient_city,
        rl.state AS recipient_state,
        rl.latitude AS recipient_latitude,
        rl.longitude AS recipient_longitude,

        COALESCE(req_allocation.allocated_quantity, 0)
          AS allocated_quantity,

        rr.quantity_required -
          COALESCE(req_allocation.allocated_quantity, 0)
          AS remaining_requirement_quantity

      FROM recipient_requirements rr

      INNER JOIN recipient_organizations ro
        ON ro.recipient_id = rr.recipient_id

      INNER JOIN users ru
        ON ru.user_id = ro.user_id

      INNER JOIN food_categories rc
        ON rc.category_id = rr.category_id

      LEFT JOIN food_items rfi
        ON rfi.food_item_id = rr.food_item_id

      LEFT JOIN locations rl
        ON rl.location_id = ro.location_id

      LEFT JOIN (
        SELECT
          requirement_id,
          SUM(requested_quantity) AS allocated_quantity
        FROM pickup_requests
        WHERE
          requirement_id IS NOT NULL
          AND status <> 'CANCELLED'
        GROUP BY requirement_id
      ) req_allocation
        ON req_allocation.requirement_id = rr.requirement_id

      WHERE
        rr.status IN ('OPEN', 'PARTIALLY_FULFILLED')

        AND rr.needed_by > NOW()

        AND ro.verification_status = 'VERIFIED'
        AND ru.status = 'ACTIVE'

        AND rr.category_id = ?
        AND (
          rr.food_item_id IS NULL
          OR rr.food_item_id = ?
        )

        AND LOWER(TRIM(rr.unit)) = LOWER(TRIM(?))

        AND (
          rr.status = 'OPEN'
          OR EXISTS (
            SELECT 1
            FROM pickup_requests delivered_request
            WHERE
              delivered_request.requirement_id =
                rr.requirement_id
              AND delivered_request.status = 'DELIVERED'
          )
        )

      ORDER BY rr.requirement_id ASC
    `,
    [
      listing.category_id,
      listing.food_item_id,
      listing.unit,
    ]
  );

  // Step 5: Calculate remaining demand and rank recommendations.
  const recommendations = requirements
    .map((requirement) => {
      const requiredQuantity = toNumber(
        requirement.quantity_required
      );

      const allocatedQuantity = toNumber(
        requirement.allocated_quantity
      );

      const remainingRequirementQuantity = roundToTwo(
        requiredQuantity - allocatedQuantity
      );

      if (
        !Number.isFinite(requiredQuantity) ||
        requiredQuantity <= 0 ||
        remainingRequirementQuantity <= 0
      ) {
        return null;
      }

      const distanceKm = calculateDistanceKm(
        listing.donor_latitude,
        listing.donor_longitude,
        requirement.recipient_latitude,
        requirement.recipient_longitude
      );

      const recommendedQuantity = roundToTwo(
        Math.min(
          remainingQuantity,
          remainingRequirementQuantity
        )
      );

      if (recommendedQuantity <= 0) {
        return null;
      }

      return {
        requirementId: requirement.requirement_id,
        recipientId: requirement.recipient_id,
        recipientName: requirement.recipient_name,

        categoryId: requirement.category_id,
        categoryName: requirement.requirement_category,

        foodItemId: requirement.food_item_id,
        requiredFoodName: requirement.required_food_name,

        compatibility:
          requirement.food_item_id === null
            ? "CATEGORY"
            : "EXACT_FOOD_ITEM",

        requiredQuantity,
        allocatedQuantity,
        remainingRequirementQuantity,

        recommendedQuantity,
        unit: requirement.unit,

        urgency: requirement.urgency,
        requirementStatus: requirement.requirement_status,
        neededBy: requirement.needed_by,

        distanceKm,

        recipientLocation: {
          address: requirement.recipient_address,
          area: requirement.recipient_area,
          city: requirement.recipient_city,
          state: requirement.recipient_state,
          latitude: requirement.recipient_latitude,
          longitude: requirement.recipient_longitude,
        },
      };
    })
    .filter(Boolean)
    .sort(sortRecommendations)
    .slice(0, limit)
    .map((recommendation, index) => ({
      rank: index + 1,
      ...recommendation,
    }));

  // Step 6: Return an advisory result. No database writes occur.
  return {
    listing: {
      listingId: listing.listing_id,
      donorId: listing.donor_id,
      donorName: listing.donor_name,

      foodItemId: listing.food_item_id,
      foodName: listing.food_name,

      categoryId: listing.category_id,
      categoryName: listing.category_name,

      totalQuantity: listingQuantity,
      reservedQuantity,
      remainingQuantity,
      unit: listing.unit,

      status: listing.status,
      availableFrom: listing.available_from,
      safeUntil: listing.safe_until,

      donorLocation: {
        latitude: listing.donor_latitude,
        longitude: listing.donor_longitude,
      },
    },

    count: recommendations.length,
    recommendations,
  };
};
