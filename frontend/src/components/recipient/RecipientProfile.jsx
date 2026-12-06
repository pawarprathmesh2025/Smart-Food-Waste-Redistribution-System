
import { useState } from "react";
import RecipientPageShell from "./RecipientPageShell";

export default function RecipientProfile() {
  const [profile, setProfile] = useState({
    name: "Recipient Manager",
    email: "recipient@example.com",
    phone: "9876543210",
    organization: "Helping Hands Foundation",
    address: "Pune, Maharashtra",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
    setMessage("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage("Profile updated successfully!");
  };

  return (
    <RecipientPageShell active="/recipient/profile">
      <div className="rp-page">
        <h1 className="rp-page-title">My Profile</h1>
        <p className="rp-page-subtitle">
          View and manage your recipient account information.
        </p>

        <div className="rp-form-card">
          <div className="rp-profile-header">
            <div className="rp-profile-large-avatar">R</div>
            <div>
              <h2>{profile.name}</h2>
              <p>Registered Recipient</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="rp-form-grid">
              <div className="rp-field">
                <label>Full Name</label>
                <input
                  name="name"
                  value={profile.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="rp-field">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={profile.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="rp-field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={profile.phone}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="rp-field">
                <label>Organization Name</label>
                <input
                  name="organization"
                  value={profile.organization}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="rp-field full">
                <label>Address</label>
                <textarea
                  name="address"
                  value={profile.address}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="rp-form-actions">
              <button type="submit" className="rp-button">
                Save Changes
              </button>
            </div>

            {message && <div className="rp-success">{message}</div>}
          </form>
        </div>
      </div>
    </RecipientPageShell>
  );
}
