
import test from "node:test";
import assert from "node:assert/strict";

import {
  fetchTransactions,
  fetchTransactionById,
  fetchTransactionSummary,
} from "./transactionController.js";

function createMockResponse() {
  return {
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

// 1. Reject unsupported transaction statuses.
test("rejects an invalid transaction status", async () => {
  const req = {
    query: { status: "PENDING" },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Invalid transaction status.");
});

// 2. Reject unsupported transaction types.
test("rejects an invalid transaction type", async () => {
  const req = {
    query: { type: "REFUND" },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Invalid transaction type.");
});

// 3. Reject malformed recipient IDs.
test("rejects an invalid recipient ID filter", async () => {
  const req = {
    query: { recipientId: "-2" },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "recipientId must be a positive integer."
  );
});

// 4. Reject repeated query parameters.
test("rejects a recipient ID supplied as an array", async () => {
  const req = {
    query: { recipientId: ["1", "2"] },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "recipientId must be a single non-empty value."
  );
});

// 5. Reject impossible calendar dates.
test("rejects an impossible transaction filter date", async () => {
  const req = {
    query: { fromDate: "2026-02-30" },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "fromDate must be a valid calendar date."
  );
});

// 6. Reject reversed date ranges.
test("rejects a fromDate later than toDate", async () => {
  const req = {
    query: {
      fromDate: "2026-11-22",
      toDate: "2026-11-01",
    },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "fromDate cannot be later than toDate."
  );
});

// 7. Reject zero or negative page numbers.
test("rejects an invalid transaction page number", async () => {
  const req = {
    query: { page: "0" },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "page is outside the allowed range."
  );
});

// 8. Enforce the maximum page size.
test("rejects a transaction page size above 100", async () => {
  const req = {
    query: { limit: "101" },
  };

  const res = createMockResponse();

  await fetchTransactions(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "limit is outside the allowed range."
  );
});

// 9. Reject invalid transaction IDs before database access.
test("rejects an invalid transaction ID", async () => {
  const req = {
    params: { transactionId: "invalid" },
  };

  const res = createMockResponse();

  await fetchTransactionById(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "transactionId must be a positive integer."
  );
});

// 10. Enforce the MySQL INT ID limit.
test("rejects transaction IDs exceeding the database INT limit", async () => {
  const req = {
    params: { transactionId: "2147483648" },
  };

  const res = createMockResponse();

  await fetchTransactionById(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "transactionId is outside the allowed range."
  );
});

// 11. Validate summary filters.
test("rejects an invalid status in transaction summary filters", async () => {
  const req = {
    query: { status: "PROCESSING" },
  };

  const res = createMockResponse();

  await fetchTransactionSummary(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Invalid transaction status.");
});
