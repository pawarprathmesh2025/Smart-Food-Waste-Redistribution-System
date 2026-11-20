import test from "node:test";
import assert from "node:assert/strict";

import {
  validateRecipientPayload,
} from "./recipientValidator.js";

const validPayload = {
  organization_name: " Hope Community Kitchen ",
  organization_type: "community_kitchen",
  capacity: 300,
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

// 1. Accept valid recipient data and normalize its values.
test("accepts and normalizes a valid recipient payload", () => {
  const result = validateRecipientPayload(validPayload);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);

  assert.deepEqual(result.data, {
    organizationName: "Hope Community Kitchen",
    organizationType: "COMMUNITY_KITCHEN",
    capacity: 300,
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
  for (const payload of [null, undefined, [], "recipient", 10]) {
    const result = validateRecipientPayload(payload);

    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
    assert.equal(result.data, null);
  }
});

// 3. Reject a missing or blank organization name.
test("rejects a blank organization name", () => {
  const result = validateRecipientPayload({
    ...validPayload,
    organization_name: "   ",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("Organization name")
    )
  );
});

// 4. Reject organization names exceeding the database limit.
test("rejects organization names longer than 150 characters", () => {
  const result = validateRecipientPayload({
    ...validPayload,
    organization_name: "A".repeat(151),
  });

  assert.equal(result.valid, false);
});

// 5. Reject unsupported organization types.
test("rejects an invalid organization type", () => {
  const result = validateRecipientPayload({
    ...validPayload,
    organization_type: "RESTAURANT",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("Invalid organization_type")
    )
  );
});

// 6. Accept every organization type defined by the schema.
test("accepts all supported recipient organization types", () => {
  const types = [
    "NGO",
    "SHELTER",
    "FOOD_BANK",
    "COMMUNITY_KITCHEN",
    "ORPHANAGE",
    "OTHER",
  ];

  for (const organizationType of types) {
    const result = validateRecipientPayload({
      ...validPayload,
      organization_type: organizationType,
    });

    assert.equal(result.valid, true, organizationType);
  }
});

// 7. Validate optional recipient capacity.
test("accepts null or omitted capacity and rejects invalid capacity", () => {
  for (const capacity of [undefined, null]) {
    const result = validateRecipientPayload({
      ...validPayload,
      capacity,
    });

    assert.equal(result.valid, true);
    assert.equal(result.data.capacity, null);
  }

  for (const capacity of [0, -1, 1.5, 2147483648, "300"]) {
    const result = validateRecipientPayload({
      ...validPayload,
      capacity,
    });

    assert.equal(result.valid, false, `Capacity: ${capacity}`);
  }
});

// 8. Validate required location fields.
test("rejects missing or invalid location fields", () => {
  const missingLocation = validateRecipientPayload({
    ...validPayload,
    location: null,
  });

  assert.equal(missingLocation.valid, false);

  const invalidAddress = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      address: " ",
    },
  });

  assert.equal(invalidAddress.valid, false);

  const invalidCity = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      city: "",
    },
  });

  assert.equal(invalidCity.valid, false);
});

// 9. Validate optional area and pincode fields.
test("rejects invalid area and pincode values", () => {
  const invalidArea = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      area: "A".repeat(101),
    },
  });

  assert.equal(invalidArea.valid, false);

  const invalidPincode = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      pincode: "12345678901",
    },
  });

  assert.equal(invalidPincode.valid, false);
});

// 10. Validate latitude and longitude ranges.
test("rejects invalid geographical coordinates", () => {
  const invalidLatitude = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      latitude: 91,
    },
  });

  assert.equal(invalidLatitude.valid, false);

  const invalidLongitude = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      longitude: -181,
    },
  });

  assert.equal(invalidLongitude.valid, false);

  const invalidCoordinateType = validateRecipientPayload({
    ...validPayload,
    location: {
      ...validPayload.location,
      latitude: "18.52",
    },
  });

  assert.equal(invalidCoordinateType.valid, false);
});
