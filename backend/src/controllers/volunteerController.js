import * as volunteerService from "../services/volunteerService.js";
import { HttpError, parseId, parsePaging } from "../utils/response.js";

export const getMe = async (req, res) => {
  res.json({ success: true, volunteer: await volunteerService.getMyProfile(req.user.user_id) });
};

export const updateMe = async (req, res) => {
  const vehicle_type = String(req.body?.vehicle_type || "").trim().slice(0, 40) || null;
  if (typeof req.body?.is_available !== "boolean") throw new HttpError(400, "is_available (true/false) is required.");
  const volunteer = await volunteerService.updateMyProfile(req.user.user_id, { vehicle_type, is_available: req.body.is_available });
  res.json({ success: true, message: "Profile updated.", volunteer });
};

export const listVolunteers = async (req, res) => {
  res.json({ success: true, volunteers: await volunteerService.listVolunteers(req.query, parsePaging(req.query)) });
};

export const getVolunteer = async (req, res) => {
  res.json({ success: true, volunteer: await volunteerService.getVolunteer(parseId(req.params.id, "volunteer id")) });
};
