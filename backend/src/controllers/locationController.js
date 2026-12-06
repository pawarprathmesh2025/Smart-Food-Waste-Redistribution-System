
import pool from "../config/db.js";

// 1. GET ALL LOCATIONS
export const getLocations = async (req, res) => {
  try {
    const [locations] = await pool.query(
      "SELECT * FROM locations ORDER BY location_id DESC"
    );

    return res.status(200).json({
      success: true,
      count: locations.length,
      data: locations
    });
  } catch (error) {
    console.error("Get locations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch locations"
    });
  }
};

// 2. GET LOCATION BY ID
export const getLocationById = async (req, res) => {
  try {
    const { id } = req.params;

    const [locations] = await pool.query(
      "SELECT * FROM locations WHERE location_id = ?",
      [id]
    );

    if (locations.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Location not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: locations[0]
    });
  } catch (error) {
    console.error("Get location error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch location"
    });
  }
};

// 3. ADD NEW LOCATION
export const addLocation = async (req, res) => {
  try {
    const {
      address,
      area,
      city,
      state,
      pincode,
      latitude,
      longitude
    } = req.body;

    if (!address || !city || !state) {
      return res.status(400).json({
        success: false,
        message: "Address, city and state are required"
      });
    }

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

    return res.status(201).json({
      success: true,
      message: "Location added successfully",
      location_id: result.insertId
    });
  } catch (error) {
    console.error("Add location error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add location"
    });
  }
};

// 4. UPDATE LOCATION
export const updateLocation = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      address,
      area,
      city,
      state,
      pincode,
      latitude,
      longitude
    } = req.body;

    const [existing] = await pool.query(
      "SELECT * FROM locations WHERE location_id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Location not found"
      });
    }

    const old = existing[0];

    const [result] = await pool.query(
      `UPDATE locations SET
       address = ?,
       area = ?,
       city = ?,
       state = ?,
       pincode = ?,
       latitude = ?,
       longitude = ?
       WHERE location_id = ?`,
      [
        address ?? old.address,
        area ?? old.area,
        city ?? old.city,
        state ?? old.state,
        pincode ?? old.pincode,
        latitude ?? old.latitude,
        longitude ?? old.longitude,
        id
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Location updated successfully"
    });
  } catch (error) {
    console.error("Update location error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update location"
    });
  }
};

// 5. DELETE LOCATION
export const deleteLocation = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      "SELECT location_id FROM locations WHERE location_id = ?",
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Location not found"
      });
    }

    await pool.query(
      "DELETE FROM locations WHERE location_id = ?",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Location deleted successfully"
    });
  } catch (error) {
    console.error("Delete location error:", error);

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        success: false,
        message: "Cannot delete location because it is being used by another record"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete location"
    });
  }
};
