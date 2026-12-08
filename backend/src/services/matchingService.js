import pool from "../config/db.js";
import { HttpError, ROLES } from "../utils/response.js";
import { getProfile } from "../utils/profile.js";
import { getListing } from "./listingService.js";
import { getPrimaryLocation, haversineKm } from "./locationService.js";
import { predict } from "./aiService.js";

const DEFAULT_DISTANCE_KM = 10;
const DEFAULT_URGENCY_HOURS = 48;

// Fallback ranking used when the AI service is unavailable (score out of 100).
export const scoreCandidate = (c, availableKg) => {
  const fit = Math.min(c.required_quantity_kg, availableKg) / Math.max(availableKg, 0.01);
  const capacityOk = c.capacity_kg === 0 || c.capacity_kg >= Math.min(c.required_quantity_kg, availableKg);
  const distance = 1 / (1 + c.distance_km / 5);
  const urgency = 1 - Math.min(Math.max(c.urgency_hours, 0), 72) / 72;
  const people = Math.min(c.people_served / 200, 1);

  const score = 35 * fit + 20 * distance + 25 * urgency + 10 * people + (capacityOk ? 10 : 0);
  return Math.round(score * 100) / 100;
};

// Builds the candidate list (recipients with an OPEN requirement for the listing's category).
export const buildCandidates = async (listing) => {
  const [rows] = await pool.query(
    `SELECT r.recipient_id, r.user_id, r.organization_name, r.capacity_kg, r.people_served,
            rq.requirement_id, rq.required_quantity, rq.needed_by
       FROM requirements rq
       JOIN recipients r ON r.recipient_id = rq.recipient_id
      WHERE rq.status = 'OPEN' AND rq.category_id = ?`,
    [listing.category_id]
  );

  const [donorRows] = await pool.query("SELECT user_id FROM donors WHERE donor_id = ?", [listing.donor_id]);
  const donorLoc = donorRows[0] ? await getPrimaryLocation(donorRows[0].user_id) : null;

  const candidates = [];
  for (const row of rows) {
    const loc = await getPrimaryLocation(row.user_id);
    const distance_km =
      donorLoc?.latitude != null && loc?.latitude != null
        ? haversineKm(Number(donorLoc.latitude), Number(donorLoc.longitude), Number(loc.latitude), Number(loc.longitude))
        : DEFAULT_DISTANCE_KM;
    const urgency_hours = row.needed_by
      ? Math.max((new Date(row.needed_by).getTime() - Date.now()) / 36e5, 0)
      : DEFAULT_URGENCY_HOURS;

    candidates.push({
      recipient_id: String(row.recipient_id),
      requirement_id: row.requirement_id,
      name: row.organization_name,
      accepted_food_types: [listing.category_name],
      required_quantity_kg: Number(row.required_quantity),
      capacity_kg: Number(row.capacity_kg),
      distance_km: Math.round(distance_km * 100) / 100,
      people_served: Number(row.people_served),
      urgency_hours: Math.round(urgency_hours * 10) / 10,
    });
  }
  return candidates;
};

export const matchForListing = async (listingId, user) => {
  const listing = await getListing(listingId);

  if (Number(user.role_id) === ROLES.DONOR) {
    const donor = await getProfile("donors", user.user_id);
    if (donor.donor_id !== listing.donor_id) throw new HttpError(403, "You can only match your own listings.");
  }

  const candidates = await buildCandidates(listing);
  const available = Number(listing.quantity);

  const local = candidates
    .map((c) => ({ ...c, match_score: scoreCandidate(c, available) }))
    .sort((a, b) => b.match_score - a.match_score)
    .map((c, i) => ({ ...c, rank: i + 1 }));

  if (!candidates.length) return { listing_id: listing.listing_id, source: "local", ranking: [] };

  try {
    const ai = await predict(
      "matching",
      { food_type: listing.category_name, available_quantity_kg: available, recipients: candidates },
      user
    );
    return { listing_id: listing.listing_id, source: "ai", ai_result: ai, ranking: local };
  } catch (err) {
    if (!err.status) throw err;
    return { listing_id: listing.listing_id, source: "local", ai_error: err.message, ranking: local };
  }
};
