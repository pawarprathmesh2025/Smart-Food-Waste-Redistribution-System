
import {
  getAllPickupRequests,
  getPickupRequestsByUserId,
  getPickupRequestById,
  createPickupRequest,
  cancelPickupRequest,
} from "../services/pickupService.js";

import {
  validateCreatePickupPayload,
} from "../validators/pickupValidator.js";

// Validate a pickup request ID from the URL.
const parsePickupRequestId = (value) => {
  const pickupRequestId = Number(value);

  return Number.isSafeInteger(pickupRequestId) &&
    pickupRequestId > 0
    ? pickupRequestId
    : null;
};

// ADMIN: Retrieve all pickup requests.
export const fetchAllPickupRequests = async (req, res, next) => {
  try {
    const requests = await getAllPickupRequests();

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Create a pickup request for an owned requirement.
export const addPickupRequest = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const validation = validateCreatePickupPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Pickup request validation failed.",
        errors: validation.errors,
      });
    }

    const pickupRequest = await createPickupRequest({
      userId,
      ...validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Pickup request created successfully.",
      data: pickupRequest,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Retrieve pickup requests belonging to the authenticated user.
export const fetchMyPickupRequests = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const requests = await getPickupRequestsByUserId(userId);

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning RECIPIENT: Retrieve one pickup request.
export const fetchPickupRequestById = async (req, res, next) => {
  try {
    const pickupRequestId = parsePickupRequestId(req.params.id);

    if (!pickupRequestId) {
      return res.status(400).json({
        success: false,
        message: "Invalid pickup request ID.",
      });
    }

    const pickupRequest = await getPickupRequestById(
      pickupRequestId
    );

    if (!pickupRequest) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found.",
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    // Hide another recipient's request from non-admin users.
    if (
      !isAdmin &&
      Number(pickupRequest.recipient_user_id) !==
        Number(req.user?.userId)
    ) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: pickupRequest,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Cancel an owned PENDING pickup request.
export const removePickupRequest = async (req, res, next) => {
  try {
    const pickupRequestId = parsePickupRequestId(req.params.id);

    if (!pickupRequestId) {
      return res.status(400).json({
        success: false,
        message: "Invalid pickup request ID.",
      });
    }

    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const pickupRequest = await cancelPickupRequest(
      pickupRequestId,
      userId
    );

    if (!pickupRequest) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pickup request cancelled successfully.",
      data: pickupRequest,
    });
  } catch (error) {
    next(error);
  }
};
