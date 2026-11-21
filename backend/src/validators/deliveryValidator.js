
const MAX_INT = 2147483647;

const isValidId = (value) =>
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= MAX_INT;

// Validate an ADMIN assignment request.
export function validateAssignmentPayload(payload) {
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

  const pickupRequestId = payload.pickup_request_id;
  const volunteerId = payload.volunteer_id;

  if (!isValidId(pickupRequestId)) {
    errors.push(
      "pickup_request_id must be a positive integer."
    );
  }

  if (!isValidId(volunteerId)) {
    errors.push(
      "volunteer_id must be a positive integer."
    );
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
      pickupRequestId,
      volunteerId,
    },
  };
}
