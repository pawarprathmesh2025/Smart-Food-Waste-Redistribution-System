
import {
  getTransactions,
  getTransactionById,
  getTransactionSummary,
  VALID_TRANSACTION_STATUSES,
  VALID_TRANSACTION_TYPES,
} from "../services/transactionService.js";

const MAX_DATABASE_ID = 2147483647;
const MAX_PAGE_SIZE = 100;

// Create a validation error with HTTP 400.
function createValidationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

// Read a single string query parameter.
function readOptionalString(query, field) {
  const value = query[field];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string" || !value.trim()) {
    throw createValidationError(
      `${field} must be a single non-empty value.`
    );
  }

  return value.trim();
}

// Parse a positive integer from a query parameter.
function parsePositiveInteger(
  value,
  field,
  { defaultValue, maximum = Number.MAX_SAFE_INTEGER } = {}
) {
  if (value === undefined) {
    return defaultValue;
  }

  if (!/^\d+$/.test(value)) {
    throw createValidationError(
      `${field} must be a positive integer.`
    );
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number <= 0 ||
    number > maximum
  ) {
    throw createValidationError(
      `${field} is outside the allowed range.`
    );
  }

  return number;
}

// Validate YYYY-MM-DD and reject impossible calendar dates.
function validateDate(value, field) {
  if (value === undefined) {
    return undefined;
  }

  const datePattern = /^(?:1\d{3}|[2-9]\d{3})-\d{2}-\d{2}$/;

  if (!datePattern.test(value)) {
    throw createValidationError(
      `${field} must use YYYY-MM-DD format.`
    );
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw createValidationError(
      `${field} must be a valid calendar date.`
    );
  }

  return value;
}

// Validate and normalize transaction filters.
function parseTransactionFilters(query) {
  const rawStatus = readOptionalString(query, "status");
  const rawType = readOptionalString(query, "type");

  const status = rawStatus?.toUpperCase();
  const type = rawType?.toUpperCase();

  if (
    status !== undefined &&
    !VALID_TRANSACTION_STATUSES.includes(status)
  ) {
    throw createValidationError(
      "Invalid transaction status."
    );
  }

  if (
    type !== undefined &&
    !VALID_TRANSACTION_TYPES.includes(type)
  ) {
    throw createValidationError(
      "Invalid transaction type."
    );
  }

  const recipientId = parsePositiveInteger(
    readOptionalString(query, "recipientId"),
    "recipientId",
    { maximum: MAX_DATABASE_ID }
  );

  const listingId = parsePositiveInteger(
    readOptionalString(query, "listingId"),
    "listingId",
    { maximum: MAX_DATABASE_ID }
  );

  const fromDate = validateDate(
    readOptionalString(query, "fromDate"),
    "fromDate"
  );

  const toDate = validateDate(
    readOptionalString(query, "toDate"),
    "toDate"
  );

  if (fromDate && toDate && fromDate > toDate) {
    throw createValidationError(
      "fromDate cannot be later than toDate."
    );
  }

  return {
    status,
    type,
    recipientId,
    listingId,
    fromDate,
    toDate,
  };
}

// Handle transaction API errors consistently.
function handleTransactionError(res, error, message) {
  if (error.statusCode && error.statusCode < 500) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error(message, error);

  return res.status(500).json({
    success: false,
    message,
  });
}

// GET /api/transactions
export async function fetchTransactions(req, res) {
  try {
    const filters = parseTransactionFilters(req.query);

    const page = parsePositiveInteger(
      readOptionalString(req.query, "page"),
      "page",
      { defaultValue: 1 }
    );

    const limit = parsePositiveInteger(
      readOptionalString(req.query, "limit"),
      "limit",
      {
        defaultValue: 20,
        maximum: MAX_PAGE_SIZE,
      }
    );

    const offset = (page - 1) * limit;

    if (!Number.isSafeInteger(offset)) {
      throw createValidationError(
        "Requested page is too large."
      );
    }

    const result = await getTransactions({
      ...filters,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      count: result.transactions.length,
      data: result.transactions,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Unable to retrieve transaction history."
    );
  }
}

// GET /api/transactions/:transactionId
export async function fetchTransactionById(req, res) {
  try {
    const transactionId = parsePositiveInteger(
      req.params.transactionId,
      "transactionId",
      { maximum: MAX_DATABASE_ID }
    );

    const transaction = await getTransactionById(
      transactionId
    );

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Unable to retrieve transaction details."
    );
  }
}

// GET /api/transactions/summary
export async function fetchTransactionSummary(req, res) {
  try {
    const filters = parseTransactionFilters(req.query);

    const summary = await getTransactionSummary(filters);

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    return handleTransactionError(
      res,
      error,
      "Unable to retrieve transaction summary."
    );
  }
}
