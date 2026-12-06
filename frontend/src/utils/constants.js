// Role ids must match backend/src/utils/response.js (ROLES)
export const ROLES = {
  ADMIN: 1,
  DONOR: 2,
  RECIPIENT: 3,
  VOLUNTEER: 4,
};

export const ROLE_HOME = {
  [ROLES.ADMIN]: "/admin",
  [ROLES.DONOR]: "/donor",
  [ROLES.RECIPIENT]: "/recipient",
  [ROLES.VOLUNTEER]: "/volunteer",
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: "Admin",
  [ROLES.DONOR]: "Donor",
  [ROLES.RECIPIENT]: "Recipient",
  [ROLES.VOLUNTEER]: "Volunteer",
};

export const TOKEN_KEY = "token";
export const USER_KEY = "user";

// Units shown in the UI -> units accepted by the backend (listingValidator.js)
export const UNIT_TO_API = {
  kg: "KG",
  litres: "LITRE",
  litre: "LITRE",
  pieces: "PIECES",
  packets: "PACKETS",
  portions: "PLATES",
  plates: "PLATES",
};

export const UNIT_FROM_API = {
  KG: "kg",
  LITRE: "litres",
  PIECES: "pieces",
  PACKETS: "packets",
  PLATES: "portions",
};
