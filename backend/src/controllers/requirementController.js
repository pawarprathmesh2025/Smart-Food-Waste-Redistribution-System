import {
  getAllRequirements,
  getRequirementsByUserId,
  getRequirementById,
  createRequirement,
  updateRequirement,
  cancelRequirement,
} from "../services/requirementService.js";

import {
  validateCreateRequirementPayload,
  validateUpdateRequirementPayload,
} from "../validators/requirementValidator.js";

// Validate a requirement ID from the URL.
const parseRequirementId = (value) => {
  const requirementId = Number(value);

  return Number.isSafeInteger(requirementId) && requirementId > 0
    ? requirementId
    : null;
};

// ADMIN: Get all recipient requirements.
export const fetchAllRequirements = async (req, res, next) => {
  try {
    const requirements = await getAllRequirements();

    return res.status(200).json({
      success: true,
      count: requirements.length,
      data: requirements,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Create a requirement for the authenticated recipient.
export const addRequirement = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const validation = validateCreateRequirementPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Requirement validation failed.",
        errors: validation.errors,
      });
    }

    const requirement = await createRequirement({
      userId,
      ...validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Food requirement created successfully.",
      data: requirement,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Get all requirements belonging to the authenticated user.
export const fetchMyRequirements = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const requirements = await getRequirementsByUserId(userId);

    return res.status(200).json({
      success: true,
      count: requirements.length,
      data: requirements,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning RECIPIENT: Get one requirement.
export const fetchRequirementById = async (req, res, next) => {
  try {
    const requirementId = parseRequirementId(req.params.id);

    if (!requirementId) {
      return res.status(400).json({
        success: false,
        message: "Invalid requirement ID.",
      });
    }

    const requirement = await getRequirementById(requirementId);

    if (!requirement) {
      return res.status(404).json({
        success: false,
        message: "Requirement not found.",
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    // Hide another recipient's requirement from non-admin users.
    if (
      !isAdmin &&
      Number(requirement.user_id) !== Number(req.user?.userId)
    ) {
      return res.status(404).json({
        success: false,
        message: "Requirement not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: requirement,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Update an owned OPEN requirement.
export const editRequirement = async (req, res, next) => {
  try {
    const requirementId = parseRequirementId(req.params.id);

    if (!requirementId) {
      return res.status(400).json({
        success: false,
        message: "Invalid requirement ID.",
      });
    }

    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const validation = validateUpdateRequirementPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Requirement validation failed.",
        errors: validation.errors,
      });
    }

    const requirement = await updateRequirement(
      requirementId,
      {
        userId,
        ...validation.data,
      }
    );

    if (!requirement) {
      return res.status(404).json({
        success: false,
        message: "Requirement not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Requirement updated successfully.",
      data: requirement,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Cancel an owned OPEN requirement.
export const removeRequirement = async (req, res, next) => {
  try {
    const requirementId = parseRequirementId(req.params.id);

    if (!requirementId) {
      return res.status(400).json({
        success: false,
        message: "Invalid requirement ID.",
      });
    }

    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const requirement = await cancelRequirement(
      requirementId,
      userId
    );

    if (!requirement) {
      return res.status(404).json({
        success: false,
        message: "Requirement not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Requirement cancelled successfully.",
      data: requirement,
    });
  } catch (error) {
    next(error);
  }
};
