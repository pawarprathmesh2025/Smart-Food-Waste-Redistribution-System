
import pool from "../config/db.js";

// GET ALL LOCATIONS
export const fetchAllLocations = async () => {
  const [locations] = await pool.query(
    "SELECT * FROM locations ORDER BY location_id DESC"
  );

  return locations;
};

// GET LOCATION BY ID
export const fetchLocationById = async (id) => {
  const [locations] = await pool.query(
    "SELECT * FROM locations WHERE location_id = ?",
    [id]
  );

  return locations[0] || null;
};

// ADD LOCATION
export const createLocation = async (location) => {
  const {
    address,
    area,
    city,
    state,
    pincode,
    latitude,
    longitude
  } = location;

  const [result] = await pool.query(
    `INSERT INTO locations
    (address, area, city, state, pincode, latitude, longitude)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      address,
      area || null,
      city,
      state,
      pincode || null,
      latitude ?? null,
      longitude ?? null
    ]
  );

  return result.insertId;
};

// UPDATE LOCATION
export const modifyLocation = async (id, location) => {
  const {
    address,
    area,
    city,
    state,
    pincode,
    latitude,
    longitude
  } = location;

  const [result] = await pool.query(
    `UPDATE locations SET
      address = COALESCE(?, address),
      area = COALESCE(?, area),
      city = COALESCE(?, city),
      state = COALESCE(?, state),
      pincode = COALESCE(?, pincode),
      latitude = COALESCE(?, latitude),
      longitude = COALESCE(?, longitude)
     WHERE location_id = ?`,
    [
      address ?? null,
      area ?? null,
      city ?? null,
      state ?? null,
      pincode ?? null,
      latitude ?? null,
      longitude ?? null,
      id
    ]
  );

  return result.affectedRows > 0;
};

// DELETE LOCATION
export const removeLocation = async (id) => {
  const [result] = await pool.query(
    "DELETE FROM locations WHERE location_id = ?",
    [id]
  );

  return result.affectedRows > 0;
};
