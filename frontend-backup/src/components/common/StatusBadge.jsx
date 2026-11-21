const KNOWN = [
  "AVAILABLE", "MATCHED", "PICKED_UP", "DELIVERED", "EXPIRED", "CANCELLED",
  "PENDING", "ASSIGNED", "IN_TRANSIT", "COMPLETED", "FAILED",
];

export default function StatusBadge({ status }) {
  const key = KNOWN.includes(status) ? status.toLowerCase() : "other";
  return <span className={`badge badge--${key}`}>{status}</span>;
}