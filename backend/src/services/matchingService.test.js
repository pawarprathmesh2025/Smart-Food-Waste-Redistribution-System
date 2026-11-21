
import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateDistanceKm,
  getMatchingRecommendations,
} from "./matchingService.js";

const makeListing = (overrides = {}) => ({
  listing_id: 1,
  donor_id: 1,
  donor_user_id: 5,
  food_item_id: 1,
  quantity: "100.00",
  unit: "meals",
  available_from: new Date("2026-11-20T08:00:00"),
  safe_until: new Date("2026-11-21T20:00:00"),
  status: "AVAILABLE",
  donor_name: "Green Leaf Restaurant",
  donor_verification_status: "VERIFIED",
  donor_user_status: "ACTIVE",
  food_name: "Rice",
  category_id: 1,
  category_name: "Grains",
  donor_latitude: "18.5204000",
  donor_longitude: "73.8567000",
  reserved_quantity: "20.00",
  remaining_quantity: "80.00",
  is_available_now: 1,
  is_within_safety_window: 1,
  ...overrides,
});

const makeRequirement = (overrides = {}) => ({
  requirement_id: 10,
  recipient_id: 2,
  category_id: 1,
  food_item_id: 1,
  quantity_required: "60.00",
  unit: "meals",
  urgency: "HIGH",
  needed_by: new Date("2026-11-21T12:00:00"),
  requirement_status: "OPEN",
  recipient_name: "Hope Community Kitchen",
  recipient_verification_status: "VERIFIED",
  recipient_user_status: "ACTIVE",
  requirement_category: "Grains",
  required_food_name: "Rice",
  recipient_address: "Pune",
  recipient_area: "Shivajinagar",
  recipient_city: "Pune",
  recipient_state: "Maharashtra",
  recipient_latitude: "18.5304000",
  recipient_longitude: "73.8667000",
  allocated_quantity: "10.00",
  remaining_requirement_quantity: "50.00",
  ...overrides,
});

// Mock the two read queries without connecting to MySQL.
const createDbPool = ({
  listingRows = [makeListing()],
  requirementRows = [makeRequirement()],
} = {}) => {
  const calls = [];

  return {
    calls,

    async execute(sql, values = []) {
      calls.push({ sql, values });

      if (calls.length === 1) {
        return [listingRows];
      }

      if (calls.length === 2) {
        return [requirementRows];
      }

      throw new Error("Unexpected additional database query.");
    },
  };
};

test("calculates distance between two valid coordinates", () => {
  const distance = calculateDistanceKm(
    18.5204,
    73.8567,
    18.5304,
    73.8667
  );

  assert.ok(distance > 0);
  assert.ok(distance < 3);
});

test("returns zero distance for identical coordinates", () => {
  assert.equal(
    calculateDistanceKm(
      18.5204,
      73.8567,
      18.5204,
      73.8567
    ),
    0
  );
});

test("returns null when coordinates are missing or invalid", () => {
  assert.equal(
    calculateDistanceKm(null, 73.8567, 18.5204, 73.8567),
    null
  );

  assert.equal(
    calculateDistanceKm(95, 73.8567, 18.5204, 73.8567),
    null
  );
});

test("returns a compatible recommendation with safe quantity allocation", async () => {
  const dbPool = createDbPool();

  const result = await getMatchingRecommendations(1, {
    dbPool,
  });

  assert.equal(result.listing.listingId, 1);
  assert.equal(result.listing.remainingQuantity, 80);

  assert.equal(result.count, 1);

  const recommendation = result.recommendations[0];

  assert.equal(recommendation.requirementId, 10);
  assert.equal(recommendation.recipientId, 2);

  // Listing has 80 remaining, requirement has 50 remaining.
  // Therefore, the recommendation must not exceed 50.
  assert.equal(recommendation.recommendedQuantity, 50);

  assert.equal(recommendation.compatibility, "EXACT_FOOD_ITEM");
});

test("uses category-level matching when requirement has no food item", async () => {
  const dbPool = createDbPool({
    requirementRows: [
      makeRequirement({
        food_item_id: null,
        required_food_name: null,
      }),
    ],
  });

  const result = await getMatchingRecommendations(1, {
    dbPool,
  });

  assert.equal(
    result.recommendations[0].compatibility,
    "CATEGORY"
  );

  assert.equal(
    result.recommendations[0].recommendedQuantity,
    50
  );

  assert.match(
    dbPool.calls[1].sql,
    /rr\.food_item_id IS NULL/
  );
});

test("checks exact food-item compatibility in the database query", async () => {
  const dbPool = createDbPool();

  await getMatchingRecommendations(1, { dbPool });

  assert.match(
    dbPool.calls[1].sql,
    /rr\.food_item_id = \?/
  );

  assert.deepEqual(
    dbPool.calls[1].values,
    [1, 1, "meals"]
  );
});

test("ranks CRITICAL requirements before HIGH requirements", async () => {
  const dbPool = createDbPool({
    requirementRows: [
      makeRequirement({
        requirement_id: 11,
        urgency: "HIGH",
      }),
      makeRequirement({
        requirement_id: 12,
        urgency: "CRITICAL",
      }),
    ],
  });

  const result = await getMatchingRecommendations(1, {
    dbPool,
  });

  assert.equal(result.recommendations[0].requirementId, 12);
  assert.equal(result.recommendations[0].rank, 1);

  assert.equal(result.recommendations[1].requirementId, 11);
  assert.equal(result.recommendations[1].rank, 2);
});

