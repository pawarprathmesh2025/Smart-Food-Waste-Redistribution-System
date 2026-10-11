import {
  getListings,
  getListingById,
  VALID_STATUSES,
} from "../services/listingService.js";

// GET /api/listings
export async function listListings(req, res) {
  try {
    let status;
    const rawStatus = req.query.status;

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