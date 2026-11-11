import express from "express";

import {
  fetchAllDonors,
  addDonor,
  fetchDonorById,
  editDonor,
  removeDonor,
} from "../controllers/donorController.js";

const router = express.Router();
router.get("/", fetchAllDonors);
router.post("/", addDonor);
router.get("/:id", fetchDonorById);
router.put("/:id", editDonor);
router.delete("/:id", removeDonor);
export default router;

export const deleteDonor = async (donorId) => {
  const [result] = await pool.execute(
    "DELETE FROM food_donors WHERE donor_id = ?",
    [donorId]
  );

  return result.affectedRows > 0;
};