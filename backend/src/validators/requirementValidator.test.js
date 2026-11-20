
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateCreateRequirementPayload,
  validateUpdateRequirementPayload,
} from "./requirementValidator.js";

const validPayload = {
  categoryId: 1,
  foodItemId: 1,
  quantityRequired: 25.5,
  unit: " meals ",
  urgency: "high",
  neededBy: "2099-12-31T12:30:45",
};

// 1. Accept valid requirement data and normalize its values.
test("accepts and normalizes a valid requirement payload", () => {
  const result = validateCreateRequirementPayload(validPayload);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);

  assert.deepEqual(result.data, {
    categoryId: 1,
    foodItemId: 1,
    quantityRequired: 25.5,
    unit: "meals",
    urgency: "HIGH",
    neededBy: "2099-12-31 12:30:45",
  });
});

// 2. Reject null, arrays and non-object request bodies.
test("rejects invalid request body types", () => {
  for (const payload of [null, undefined, [], "requirement", 10]) {
    const result = validateCreateRequirementPayload(payload);

    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
    assert.equal(result.data, null);
  }
});

// 3. Accept an omitted food item and default urgency.
test("allows an optional food item and defaults urgency to MEDIUM", () => {
  const {
    foodItemId,
    urgency,
    ...payload
  } = validPayload;

  const result = validateCreateRequirementPayload(payload);

  assert.equal(result.valid, true);
  assert.equal(result.data.foodItemId, null);
  assert.equal(result.data.urgency, "MEDIUM");
});

// 4. Accept null or blank food item values.
test("accepts null or blank foodItemId values", () => {
  for (const foodItemId of [null, ""]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      foodItemId,
    });

    assert.equal(result.valid, true);
    assert.equal(result.data.foodItemId, null);
  }
});

// 5. Reject invalid category IDs.
test("rejects missing or invalid category IDs", () => {
  for (const categoryId of [undefined, null, 0, -1, 1.5, "abc"]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      categoryId,
    });

    assert.equal(result.valid, false, `categoryId: ${categoryId}`);
    assert.ok(
      result.errors.some((error) =>
        error.includes("categoryId")
      )
    );
  }
});

// 6. Reject invalid food item IDs.
test("rejects invalid food item IDs", () => {
  for (const foodItemId of [0, -1, 1.5, "abc"]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      foodItemId,
    });

    assert.equal(result.valid, false, `foodItemId: ${foodItemId}`);
    assert.ok(
      result.errors.some((error) =>
        error.includes("foodItemId")
      )
    );
  }
});

// 7. Validate positive quantity and DECIMAL(10,2) limits.
test("accepts valid quantities and rejects invalid quantities", () => {
  for (const quantityRequired of [1, 25.5, 99.99, 99999999.99, "12.50"]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      quantityRequired,
    });

    assert.equal(
      result.valid,
      true,
      `quantityRequired: ${quantityRequired}`
    );
  }

  for (const quantityRequired of [
    0,
    -1,
    100000000,
    1.234,
    "abc",
    Infinity,
  ]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      quantityRequired,
    });

    assert.equal(
      result.valid,
      false,
      `quantityRequired: ${quantityRequired}`
    );
  }
});

// 8. Validate unit length and required value.
test("rejects blank or oversized units", () => {
  for (const unit of ["", "   ", "A".repeat(21), 123]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      unit,
    });

    assert.equal(result.valid, false, `unit: ${unit}`);
  }

  const validUnit = validateCreateRequirementPayload({
    ...validPayload,
    unit: "meals",
  });

  assert.equal(validUnit.valid, true);
});

// 9. Accept all supported urgency levels.
test("accepts all supported urgency levels", () => {
  const urgencies = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

  for (const urgency of urgencies) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      urgency,
    });

    assert.equal(result.valid, true, urgency);
    assert.equal(result.data.urgency, urgency);
  }
});

// 10. Reject unsupported urgency values.
test("rejects invalid urgency values", () => {
  for (const urgency of ["URGENT", "NORMAL", "", 10]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      urgency,
    });

    assert.equal(result.valid, false, `urgency: ${urgency}`);
  }
});

// 11. Require a valid future neededBy date and time.
test("rejects missing, invalid or past neededBy values", () => {
  for (const neededBy of [
    undefined,
    null,
    "",
    "not-a-date",
    "2020-01-01T10:00:00",
    "2099-02-30T12:00:00",
    "2099-13-01T12:00:00",
  ]) {
    const result = validateCreateRequirementPayload({
      ...validPayload,
      neededBy,
    });

    assert.equal(result.valid, false, `neededBy: ${neededBy}`);
  }
});

// 12. Allow partial updates containing only supplied fields.
test("accepts valid partial requirement updates", () => {
  const result = validateUpdateRequirementPayload({
    quantityRequired: 40,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.data, {
    quantityRequired: 40,
  });
});

// 13. Validate fields explicitly supplied during updates.
test("validates explicitly supplied fields during updates", () => {
  const result = validateUpdateRequirementPayload({
    urgency: "critical",
    foodItemId: null,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.data, {
    foodItemId: null,
    urgency: "CRITICAL",
  });
});

// 14. Reject empty or invalid partial updates.
test("rejects empty and invalid partial updates", () => {
  const emptyUpdate = validateUpdateRequirementPayload({});

  assert.equal(emptyUpdate.valid, false);
  assert.ok(
    emptyUpdate.errors.some((error) =>
      error.includes("At least one field")
    )
  );

  const invalidUpdate = validateUpdateRequirementPayload({
    quantityRequired: -5,
  });

  assert.equal(invalidUpdate.valid, false);
  assert.equal(invalidUpdate.data, null);
});