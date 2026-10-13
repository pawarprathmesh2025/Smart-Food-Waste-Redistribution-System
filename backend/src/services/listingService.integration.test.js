
import test, { after } from "node:test";
import assert from "node:assert/strict";

import pool from "../config/db.js";
import { createListing } from "./listingService.js";

const enabled = process.env.RUN_DB_INTEGRATION_TESTS === "1";

test(
  "MySQL: creates a listing and records its initial audit history",
  { skip: !enabled },
  async () => {
    let listingId;
    let availableFrom;
    let safeUntil;

    const userId = 2;
    const foodItemId = 1;
    const quantity = 2.37;
    const unit = "meals";

    try {
      // Verify the existing test donor is active and verified.
      const [donors] = await pool.execute(
        `SELECT fd.donor_id, fd.verification_status,
                u.status AS user_status
         FROM food_donors AS fd
         JOIN users AS u ON u.user_id = fd.user_id
         WHERE fd.user_id = ?
         LIMIT 1`,
        [userId]
      );

      assert.equal(donors.length, 1);
      assert.equal(donors[0].verification_status, "VERIFIED");
      assert.equal(donors[0].user_status, "ACTIVE");

      // Verify the test food item exists.
      const [foodItems] = await pool.execute(
        "SELECT food_item_id FROM food_items WHERE food_item_id = ?",
        [foodItemId]
      );

      assert.equal(foodItems.length, 1);

      // Use MySQL's clock for consistent DATETIME values.
      const [times] = await pool.query(`
        SELECT
          DATE_FORMAT(
            NOW() + INTERVAL 5 MINUTE, '%Y-%m-%d %H:%i:%s'
          ) AS available_from,
          DATE_FORMAT(
            NOW() + INTERVAL 3 HOUR, '%Y-%m-%d %H:%i:%s'
          ) AS safe_until
      `);

      availableFrom = times[0].available_from;
      safeUntil = times[0].safe_until;

      const created = await createListing({
        userId,
        foodItemId,
        quantity,
        unit,
        preparedAt: null,
        availableFrom,
        safeUntil,
      });

      listingId = created?.listing_id;

      assert.ok(listingId, "The created listing ID should be returned");
      assert.equal(created.status, "AVAILABLE");

      const [listings] = await pool.execute(
        `SELECT listing_id, donor_id, status
         FROM food_listings
         WHERE listing_id = ?`,
        [listingId]
      );

      assert.equal(listings.length, 1);
      assert.equal(listings[0].donor_id, donors[0].donor_id);
      assert.equal(listings[0].status, "AVAILABLE");

      const [history] = await pool.execute(
        `SELECT previous_status, new_status, reason,
                changed_by_user_id
         FROM food_listing_status_history
         WHERE listing_id = ?
           AND reason = 'LISTING_CREATED'`,
        [listingId]
      );

      assert.equal(history.length, 1);
      assert.equal(history[0].previous_status, null);
      assert.equal(history[0].new_status, "AVAILABLE");
      assert.equal(history[0].reason, "LISTING_CREATED");
      assert.equal(history[0].changed_by_user_id, userId);
    } finally {
      // Find this test's listing even if creation committed but
      // the service failed while fetching its response.
      if (availableFrom && safeUntil) {
        const [matches] = await pool.execute(
          `SELECT fl.listing_id
           FROM food_listings AS fl
           JOIN food_donors AS fd ON fd.donor_id = fl.donor_id
           WHERE fd.user_id = ?
             AND fl.food_item_id = ?
             AND fl.quantity = ?
             AND fl.unit = ?
             AND fl.available_from = ?
             AND fl.safe_until = ?`,
          [
            userId,
            foodItemId,
            quantity,
            unit,
            availableFrom,
            safeUntil,
          ]
        );

        const cleanupIds = new Set(
          matches.map((row) => row.listing_id)
        );

        if (listingId) {
          cleanupIds.add(listingId);
        }

        for (const id of cleanupIds) {
          await pool.execute(
            "DELETE FROM food_listing_status_history WHERE listing_id = ?",
            [id]
          );

          await pool.execute(
            "DELETE FROM food_listings WHERE listing_id = ?",
            [id]
          );
        }
      }
    }
  }
);

after(async () => {
  await pool.end();
});
