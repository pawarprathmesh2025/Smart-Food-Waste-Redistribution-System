
import {
  getAllDeliveries,
  getDeliveryById,
  createDelivery,
  updateDeliveryStatus,
  assignVolunteer
} from "../services/deliveryService.js";

// GET all deliveries
export const getDeliveries = async (req, res, next) => {
  try {
    const deliveries = await getAllDeliveries();

    res.status(200).json({
      success: true,
      message: "Deliveries fetched successfully",
      data: deliveries
    });
  } catch (error) {
    next(error);
  }
};

// GET delivery by ID
export const getDelivery = async (req, res, next) => {
  try {
    const delivery = await getDeliveryById(req.params.id);

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Delivery fetched successfully",
      data: delivery
    });
  } catch (error) {
    next(error);
  }
};

// CREATE delivery
export const addDelivery = async (req, res, next) => {
  try {
    const {
      pickup_request_id,
      volunteer_id,
      distance_km
    } = req.body;

    if (
      !Number.isInteger(Number(pickup_request_id)) ||
      Number(pickup_request_id) <= 0 ||
      !Number.isInteger(Number(volunteer_id)) ||
      Number(volunteer_id) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid pickup_request_id and volunteer_id are required"
      });
    }

    if (
      distance_km !== undefined &&
      distance_km !== null &&
      (
        !Number.isFinite(Number(distance_km)) ||
        Number(distance_km) < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "distance_km must be a non-negative number"
      });
    }

    const delivery = await createDelivery({
      pickup_request_id: Number(pickup_request_id),
      volunteer_id: Number(volunteer_id),
      distance_km:
        distance_km === undefined || distance_km === null
          ? null
          : Number(distance_km)
    });

    res.status(201).json({
      success: true,
      message: "Delivery assigned successfully",
      data: delivery
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE delivery status
export const changeDeliveryStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "IN_TRANSIT",
      "DELIVERED",
      "FAILED",
      "CANCELLED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery status",
        allowedStatuses
      });
    }

    const delivery = await updateDeliveryStatus(
      Number(req.params.id),
      status
    );

    res.status(200).json({
      success: true,
      message: "Delivery status updated successfully",
      data: delivery
    });
  } catch (error) {
    next(error);
  }
};

// REASSIGN volunteer
export const changeVolunteer = async (req, res, next) => {
  try {
    const { volunteer_id } = req.body;

    if (
      !Number.isInteger(Number(volunteer_id)) ||
      Number(volunteer_id) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid volunteer_id is required"
      });
    }

    const delivery = await assignVolunteer(
      Number(req.params.id),
      Number(volunteer_id)
    );

    res.status(200).json({
      success: true,
      message: "Volunteer reassigned successfully",
      data: delivery
    });
  } catch (error) {
    next(error);
  }
};
