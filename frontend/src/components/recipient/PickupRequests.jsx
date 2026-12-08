import RecipientPageShell from "./RecipientPageShell";

// Static sample data for the UI demo. No API calls.
const STEPS = ["Requested", "Accepted", "Volunteer assigned", "Picked up", "Delivered"];

const PICKUPS = [
  { id: "PK-101", food: "Veg biryani, 20 plates", donor: "Sample Donor A", volunteer: "Not assigned", date: "08 Dec 2026", step: 0 },
  { id: "PK-102", food: "Chapati and sabzi, 15 plates", donor: "Sample Donor B", volunteer: "Sample Volunteer", date: "08 Dec 2026", step: 2 },
  { id: "PK-103", food: "Bread packets, 10", donor: "Sample Donor C", volunteer: "Sample Volunteer", date: "07 Dec 2026", step: 4 },
];

const card = { background: "#fffaf6", border: "1px solid #f0d9c6", borderRadius: 16, padding: 20, color: "#3a3138" };

export default function PickupRequests() {
  const stats = [
    ["Total pickups", PICKUPS.length],
    ["Pending", PICKUPS.filter((p) => p.step < 2).length],
    ["In progress", PICKUPS.filter((p) => p.step === 2 || p.step === 3).length],
    ["Delivered", PICKUPS.filter((p) => p.step === 4).length],
  ];

  return (
    <RecipientPageShell active="/recipient/pickups">
      <h1>Pickup Requests</h1>
      <p>Track each request from food donor to delivery. Showing sample data.</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 16, margin: "24px 0" }}>
        {stats.map(([label, value]) => (
          <div key={label} style={card}>
            <div>{label}</div>
            <strong style={{ fontSize: 32 }}>{value}</strong>
          </div>
        ))}
      </div>

      {PICKUPS.map((p) => (
        <section key={p.id} style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>{p.food}</h3>
          <p style={{ margin: "6px 0 18px" }}>
            {p.id}, from {p.donor}. Volunteer: {p.volunteer}. Date: {p.date}
          </p>

          <ol style={{ display: "flex", gap: 6, listStyle: "none", padding: 0, margin: 0 }}>
            {STEPS.map((name, i) => {
              const done = i <= p.step;
              return (
                <li key={name} aria-current={i === p.step ? "step" : undefined} style={{ flex: 1, fontSize: 13 }}>
                  <div style={{ height: 8, borderRadius: 4, background: done ? "#e98322" : "#f3e3d5", marginBottom: 8 }} />
                  <span style={{ fontWeight: i === p.step ? 700 : 400, opacity: done ? 1 : 0.6 }}>
                    {done ? "✓ " : ""}{name}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </RecipientPageShell>
  );
}
