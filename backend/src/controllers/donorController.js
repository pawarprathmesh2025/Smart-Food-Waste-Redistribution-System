
import {
  getDonorDashboard,
  getDonorListings,
  createDonation,
  updateDonation,
  deleteDonation,
  getDonorPickupRequests
} from "../services/donorService.js";

// ==========================================
// DONOR DASHBOARD
// ==========================================

export const donorDashboard = async (req, res) => {
  try {
    const result = await getDonorDashboard(
      req.user.user_id
    );

    return res.status(200).json({
      success: true,
      message: "Donor dashboard loaded successfully",
      data: result
    });

  } catch (error) {
    console.error("Donor dashboard error:", error.message);

    return res.status(
      error.message === "Donor profile not found" ? 404 : 500
    ).json({
      success: false,
      message: error.message
    });
  }
};


// ==========================================
// GET DONATIONS
// ==========================================

export const getMyDonations = async (req, res) => {
  try {
    const donations = await getDonorListings(
      req.user.user_id
    );

    return res.status(200).json({
      success: true,
      count: donations.length,
      data: donations
    });

  } catch (error) {
    console.error("Get donations error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// ==========================================
// ADD FOOD DONATION
// ==========================================

export const addDonation = async (req, res) => {
  try {
    const result = await createDonation(
      req.user.user_id,
      req.body
    );

    return res.status(201).json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error("Add donation error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// ==========================================
// UPDATE FOOD DONATION
// ==========================================

export const editDonation = async (req, res) => {
  try {
    const result = await updateDonation(
      req.user.user_id,
      req.params.listingId,
      req.body
    );

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error("Update donation error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// ==========================================
// CANCEL FOOD DONATION
// ==========================================

export const removeDonation = async (req, res) => {
  try {
    const result = await deleteDonation(
      req.user.user_id,
      req.params.listingId
    );

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error("Delete donation error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// ==========================================
// PICKUP REQUESTS FOR MY LISTINGS
// ==========================================

export const getMyPickupRequests = async (req, res) => {
  try {
    const requests = await getDonorPickupRequests(req.user.user_id);

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    console.error("Get pickup requests error:", error.message);

    return res.status(
      error.message === "Donor profile not found" ? 404 : 500
    ).json({
      success: false,
      message: error.message
    });
  }
};
