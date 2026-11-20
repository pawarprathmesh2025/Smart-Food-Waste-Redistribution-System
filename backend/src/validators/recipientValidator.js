
const RECIPIENT_TYPES = [
  "NGO",
  "SHELTER",
  "FOOD_BANK",
  "COMMUNITY_KITCHEN",
  "ORPHANAGE",
  "OTHER",
];

const MAX_INT = 2147483647;

function validateLocation(location, errors) {
  if (
    !location ||
    typeof location !== "object" ||
    Array.isArray(location)
  ) {
    errors.push("A valid location object is required.");
    return;
  }

  if (
    typeof location.address !== "string" ||
    !location.address.trim() ||
    location.address.trim().length > 255
  ) {
    errors.push("Address is required and must not exceed 255 characters.");
  }

  if (
    typeof location.city !== "string" ||
    !location.city.trim() ||
    location.city.trim().length > 100
  ) {
    errors.push("City is required and must not exceed 100 characters.");
  }

  if (
    typeof location.state !== "string" ||
    !location.state.trim() ||
    location.state.trim().length > 100
  ) {
    errors.push("State is required and must not exceed 100 characters.");
  }

  if (
    location.area !== undefined &&
    location.area !== null &&
    (
      typeof location.area !== "string" ||
      location.area.trim().length > 100
    )
  ) {
    errors.push("Area must be a string of at most 100 characters.");
  }

  if (
    location.pincode !== undefined &&
    location.pincode !== null &&
    (
      typeof location.pincode !== "string" ||
      location.pincode.trim().length > 10
    )
  ) {
    errors.push("Pincode must be a string of at most 10 characters.");
  }

  if (
    location.latitude !== undefined &&
    location.latitude !== null &&
    (
      typeof location.latitude !== "number" ||
      !Number.isFinite(location.latitude) ||
      location.latitude < -90 ||
      location.latitude > 90
    )
  ) {
    errors.push("Latitude must be a valid number between -90 and 90.");
  }

  if (
    location.longitude !== undefined &&
    location.longitude !== null &&
    (
      typeof location.longitude !== "number" ||
      !Number.isFinite(location.longitude) ||
      location.longitude < -180 ||
      location.longitude > 180
    )
  ) {
    errors.push("Longitude must be a valid number between -180 and 180.");
  }
}

export function validateRecipientPayload(payload) {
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

  const organizationName =
    typeof payload.organization_name === "string"
      ? payload.organization_name.trim()
      : "";

  const organizationType =
    typeof payload.organization_type === "string"
      ? payload.organization_type.trim().toUpperCase()
      : "";

  const capacity = payload.capacity;

  if (!organizationName || organizationName.length > 150) {
    errors.push(
      "Organization name is required and must not exceed 150 characters."
    );
  }

  if (!RECIPIENT_TYPES.includes(organizationType)) {
    errors.push(
      `Invalid organization_type. Allowed values: ${RECIPIENT_TYPES.join(", ")}.`
    );
  }

  if (
    capacity !== undefined &&
    capacity !== null &&
    (
      !Number.isSafeInteger(capacity) ||
      capacity <= 0 ||
      capacity > MAX_INT
    )
  ) {
    errors.push(
      `Capacity must be a positive integer not greater than ${MAX_INT}.`
    );
  }

  validateLocation(payload.location, errors);

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      data: null,
    };
  }

  const location = payload.location;

  return {
    valid: true,
    errors: [],
    data: {
      organizationName,
      organizationType,
      capacity: capacity ?? null,
      location: {
        address: location.address.trim(),
        area: location.area?.trim() || null,
        city: location.city.trim(),
        state: location.state.trim(),
        pincode: location.pincode?.trim() || null,
        latitude: location.latitude ?? null,
        longitude: location.longitude ?? null,
      },
    },
  };
}
