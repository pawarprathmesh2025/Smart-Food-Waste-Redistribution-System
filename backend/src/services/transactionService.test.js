
import test from "node:test";
import assert from "node:assert/strict";

import {
  getTransactions,
  getTransactionById,
  getTransactionSummary,
} from "./transactionService.js";

// Mock database pool with queued query results.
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

// 1. Filter and paginate transaction history.
test("retrieves filtered transaction history with pagination", async () => {
  const transactionRows = [
    {
      transaction_id: 4,
      listing_id: 41,
      recipient_id: 2,
      quantity: "5.00",
      unit: "meals",
      status: "COMPLETED",
      transaction_type: "REDISTRIBUTION",
    },
  ];

  const dbPool = createDbPool([
    [{ total: "25" }],
    transactionRows,
  ]);

  const result = await getTransactions(
    {
      status: "COMPLETED",
      type: "REDISTRIBUTION",
      recipientId: 2,
      listingId: 41,
      fromDate: "2026-11-01",
      toDate: "2026-11-22",
      page: 2,
      limit: 10,
    },
    { dbPool }
  );

  assert.deepEqual(result, {
    transactions: transactionRows,
    total: 25,
    page: 2,
    limit: 10,
    totalPages: 3,
  });

  assert.equal(dbPool.calls.length, 2);

  assert.deepEqual(dbPool.calls[0].values, [
    "COMPLETED",
    "REDISTRIBUTION",
    2,
    41,
    "2026-11-01 00:00:00",
    "2026-11-22",
  ]);

  assert.deepEqual(dbPool.calls[1].values, [
    "COMPLETED",
    "REDISTRIBUTION",
    2,
    41,
    "2026-11-01 00:00:00",
    "2026-11-22",
    10,
    10,
  ]);

  assert.match(dbPool.calls[1].sql, /LIMIT \? OFFSET \?/);
  assert.match(dbPool.calls[1].sql, /food_listings/);
  assert.match(dbPool.calls[1].sql, /recipient_organizations/);
});

// 2. Default transaction history pagination.
test("uses default pagination when no filters are supplied", async () => {
  const dbPool = createDbPool([
    [{ total: "0" }],
    [],
  ]);

  const result = await getTransactions({}, { dbPool });

  assert.deepEqual(result, {
    transactions: [],
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
  });

  assert.equal(dbPool.calls.length, 2);
  assert.deepEqual(dbPool.calls[0].values, []);
  assert.deepEqual(dbPool.calls[1].values, [20, 0]);
});

// 3. Retrieve an individual transaction.
test("retrieves a transaction by ID", async () => {
  const transaction = {
    transaction_id: 4,
    listing_id: 41,
    recipient_id: 2,
    quantity: "5.00",
    unit: "meals",
    status: "COMPLETED",
    transaction_type: "REDISTRIBUTION",
  };

  const dbPool = createDbPool([[transaction]]);

  const result = await getTransactionById(
    4,
    { dbPool }
  );

  assert.deepEqual(result, transaction);
  assert.equal(dbPool.calls.length, 1);
  assert.deepEqual(dbPool.calls[0].values, [4]);
  assert.match(dbPool.calls[0].sql, /WHERE t\.transaction_id = \?/);
});

// 4. Return null for a missing transaction.
test("returns null when a transaction does not exist", async () => {
  const dbPool = createDbPool([[]]);

  const result = await getTransactionById(
    999,
    { dbPool }
  );

  assert.equal(result, null);
});

// 5. Transaction summary and quantity aggregation.
test("returns transaction summary with quantities separated by unit", async () => {
  const dbPool = createDbPool([
    [
      {
        totalTransactions: "4",
        completedTransactions: "4",
        failedTransactions: "0",
        cancelledTransactions: "0",
      },
    ],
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

  const result = await getTransactionSummary({}, { dbPool });

  assert.deepEqual(result, {
    totalTransactions: 4,
    completedTransactions: 4,
    failedTransactions: 0,
    cancelledTransactions: 0,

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

  assert.equal(dbPool.calls.length, 4);

  // The completed quantity query must only include completed transactions.
  assert.match(
    dbPool.calls[3].sql,
    /WHERE t\.status = \?/
  );

  assert.deepEqual(dbPool.calls[3].values, ["COMPLETED"]);
});
