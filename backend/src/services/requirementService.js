import pool from "../config/db.js";

// Shared query to retrieve requirement details with their
// recipient, food category and optional food item information.
const REQUIREMENT_SELECT = `
  SELECT
    rr.requirement_id,
    rr.recipient_id,
    rr.category_id,
    rr.food_item_id,
    rr.quantity_required,
    rr.unit,
    rr.urgency,
    rr.needed_by,
    rr.status,
    rr.created_at,

    ro.user_id,
    ro.organization_name,

    fc.category_name,
    fi.food_name

  FROM recipient_requirements rr
  INNER JOIN recipient_organizations ro
    ON ro.recipient_id = rr.recipient_id
  INNER JOIN food_categories fc
    ON fc.category_id = rr.category_id
  LEFT JOIN food_items fi
    ON fi.food_item_id = rr.food_item_id
`;

// Convert database errors into errors understood by the controller.
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Check that a category exists.
const ensureCategoryExists = async (connection, categoryId) => {
  const [categories] = await connection.execute(
    `SELECT category_id
     FROM food_categories
     WHERE category_id = ?
     LIMIT 1`,
    [categoryId]
  );

  if (categories.length === 0) {
    throw createError("Food category not found.", 404);
  }
};

// Check that an optional food item belongs to the selected category.
const ensureFoodItemMatchesCategory = async (
  connection,
  foodItemId,
  categoryId
) => {
  if (foodItemId === null || foodItemId === undefined) {
    return;
  }

  const [items] = await connection.execute(
    `SELECT food_item_id, category_id
     FROM food_items
     WHERE food_item_id = ?
     LIMIT 1`,
    [foodItemId]
  );

  if (items.length === 0) {
    throw createError("Food item not found.", 404);
  }

  if (Number(items[0].category_id) !== Number(categoryId)) {
    throw createError(
      "The selected food item does not belong to the selected category.",
      400
    );
  }
};
// Prevent editing or cancelling a requirement while
// non-cancelled pickup requests are linked to it.
const ensureNoActivePickupRequests = async (
  connection,
  requirementId
) => {
  const [pickupRequests] = await connection.execute(
    `
      SELECT pickup_request_id
      FROM pickup_requests
      WHERE requirement_id = ?
        AND status <> 'CANCELLED'
      LIMIT 1
      FOR UPDATE
    `,
    [requirementId]
  );

  if (pickupRequests.length > 0) {
    throw createError(
      "This requirement cannot be changed while active pickup requests exist. Cancel those pickup requests first.",
      409
    );
  }
};

// Get all requirements.
// ADMIN access will be enforced by the route.
export const getAllRequirements = async ({
  dbPool = pool,
} = {}) => {
  const [rows] = await dbPool.execute(
    `${REQUIREMENT_SELECT}
     ORDER BY rr.requirement_id DESC`
  );

  return rows;
};

// Get requirements belonging to the authenticated recipient.
export const getRequirementsByUserId = async (
  userId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${REQUIREMENT_SELECT}
     WHERE ro.user_id = ?
     ORDER BY rr.requirement_id DESC`,
    [userId]
  );

  return rows;
};

// Get one requirement by its ID.
export const getRequirementById = async (
  requirementId,
  { dbPool = pool } = {}
) => {
  const [rows] = await dbPool.execute(
    `${REQUIREMENT_SELECT}
     WHERE rr.requirement_id = ?
     LIMIT 1`,
    [requirementId]
  );

  return rows[0] || null;
};

// Create a requirement for an active and verified recipient.
export const createRequirement = async (
  {
    userId,
    categoryId,
    foodItemId = null,
    quantityRequired,
    unit,
    urgency = "MEDIUM",
    neededBy,
  },
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();

  let transactionStarted = false;
  let requirementId;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock and verify the recipient profile and account.
    const [recipients] = await connection.execute(
      `SELECT
         ro.recipient_id,
         ro.verification_status,
         u.status AS user_status
       FROM recipient_organizations ro
       INNER JOIN users u
         ON u.user_id = ro.user_id
       WHERE ro.user_id = ?
       FOR UPDATE`,
      [userId]
    );

    if (recipients.length === 0) {
      throw createError(
        "Recipient profile not found. Please create your recipient profile first.",
        404
      );
    }

    const recipient = recipients[0];

    if (recipient.user_status !== "ACTIVE") {
      throw createError(
        "An active recipient account is required to create requirements.",
        403
      );
    }

    if (recipient.verification_status !== "VERIFIED") {
      throw createError(
        "Your recipient profile must be verified before creating requirements.",
        403
      );
    }

    // Verify category and optional food item.
    await ensureCategoryExists(connection, categoryId);

    await ensureFoodItemMatchesCategory(
      connection,
      foodItemId,
      categoryId
    );

    // Create the requirement.
    const [result] = await connection.execute(
      `INSERT INTO recipient_requirements (
         recipient_id,
         category_id,
         food_item_id,
         quantity_required,
         unit,
         urgency,
         needed_by,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
      [
        recipient.recipient_id,
        categoryId,
        foodItemId,
        quantityRequired,
        unit,
        urgency,
        neededBy,
      ]
    );

    requirementId = result.insertId;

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

  return getRequirementById(requirementId, { dbPool });
};

