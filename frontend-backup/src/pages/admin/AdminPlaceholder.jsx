/* Temporary page for admin sections that are not built yet.
   Usage: <AdminPlaceholder title="Delivery Tracking" /> */
export default function AdminPlaceholder({ title, text = "This section is coming soon." }) {
  return (
    <div className="ad-ph">
      <p className="ad-ph__crumb">Dashboard / {title}</p>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="ad-ph__card">
        <span aria-hidden="true">🚧</span>
        {title} will appear here.
      </div>
    </div>
  );
}