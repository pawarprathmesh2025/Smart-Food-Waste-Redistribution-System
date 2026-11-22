
import {
  getDashboardOverview as fetchOverviewData,
  getFoodStatusSummary,
  getDeliveryStatusSummary,
  getVerificationSummary,
  getTransactionSummary,
} from "../services/dashboardService.js";

// Common handler for dashboard API responses.
async function handleDashboardRequest(
  res,
  serviceFunction,
  errorMessage
) {
  try {
    const data = await serviceFunction();

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(errorMessage, error);

    return res.status(500).json({
      success: false,
      message: errorMessage,
    });
  }
}

// GET /api/dashboard/overview
export async function fetchDashboardOverview(req, res) {
  return handleDashboardRequest(
    res,
    fetchOverviewData,
    "Unable to retrieve dashboard overview."
  );
}

// GET /api/dashboard/food-status
export async function fetchFoodStatus(req, res) {
  return handleDashboardRequest(
    res,
    getFoodStatusSummary,
    "Unable to retrieve food status statistics."
  );
}

// GET /api/dashboard/delivery-status
export async function fetchDeliveryStatus(req, res) {
  return handleDashboardRequest(
    res,
    getDeliveryStatusSummary,
    "Unable to retrieve delivery statistics."
  );
}

// GET /api/dashboard/verifications
export async function fetchVerificationStatus(req, res) {
  return handleDashboardRequest(
    res,
    getVerificationSummary,
    "Unable to retrieve verification statistics."
  );
}

// GET /api/dashboard/transactions
export async function fetchTransactionSummary(req, res) {
  return handleDashboardRequest(
    res,
    getTransactionSummary,
    "Unable to retrieve transaction statistics."
  );
}
