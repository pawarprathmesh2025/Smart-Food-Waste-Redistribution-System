
import {
  getDeliveryAssignmentById,
  getAllDeliveryAssignments,
  getDeliveryAssignmentsByVolunteerUserId,
  assignPickupRequestToVolunteer,
  startPickup as startPickupService,
  confirmPickup as confirmPickupService,
  completeDelivery as completeDeliveryService,
  failDeliveryAssignment,
  cancelDeliveryAssignment,
} from "../services/deliveryService.js";

import {
  validateAssignmentPayload,
} from "../validators/deliveryValidator.js";

// Validate a delivery assignment ID from the URL.
const parseAssignmentId = (value) => {
  const assignmentId = Number(value);

  return (
    Number.isSafeInteger(assignmentId) &&
    assignmentId > 0 &&
    assignmentId <= 2147483647
  )
    ? assignmentId
    : null;
};

// Validate the authenticated volunteer.
const getAuthenticatedVolunteerUserId = (req, res) => {
  const userId = req.user?.userId;

  if (
    req.user?.role !== "VOLUNTEER" ||
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    res.status(401).json({
      success: false,
      message: "Authenticated volunteer access is required.",
    });

    return null;
  }

  return userId;
};
// Validate a failure or cancellation reason.
const getValidatedResolutionReason = (req, res) => {
  const reason = req.body?.reason;

  if (
    typeof reason !== "string" ||
    reason.trim().length < 5 ||
    reason.trim().length > 255
  ) {
    res.status(400).json({
      success: false,
      message:
        "Resolution reason must contain between 5 and 255 characters.",
    });

    return null;
  }

  return reason.trim();
};
// ADMIN: Get all delivery assignments.
export const fetchAllDeliveryAssignments = async (
  req,
  res,
  next
) => {
  try {
    const assignments = await getAllDeliveryAssignments();

    return res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER: Get delivery assignments belonging to the authenticated user.
export const fetchMyDeliveryAssignments = async (
  req,
  res,
  next
) => {
  try {
    const userId = getAuthenticatedVolunteerUserId(req, res);

    if (!userId) {
      return;
    }

    const assignments =
      await getDeliveryAssignmentsByVolunteerUserId(userId);

    return res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning VOLUNTEER: Get one delivery assignment.
export const fetchDeliveryAssignmentById = async (
  req,
  res,
  next
) => {
  try {
    const assignmentId = parseAssignmentId(req.params.id);

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery assignment ID.",
      });
    }

    const assignment =
      await getDeliveryAssignmentById(assignmentId);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    const role = req.user?.role;

    if (!["ADMIN", "VOLUNTEER"].includes(role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this assignment.",
      });
    }

    if (
      role === "VOLUNTEER" &&
      Number(assignment.volunteer_user_id) !==
        Number(req.user?.userId)
    ) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Assign a pending pickup request to a volunteer.
export const assignDelivery = async (req, res, next) => {
  try {
    const validation = validateAssignmentPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Delivery assignment validation failed.",
        errors: validation.errors,
      });
    }

    const assignment =
      await assignPickupRequestToVolunteer(validation.data);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Pickup request not found.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Pickup request assigned to volunteer successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER: Start travelling to collect assigned food.
export const beginPickup = async (req, res, next) => {
  try {
    const assignmentId = parseAssignmentId(req.params.id);

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery assignment ID.",
      });
    }

    const userId = getAuthenticatedVolunteerUserId(req, res);

    if (!userId) {
      return;
    }

    const assignment = await startPickupService(
      assignmentId,
      userId
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pickup journey started successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER: Confirm that food has been collected from the donor.
export const confirmFoodPickup = async (req, res, next) => {
  try {
    const assignmentId = parseAssignmentId(req.params.id);

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery assignment ID.",
      });
    }

    const userId = getAuthenticatedVolunteerUserId(req, res);

    if (!userId) {
      return;
    }

    const assignment = await confirmPickupService(
      assignmentId,
      userId
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Food collection confirmed successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER: Confirm successful delivery to the recipient.
export const markDeliveryCompleted = async (
  req,
  res,
  next
) => {
  try {
    const assignmentId = parseAssignmentId(req.params.id);

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery assignment ID.",
      });
    }

    const userId = getAuthenticatedVolunteerUserId(req, res);

    if (!userId) {
      return;
    }

    const assignment = await completeDeliveryService(
      assignmentId,
      userId
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Food delivery completed successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

 // VOLUNTEER: Report an assignment failure before food collection.
export const reportDeliveryFailure = async (req, res, next) => {
  try {
    const assignmentId = parseAssignmentId(req.params.id);

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery assignment ID.",
      });
    }

    const userId = getAuthenticatedVolunteerUserId(req, res);

    if (!userId) {
      return;
    }

    const reason = getValidatedResolutionReason(req, res);

    if (!reason) {
      return;
    }

    const assignment = await failDeliveryAssignment(
      assignmentId,
      userId,
      reason
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Delivery failure reported successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};


// ADMIN: Cancel a delivery assignment before food collection.
export const cancelAssignment = async (req, res, next) => {
  try {
    const assignmentId = parseAssignmentId(req.params.id);

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery assignment ID.",
      });
    }

    if (req.user?.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Administrator access is required.",
      });
    }

    const adminUserId = req.user?.userId;

    if (
      !Number.isSafeInteger(adminUserId) ||
      adminUserId <= 0
    ) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const reason = getValidatedResolutionReason(req, res);

    if (!reason) {
      return;
    }

    const assignment = await cancelDeliveryAssignment(
      assignmentId,
      adminUserId,
      reason,
      { isAdmin: true }
    );

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Delivery assignment not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Delivery assignment cancelled successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};
