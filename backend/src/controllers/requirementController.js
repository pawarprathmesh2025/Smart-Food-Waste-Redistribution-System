import { validateRequirement } from "../validators/requirementValidator.js";
import * as requirementService from "../services/requirementService.js";
import { parseId } from "../utils/response.js";

export const getRequirements = async (req, res) => {
  res.json({ success: true, requirements: await requirementService.listRequirements(req.user, req.query) });
};

export const getRequirement = async (req, res) => {
  res.json({ success: true, requirement: await requirementService.getRequirement(parseId(req.params.id, "requirement id")) });
};

export const createRequirement = async (req, res) => {
  const requirement = await requirementService.createRequirement(validateRequirement(req.body), req.user);
  res.status(201).json({ success: true, message: "Requirement posted.", requirement });
};

export const updateRequirement = async (req, res) => {
  const requirement = await requirementService.updateRequirement(parseId(req.params.id, "requirement id"), validateRequirement(req.body), req.user);
  res.json({ success: true, message: "Requirement updated.", requirement });
};

export const cancelRequirement = async (req, res) => {
  await requirementService.cancelRequirement(parseId(req.params.id, "requirement id"), req.user);
  res.json({ success: true, message: "Requirement cancelled." });
};
