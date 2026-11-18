
import {
  getAllDonors,
  createDonor,
  getDonorById,
  updateDonor,
  deleteDonor,
  updateDonorVerificationStatus,
} from "../services/donorService.js";

const DONOR_TYPES = [
  "RESTAURANT",
  "HOTEL",
  "HOSTEL",
  "CANTEEN",
  "EVENT",
  "OTHER",
];

const isValidLocation = (location) => {
  if (!location || typeof location !== "object") {
    return false;
  }

  if (
    typeof location.address !== "string" ||
    !location.address.trim() ||
    location.address.trim().length > 255 ||
    typeof location.city !== "string" ||
    !location.city.trim() ||
    location.city.trim().length > 100 ||
    typeof location.state !== "string" ||
    !location.state.trim() ||
    location.state.trim().length > 100
  ) {
    return false;
  }

  if (
    location.area !== undefined &&
    location.area !== null &&
    (
      typeof location.area !== "string" ||
      location.area.length > 100
    )
  ) {
    return false;
  }

  if (
    location.pincode !== undefined &&
    location.pincode !== null &&
    (
      typeof location.pincode !== "string" ||
      location.pincode.length > 10
    )
  ) {
    return false;
  }

  if (
    location.latitude !== undefined &&
    location.latitude !== null &&
    (
      typeof location.latitude !== "number" ||
      !Number.isFinite(location.latitude) ||
      location.latitude < -90 ||
      location.latitude > 90
    )
  ) {
    return false;
  }

  if (
    location.longitude !== undefined &&
    location.longitude !== null &&
    (
      typeof location.longitude !== "number" ||
      !Number.isFinite(location.longitude) ||
      location.longitude < -180 ||
      location.longitude > 180
    )
  ) {
    return false;
  }

  return true;
};

const validateDonorPayload = (body) => {
  const organizationName = body?.organization_name;
  const donorType = body?.donor_type;
  const location = body?.location;

  if (
    typeof organizationName !== "string" ||
    !organizationName.trim() ||
    organizationName.trim().length > 150
  ) {
    return {
      valid: false,
      message: "A valid organization_name is required (maximum 150 characters).",
    };
  }

  if (
    typeof donorType !== "string" ||
    !DONOR_TYPES.includes(donorType.trim().toUpperCase())
  ) {
    return {
      valid: false,
      message: `Invalid donor_type. Allowed values: ${DONOR_TYPES.join(", ")}.`,
    };
  }

  if (!isValidLocation(location)) {
    return {
      valid: false,
      message: "Valid address, city and state are required in the location object.",
    };
  }

  return {
    valid: true,
    data: {
      organizationName: organizationName.trim(),
      donorType: donorType.trim().toUpperCase(),
      location: {
        address: location.address.trim(),
        area: location.area?.trim() || null,
        city: location.city.trim(),
        state: location.state.trim(),
        pincode: location.pincode?.trim() || null,
        latitude: location.latitude ?? null,
        longitude: location.longitude ?? null,
      },
    },
  };
};

// ADMIN: Get all donor profiles.
export const fetchAllDonors = async (req, res, next) => {
  try {
    const donors = await getAllDonors();

    return res.status(200).json({
      success: true,
      count: donors.length,
      data: donors,
    });
  } catch (error) {
    next(error);
  }
};

// DONOR: Create a profile for the authenticated account.
export const addDonor = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const validation = validateDonorPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const donor = await createDonor({
      userId,
      ...validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Food donor profile created successfully. Verification is pending.",
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning DONOR: Get a donor profile.
export const fetchDonorById = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isSafeInteger(donorId) || donorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid donor ID.",
      });
    }

    const donor = await getDonorById(donorId);

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    if (!isAdmin && donor.user_id !== req.user?.userId) {
      return res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning DONOR: Update organization and location details.
export const editDonor = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isSafeInteger(donorId) || donorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid donor ID.",
      });
    }

    const validation = validateDonorPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    const donor = await updateDonor(
      donorId,
      {
        userId: req.user?.userId,
        isAdmin,
        ...validation.data,
      }
    );

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donor updated successfully.",
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN only: Delete a donor profile when no protected records depend on it.
export const removeDonor = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isSafeInteger(donorId) || donorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid donor ID.",
      });
    }

    const deleted = await deleteDonor(donorId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donor profile deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
// ADMIN: Approve or reject a pending donor profile.
export const reviewDonorVerification = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isSafeInteger(donorId) || donorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid donor ID.",
      });
    }

    const verificationStatus = String(
      req.body?.verification_status || ""
    ).trim().toUpperCase();

    if (!["VERIFIED", "REJECTED"].includes(verificationStatus)) {
      return res.status(400).json({
        success: false,
        message: "verification_status must be VERIFIED or REJECTED.",
      });
    }

    const donor = await updateDonorVerificationStatus(
      donorId,
      verificationStatus
    );

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Donor profile ${verificationStatus.toLowerCase()} successfully.`,
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};