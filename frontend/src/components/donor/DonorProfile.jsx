
import { useState } from "react";
import DonorPageShell from "./DonorPageShell";
import { useAuth } from "../../hooks/useAuth";

export default function DonorProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState({
    name: user ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : "",
    email: user?.email || "",
    phone: user?.phone || "",
    organization: "",
    donorType: "Restaurant",
    address: "",
  });

  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
    setSuccess("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSuccess("Your profile has been updated successfully!");
  };

  return (
    <DonorPageShell active="/donor/profile">
      <div className="dp-page">
        <h1 className="dp-page-title">My Profile</h1>
        <p className="dp-page-subtitle">
          Manage your donor account and contact information.
        </p>

        <div className="dp-card dp-profile-card">
          <div className="dp-profile-header">
            <div className="dp-profile-large-avatar"></div>
            <h2>{profile.name}</h2>
            
            <p>{profile.email}</p>
            <span></span>
          </div>

          <form className="dp-form" onSubmit={handleSubmit}>
            <div className="dp-form-group">
              <label>Full Name *</label>
              <input
                name="name"
                value={profile.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="dp-form-group">
              <label>Email Address *</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="dp-form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={profile.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
              />
            </div>

            <div className="dp-form-group">
              <label>Organization / Business Name</label>
              <input
                name="organization"
                value={profile.organization}
                onChange={handleChange}
                placeholder="Enter organization name"
              />
            </div>

            <div className="dp-form-group">
              <label>Donor Type</label>
              <select
                name="donorType"
                value={profile.donorType}
                onChange={handleChange}
              >
                <option>Restaurant</option>
                <option>Hotel</option>
                <option>Bakery</option>
                <option>Grocery Store</option>
                <option>Individual</option>
                <option>Other</option>
              </select>
            </div>

            <div className="dp-form-group dp-full-width">
              <label>Address</label>
              <textarea
                rows="3"
                name="address"
                value={profile.address}
                onChange={handleChange}
                placeholder="Enter your complete address"
              />
            </div>

            <div className="dp-form-actions">
              <button type="submit" className="dp-button">
                Save Changes
              </button>
            </div>
          </form>

          {success && <div className="dp-success">{success}</div>}
        </div>
      </div>
    </DonorPageShell>
  );
}
