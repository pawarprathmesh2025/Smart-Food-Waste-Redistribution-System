import { validatePickupRequest, validateDecision } from "../validators/pickupValidator.js";
import * as pickupService from "../services/pickupService.js";
import { parseId } from "../utils/response.js";

export const getPickups = async (req, res) => {
  res.json({ success: true, pickups: await pickupService.listPickups(req.user) });
};

export const getPickup = async (req, res) => {
  res.json({ success: true, pickup: await pickupService.getPickup(parseId(req.params.id, "pickup id"), req.user) });
};

export const createPickup = async (req, res) => {
  const pickup = await pickupService.createPickup(validatePickupRequest(req.body), req.user);
  res.status(201).json({ success: true, message: "Pickup requested. Waiting for the donor to respond.", pickup });
};

export const decidePickup = async (req, res) => {
  const decision = validateDecision(req.body);
  const pickup = await pickupService.decidePickup(parseId(req.params.id, "pickup id"), decision, req.user);
  res.json({ success: true, message: `Pickup ${decision.toLowerCase()}.`, pickup });
};

export const cancelPickup = async (req, res) => {
  const pickup = await pickupService.cancelPickup(parseId(req.params.id, "pickup id"), req.user);
  res.json({ success: true, message: "Pickup cancelled.", pickup });
};
