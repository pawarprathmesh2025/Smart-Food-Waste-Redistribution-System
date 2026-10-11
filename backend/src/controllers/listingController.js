import {
  getListings,
  getListingById,
  createListing,
  VALID_STATUSES,
} from "../services/listingService.js";

import { validateCreateListingPayload } from "../validators/listingValidator.js";

// GET /api/listings
export async function listListings(req, res) {
  try {
    const rawStatus = req.query.status;
    let status;

    if (rawStatus !== undefined) {
      if (typeof rawStatus !== "string") {
        return res.status(400).json({
          success: false,
          message: "Status must be a single string value.",
        });
      }

      status = rawStatus.trim().toUpperCase();

      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid listing status.",
          allowedStatuses: VALID_STATUSES,
        });
      }
    }

    let availableNow = false;

    if (req.query.availableNow !== undefined) {
      const value = req.query.availableNow;

      if (value !== "true" && value !== "false") {
        return res.status(400).json({
          success: false,
          message: "availableNow must be true or false.",
        });
      }

      availableNow = value === "true";
    }

    const listings = await getListings({
      status,
      availableNow,
    });

    return res.status(200).json({
      success: true,
      count: listings.length,
      data: listings,
    });
  } catch (error) {
    console.error("Error fetching food listings:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve food listings.",
    });
  }
}

// GET /api/listings/:listingId
export async function getListing(req, res) {
  try {
    const listingId = Number(req.params.listingId);

    if (!Number.isSafeInteger(listingId) || listingId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Listing ID must be a positive integer.",
      });
    }

    const listing = await getListingById(listingId);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Food listing not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: listing,
    });
  } catch (error) {
    console.error("Error fetching food listing:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve the food listing.",
    });
  }
}

// POST /api/listings
// Keep this controller disconnected from the router until authentication
// middleware is implemented and registered.
export async function createFoodListing(req, res) {
  const userId = req.user?.userId;
  const role = req.user?.role;

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({
      success: false,
      message: "Authentication is required.",
    });
  }

  if (role !== "DONOR") {
    return res.status(403).json({
      success: false,
      message: "Only donors can create food listings.",
    });
  }

  const validation = validateCreateListingPayload(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: "Listing validation failed.",
      errors: validation.errors,
    });
  }

  try {
    const listing = await createListing({
      userId,
      ...validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Food listing created successfully.",
      data: listing,
    });
  } catch (error) {
    if (error.statusCode && error.statusCode < 500) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Error creating food listing:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create food listing.",
    });
  }
}