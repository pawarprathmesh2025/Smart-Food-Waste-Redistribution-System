
import {
  fetchFoodCategories,
  fetchFoodListings,
  createFoodListing,
  editFoodListing,
  cancelFoodListing
} from "../services/listingService.js";

// ==========================================
// GET ALL FOOD CATEGORIES
// ==========================================
export const getFoodCategories = async (req, res) => {
  try {
    const categories = await fetchFoodCategories();

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    console.error("GET FOOD CATEGORIES ERROR:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch food categories"
    });
  }
};

// ==========================================
// GET ALL FOOD LISTINGS
// ==========================================
export const getFoodListings = async (req, res) => {
  try {
    const listings = await fetchFoodListings(req.user);

    return res.status(200).json({
      success: true,
      count: listings.length,
      data: listings
    });
  } catch (error) {
    console.error("GET FOOD LISTINGS ERROR:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch food listings"
    });
  }
};

// ==========================================
// ADD FOOD LISTING
// DONOR ONLY
// ==========================================
export const addFoodListing = async (req, res) => {
  try {
    const {
      food_name,
      category_id,
      description,
      is_perishable,
      quantity,
      unit,
      prepared_at,
      available_from,
      safe_until
    } = req.body;

    // Validate required fields
    if (
      !food_name ||
      !category_id ||
      !quantity ||
      !unit ||
      !prepared_at ||
      !available_from ||
      !safe_until
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required food listing details"
      });
    }

    if (
      !Number.isInteger(Number(category_id)) ||
      Number(category_id) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid food category"
      });
    }

    if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be greater than zero"
      });
    }

    const listingId = await createFoodListing(
      req.user.user_id,
      {
        food_name,
        category_id: Number(category_id),
        description,
        is_perishable,
        quantity: Number(quantity),
        unit,
        prepared_at,
        available_from,
        safe_until
      }
    );

    return res.status(201).json({
      success: true,
      message: "Food listing added successfully",
      listing_id: listingId
    });

  } catch (error) {
    console.error("ADD FOOD LISTING ERROR:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to add food listing"
    });
  }
};

// ==========================================
// UPDATE FOOD LISTING
// DONOR ONLY
// ==========================================
export const updateFoodListing = async (req, res) => {
  try {
    const listingId = Number(req.params.id);

    if (!Number.isInteger(listingId) || listingId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid food listing ID"
      });
    }

    const {
      food_name,
      category_id,
      description,
      is_perishable,
      quantity,
      unit,
      prepared_at,
      available_from,
      safe_until
    } = req.body;

    if (
      !food_name ||
      !category_id ||
      !quantity ||
      !unit ||
      !prepared_at ||
      !available_from ||
      !safe_until
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required food listing details"
      });
    }

    if (
      !Number.isInteger(Number(category_id)) ||
      Number(category_id) <= 0 ||
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category or quantity"
      });
    }

    const updated = await editFoodListing(
      req.user.user_id,
      listingId,
      {
        food_name,
        category_id: Number(category_id),
        description,
        is_perishable,
        quantity: Number(quantity),
        unit,
        prepared_at,
        available_from,
        safe_until
      }
    );

    return res.status(200).json({
      success: true,
      message: "Food listing updated successfully",
      data: updated
    });

  } catch (error) {
    console.error("UPDATE FOOD LISTING ERROR:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update food listing"
    });
  }
};

// ==========================================
// DELETE / CANCEL FOOD LISTING
// DONOR ONLY
// ==========================================
export const deleteFoodListing = async (req, res) => {
  try {
    const listingId = Number(req.params.id);

    if (!Number.isInteger(listingId) || listingId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid food listing ID"
      });
    }

    await cancelFoodListing(
      req.user.user_id,
      listingId
    );

    return res.status(200).json({
      success: true,
      message: "Food listing cancelled successfully"
    });

  } catch (error) {
    console.error("DELETE FOOD LISTING ERROR:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to cancel food listing"
    });
  }
};
