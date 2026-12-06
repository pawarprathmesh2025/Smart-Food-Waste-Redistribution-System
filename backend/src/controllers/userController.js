
import {
  getAllUsers,
  updateUserStatus
} from "../services/userService.js";

// GET all users
export const fetchUsers = async (req, res, next) => {
  try {
    const { search = "", role_id = "", status = "" } = req.query;

    const users = await getAllUsers(search, role_id, status);

    res.status(200).json({
      success: true,
      total: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE user status
export const changeUserStatus = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    if (!["ACTIVE", "INACTIVE", "SUSPENDED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account status"
      });
    }

    // Prevent admin from deactivating their own account
    if (userId === Number(req.user.user_id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot change your own account status"
      });
    }

    const affectedRows = await updateUserStatus(userId, status);

    if (!affectedRows) {
      return res.status(404).json({
        success: false,
        message: "User not found or status unchanged"
      });
    }

    res.status(200).json({
      success: true,
      message: "User status updated successfully"
    });
  } catch (error) {
    next(error);
  }
};
