
function parseDateTime(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toMySQLDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

export function validateCreateListingPayload(payload) {
  const errors = [];

  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    return {
      valid: false,
      errors: ["Request body must be a JSON object."],
      data: null,
    };
  }

  const foodItemId = Number(payload.foodItemId);
  const quantity = Number(payload.quantity);
  const unit =
    typeof payload.unit === "string" ? payload.unit.trim() : "";

  if (!Number.isSafeInteger(foodItemId) || foodItemId <= 0) {
    errors.push("foodItemId must be a positive integer.");
  }

  if (!Number.isFinite(quantity) || quantity <= 0) {
    errors.push("Quantity must be greater than zero.");
  }

  if (!unit || unit.length > 20) {
    errors.push("Unit must contain between 1 and 20 characters.");
  }

  const availableFrom = parseDateTime(payload.availableFrom);
  const safeUntil = parseDateTime(payload.safeUntil);

  if (!availableFrom) {
    errors.push("A valid availableFrom date and time is required.");
  }

  if (!safeUntil) {
    errors.push("A valid safeUntil date and time is required.");
  }

  if (availableFrom && safeUntil) {
    if (safeUntil <= availableFrom) {
      errors.push("safeUntil must be later than availableFrom.");
    }

    if (safeUntil <= new Date()) {
      errors.push("safeUntil must be in the future.");
    }
  }

  let preparedAt = null;

  if (
    payload.preparedAt !== undefined &&
    payload.preparedAt !== null &&
    payload.preparedAt !== ""
  ) {
    preparedAt = parseDateTime(payload.preparedAt);

    if (!preparedAt) {
      errors.push("preparedAt must be a valid date and time.");
    } else if (availableFrom && preparedAt > availableFrom) {
      errors.push("preparedAt cannot be later than availableFrom.");
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      data: null,
    };
  }

  return {
    valid: true,
    errors: [],
    data: {
      foodItemId,
      quantity,
      unit,
      preparedAt: preparedAt ? toMySQLDateTime(preparedAt) : null,
      availableFrom: toMySQLDateTime(availableFrom),
      safeUntil: toMySQLDateTime(safeUntil),
    },
  };
}