// Update a requirement owned by the authenticated recipient.
// Only OPEN requirements can be updated.
export const updateRequirement = async (
  requirementId,
  {
    userId,
    categoryId,
    foodItemId,
    quantityRequired,
    unit,
    urgency,
    neededBy,
  },
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    // Lock requirement and retrieve its owner.
    const [requirements] = await connection.execute(
  `SELECT
     rr.requirement_id,
     rr.recipient_id,
     rr.category_id,
     rr.food_item_id,
     rr.quantity_required,
     rr.unit,
     rr.urgency,
     rr.needed_by,
     rr.status,
     ro.user_id
   FROM recipient_requirements rr
   INNER JOIN recipient_organizations ro
     ON ro.recipient_id = rr.recipient_id
   WHERE rr.requirement_id = ?
   FOR UPDATE`,
  [requirementId]
);

    if (requirements.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const requirement = requirements[0];

    // Enforce ownership.
    if (Number(requirement.user_id) !== Number(userId)) {
      throw createError(
        "You are not allowed to update this requirement.",
        403
      );
    }

    // Do not modify requirements already involved in fulfilment.
    if (requirement.status !== "OPEN") {
      throw createError(
        "Only OPEN requirements can be updated.",
        409
      );
    }
    await ensureNoActivePickupRequests(
  connection,
  requirementId
);

    // Preserve existing values for fields not supplied.
    const updatedCategoryId =
      categoryId !== undefined
        ? categoryId
        : requirement.category_id;

    const updatedFoodItemId =
      foodItemId !== undefined
        ? foodItemId
        : requirement.food_item_id;

    const updatedQuantity =
      quantityRequired !== undefined
        ? quantityRequired
        : requirement.quantity_required;

    const updatedUnit =
      unit !== undefined
        ? unit
        : requirement.unit;

    const updatedUrgency =
      urgency !== undefined
        ? urgency
        : requirement.urgency;

    const updatedNeededBy =
      neededBy !== undefined
        ? neededBy
        : requirement.needed_by;

    // Verify the resulting category and food item combination.
    await ensureCategoryExists(connection, updatedCategoryId);

    await ensureFoodItemMatchesCategory(
      connection,
      updatedFoodItemId,
      updatedCategoryId
    );

    await connection.execute(
      `UPDATE recipient_requirements
       SET category_id = ?,
           food_item_id = ?,
           quantity_required = ?,
           unit = ?,
           urgency = ?,
           needed_by = ?
       WHERE requirement_id = ?`,
      [
        updatedCategoryId,
        updatedFoodItemId,
        updatedQuantity,
        updatedUnit,
        updatedUrgency,
        updatedNeededBy,
        requirementId,
      ]
    );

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

  return getRequirementById(requirementId, { dbPool });
};

// Cancel a requirement owned by the authenticated recipient.
// Only OPEN requirements can be cancelled.
export const cancelRequirement = async (
  requirementId,
  userId,
  { dbPool = pool } = {}
) => {
  const connection = await dbPool.getConnection();

  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [requirements] = await connection.execute(
      `SELECT
         rr.requirement_id,
         rr.status,
         ro.user_id
       FROM recipient_requirements rr
       INNER JOIN recipient_organizations ro
         ON ro.recipient_id = rr.recipient_id
       WHERE rr.requirement_id = ?
       FOR UPDATE`,
      [requirementId]
    );

    if (requirements.length === 0) {
      await connection.commit();
      transactionStarted = false;
      return null;
    }

    const requirement = requirements[0];

    // Enforce ownership.
    if (Number(requirement.user_id) !== Number(userId)) {
      throw createError(
        "You are not allowed to cancel this requirement.",
        403
      );
    }

    if (requirement.status !== "OPEN") {
      throw createError(
        "Only OPEN requirements can be cancelled.",
        409
      );
    }

    await ensureNoActivePickupRequests(
      connection,
      requirementId
    );

    await connection.execute(
      `UPDATE recipient_requirements
       SET status = 'CANCELLED'
       WHERE requirement_id = ?`,
      [requirementId]
    );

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

  return getRequirementById(requirementId, { dbPool });
};
