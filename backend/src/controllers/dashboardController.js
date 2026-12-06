
import {
  getDashboardStats as fetchDashboardStats
} from "../services/dashboardService.js";

export const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await fetchDashboardStats();

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully",
      data: stats
    });

  } catch (error) {
    next(error);
  }
};
