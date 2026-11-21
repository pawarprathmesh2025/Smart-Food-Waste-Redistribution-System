export function formatDateTime(value) {
  if (!value) return "Not set";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatQuantity(quantity, unit) {
  return `${Number(quantity)} ${unit}`;
}

// Value for <input type="datetime-local">, for example 2026-10-14T19:30
export function toLocalInput(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function statusLabel(status) {
  if (status === "ALL") return "All";
  return status.charAt(0) + status.slice(1).toLowerCase().replace("_", " ");
}

export function inputProps(id, error) {
  return {
    id,
    className: "input",
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}