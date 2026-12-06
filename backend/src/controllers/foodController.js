import { validateListing } from "../validators/listingValidator.js";
import * as foodService from "../services/foodService.js";
import { HttpError } from "../utils/response.js";

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "Invalid listing id.");
  return id;
};

export const getCategories = async (req, res) => {
  res.json({ success: true, categories: await foodService.listCategories() });
};

export const getListings = async (req, res) => {
  res.json({ success: true, listings: await foodService.listFood(req.user) });
};

export const createListing = async (req, res) => {
  const listing = await foodService.createFood(validateListing(req.body), req.user);
  res.status(201).json({ success: true, message: "Food listing created.", listing });
};

export const updateListing = async (req, res) => {
  const listing = await foodService.updateFood(parseId(req.params.id), validateListing(req.body), req.user);
  res.json({ success: true, message: "Food listing updated.", listing });
};

export const cancelListing = async (req, res) => {
  await foodService.cancelFood(parseId(req.params.id), req.user);
  res.json({ success: true, message: "Food listing cancelled." });
};
