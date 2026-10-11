import express from "express";
import {
  listListings,
  getListing,
} from "../controllers/listingController.js";

const router = express.Router();

// GET /api/listings
router.get("/", listListings);

// GET /api/listings/:listingId
router.get("/:listingId", getListing);

export default router;