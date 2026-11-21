
import test from "node:test";
import assert from "node:assert/strict";

import {
  getAllRequirements,
  getRequirementsByUserId,
  getRequirementById,
  createRequirement,
  updateRequirement,
  cancelRequirement,
} from "./requirementService.js";

const requirementDetails = {
  requirement_id: 15,
  recipient_id: 5,
  category_id: 1,
  food_item_id: 1,
  quantity_required: 25,
  unit: "meals",
  urgency: "HIGH",
  needed_by: "2099-12-31 12:30:45",
  status: "OPEN",
  user_id: 10,
  organization_name: "Hope Community Kitchen",
  category_name: "VEGETARIAN",
  food_name: "Rice",
};

const existingRequirement = {
  requirement_id: 15,
  recipient_id: 5,
  category_id: 1,
  food_item_id: 1,
  quantity_required: 25,
  unit: "meals",
  urgency: "HIGH",
  needed_by: "2099-12-31 12:30:45",
  status: "OPEN",
  user_id: 10,
};

const verifiedRecipient = {
  recipient_id: 5,
  verification_status: "VERIFIED",
  user_status: "ACTIVE",
};

const createInput = {
  userId: 10,
  categoryId: 1,
  foodItemId: 1,
  quantityRequired: 25,
  unit: "meals",
  urgency: "HIGH",
  neededBy: "2099-12-31 12:30:45",
};

const createMockDb = ({
  connectionResults = [],
  detailRows = [],
} = {}) => {
  const calls = {
    connectionQueries: [],
    poolQueries: [],
    events: [],
  };

  let resultIndex = 0;

  const connection = {
    beginTransaction: async () => {
      calls.events.push("BEGIN");
    },

    execute: async (sql, params = []) => {
      calls.connectionQueries.push({ sql, params });

      if (resultIndex >= connectionResults.length) {
        throw new Error("Unexpected database query");
      }

      return connectionResults[resultIndex++];
    },

    commit: async () => {
      calls.events.push("COMMIT");
    },

    rollback: async () => {
      calls.events.push("ROLLBACK");
    },

    release: () => {
      calls.events.push("RELEASE");
    },
  };

  const dbPool = {
    getConnection: async () => connection,

    execute: async (sql, params = []) => {
      calls.poolQueries.push({ sql, params });
      return [detailRows, []];
    },
  };

  return { dbPool, calls };
};

// 1. Fetch all requirements.
test("fetches all requirements", async () => {
  const dbPool = {
    execute: async (sql) => {
      assert.match(sql, /recipient_requirements/);
      assert.match(sql, /ORDER BY rr\.requirement_id DESC/);

      return [[requirementDetails], []];
    },
  };

  const result = await getAllRequirements({ dbPool });

  assert.deepEqual(result, [requirementDetails]);
});

// 2. Fetch requirements belonging to a specific recipient user.
test("fetches requirements by recipient user ID", async () => {
  const dbPool = {
    execute: async (sql, params) => {
      assert.match(sql, /WHERE ro\.user_id = \?/);
      assert.deepEqual(params, [10]);

      return [[requirementDetails], []];
    },
  };

  const result = await getRequirementsByUserId(10, { dbPool });

  assert.deepEqual(result, [requirementDetails]);
});

// 3. Fetch a requirement by ID.
test("fetches a requirement by ID", async () => {
  const dbPool = {
    execute: async (sql, params) => {
      assert.match(sql, /WHERE rr\.requirement_id = \?/);
      assert.deepEqual(params, [15]);

      return [[requirementDetails], []];
    },
  };

  const result = await getRequirementById(15, { dbPool });

  assert.deepEqual(result, requirementDetails);
});

// 4. Return null when a requirement does not exist.
test("returns null when requirement ID does not exist", async () => {
  const dbPool = {
    execute: async () => [[], []],
  };

  const result = await getRequirementById(999, { dbPool });

  assert.equal(result, null);
});

