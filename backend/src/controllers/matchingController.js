
import {
  getMatchingRecommendations,
} from "../services/matchingService.js";

// Validate a listing ID from the URL.
const parseListingId = (value) => {
  const listingId = Number(value);

  return Number.isSafeInteger(listingId) && listingId > 0
    ? listingId
    : null;
};

// ADMIN or owning DONOR: Retrieve matching recommendations for a listing.
export const fetchMatchingRecommendations = async (
  req,
  res,
  next
) => {
  try {
    const listingId = parseListingId(req.params.listingId);

    if (!listingId) {
      return res.status(400).json({
        success: false,
        message: "Invalid listing ID.",
      });
    }

    const userId = req.user?.userId;
    const role = req.user?.role;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    // Default to 20 recommendations.
    let limit = 20;

    if (req.query?.limit !== undefined) {
      const rawLimit = req.query.limit;

      if (
        typeof rawLimit !== "string" ||
        !/^\d+$/.test(rawLimit)
      ) {
        return res.status(400).json({
          success: false,
          message: "limit must be a positive integer between 1 and 100.",
        });
      }

      limit = Number(rawLimit);

      if (
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "limit must be between 1 and 100.",
        });
      }
    }

    const result = await getMatchingRecommendations(
      listingId,
      {
        userId,
        role,
        limit,
      }
    );

    return res.status(200).json({
      success: true,
      count: result.count,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
