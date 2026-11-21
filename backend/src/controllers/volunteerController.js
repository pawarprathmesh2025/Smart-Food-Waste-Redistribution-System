
import {
  getAllVolunteers,
  createVolunteer,
  getVolunteerById,
  getVolunteerByUserId,
  updateVolunteer,
  updateVolunteerVerificationStatus,
  updateVolunteerAvailability,
} from "../services/volunteerService.js";

import {
  validateVolunteerPayload,
} from "../validators/volunteerValidator.js";

// Validate a volunteer ID from the URL.
const parseVolunteerId = (value) => {
  const volunteerId = Number(value);

  return Number.isSafeInteger(volunteerId) && volunteerId > 0
    ? volunteerId
    : null;
};

// ADMIN: Get all volunteer profiles.
export const fetchAllVolunteers = async (req, res, next) => {
  try {
    const volunteers = await getAllVolunteers();

    return res.status(200).json({
      success: true,
      count: volunteers.length,
      data: volunteers,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER: Create a profile for the authenticated account.
export const addVolunteer = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const validation = validateVolunteerPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Volunteer validation failed.",
        errors: validation.errors,
      });
    }

    const volunteer = await createVolunteer({
      userId,
      ...validation.data,
    });

    return res.status(201).json({
      success: true,
      message:
        "Volunteer profile created successfully. Verification is pending.",
      data: volunteer,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER: Get the authenticated user's own profile.
export const fetchMyVolunteer = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const volunteer = await getVolunteerByUserId(userId);

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: volunteer,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning VOLUNTEER: Get a volunteer profile.
export const fetchVolunteerById = async (req, res, next) => {
  try {
    const volunteerId = parseVolunteerId(req.params.id);

    if (!volunteerId) {
      return res.status(400).json({
        success: false,
        message: "Invalid volunteer ID.",
      });
    }

    const volunteer = await getVolunteerById(volunteerId);

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Volunteer not found.",
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    if (
      !isAdmin &&
      Number(volunteer.user_id) !== Number(req.user?.userId)
    ) {
      return res.status(404).json({
        success: false,
        message: "Volunteer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: volunteer,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning VOLUNTEER: Update vehicle and location details.
export const editVolunteer = async (req, res, next) => {
  try {
    const volunteerId = parseVolunteerId(req.params.id);

    if (!volunteerId) {
      return res.status(400).json({
        success: false,
        message: "Invalid volunteer ID.",
      });
    }

    const validation = validateVolunteerPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Volunteer validation failed.",
        errors: validation.errors,
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    const volunteer = await updateVolunteer(
      volunteerId,
      {
        userId: req.user?.userId,
        isAdmin,
        ...validation.data,
      }
    );

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Volunteer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Volunteer profile updated successfully.",
      data: volunteer,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Approve or reject a pending volunteer profile.
export const reviewVolunteerVerification = async (
  req,
  res,
  next
) => {
  try {
    const volunteerId = parseVolunteerId(req.params.id);

    if (!volunteerId) {
      return res.status(400).json({
        success: false,
        message: "Invalid volunteer ID.",
      });
    }

    const verificationStatus = String(
      req.body?.verification_status || ""
    )
      .trim()
      .toUpperCase();

    if (!["VERIFIED", "REJECTED"].includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message:
          "verification_status must be VERIFIED or REJECTED.",
      });
    }

    const volunteer = await updateVolunteerVerificationStatus(
      volunteerId,
      verificationStatus
    );

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Volunteer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        `Volunteer profile ${verificationStatus.toLowerCase()} successfully.`,
      data: volunteer,
    });
  } catch (error) {
    next(error);
  }
};

// VOLUNTEER or ADMIN: Update volunteer availability.
export const changeVolunteerAvailability = async (
  req,
  res,
  next
) => {
  try {
    const volunteerId = parseVolunteerId(req.params.id);

    if (!volunteerId) {
      return res.status(400).json({
        success: false,
        message: "Invalid volunteer ID.",
      });
    }

    const availabilityStatus = String(
      req.body?.availability_status || ""
    )
      .trim()
      .toUpperCase();

    if (!["AVAILABLE", "OFFLINE"].includes(availabilityStatus)) {
      return res.status(400).json({
        success: false,
        message:
          "availability_status must be AVAILABLE or OFFLINE. BUSY is system-controlled.",
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    const volunteer = await updateVolunteerAvailability(
      volunteerId,
      {
        userId: req.user?.userId,
        isAdmin,
        availabilityStatus,
      }
    );

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Volunteer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Volunteer availability updated successfully.",
      data: volunteer,
    });
  } catch (error) {
    next(error);
  }
};
