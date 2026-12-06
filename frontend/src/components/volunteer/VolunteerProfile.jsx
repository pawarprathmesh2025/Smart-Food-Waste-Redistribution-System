
import { useState } from "react";
import VolunteerPageShell from "./VolunteerPageShell";
import "./VolunteerProfile.css";
import "./VolunteerProfile.css";

export default function VolunteerProfile() {
  const [profile, setProfile] = useState({
    name: "Volunteer",
    email: "volunteer@example.com",
    phone: "9876543210",
    address: "Pune, Maharashtra",
    vehicle: "Two Wheeler",
    availability: "Full Time",
  });

  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));

    setMessage("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setMessage("Profile updated successfully!");
  };

  return (
    <VolunteerPageShell active="/volunteer/profile">
      <div className="vprof-page">

        {/* Page Heading */}
        <div className="vprof-heading">
          <div>
            <h1>My Profile</h1>
            <p>
              Manage your personal information and volunteer details.
            </p>
          </div>
        </div>

        <div className="vprof-layout">

          {/* Profile Overview */}
          <div className="vprof-overview">
            <div className="vprof-avatar">
              {profile.name.charAt(0).toUpperCase() || "V"}
            </div>

            <h2>{profile.name}</h2>
            <p className="vprof-email">{profile.email}</p>

            <span className="vprof-role">
              <span className="vprof-role-dot"></span>
              Volunteer
            </span>

            <div className="vprof-divider"></div>

            <div className="vprof-detail">
              <span className="vprof-detail-icon">☎</span>
              <div>
                <small>Phone Number</small>
                <strong>{profile.phone}</strong>
              </div>
            </div>

            <div className="vprof-detail">
              <span className="vprof-detail-icon">⌖</span>
              <div>
                <small>Location</small>
                <strong>{profile.address}</strong>
              </div>
            </div>

            <div className="vprof-detail">
              <span className="vprof-detail-icon">♧</span>
              <div>
                <small>Vehicle Type</small>
                <strong>{profile.vehicle}</strong>
              </div>
            </div>

            <div className="vprof-detail">
              <span className="vprof-detail-icon">◷</span>
              <div>
                <small>Availability</small>
                <strong>{profile.availability}</strong>
              </div>
            </div>
          </div>

          {/* Edit Profile Form */}
          <div className="vprof-form-card">

            <div className="vprof-card-heading">
              <div>
                <h3>Personal Information</h3>
                <p>
                  Update your volunteer account details.
                </p>
              </div>

              <span className="vprof-edit-icon">✎</span>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="vprof-form-grid">

                <div className="vprof-form-group">
                  <label htmlFor="vprof-name">Full Name</label>
                  <input
                    id="vprof-name"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={profile.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="vprof-form-group">
                  <label htmlFor="vprof-email">Email Address</label>
                  <input
                    id="vprof-email"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={profile.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="vprof-form-group">
                  <label htmlFor="vprof-phone">Phone Number</label>
                  <input
                    id="vprof-phone"
                    type="tel"
                    name="phone"
                    placeholder="Enter your phone number"
                    value={profile.phone}
                    onChange={handleChange}
                    pattern="[0-9]{10}"
                    maxLength={10}
                    title="Enter a valid 10-digit phone number"
                    required
                  />
                </div>

                <div className="vprof-form-group">
                  <label htmlFor="vprof-vehicle">Vehicle Type</label>
                  <select
                    id="vprof-vehicle"
                    name="vehicle"
                    value={profile.vehicle}
                    onChange={handleChange}
                  >
                    <option value="Two Wheeler">Two Wheeler</option>
                    <option value="Four Wheeler">Four Wheeler</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="Walking">Walking</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="vprof-form-group">
                  <label htmlFor="vprof-availability">Availability</label>
                  <select
                    id="vprof-availability"
                    name="availability"
                    value={profile.availability}
                    onChange={handleChange}
                  >
                    <option value="Full Time">Full Time</option>
                    <option value="Part Time">Part Time</option>
                    <option value="Weekends Only">Weekends Only</option>
                    <option value="Evenings Only">Evenings Only</option>
                  </select>
                </div>

                <div className="vprof-form-group">
                  <label htmlFor="vprof-address">Address</label>
                  <input
                    id="vprof-address"
                    type="text"
                    name="address"
                    placeholder="Enter your address"
                    value={profile.address}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              {message && (
                <div className="vprof-success">
                  <span>✓</span>
                  {message}
                </div>
              )}

              <div className="vprof-form-actions">
                <button type="submit" className="vprof-save-button">
                  <span>✓</span>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </VolunteerPageShell>
  );
}