// 5. Successfully create a requirement transactionally.
test("creates a requirement for an active verified recipient", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[verifiedRecipient], []],
      [[{ category_id: 1 }], []],
      [[{ food_item_id: 1, category_id: 1 }], []],
      [{ insertId: 15 }, []],
    ],
    detailRows: [requirementDetails],
  });

  const result = await createRequirement(
    createInput,
    { dbPool }
  );

  assert.deepEqual(result, requirementDetails);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 4);

  assert.match(
    calls.connectionQueries[0].sql,
    /recipient_organizations/
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /food_categories/
  );

  assert.match(
    calls.connectionQueries[2].sql,
    /food_items/
  );

  assert.match(
    calls.connectionQueries[3].sql,
    /INSERT INTO recipient_requirements/
  );

  assert.deepEqual(
    calls.connectionQueries[3].params,
    [5, 1, 1, 25, "meals", "HIGH", "2099-12-31 12:30:45"]
  );

  assert.match(
    calls.connectionQueries[3].sql,
    /'OPEN'/
  );

  assert.equal(calls.poolQueries.length, 1);
});

// 6. Successfully create a requirement without a specific food item.
test("creates a category-level requirement without a food item", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[verifiedRecipient], []],
      [[{ category_id: 1 }], []],
      [{ insertId: 16 }, []],
    ],
    detailRows: [
      {
        ...requirementDetails,
        requirement_id: 16,
        food_item_id: null,
        food_name: null,
      },
    ],
  });

  const result = await createRequirement(
    {
      ...createInput,
      foodItemId: null,
    },
    { dbPool }
  );

  assert.equal(result.food_item_id, null);
  assert.equal(calls.connectionQueries.length, 3);

  assert.ok(
    !calls.connectionQueries.some((query) =>
      /FROM food_items/.test(query.sql)
    )
  );

  assert.equal(
    calls.connectionQueries[2].params[2],
    null
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 7. Reject creation when the recipient profile does not exist.
test("rejects creation when recipient profile is missing", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[], []],
    ],
  });

  await assert.rejects(
    createRequirement(createInput, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.deepEqual(calls.events, [
    "BEGIN",
    "ROLLBACK",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 1);
  assert.equal(calls.poolQueries.length, 0);
});

// 8. Reject inactive recipient accounts.
test("rejects creation for an inactive recipient account", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        ...verifiedRecipient,
        user_status: "INACTIVE",
      }], []],
    ],
  });

  await assert.rejects(
    createRequirement(createInput, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 9. Reject unverified recipient profiles.
test("rejects creation for an unverified recipient", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        ...verifiedRecipient,
        verification_status: "PENDING",
      }], []],
    ],
  });

  await assert.rejects(
    createRequirement(createInput, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 10. Reject a category that does not exist.
test("rejects creation when food category does not exist", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[verifiedRecipient], []],
      [[], []],
    ],
  });

  await assert.rejects(
    createRequirement(createInput, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 2);
});

// 11. Reject a food item that does not exist.
test("rejects creation when selected food item does not exist", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[verifiedRecipient], []],
      [[{ category_id: 1 }], []],
      [[], []],
    ],
  });

  await assert.rejects(
    createRequirement(createInput, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 3);
});

// 12. Reject a food item belonging to a different category.
test("rejects a food item that does not belong to the selected category", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[verifiedRecipient], []],
      [[{ category_id: 1 }], []],
      [[{ food_item_id: 1, category_id: 2 }], []],
    ],
  });

  await assert.rejects(
    createRequirement(createInput, { dbPool }),
    (error) => error.statusCode === 400
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 3);
});

// 13. Successfully update an owned OPEN requirement.
test("updates an owned OPEN requirement and preserves unspecified fields", async () => {
  const updatedRequirement = {
    ...requirementDetails,
    quantity_required: 40,
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
        [[existingRequirement], []],

        // No active pickup requests exist.
        [[], []],

        // Validate category.
        [[{ category_id: 1 }], []],

        // Validate food item.
        [[{ food_item_id: 1, category_id: 1 }], []],

        // Update requirement.
        [{ affectedRows: 1 }, []],
    ],
    detailRows: [updatedRequirement],
  });

  const result = await updateRequirement(
    15,
    {
      userId: 10,
      quantityRequired: 40,
    },
    { dbPool }
  );

  assert.deepEqual(result, updatedRequirement);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 5);

  assert.match(
    calls.connectionQueries[4].sql,
    /UPDATE recipient_requirements/
  );

  assert.deepEqual(
    calls.connectionQueries[4].params,
    [
      1,
      1,
      40,
      "meals",
      "HIGH",
      "2099-12-31 12:30:45",
      15,
    ]
  );
});

