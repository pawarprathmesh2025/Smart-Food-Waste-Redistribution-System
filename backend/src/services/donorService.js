import pool from "../config/db.js";

export const getAllDonors = async () => {
  const [rows] = await pool.query(`
    SELECT donor_id, name, type, contact_no, address, email
    FROM food_donors
    ORDER BY donor_id DESC
  `);

  return rows;
};

export const createDonor = async ({
  name,
  type,
  contact_no,
  address,
  email,
  user_id,
}) => {
  const [result] = await pool.execute(
    `INSERT INTO food_donors
      (name, type, contact_no, address, email, user_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, type, contact_no, address, email, user_id]
  );

  return {
    donor_id: result.insertId,
    name,
    type,
    contact_no,
    address,
    email,
    user_id,
  };
};
export const getDonorById = async (donorId) => {
  const [rows] = await pool.execute(
    `SELECT donor_id, name, type, contact_no, address, email
     FROM food_donors
     WHERE donor_id = ?`,
    [donorId]
  );

  return rows[0] || null;
};
export const updateDonor = async (
  donorId,
  { name, type, contact_no, address, email }
) => {
  const [result] = await pool.execute(
    `UPDATE food_donors
     SET name = ?, type = ?, contact_no = ?, address = ?, email = ?
     WHERE donor_id = ?`,
    [name, type, contact_no, address, email, donorId]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getDonorById(donorId);
};
export const deleteDonor = async (donorId) => {
  const [result] = await pool.execute(
    "DELETE FROM food_donors WHERE donor_id = ?",
    [donorId]
  );

  return result.affectedRows > 0;
};