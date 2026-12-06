// Shared small helpers used across the app.

export function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatQuantity(quantity, unit) {
  const n = Number(quantity);
  const shown = Number.isFinite(n) ? String(Number(n.toFixed(2))) : "-";
  return unit ? `${shown} ${unit}` : shown;
}

// "PICKED_UP" -> "Picked up"
export function statusLabel(status) {
  if (!status) return "";
  if (status === "ALL") return "All";
  const text = String(status).replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Value for <input type="datetime-local">, in the user's local time
export function toLocalInput(value = new Date()) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Props for form controls that sit inside <Field id=... error=...>
export function inputProps(name, error) {
  return {
    id: name,
    name,
    "aria-invalid": error ? "true" : undefined,
    "aria-describedby": error ? `${name}-error` : undefined,
  };
}
