
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { register as registerRequest } from "../../services/authService";
import { ROLES } from "../../utils/constants";
import "./register.css";
// Import food images from src/assets/images
import dumplings from "../../assets/images/dumplings.jpg";
import dessert from "../../assets/images/dessert.jpg";
import smoothie from "../../assets/images/smoothie.jpg";

export default function Register() {
  const [selectedRole, setSelectedRole] = useState("Donor");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  // Admin accounts are created by the system owner, so they are not offered here
  const roles = ["Donor", "Recipient", "Volunteer"];
  const ROLE_IDS = {
    Donor: ROLES.DONOR,
    Recipient: ROLES.RECIPIENT,
    Volunteer: ROLES.VOLUNTEER,
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !formData.fullName ||
      !formData.email ||
      !formData.phone ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all the fields.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const [firstName, ...rest] = formData.fullName.trim().split(/\s+/);

    setSubmitting(true);

    try {
      await registerRequest({
        first_name: firstName,
        last_name: rest.join(" "),
        email: formData.email.trim(),
        phone: formData.phone,
        password: formData.password,
        role_id: ROLE_IDS[selectedRole],
        organization_name: formData.organizationName.trim() || formData.fullName.trim(),
      });

      navigate("/login", { replace: true, state: { registered: true } });
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sp-register-page">

      <div className="sp-register-card">

        {/* LEFT FOOD SECTION */}
        <section className="sp-register-food">

          <a href="/" className="sp-register-brand">
            <span className="sp-register-brand-icon">♡</span>
            <span>
              Share<span>Plate</span>
            </span>
          </a>

          <div className="sp-register-image reg-food-one">
            <img
              src={dumplings}
              alt="Fresh food"
            />
          </div>

          <div className="sp-register-image reg-food-two">
            <img
              src={dessert}
              alt="Delicious dessert"
            />
          </div>

          <div className="sp-register-image reg-food-three">
            <img
             src={smoothie} 
              alt="Healthy food"
            />
          </div>

          <div className="sp-register-message">
            <h3>Share Food, Spread Happiness!</h3>
            <p>
              Join SharePlate and help reduce food waste
              by connecting surplus food with people in need.
            </p>
          </div>

        </section>

        {/* RIGHT REGISTER SECTION */}
        <section className="sp-register-form-section">

          <a href="/" className="sp-register-back">
            ← Back to Home
          </a>

          <div className="sp-register-content">

            <h1>Create Account</h1>

            <h2>Join SharePlate!</h2>

            <p className="sp-register-subtitle">
              Create your account and become a part of our community.
            </p>

            {/* ROLE SELECTION */}
            <div className="sp-register-roles">

              {roles.map((role) => (
                <button
                  type="button"
                  key={role}
                  className={
                    selectedRole === role
                      ? "sp-register-role active"
                      : "sp-register-role"
                  }
                  onClick={() => setSelectedRole(role)}
                >
                  {role}
                </button>
              ))}

            </div>

            {/* REGISTRATION FORM */}
            <form onSubmit={handleRegister}>

              {/* FULL NAME */}
              <div className="sp-register-input">
                <span>♙</span>

                <input
                  type="text"
                  name="fullName"
                  placeholder="Full Name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* ORGANIZATION (donor / recipient) */}
              {selectedRole !== "Volunteer" && (
                <div className="sp-register-input">
                  <span>♡</span>

                  <input
                    type="text"
                    name="organizationName"
                    placeholder={
                      selectedRole === "Donor"
                        ? "Hotel / Restaurant / Organization Name"
                        : "NGO / Shelter / Organization Name"
                    }
                    value={formData.organizationName}
                    onChange={handleChange}
                  />
                </div>
              )}

              {/* EMAIL */}
              <div className="sp-register-input">
                <span>✉</span>

                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* PHONE */}
              <div className="sp-register-input">
                <span>☎</span>

                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  value={formData.phone}
                  onChange={handleChange}
                  pattern="[0-9]{10}"
                  maxLength="10"
                  title="Enter a valid 10-digit phone number"
                  required
                />
              </div>

              {/* PASSWORD */}
              <div className="sp-register-input">
                <span>🔒</span>

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create Password"
                  value={formData.password}
                  onChange={handleChange}
                  minLength="8"
                  required
                />

                <button
                  type="button"
                  className="sp-register-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {/* CONFIRM PASSWORD */}
              <div className="sp-register-input">
                <span>🔒</span>

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  minLength="8"
                  required
                />

                <button
                  type="button"
                  className="sp-register-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>

              {/* TERMS */}
              <label className="sp-register-terms">
                <input type="checkbox" required />
                <span>
                  I agree to the Terms & Conditions and Privacy Policy.
                </span>
              </label>

              {error && (
                <p role="alert" style={{ color: "#c62828", margin: "0 0 10px" }}>
                  {error}
                </p>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                className="sp-register-submit"
                disabled={submitting}
              >
                {submitting ? "Creating account..." : "Create Account"} <span>→</span>
              </button>

            </form>

            {/* LOGIN LINK */}
            <div className="sp-register-login-link">
              <span></span>

              <p>
                Already have an account?
                <a href="/login"> Login</a>
              </p>

              <span></span>
            </div>

          </div>

        </section>

      </div>

    </div>
  );
}