// 14. Return null when updating a missing requirement.
test("returns null when updating a nonexistent requirement", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[], []],
    ],
  });

  const result = await updateRequirement(
    999,
    {
      userId: 10,
      quantityRequired: 40,
    },
    { dbPool }
  );

  assert.equal(result, null);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.poolQueries.length, 0);
});

// 15. Prevent one recipient from updating another recipient's requirement.
test("prevents updating another user's requirement", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[existingRequirement], []],
    ],
  });

  await assert.rejects(
    updateRequirement(
      15,
      {
        userId: 11,
        quantityRequired: 40,
      },
      { dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 16. Prevent updates to requirements already involved in fulfilment.
test("prevents updating a non-OPEN requirement", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        ...existingRequirement,
        status: "MATCHED",
      }], []],
    ],
  });

  await assert.rejects(
    updateRequirement(
      15,
      {
        userId: 10,
        quantityRequired: 40,
      },
      { dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 17. Successfully cancel an owned OPEN requirement.
test("cancels an owned OPEN requirement", async () => {
  const cancelledRequirement = {
    ...requirementDetails,
    status: "CANCELLED",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
        [[existingRequirement], []],

        // No active pickup requests exist.
        [[], []],

        // Cancel requirement.
        [{ affectedRows: 1 }, []],
    ],
    detailRows: [cancelledRequirement],
  });

  const result = await cancelRequirement(
    15,
    10,
    { dbPool }
  );

  assert.deepEqual(result, cancelledRequirement);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 3);

  assert.match(
    calls.connectionQueries[2].sql,
    /SET status = 'CANCELLED'/
  );

  assert.deepEqual(
    calls.connectionQueries[2].params,
    [15]
  );
});

// 18. Return null when cancelling a missing requirement.
test("returns null when cancelling a nonexistent requirement", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[], []],
    ],
  });

  const result = await cancelRequirement(
    999,
    10,
    { dbPool }
  );

  assert.equal(result, null);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.poolQueries.length, 0);
});

// 19. Prevent one recipient from cancelling another recipient's requirement.
test("prevents cancelling another user's requirement", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[existingRequirement], []],
    ],
  });

  await assert.rejects(
    cancelRequirement(15, 11, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 20. Prevent cancellation of requirements already involved in fulfilment.
test("prevents cancelling a non-OPEN requirement", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        ...existingRequirement,
        status: "FULFILLED",
      }], []],
    ],
  });

  await assert.rejects(
    cancelRequirement(15, 10, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});


test("prevents updating a requirement with an active pickup request", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[existingRequirement], []],

      // A linked, non-cancelled pickup request exists.
      [[{ pickup_request_id: 19 }], []],
    ],
  });

  await assert.rejects(
    updateRequirement(
      15,
      {
        userId: 10,
        quantityRequired: 40,
      },
      { dbPool }
    ),
    (error) =>
      error.statusCode === 409 &&
      /active pickup requests/i.test(error.message)
  );

  assert.deepEqual(calls.events, [
    "BEGIN",
    "ROLLBACK",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 2);

  assert.match(
    calls.connectionQueries[1].sql,
    /status\s*<>\s*'CANCELLED'/i
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /FOR UPDATE/i
  );
});

test("prevents cancelling a requirement with an active pickup request", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[existingRequirement], []],

      // A linked, non-cancelled pickup request exists.
      [[{ pickup_request_id: 19 }], []],
    ],
  });

  await assert.rejects(
    cancelRequirement(15, 10, { dbPool }),
    (error) =>
      error.statusCode === 409 &&
      /active pickup requests/i.test(error.message)
  );

  assert.deepEqual(calls.events, [
    "BEGIN",
    "ROLLBACK",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 2);

  assert.match(
    calls.connectionQueries[1].sql,
    /status\s*<>\s*'CANCELLED'/i
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /FOR UPDATE/i
  );
});
