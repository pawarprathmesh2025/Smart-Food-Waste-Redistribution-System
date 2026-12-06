import { HttpError, ROLES } from "../utils/response.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateLogin = (body = {}) => {
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!EMAIL_RE.test(email) || !password) {
    throw new HttpError(400, "Email and password are required.");
  }
  return { email, password };
};

export const validateRegister = (body = {}) => {
  const full_name = String(body.full_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const phone = String(body.phone || "").trim() || null;
  const role_id = Number(body.role_id);
  const organization_name = String(body.organization_name || "").trim() || null;
  const address = String(body.address || "").trim() || null;

  if (full_name.length < 2) throw new HttpError(400, "Full name is required.");
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "A valid email is required.");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");
  if (![ROLES.DONOR, ROLES.RECIPIENT, ROLES.VOLUNTEER].includes(role_id)) {
    throw new HttpError(400, "Please choose a valid role (Donor, Recipient or Volunteer).");
  }
  if ((role_id === ROLES.DONOR || role_id === ROLES.RECIPIENT) && !organization_name) {
    throw new HttpError(400, "Organization name is required for donors and recipients.");
  }

  return { full_name, email, password, phone, role_id, organization_name, address };
};