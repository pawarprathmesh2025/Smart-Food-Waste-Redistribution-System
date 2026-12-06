import { validateListing } from "../validators/listingValidator.js";
import {
  fetchFoodCategories,
  fetchFoodCatalog,
  fetchFoodListings,
  createFoodListing,
  editFoodListing,
  cancelFoodListing
} from "../services/listingService.js";

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error("Invalid listing id.");
    err.status = 400;
    throw err;
  }
  return id;
};

export const getCategories = async (req, res, next) => {
  try {
    res.json({ success: true, categories: await fetchFoodCategories() });
  } catch (error) {
    next(error);
  }
};

export const getCatalog = async (req, res, next) => {
  try {
    res.json({ success: true, catalog: await fetchFoodCatalog() });
  } catch (error) {
    next(error);
  }
};

export const getListings = async (req, res, next) => {
  try {
    res.json({ success: true, listings: await fetchFoodListings(req.user) });
  } catch (error) {
    next(error);
  }
};

export const createListing = async (req, res, next) => {
  try {
    const data = validateListing(req.body);
    const listingId = await createFoodListing(req.user.user_id, data);
    res.status(201).json({ success: true, message: "Food listing created.", listing_id: listingId });
  } catch (error) {
    next(error);
  }
};

export const updateListing = async (req, res, next) => {
  try {
    const data = validateListing(req.body);
    await editFoodListing(req.user.user_id, parseId(req.params.id), data);
    res.json({ success: true, message: "Food listing updated." });
  } catch (error) {
    next(error);
  }
};

export const cancelListing = async (req, res, next) => {
  try {
    await cancelFoodListing(req.user.user_id, parseId(req.params.id));
    res.json({ success: true, message: "Food listing cancelled." });
  } catch (error) {
    next(error);
  }
};
