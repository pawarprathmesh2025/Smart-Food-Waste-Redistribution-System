
import pool from "../config/db.js";

export const VALID_TRANSACTION_STATUSES = [
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

export const VALID_TRANSACTION_TYPES = [
  "DONATION",
  "REDISTRIBUTION",
];

// Build parameterized filters shared by transaction queries.
function buildTransactionFilters({
  status,
  type,
  recipientId,
  listingId,
  fromDate,
  toDate,
} = {}) {
  const conditions = [];
  const values = [];

  if (status) {
    conditions.push("t.status = ?");
    values.push(status);
  }

  if (type) {
    conditions.push("t.transaction_type = ?");
    values.push(type);
  }

  if (recipientId !== undefined) {
    conditions.push("t.recipient_id = ?");
    values.push(recipientId);
  }

  if (listingId !== undefined) {
    conditions.push("t.listing_id = ?");
    values.push(listingId);
  }

  if (fromDate) {
    conditions.push("t.completed_at >= ?");
    values.push(`${fromDate} 00:00:00`);
  }

  if (toDate) {
    conditions.push("t.completed_at < DATE_ADD(?, INTERVAL 1 DAY)");
    values.push(toDate);
  }

  return {
    whereClause: conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "",
    values,
  };
}

// Common transaction details with related organization and food information.
// LEFT JOINs preserve transaction records even if optional profile data is absent.
const TRANSACTION_SELECT = `
  SELECT
    t.transaction_id,
    t.listing_id,
    t.recipient_id,
    t.pickup_request_id,
    t.quantity,
    t.unit,
    t.transaction_type,
    t.status,
    t.completed_at,

    fl.food_item_id,
    fi.food_name,
    fc.category_name,

    fd.organization_name AS donor_organization,
    fd.donor_type,

    ro.organization_name AS recipient_organization,
    ro.organization_type

  FROM transactions AS t

  LEFT JOIN food_listings AS fl
    ON fl.listing_id = t.listing_id

  LEFT JOIN food_items AS fi
    ON fi.food_item_id = fl.food_item_id

  LEFT JOIN food_categories AS fc
    ON fc.category_id = fi.category_id

  LEFT JOIN food_donors AS fd
    ON fd.donor_id = fl.donor_id

  LEFT JOIN recipient_organizations AS ro
    ON ro.recipient_id = t.recipient_id
`;

// 1. Retrieve transaction history with filters and pagination.
export async function getTransactions(
  {
    status,
    type,
    recipientId,
    listingId,
    fromDate,
    toDate,
    page = 1,
    limit = 20,
  } = {},
  { dbPool = pool } = {}
) {
  const { whereClause, values } = buildTransactionFilters({
    status,
    type,
    recipientId,
    listingId,
    fromDate,
    toDate,
  });

  const [countRows] = await dbPool.execute(
    `
      SELECT COUNT(*) AS total
      FROM transactions AS t
      ${whereClause}
    `,
    values
  );

  const total = Number(countRows[0]?.total ?? 0);
  const offset = (page - 1) * limit;

  const [rows] = await dbPool.execute(
    `
      ${TRANSACTION_SELECT}
      ${whereClause}
      ORDER BY t.completed_at DESC, t.transaction_id DESC
      LIMIT ? OFFSET ?
    `,
    [...values, limit, offset]
  );

  return {
    transactions: rows,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

// 2. Retrieve one transaction by its ID.
export async function getTransactionById(
  transactionId,
  { dbPool = pool } = {}
) {
  const [rows] = await dbPool.execute(
    `
      ${TRANSACTION_SELECT}
      WHERE t.transaction_id = ?
      LIMIT 1
    `,
    [transactionId]
  );

  return rows.length > 0 ? rows[0] : null;
}

// 3. Retrieve transaction counts, types and completed quantities.
export async function getTransactionSummary(
  {
    status,
    type,
    recipientId,
    listingId,
    fromDate,
    toDate,
  } = {},
  { dbPool = pool } = {}
) {
  const filters = {
    status,
    type,
    recipientId,
    listingId,
    fromDate,
    toDate,
  };

  const { whereClause, values } =
    buildTransactionFilters(filters);

  const [summaryRows] = await dbPool.execute(
    `
      SELECT
        COUNT(*) AS totalTransactions,

        COALESCE(
          SUM(CASE WHEN t.status = 'COMPLETED' THEN 1 ELSE 0 END),
          0
        ) AS completedTransactions,

        COALESCE(
          SUM(CASE WHEN t.status = 'FAILED' THEN 1 ELSE 0 END),
          0
        ) AS failedTransactions,

        COALESCE(
          SUM(CASE WHEN t.status = 'CANCELLED' THEN 1 ELSE 0 END),
          0
        ) AS cancelledTransactions

      FROM transactions AS t
      ${whereClause}
    `,
    values
  );

  const [statusRows] = await dbPool.execute(
    `
      SELECT
        t.status,
        COUNT(*) AS total
      FROM transactions AS t
      ${whereClause}
      GROUP BY t.status
    `,
    values
  );

  const [typeRows] = await dbPool.execute(
    `
      SELECT
        t.transaction_type AS type,
        COUNT(*) AS total
      FROM transactions AS t
      ${whereClause}
      GROUP BY t.transaction_type
    `,
    values
  );

  // Always report successfully redistributed quantities separately.
  const completedFilters = buildTransactionFilters({
    ...filters,
    status: "COMPLETED",
  });

  const [quantityRows] = await dbPool.execute(
    `
      SELECT
        t.unit,
        SUM(t.quantity) AS totalQuantity
      FROM transactions AS t
      ${completedFilters.whereClause}
      GROUP BY t.unit
      ORDER BY t.unit
    `,
    completedFilters.values
  );

  return {
    totalTransactions: Number(
      summaryRows[0]?.totalTransactions ?? 0
    ),

    completedTransactions: Number(
      summaryRows[0]?.completedTransactions ?? 0
    ),

    failedTransactions: Number(
      summaryRows[0]?.failedTransactions ?? 0
    ),

    cancelledTransactions: Number(
      summaryRows[0]?.cancelledTransactions ?? 0
    ),

    byStatus: VALID_TRANSACTION_STATUSES.map((statusValue) => ({
      status: statusValue,
      total: Number(
        statusRows.find((row) => row.status === statusValue)?.total ?? 0
      ),
    })),

    byType: VALID_TRANSACTION_TYPES.map((typeValue) => ({
      type: typeValue,
      total: Number(
        typeRows.find((row) => row.type === typeValue)?.total ?? 0
      ),
    })),

    completedQuantitiesByUnit: quantityRows.map((row) => ({
      unit: row.unit,
      totalQuantity: Number(row.totalQuantity ?? 0),
    })),
  };
}
