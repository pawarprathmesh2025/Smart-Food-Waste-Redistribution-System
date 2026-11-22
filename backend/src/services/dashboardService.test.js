
import test from "node:test";
import assert from "node:assert/strict";

import {
  getDashboardOverview,
  getFoodStatusSummary,
  getDeliveryStatusSummary,
  getVerificationSummary,
  getTransactionSummary,
} from "./dashboardService.js";

// Mock database pool. Each execute() call returns the next result set.
function createDbPool(responses) {
  const calls = [];
  const queuedResponses = [...responses];

  return {
    calls,

    async execute(sql, values = []) {
      calls.push({
        sql: sql.replace(/\s+/g, " ").trim(),
        values,
      });

      if (queuedResponses.length === 0) {
        throw new Error("Unexpected additional database query.");
      }

      return [queuedResponses.shift(), []];
    },
  };
}

// 1. Dashboard overview.
test("returns overall dashboard statistics as numbers", async () => {
  const dbPool = createDbPool([
    [
      {
        totalUsers: "8",
        activeUsers: "8",
        totalDonors: "3",
        totalRecipients: "2",
        totalVolunteers: "2",
        totalFoodListings: "11",
        totalPickupRequests: "8",
        totalDeliveryAssignments: "6",
        totalTransactions: "4",
        completedTransactions: "4",
      },
    ],
  ]);

  const result = await getDashboardOverview({ dbPool });

  assert.deepEqual(result, {
    totalUsers: 8,
    activeUsers: 8,
    totalDonors: 3,
    totalRecipients: 2,
    totalVolunteers: 2,
    totalFoodListings: 11,
    totalPickupRequests: 8,
    totalDeliveryAssignments: 6,
    totalTransactions: 4,
    completedTransactions: 4,
  });

  assert.equal(dbPool.calls.length, 1);
  assert.match(dbPool.calls[0].sql, /FROM users/);
  assert.match(dbPool.calls[0].sql, /FROM food_listings/);
  assert.match(dbPool.calls[0].sql, /FROM transactions/);
});

// 2. Food listing status and quantities.
test("returns food status breakdown with missing statuses set to zero", async () => {
  const dbPool = createDbPool([
    [
      { status: "MATCHED", total: "1" },
      { status: "DELIVERED", total: "4" },
      { status: "EXPIRED", total: "6" },
    ],
    [
      {
        status: "MATCHED",
        unit: "meals",
        totalQuantity: "2.00",
      },
      {
        status: "DELIVERED",
        unit: "meals",
        totalQuantity: "205.00",
      },
      {
        status: "EXPIRED",
        unit: "packets",
        totalQuantity: "30.00",
      },
    ],
  ]);

  const result = await getFoodStatusSummary({ dbPool });

  assert.deepEqual(result.byStatus, [
    { status: "AVAILABLE", total: 0 },
    { status: "MATCHED", total: 1 },
    { status: "PICKED_UP", total: 0 },
    { status: "DELIVERED", total: 4 },
    { status: "EXPIRED", total: 6 },
    { status: "CANCELLED", total: 0 },
  ]);

  assert.deepEqual(result.quantitiesByStatusAndUnit, [
    {
      status: "MATCHED",
      unit: "meals",
      totalQuantity: 2,
    },
    {
      status: "DELIVERED",
      unit: "meals",
      totalQuantity: 205,
    },
    {
      status: "EXPIRED",
      unit: "packets",
      totalQuantity: 30,
    },
  ]);

  assert.equal(dbPool.calls.length, 2);
});

// 3. Pickup and delivery status.
test("returns pickup and delivery status breakdowns", async () => {
  const dbPool = createDbPool([
    [
      { status: "PICKED_UP", total: "1" },
      { status: "DELIVERED", total: "4" },
    ],
    [
      { status: "IN_TRANSIT", total: "1" },
      { status: "DELIVERED", total: "4" },
      { status: "CANCELLED", total: "1" },
    ],
  ]);

  const result = await getDeliveryStatusSummary({ dbPool });

  assert.deepEqual(result.pickupRequests, [
    { status: "PENDING", total: 0 },
    { status: "ASSIGNED", total: 0 },
    { status: "PICKED_UP", total: 1 },
    { status: "DELIVERED", total: 4 },
    { status: "CANCELLED", total: 0 },
  ]);

  assert.deepEqual(result.deliveryAssignments, [
    { status: "ASSIGNED", total: 0 },
    { status: "IN_TRANSIT", total: 1 },
    { status: "DELIVERED", total: 4 },
    { status: "FAILED", total: 0 },
    { status: "CANCELLED", total: 1 },
  ]);

  assert.equal(dbPool.calls.length, 2);
});

// 4. Donor, recipient and volunteer verification.
test("returns verification counts for all organization types", async () => {
  const dbPool = createDbPool([
    [
      { entity: "DONOR", status: "VERIFIED", total: "3" },
      { entity: "RECIPIENT", status: "PENDING", total: "1" },
      { entity: "RECIPIENT", status: "VERIFIED", total: "2" },
      { entity: "VOLUNTEER", status: "VERIFIED", total: "2" },
    ],
  ]);

  const result = await getVerificationSummary({ dbPool });

  assert.deepEqual(result, {
    donors: [
      { status: "PENDING", total: 0 },
      { status: "VERIFIED", total: 3 },
      { status: "REJECTED", total: 0 },
    ],

    recipients: [
      { status: "PENDING", total: 1 },
      { status: "VERIFIED", total: 2 },
      { status: "REJECTED", total: 0 },
    ],

    volunteers: [
      { status: "PENDING", total: 0 },
      { status: "VERIFIED", total: 2 },
      { status: "REJECTED", total: 0 },
    ],
  });

  assert.equal(dbPool.calls.length, 1);
});

// 5. Transaction status, type and quantity.
test("returns transaction summaries with quantities separated by unit", async () => {
  const dbPool = createDbPool([
    [
      { status: "COMPLETED", total: "4" },
    ],
    [
      { type: "REDISTRIBUTION", total: "4" },
    ],
    [
      { unit: "meals", totalQuantity: "195.00" },
      { unit: "packets", totalQuantity: "12.00" },
    ],
  ]);

  const result = await getTransactionSummary({ dbPool });

  assert.deepEqual(result, {
    totalTransactions: 4,

    byStatus: [
      { status: "COMPLETED", total: 4 },
      { status: "FAILED", total: 0 },
      { status: "CANCELLED", total: 0 },
    ],

    byType: [
      { type: "DONATION", total: 0 },
      { type: "REDISTRIBUTION", total: 4 },
    ],

    completedQuantitiesByUnit: [
      { unit: "meals", totalQuantity: 195 },
      { unit: "packets", totalQuantity: 12 },
    ],
  });

  assert.equal(dbPool.calls.length, 3);
});
