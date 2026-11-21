
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateVolunteerPayload,
} from "./volunteerValidator.js";

const validPayload = {
  vehicle_type: "bike",
  location: {
    address: " FC Road ",
    area: " Shivajinagar ",
    city: " Pune ",
    state: " Maharashtra ",
    pincode: "411005",
    latitude: 18.5204,
    longitude: 73.8567,
  },
};

// 1. Accept and normalize valid volunteer data.
test("accepts and normalizes a valid volunteer payload", () => {
  const result = validateVolunteerPayload(validPayload);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);

  assert.deepEqual(result.data, {
    vehicleType: "BIKE",
    location: {
      address: "FC Road",
      area: "Shivajinagar",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411005",
      latitude: 18.5204,
      longitude: 73.8567,
    },
  });
});

// 2. Reject null, arrays and non-object request bodies.
test("rejects invalid request body types", () => {
  for (const payload of [null, undefined, [], "volunteer", 10]) {
    const result = validateVolunteerPayload(payload);

    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
    assert.equal(result.data, null);
  }
});

// 3. Reject unsupported vehicle types.
test("rejects invalid vehicle types", () => {
  const result = validateVolunteerPayload({
    ...validPayload,
    vehicle_type: "TRUCK",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("Invalid vehicle_type")
    )
  );
});

// 4. Accept all vehicle types supported by the database.
test("accepts all supported vehicle types", () => {
  const vehicleTypes = ["BIKE", "CAR", "VAN", "OTHER"];

  for (const vehicleType of vehicleTypes) {
    const result = validateVolunteerPayload({
      ...validPayload,
      vehicle_type: vehicleType,
    });

    assert.equal(result.valid, true, vehicleType);
    assert.equal(result.data.vehicleType, vehicleType);
  }
});

// 5. Reject missing or invalid location objects.
test("rejects missing or invalid location objects", () => {
  for (const location of [undefined, null, [], "Pune"]) {
    const result = validateVolunteerPayload({
      ...validPayload,
      location,
    });

    assert.equal(result.valid, false);
  }
});

// 6. Validate required address, city and state fields.
test("rejects blank required location fields", () => {
  const invalidFields = [
    { address: " " },
    { city: " " },
    { state: " " },
  ];

  for (const field of invalidFields) {
    const result = validateVolunteerPayload({
      ...validPayload,
      location: {
        ...validPayload.location,
        ...field,
      },
    });

    assert.equal(result.valid, false);
  }
});

// 7. Reject location fields exceeding database limits.
test("rejects oversized location fields", () => {
  const invalidArea = validateVolunteerPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      area: "A".repeat(101),
    },
  });

  const invalidPincode = validateVolunteerPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      pincode: "1".repeat(11),
    },
  });

  const invalidAddress = validateVolunteerPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      address: "A".repeat(256),
    },
  });

  assert.equal(invalidArea.valid, false);
  assert.equal(invalidPincode.valid, false);
  assert.equal(invalidAddress.valid, false);
});

// 8. Validate latitude and longitude boundaries.
test("accepts valid coordinate boundaries", () => {
  const result = validateVolunteerPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      latitude: 90,
      longitude: -180,
    },
  });

  assert.equal(result.valid, true);
});

// 9. Reject invalid coordinate values.
test("rejects invalid geographical coordinates", () => {
  const invalidCoordinates = [
    { latitude: 91 },
    { latitude: -91 },
    { longitude: 181 },
    { longitude: -181 },
    { latitude: "18.52" },
    { longitude: "73.85" },
  ];

  for (const coordinates of invalidCoordinates) {
    const result = validateVolunteerPayload({
      ...validPayload,
      location: {
        ...validPayload.location,
        ...coordinates,
      },
    });

    assert.equal(result.valid, false);
  }
});

// 10. Accept omitted coordinates and optional location details.
test("accepts missing optional location details and coordinates", () => {
  const result = validateVolunteerPayload({
    vehicle_type: "CAR",
    location: {
      address: "FC Road",
      city: "Pune",
      state: "Maharashtra",
    },
  });

  assert.equal(result.valid, true);

  assert.equal(result.data.location.area, null);
  assert.equal(result.data.location.pincode, null);
  assert.equal(result.data.location.latitude, null);
  assert.equal(result.data.location.longitude, null);
});

// 11. Do not accept client-controlled identity or profile status fields.
test("does not expose user ID or profile status from request payload", () => {
  const result = validateVolunteerPayload({
    ...validPayload,
    user_id: 1,
    availability_status: "AVAILABLE",
    verification_status: "VERIFIED",
  });

  assert.equal(result.valid, true);
  assert.equal("userId" in result.data, false);
  assert.equal("availabilityStatus" in result.data, false);
  assert.equal("verificationStatus" in result.data, false);
});
