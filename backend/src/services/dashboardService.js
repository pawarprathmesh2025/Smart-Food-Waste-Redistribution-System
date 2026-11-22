
import pool from "../config/db.js";

const LISTING_STATUSES = [
  "AVAILABLE",
  "MATCHED",
  "PICKED_UP",
  "DELIVERED",
  "EXPIRED",
  "CANCELLED",
];

const PICKUP_STATUSES = [
  "PENDING",
  "ASSIGNED",
  "PICKED_UP",
  "DELIVERED",
  "CANCELLED",
];

const DELIVERY_STATUSES = [
  "ASSIGNED",
  "IN_TRANSIT",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
];

const VERIFICATION_STATUSES = [
  "PENDING",
  "VERIFIED",
  "REJECTED",
];

const TRANSACTION_STATUSES = [
  "COMPLETED",
  "FAILED",
  "CANCELLED",
];

const TRANSACTION_TYPES = [
  "DONATION",
  "REDISTRIBUTION",
];

// Convert database count values into numbers and include zero-count statuses.
function buildStatusBreakdown(rows, allowedStatuses) {
  const counts = new Map(
    rows.map((row) => [row.status, Number(row.total)])
  );

  return allowedStatuses.map((status) => ({
    status,
    total: counts.get(status) ?? 0,
  }));
}

// 1. Overall project statistics.
export async function getDashboardOverview({ dbPool = pool } = {}) {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM users) AS totalUsers,
      (SELECT COUNT(*) FROM users WHERE status = 'ACTIVE')
        AS activeUsers,

      (SELECT COUNT(*) FROM food_donors) AS totalDonors,
      (SELECT COUNT(*) FROM recipient_organizations)
        AS totalRecipients,
      (SELECT COUNT(*) FROM volunteers) AS totalVolunteers,

      (SELECT COUNT(*) FROM food_listings) AS totalFoodListings,
      (SELECT COUNT(*) FROM pickup_requests) AS totalPickupRequests,
      (SELECT COUNT(*) FROM delivery_assignments)
        AS totalDeliveryAssignments,

      (SELECT COUNT(*) FROM transactions) AS totalTransactions,
      (SELECT COUNT(*) FROM transactions
        WHERE status = 'COMPLETED') AS completedTransactions
  `;

  const [rows] = await dbPool.execute(sql);

  const result = rows[0];

  return Object.fromEntries(
    Object.entries(result).map(([key, value]) => [
      key,
      Number(value ?? 0),
    ])
  );
}

// 2. Food listing status and quantity breakdown.
export async function getFoodStatusSummary({ dbPool = pool } = {}) {
  const [statusRows] = await dbPool.execute(`
    SELECT
      status,
      COUNT(*) AS total
    FROM food_listings
    GROUP BY status
  `);

  const [quantityRows] = await dbPool.execute(`
    SELECT
      status,
      unit,
      SUM(quantity) AS totalQuantity
    FROM food_listings
    GROUP BY status, unit
    ORDER BY status, unit
  `);

  return {
    byStatus: buildStatusBreakdown(
      statusRows,
      LISTING_STATUSES
    ),

    quantitiesByStatusAndUnit: quantityRows.map((row) => ({
      status: row.status,
      unit: row.unit,
      totalQuantity: Number(row.totalQuantity ?? 0),
    })),
  };
}

// 3. Pickup request and delivery assignment status.
export async function getDeliveryStatusSummary({
  dbPool = pool,
} = {}) {
  const [pickupRows] = await dbPool.execute(`
    SELECT
      status,
      COUNT(*) AS total
    FROM pickup_requests
    GROUP BY status
  `);

  const [deliveryRows] = await dbPool.execute(`
    SELECT
      status,
      COUNT(*) AS total
    FROM delivery_assignments
    GROUP BY status
  `);

  return {
    pickupRequests: buildStatusBreakdown(
      pickupRows,
      PICKUP_STATUSES
    ),

    deliveryAssignments: buildStatusBreakdown(
      deliveryRows,
      DELIVERY_STATUSES
    ),
  };
}

// 4. Donor, recipient and volunteer verification summary.
export async function getVerificationSummary({
  dbPool = pool,
} = {}) {
  const sql = `
    SELECT
      'DONOR' AS entity,
      verification_status AS status,
      COUNT(*) AS total
    FROM food_donors
    GROUP BY verification_status

    UNION ALL

    SELECT
      'RECIPIENT' AS entity,
      verification_status AS status,
      COUNT(*) AS total
    FROM recipient_organizations
    GROUP BY verification_status

    UNION ALL

    SELECT
      'VOLUNTEER' AS entity,
      verification_status AS status,
      COUNT(*) AS total
    FROM volunteers
    GROUP BY verification_status
  `;

  const [rows] = await dbPool.execute(sql);

  const getEntityBreakdown = (entity) => {
    const entityRows = rows
      .filter((row) => row.entity === entity)
      .map((row) => ({
        status: row.status,
        total: Number(row.total),
      }));

    return buildStatusBreakdown(
      entityRows,
      VERIFICATION_STATUSES
    );
  };

  return {
    donors: getEntityBreakdown("DONOR"),
    recipients: getEntityBreakdown("RECIPIENT"),
    volunteers: getEntityBreakdown("VOLUNTEER"),
  };
}

// 5. Transaction status, type and completed quantity summary.
export async function getTransactionSummary({
  dbPool = pool,
} = {}) {
  const [statusRows] = await dbPool.execute(`
    SELECT
      status,
      COUNT(*) AS total
    FROM transactions
    GROUP BY status
  `);

  const [typeRows] = await dbPool.execute(`
    SELECT
      transaction_type AS type,
      COUNT(*) AS total
    FROM transactions
    GROUP BY transaction_type
  `);

  const [quantityRows] = await dbPool.execute(`
    SELECT
      unit,
      SUM(quantity) AS totalQuantity
    FROM transactions
    WHERE status = 'COMPLETED'
    GROUP BY unit
    ORDER BY unit
  `);

  const byStatus = buildStatusBreakdown(
    statusRows,
    TRANSACTION_STATUSES
  );

  const typeCounts = new Map(
    typeRows.map((row) => [
      row.type,
      Number(row.total),
    ])
  );

  return {
    totalTransactions: byStatus.reduce(
      (sum, row) => sum + row.total,
      0
    ),

    byStatus,

    byType: TRANSACTION_TYPES.map((type) => ({
      type,
      total: typeCounts.get(type) ?? 0,
    })),

    completedQuantitiesByUnit: quantityRows.map((row) => ({
      unit: row.unit,
      totalQuantity: Number(row.totalQuantity ?? 0),
    })),
  };
}
