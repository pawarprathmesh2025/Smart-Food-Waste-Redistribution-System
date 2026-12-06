import * as recipientService from "../services/recipientService.js";
import { HttpError, parseId, parsePaging } from "../utils/response.js";

export const getMe = async (req, res) => {
  res.json({ success: true, recipient: await recipientService.getMyProfile(req.user.user_id) });
};

export const updateMe = async (req, res) => {
  const organization_name = String(req.body?.organization_name || "").trim();
  const address = String(req.body?.address || "").trim() || null;
  const capacity_kg = Number(req.body?.capacity_kg ?? 0);
  const people_served = Number(req.body?.people_served ?? 0);

  if (!organization_name) throw new HttpError(400, "Organization name is required.");
  if (!Number.isFinite(capacity_kg) || capacity_kg < 0) throw new HttpError(400, "Capacity must be 0 or more.");
  if (!Number.isInteger(people_served) || people_served < 0) throw new HttpError(400, "People served must be a whole number, 0 or more.");

  const recipient = await recipientService.updateMyProfile(req.user.user_id, { organization_name, address, capacity_kg, people_served });
  res.json({ success: true, message: "Profile updated.", recipient });
};

export const listRecipients = async (req, res) => {
  res.json({ success: true, recipients: await recipientService.listRecipients(parsePaging(req.query)) });
};

export const getRecipient = async (req, res) => {
  res.json({ success: true, recipient: await recipientService.getRecipient(parseId(req.params.id, "recipient id")) });
};
