
import pool from "../config/db.js";

// Get all users with their role names
export const getAllUsers = async (search = "", roleId = "", status = "") => {
  let sql = `
    SELECT
      u.user_id,
      u.first_name,
      u.last_name,
      u.email,
      u.phone,
      u.role_id,
      r.role_name,
      u.status,
      u.created_at
    FROM users u
    INNER JOIN roles r ON u.role_id = r.role_id
    WHERE 1 = 1
  `;

  const params = [];

  if (search.trim()) {
    sql += `
      AND (
        u.first_name LIKE ?
        OR u.last_name LIKE ?
        OR u.email LIKE ?
      )
    `;

    const keyword = `%${search.trim()}%`;
    params.push(keyword, keyword, keyword);
  }

  if (roleId) {
    sql += " AND u.role_id = ?";
    params.push(roleId);
  }

  if (status) {
    sql += " AND u.status = ?";
    params.push(status);
  }

  sql += " ORDER BY u.created_at DESC";

  const [users] = await pool.query(sql, params);

  return users;
};

// Update user account status
export const updateUserStatus = async (userId, status) => {
  const [result] = await pool.query(
    `UPDATE users SET status = ? WHERE user_id = ?`,
    [status, userId]
  );

  return result.affectedRows;
};
