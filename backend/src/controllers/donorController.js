import {
  getAllDonors,
  createDonor,
  getDonorById,
  updateDonor,
  deleteDonor,
} from "../services/donorService.js";

export const fetchAllDonors = async (req, res, next) => {
  try {
    const donors = await getAllDonors();

    res.status(200).json({
      success: true,
      count: donors.length,
      data: donors,
    });
  } catch (error) {
    next(error);
  }
};

export const addDonor = async (req, res, next) => {
  try {
    const {
      name,
      type,
      contact_no,
      address,
      email,
      user_id,
    } = req.body;

    if (
      !name?.trim() ||
      !Number.isInteger(user_id) ||
      user_id <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid name and user_id are required.",
      });
    }

    const donor = await createDonor({
      name: name.trim(),
      type,
      contact_no,
      address,
      email,
      user_id,
    });

    res.status(201).json({
      success: true,
      message: "Food donor created successfully.",
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};
export const fetchDonorById = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isInteger(donorId) || donorId <= 0) {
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

    res.status(200).json({
      success: true,
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};
export const editDonor = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isInteger(donorId) || donorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid donor ID.",
      });
    }

    const { name, type, contact_no, address, email } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Donor name is required.",
      });
    }

    const donor = await updateDonor(donorId, {
      name: name.trim(),
      type,
      contact_no,
      address,
      email,
    });

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Donor updated successfully.",
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};

export const removeDonor = async (req, res, next) => {
  try {
    const donorId = Number(req.params.id);

    if (!Number.isInteger(donorId) || donorId <= 0) {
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

    res.status(200).json({
      success: true,
      message: "Donor deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
