
const MAX_QUANTITY = 99999999.99;

function parseDateTime(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const normalized = value.trim();

  // Accept YYYY-MM-DDTHH:mm, YYYY-MM-DDTHH:mm:ss,
  // or the equivalent MySQL datetime format.
  const match = normalized.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/
  );

  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] =
    match;

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText ?? 0);

  if (
    year < 1000 ||
    month < 1 ||
    month > 12 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const daysInMonth = new Date(
    Date.UTC(year, month, 0)
  ).getUTCDate();

  if (day < 1 || day > daysInMonth) {
    return null;
  }

  const parsed = new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
    0
  );

  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toMySQLDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function validatePositiveId(value, fieldName, errors, data) {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    errors.push(`${fieldName} must be a positive integer.`);
    return;
  }

  data[fieldName] = id;
}

export function validateCreatePickupPayload(payload) {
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

  validatePositiveId(
    payload.listingId,
    "listingId",
    errors,
    data
  );

  validatePositiveId(
    payload.requirementId,
    "requirementId",
    errors,
    data
  );

  const requestedQuantity = Number(payload.requestedQuantity);

  if (
    !Number.isFinite(requestedQuantity) ||
    requestedQuantity <= 0 ||
    requestedQuantity > MAX_QUANTITY ||
    Math.abs(
      requestedQuantity * 100 -
      Math.round(requestedQuantity * 100)
    ) > 0.000001
  ) {
    errors.push(
      "requestedQuantity must be greater than zero, have at most two decimal places, and not exceed 99999999.99."
    );
  } else {
    data.requestedQuantity = requestedQuantity;
  }

  // Scheduling is optional because the database column is nullable.
  if (
    payload.scheduledPickupAt === undefined ||
    payload.scheduledPickupAt === null ||
    payload.scheduledPickupAt === ""
  ) {
    data.scheduledPickupAt = null;
  } else {
    const scheduledPickupAt = parseDateTime(
      payload.scheduledPickupAt
    );

    if (!scheduledPickupAt) {
      errors.push(
        "scheduledPickupAt must be a valid date and time in YYYY-MM-DDTHH:mm or YYYY-MM-DD HH:mm:ss format."
      );
    } else if (scheduledPickupAt <= new Date()) {
      errors.push("scheduledPickupAt must be in the future.");
    } else {
      data.scheduledPickupAt =
        toMySQLDateTime(scheduledPickupAt);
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
    data,
  };
}
