
import pool from "../config/db.js";

export const getDashboardStats = async () => {
  const queries = [
    `SELECT COUNT(*) AS total FROM users`,

    `SELECT COUNT(*) AS total FROM food_donors`,

    `SELECT COUNT(*) AS total
     FROM food_listings
     WHERE status = 'AVAILABLE'`,

    `SELECT COUNT(*) AS total FROM ai_predictions`,

    `SELECT COUNT(*) AS total
     FROM pickup_requests
     WHERE status = 'PENDING'`,

    `SELECT COUNT(*) AS total
     FROM delivery_assignments
     WHERE status = 'DELIVERED'`
  ];

  const results = await Promise.all(
    queries.map(query => pool.query(query))
  );

  return {
    totalUsers: Number(results[0][0][0].total),
    totalDonors: Number(results[1][0][0].total),
    availableFood: Number(results[2][0][0].total),
    totalPredictions: Number(results[3][0][0].total),
    pendingPickups: Number(results[4][0][0].total),
    successfulDeliveries: Number(results[5][0][0].total)
  };
};
