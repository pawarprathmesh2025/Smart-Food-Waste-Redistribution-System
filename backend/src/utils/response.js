export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const ROLES = { ADMIN: 1, DONOR: 2, RECIPIENT: 3, VOLUNTEER: 4 };
export const ROLE_NAMES = { 1: "ADMIN", 2: "DONOR", 3: "RECIPIENT", 4: "VOLUNTEER" };

export const parseId = (value, label = "id") => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, `Invalid ${label}.`);
  return id;
};

export const parsePaging = (query = {}) => {
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 50, 1), 100);
  const offset = Math.max(parseInt(query.offset, 10) || 0, 0);
  return { limit, offset };
};

export const UNITS = ["KG", "LITRE", "PIECES", "PACKETS", "PLATES"];