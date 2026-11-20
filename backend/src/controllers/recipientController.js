
import {
  getAllRecipients,
  createRecipient,
  getRecipientById,
  getRecipientByUserId,
  updateRecipient,
  updateRecipientVerificationStatus,
} from "../services/recipientService.js";

import {
  validateRecipientPayload,
} from "../validators/recipientValidator.js";

// Validate a recipient ID from the URL.
const parseRecipientId = (value) => {
  const recipientId = Number(value);

  return Number.isSafeInteger(recipientId) && recipientId > 0
    ? recipientId
    : null;
};

// ADMIN: Get all recipient profiles.
export const fetchAllRecipients = async (req, res, next) => {
  try {
    const recipients = await getAllRecipients();

    return res.status(200).json({
      success: true,
      count: recipients.length,
      data: recipients,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Create a profile for the authenticated account.
export const addRecipient = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const validation = validateRecipientPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Recipient validation failed.",
        errors: validation.errors,
      });
    }

    const recipient = await createRecipient({
      userId,
      ...validation.data,
    });

    return res.status(201).json({
      success: true,
      message:
        "Recipient organization profile created successfully. Verification is pending.",
      data: recipient,
    });
  } catch (error) {
    next(error);
  }
};

// RECIPIENT: Get the authenticated user's own profile.
export const fetchMyRecipient = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const recipient = await getRecipientByUserId(userId);

    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: "Recipient profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: recipient,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning RECIPIENT: Get a recipient profile.
export const fetchRecipientById = async (req, res, next) => {
  try {
    const recipientId = parseRecipientId(req.params.id);

    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipient ID.",
      });
    }

    const recipient = await getRecipientById(recipientId);

    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: "Recipient not found.",
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    if (
      !isAdmin &&
      Number(recipient.user_id) !== Number(req.user?.userId)
    ) {
      return res.status(404).json({
        success: false,
        message: "Recipient not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: recipient,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN or owning RECIPIENT: Update organization and location details.
export const editRecipient = async (req, res, next) => {
  try {
    const recipientId = parseRecipientId(req.params.id);

    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipient ID.",
      });
    }

    const validation = validateRecipientPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: "Recipient validation failed.",
        errors: validation.errors,
      });
    }

    const isAdmin = req.user?.role === "ADMIN";

    const recipient = await updateRecipient(
      recipientId,
      {
        userId: req.user?.userId,
        isAdmin,
        ...validation.data,
      }
    );

    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: "Recipient not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recipient profile updated successfully.",
      data: recipient,
    });
  } catch (error) {
    next(error);
  }
};

// ADMIN: Approve or reject a pending recipient profile.
export const reviewRecipientVerification = async (
  req,
  res,
  next
) => {
  try {
    const recipientId = parseRecipientId(req.params.id);

    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: "Invalid recipient ID.",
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

    const recipient = await updateRecipientVerificationStatus(
      recipientId,
      verificationStatus
    );

    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: "Recipient not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Recipient profile ${verificationStatus.toLowerCase()} successfully.`,
      data: recipient,
    });
  } catch (error) {
    next(error);
  }
};