const VALID_URGENCIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const MAX_QUANTITY = 99999999.99;

function parseDateTime(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const normalized = value.trim();

  // Require a date and time, not just a date.
  const dateParts = normalized.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ]/
  );

  if (!dateParts) {
    return null;
  }

  const year = Number(dateParts[1]);
  const month = Number(dateParts[2]);
  const day = Number(dateParts[3]);

  if (year < 1000 || month < 1 || month > 12) {
    return null;
  }

  // Reject impossible calendar dates, including invalid leap days.
  const daysInMonth = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  if (day < 1 || day > daysInMonth) {
    return null;
  }

  const parsed = new Date(normalized);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toMySQLDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function validateRequirementFields(payload, isUpdate = false) {
  const errors = [];
  const data = {};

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

  if (!isUpdate || payload.categoryId !== undefined) {
    const categoryId = Number(payload.categoryId);

    if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
      errors.push("categoryId must be a positive integer.");
    } else {
      data.categoryId = categoryId;
    }
  }

  if (!isUpdate || payload.foodItemId !== undefined) {
    if (
  payload.foodItemId === undefined ||
  payload.foodItemId === null ||
  payload.foodItemId === ""
) {
  data.foodItemId = null;
} else {
      const foodItemId = Number(payload.foodItemId);

      if (!Number.isSafeInteger(foodItemId) || foodItemId <= 0) {
        errors.push("foodItemId must be a positive integer or null.");
      } else {
        data.foodItemId = foodItemId;
      }
    }
  }

  if (!isUpdate || payload.quantityRequired !== undefined) {
    const quantityRequired = Number(payload.quantityRequired);

    if (
      !Number.isFinite(quantityRequired) ||
      quantityRequired <= 0 ||
      quantityRequired > MAX_QUANTITY ||
      Math.abs(
        quantityRequired * 100 -
        Math.round(quantityRequired * 100)
      ) > 0.000001
    ) {
      errors.push(
        "quantityRequired must be greater than zero, have at most two decimal places, and not exceed 99999999.99."
      );
    } else {
      data.quantityRequired = quantityRequired;
    }
  }

  if (!isUpdate || payload.unit !== undefined) {
    const unit =
      typeof payload.unit === "string" ? payload.unit.trim() : "";

    if (!unit || unit.length > 20) {
      errors.push("Unit must contain between 1 and 20 characters.");
    } else {
      data.unit = unit;
    }
  }

  if (!isUpdate || payload.urgency !== undefined) {
    const urgency =
      payload.urgency === undefined
        ? "MEDIUM"
        : typeof payload.urgency === "string"
          ? payload.urgency.trim().toUpperCase()
          : "";

    if (!VALID_URGENCIES.includes(urgency)) {
      errors.push(
        "urgency must be LOW, MEDIUM, HIGH, or CRITICAL."
      );
    } else {
      data.urgency = urgency;
    }
  }

  if (!isUpdate || payload.neededBy !== undefined) {
    const neededBy = parseDateTime(payload.neededBy);

    if (!neededBy) {
      errors.push("A valid neededBy date and time is required.");
    } else if (neededBy <= new Date()) {
      errors.push("neededBy must be in the future.");
    } else {
      data.neededBy = toMySQLDateTime(neededBy);
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      data: null,
    };
  }

  if (isUpdate && Object.keys(data).length === 0) {
    return {
      valid: false,
      errors: ["At least one field must be provided for updating."],
      data: null,
    };
  }

  return {
    valid: true,
    errors: [],
    data,
  };
}

export function validateCreateRequirementPayload(payload) {
  return validateRequirementFields(payload);
}

export function validateUpdateRequirementPayload(payload) {
  return validateRequirementFields(payload, true);
}