test("ranks nearer requirements first when urgency is equal", async () => {
  const dbPool = createDbPool({
    requirementRows: [
      makeRequirement({
        requirement_id: 11,
        recipient_latitude: "18.6000000",
        recipient_longitude: "73.9500000",
      }),
      makeRequirement({
        requirement_id: 12,
        recipient_latitude: "18.5210000",
        recipient_longitude: "73.8570000",
      }),
    ],
  });

  const result = await getMatchingRecommendations(1, {
    dbPool,
  });

  assert.equal(result.recommendations[0].requirementId, 12);

  assert.ok(
    result.recommendations[0].distanceKm <
      result.recommendations[1].distanceKm
  );
});

test("excludes requirements with no remaining quantity", async () => {
  const dbPool = createDbPool({
    requirementRows: [
      makeRequirement({
        quantity_required: "60.00",
        allocated_quantity: "60.00",
      }),
    ],
  });

  const result = await getMatchingRecommendations(1, {
    dbPool,
  });

  assert.equal(result.count, 0);
  assert.deepEqual(result.recommendations, []);
});

test("excludes recommendations when listing has no remaining quantity", async () => {
  const dbPool = createDbPool({
    listingRows: [
      makeListing({
        reserved_quantity: "100.00",
        remaining_quantity: "0.00",
      }),
    ],
  });

  await assert.rejects(
    getMatchingRecommendations(1, { dbPool }),
    (error) => error.statusCode === 409
  );
});

test("rejects listings from unverified donors", async () => {
  const dbPool = createDbPool({
    listingRows: [
      makeListing({
        donor_verification_status: "PENDING",
      }),
    ],
  });

  await assert.rejects(
    getMatchingRecommendations(1, { dbPool }),
    (error) => error.statusCode === 403
  );
});

test("rejects inactive donor accounts", async () => {
  const dbPool = createDbPool({
    listingRows: [
      makeListing({
        donor_user_status: "INACTIVE",
      }),
    ],
  });

  await assert.rejects(
    getMatchingRecommendations(1, { dbPool }),
    (error) => error.statusCode === 403
  );
});

test("rejects listings that are not AVAILABLE or MATCHED", async () => {
  const dbPool = createDbPool({
    listingRows: [
      makeListing({
        status: "EXPIRED",
      }),
    ],
  });

  await assert.rejects(
    getMatchingRecommendations(1, { dbPool }),
    (error) => error.statusCode === 409
  );
});

test("rejects listings outside their availability window", async () => {
  const dbPool = createDbPool({
    listingRows: [
      makeListing({
        is_available_now: 0,
      }),
    ],
  });

  await assert.rejects(
    getMatchingRecommendations(1, { dbPool }),
    (error) => error.statusCode === 409
  );
});

test("returns 404 when listing does not exist", async () => {
  const dbPool = createDbPool({
    listingRows: [],
  });

  await assert.rejects(
    getMatchingRecommendations(999, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.equal(dbPool.calls.length, 1);
});

test("rejects invalid listing IDs and limits before database access", async () => {
  const dbPool = createDbPool();

  await assert.rejects(
    getMatchingRecommendations(0, { dbPool }),
    (error) => error.statusCode === 400
  );

  await assert.rejects(
    getMatchingRecommendations(1, {
      dbPool,
      limit: 101,
    }),
    (error) => error.statusCode === 400
  );

  assert.equal(dbPool.calls.length, 0);
});

test("uses only read queries and does not create pickup requests", async () => {
  const dbPool = createDbPool();

  await getMatchingRecommendations(1, { dbPool });

  assert.equal(dbPool.calls.length, 2);

  for (const call of dbPool.calls) {
    assert.match(call.sql.trim(), /^SELECT/i);
  }
});


test("allows a donor to view recommendations for their own listing", async () => {
  const dbPool = createDbPool();

  const result = await getMatchingRecommendations(1, {
    dbPool,
    userId: 5,
    role: "DONOR",
  });

  assert.equal(result.listing.listingId, 1);
  assert.equal(result.count, 1);
});

test("prevents a donor from viewing another donor's recommendations", async () => {
  const dbPool = createDbPool();

  await assert.rejects(
    getMatchingRecommendations(1, {
      dbPool,
      userId: 99,
      role: "DONOR",
    }),
    (error) => error.statusCode === 404
  );

  assert.equal(dbPool.calls.length, 1);
});

test("allows an admin to view another donor's recommendations", async () => {
  const dbPool = createDbPool();

  const result = await getMatchingRecommendations(1, {
    dbPool,
    userId: 1,
    role: "ADMIN",
  });

  assert.equal(result.listing.listingId, 1);
  assert.equal(result.count, 1);
});

test("rejects roles other than ADMIN and DONOR", async () => {
  const dbPool = createDbPool();

  await assert.rejects(
    getMatchingRecommendations(1, {
      dbPool,
      userId: 7,
      role: "RECIPIENT",
    }),
    (error) => error.statusCode === 403
  );

  assert.equal(dbPool.calls.length, 1);
});
