import api from "./api";
import { UNIT_FROM_API, UNIT_TO_API } from "../utils/constants";
import { formatDate } from "../utils/helpers";

// ---------------------------------------------------------------
// Food catalog (categories) -> GET /api/food/categories
// ---------------------------------------------------------------
export async function getFoodCategories() {
  const { data } = await api.get("/food/categories");
  return data.categories; // [{ category_id, category_name }]
}

// Categories + food names donors already used -> GET /api/food/catalog
export async function getFoodCatalog() {
  const { data } = await api.get("/food/catalog");
  return data.catalog; // [{ id, name, items: [] }]
}

// ---------------------------------------------------------------
// Listings
// ---------------------------------------------------------------
const mapListing = (l) => ({
  id: l.listing_id,
  name: l.food_name,
  category: l.category_name,
  categoryId: l.category_id,
  description: l.description,
  quantity: Number(l.quantity),
  unit: UNIT_FROM_API[l.unit] || String(l.unit || "").toLowerCase(),
  preparedAt: l.prepared_at,
  availableFrom: l.available_from,
  safeUntil: l.safe_until,
  status: l.status,
  createdAt: l.created_at,
});

// GET /api/food  (a donor only receives their own listings)
export async function getDonorListings() {
  const { data } = await api.get("/food");
  return data.listings.map(mapListing);
}

// POST /api/food
// payload: { categoryId, foodName, description?, quantity, unit, preparedAt?, availableFrom, safeUntil }
export async function createListing(payload) {
  const body = {
    food_name: payload.foodName,
    category_id: Number(payload.categoryId),
    description: payload.description || undefined,
    quantity: Number(payload.quantity),
    unit: UNIT_TO_API[String(payload.unit).toLowerCase()] || String(payload.unit).toUpperCase(),
    prepared_at: payload.preparedAt ? new Date(payload.preparedAt).toISOString() : undefined,
    available_from: new Date(payload.availableFrom).toISOString(),
    safe_until: new Date(payload.safeUntil).toISOString(),
  };
  const { data } = await api.post("/food", body);
  return data;
}

// DELETE /api/food/:id  (cancels an AVAILABLE listing)
export async function cancelDonorListing(id) {
  const { data } = await api.delete(`/food/${id}`);
  return data;
}

// ---------------------------------------------------------------
// Pickup requests for this donor's listings -> GET /api/donor/pickup-requests
// ---------------------------------------------------------------
const mapPickup = (r) => ({
  id: r.pickup_request_id,
  listingId: r.listing_id,
  recipientId: r.recipient_id,
  food: r.food_name,
  recipient: `Recipient #${r.recipient_id}`,
  quantity: Number(r.requested_quantity),
  unit: UNIT_FROM_API[r.unit] || String(r.unit || "").toLowerCase(),
  scheduledPickupAt: r.scheduled_pickup_at,
  status: r.status,
});

export async function getDonorPickupRequests() {
  const { data } = await api.get("/donor/pickup-requests");
  return data.data.map(mapPickup);
}

const FINISHED = ["DELIVERED", "COMPLETED", "FAILED", "CANCELLED", "REJECTED"];

export async function getDonorHistory() {
  const all = await getDonorPickupRequests();
  return all.filter((r) => FINISHED.includes(r.status));
}

// ---------------------------------------------------------------
// Dashboard -> GET /api/donor/dashboard (+ listings + pickup requests)
// ---------------------------------------------------------------
export async function getDonorDashboard() {
  const [{ data }, listings, pickups] = await Promise.all([
    api.get("/donor/dashboard"),
    getDonorListings(),
    getDonorPickupRequests().catch(() => []),
  ]);

  const { donor, statistics } = data.data;

  return {
    donorName: donor.organization_name,
    verificationStatus: donor.verification_status,
    stats: {
      totalListings: Number(statistics.total_donations || 0),
      availableListings: Number(statistics.available_donations || 0),
      completedDonations: Number(statistics.delivered_donations || 0),
      cancelledDonations: Number(statistics.cancelled_donations || 0),
      totalQuantity: Number(statistics.total_quantity || 0),
      pendingPickups: pickups.filter((p) => p.status === "PENDING").length,
    },
    pickupRequests: pickups.slice(0, 5),
    listings: listings.slice(0, 5).map((l) => ({
      ...l,
      availableUntil: formatDate(l.safeUntil),
    })),
  };
}
