import { formatDateTime, formatQuantity } from "../utils/helpers";

// Frontend-only version: every function returns sample data kept in memory.
// When the backend is ready, replace the body of each function with a fetch call.
// The data shapes follow the tables in database/schema.sql.

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const hoursFromNow = (h) => new Date(Date.now() + h * 3600000).toISOString();

const catalog = [
  { id: 1, name: "Cooked meals", items: ["Vegetable curry", "Dal", "Rice", "Pasta", "Chapati"] },
  { id: 2, name: "Fruits and vegetables", items: ["Mixed fruits", "Seasonal vegetables", "Bananas"] },
  { id: 3, name: "Bakery", items: ["Bread loaves", "Buns", "Pastries"] },
  { id: 4, name: "Packaged food", items: ["Biscuits", "Packaged snacks"] },
];

let listings = [
  { id: 1, name: "Vegetable Curry", category: "Cooked meals", quantity: 15, unit: "portions", availableFrom: hoursFromNow(-2), safeUntil: hoursFromNow(4), status: "AVAILABLE" },
  { id: 2, name: "Pasta Alfredo", category: "Cooked meals", quantity: 20, unit: "portions", availableFrom: hoursFromNow(-3), safeUntil: hoursFromNow(5), status: "MATCHED" },
  { id: 3, name: "Fresh Fruits", category: "Fruits and vegetables", quantity: 25, unit: "portions", availableFrom: hoursFromNow(-1), safeUntil: hoursFromNow(16), status: "PICKED_UP" },
  { id: 4, name: "Rice and Dal", category: "Cooked meals", quantity: 30, unit: "portions", availableFrom: hoursFromNow(-30), safeUntil: hoursFromNow(-22), status: "DELIVERED" },
  { id: 5, name: "Bread loaves", category: "Bakery", quantity: 12, unit: "pieces", availableFrom: hoursFromNow(-30), safeUntil: hoursFromNow(-24), status: "EXPIRED" },
  { id: 6, name: "Veg sandwiches", category: "Bakery", quantity: 10, unit: "pieces", availableFrom: hoursFromNow(-40), safeUntil: hoursFromNow(-36), status: "CANCELLED" },
];

const requests = [
  { id: 1042, food: "Vegetable Curry", recipient: "Hope Shelter", quantity: 15, unit: "portions", requestedAt: hoursFromNow(-1), scheduledPickupAt: hoursFromNow(2), status: "PENDING" },
  { id: 1041, food: "Pasta Alfredo", recipient: "Asha Community Kitchen", quantity: 20, unit: "portions", requestedAt: hoursFromNow(-2), scheduledPickupAt: hoursFromNow(3), status: "ASSIGNED" },
  { id: 1040, food: "Fresh Fruits", recipient: "Annapurna Food Bank", quantity: 10, unit: "portions", requestedAt: hoursFromNow(-3), scheduledPickupAt: hoursFromNow(1), status: "PICKED_UP" },
  { id: 1038, food: "Rice and Dal", recipient: "Seva Kitchen", quantity: 30, unit: "portions", requestedAt: hoursFromNow(-29), scheduledPickupAt: hoursFromNow(-24), status: "DELIVERED" },
  { id: 1035, food: "Veg sandwiches", recipient: "Hope Shelter", quantity: 10, unit: "pieces", requestedAt: hoursFromNow(-39), scheduledPickupAt: hoursFromNow(-37), status: "CANCELLED" },
];

const history = [
  { id: 501, food: "Rice and Dal", recipient: "Seva Kitchen", quantity: 30, unit: "portions", type: "DONATION", status: "COMPLETED", completedAt: hoursFromNow(-22) },
  { id: 498, food: "Vegetable Curry", recipient: "Hope Shelter", quantity: 15, unit: "portions", type: "DONATION", status: "COMPLETED", completedAt: hoursFromNow(-48) },
  { id: 495, food: "Pasta Alfredo", recipient: "Asha Community Kitchen", quantity: 20, unit: "portions", type: "DONATION", status: "COMPLETED", completedAt: hoursFromNow(-72) },
  { id: 490, food: "Bread loaves", recipient: "Annapurna Food Bank", quantity: 12, unit: "pieces", type: "DONATION", status: "COMPLETED", completedAt: hoursFromNow(-96) },
  { id: 488, food: "Fresh Fruits", recipient: "Hope Shelter", quantity: 25, unit: "portions", type: "DONATION", status: "FAILED", completedAt: hoursFromNow(-120) },
];

let profile = {
  organizationName: "Sunshine Hotel",
  donorType: "HOTEL",
  registrationDate: "2025-03-12",
  verificationStatus: "VERIFIED",
  firstName: "Rahul",
  lastName: "Mehta",
  email: "manager@sunshinehotel.example",
  phone: "9876543210",
  address: "12 MG Road",
  area: "Camp",
  city: "Pune",
  state: "Maharashtra",
  pincode: "411001",
};

export async function getDonorDashboard() {
  await delay(400);
  return {
    donorName: profile.organizationName,
    stats: {
      totalListings: 42 + listings.length, // sample total
      mealsContributed: 2340,
      pendingPickups: 5,
      completedDonations: 43,
    },
    prediction: {
      foodType: "Cooked meals",
      timeSlot: "8 PM to 10 PM",
      predictedQuantity: 35,
      unit: "portions",
      confidence: 82,
    },
    pickupRequests: requests.slice(0, 3).map((r) => ({
      id: r.id,
      recipient: r.recipient,
      detail: `${formatQuantity(r.quantity, r.unit)}, pickup ${formatDateTime(r.scheduledPickupAt)}`,
      status: r.status,
    })),
    listings: listings.slice(0, 5).map((l) => ({
      id: l.id,
      name: l.name,
      category: l.category,
      quantity: formatQuantity(l.quantity, l.unit),
      availableUntil: formatDateTime(l.safeUntil),
      status: l.status,
    })),
  };
}

export async function getFoodCatalog() {
  await delay(150);
  return catalog;
}

export async function createListing(payload) {
  await delay(600);
  const listing = {
    id: Date.now(),
    name: payload.foodName,
    category: payload.category,
    quantity: Number(payload.quantity),
    unit: payload.unit,
    preparedAt: payload.preparedAt || null,
    availableFrom: new Date(payload.availableFrom).toISOString(),
    safeUntil: new Date(payload.safeUntil).toISOString(),
    status: "AVAILABLE",
  };
  listings = [listing, ...listings];
  return listing;
}

export async function getDonorListings() {
  await delay(300);
  return listings.map((l) => ({ ...l }));
}

export async function cancelDonorListing(id) {
  await delay(300);
  const found = listings.find((l) => l.id === id);
  if (!found || found.status !== "AVAILABLE") {
    throw new Error("Only available listings can be cancelled.");
  }
  found.status = "CANCELLED";
}

export async function getDonorPickupRequests() {
  await delay(300);
  return requests.map((r) => ({ ...r }));
}

export async function getDonorHistory() {
  await delay(300);
  return history.map((t) => ({ ...t }));
}

export async function getDonorProfile() {
  await delay(300);
  return { ...profile };
}

export async function updateDonorProfile(values) {
  await delay(500);
  profile = { ...profile, ...values };
  return { ...profile };
}