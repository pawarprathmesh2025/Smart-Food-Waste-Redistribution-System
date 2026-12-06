
import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROLES, ROLE_HOME } from "../../utils/constants";
import "./login.css";

// Import food images from src/assets/images
import dumplings from "../../assets/images/dumplings.jpg";
import dessert from "../../assets/images/dessert.jpg";
import smoothie from "../../assets/images/smoothie.jpg";

export default function Login() {
  const [selectedRole, setSelectedRole] = useState("Admin");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const roles = ["Admin", "Recipient", "Volunteer", "Donor"];
  const ROLE_NAME_TO_ID = {
    Admin: ROLES.ADMIN,
    Donor: ROLES.DONOR,
    Recipient: ROLES.RECIPIENT,
    Volunteer: ROLES.VOLUNTEER,
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);

    try {
      const user = await login(email.trim(), password);

      // The selected tab must match the real role of the account
      if (Number(user.role_id) !== ROLE_NAME_TO_ID[selectedRole]) {
        logout();
        setError(`This account is not registered as ${selectedRole}. Please choose the correct role.`);
        return;
      }

      const target = location.state?.from;
      navigate(
        target && target.startsWith(ROLE_HOME[Number(user.role_id)]) ? target : ROLE_HOME[Number(user.role_id)],
        { replace: true }
      );
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">

        {/* LEFT FOOD SECTION */}
        <section className="login-left">

          {/* BRAND LOGO */}
          <Link to="/" className="brand-logo">
            <span className="brand-icon">♡</span>
            <h2>
              Share<span>Plate</span>
            </h2>
          </Link>

          {/* FOOD IMAGES */}
          <div className="food-image food-one">
            <img src={dumplings} alt="Fresh dumplings" />
          </div>

          <div className="food-image food-two">
            <img src={dessert} alt="Delicious dessert" />
          </div>

          <div className="food-image food-three">
            <img src={smoothie} alt="Healthy smoothie bowl" />
          </div>

          {/* BOTTOM MESSAGE */}
          <div className="food-message">
            <h3>Good Food,</h3>
            <h3>Better Tomorrow</h3>
            <p>
              Sharing surplus food today for a better tomorrow.
            </p>
          </div>

        </section>

        {/* RIGHT LOGIN SECTION */}
        <section className="login-right">

          <Link to="/" className="back-home">
            ← Back to Home
          </Link>

          <div className="login-content">

            <span className="login-tag">
              SHAREPLATE COMMUNITY
            </span>

            <h1>Login</h1>

            <h2>Welcome back!</h2>

            <p className="login-subtitle">
              Sign in to manage donations and make an impact.
            </p>

            {/* ROLE SELECTION */}
            <div className="role-selector">
              {roles.map((role) => (
                <button
                  type="button"
                  key={role}
                  className={
                    selectedRole === role
                      ? "role-btn active"
                      : "role-btn"
                  }
                  onClick={() => setSelectedRole(role)}
                >
                  {role}
                </button>
              ))}
            </div>

            {/* LOGIN FORM */}
            <form onSubmit={handleSubmit}>

              {/* EMAIL */}
              <div className="input-wrapper">
                <label htmlFor="email">
                  Email Address
                </label>

                <div className="input-group">
                  <span className="input-icon">✉</span>

                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="input-wrapper">
                <label htmlFor="password">
                  Password
                </label>

                <div className="input-group">
                  <span className="input-icon">🔒</span>

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* LOGIN OPTIONS */}
              <div className="login-options">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) =>
                      setRememberMe(e.target.checked)
                    }
                  />

                  <span>Remember Me</span>
                </label>

                <Link to="/forgot-password">
                  Forgot Password?
                </Link>
              </div>

              {location.state?.registered && (
                <p role="status" style={{ color: "#2e7d32", margin: "0 0 10px" }}>
                  Account created. Please log in.
                </p>
              )}

              {error && (
                <p role="alert" style={{ color: "#c62828", margin: "0 0 10px" }}>
                  {error}
                </p>
              )}

              {/* LOGIN BUTTON */}
              <button type="submit" className="login-submit" disabled={submitting}>
                {submitting ? "Signing in..." : "Login"} <span>→</span>
              </button>

            </form>

            {/* REGISTER LINK */}
            <div className="signup-link">
              <span></span>

              <p>
                Don't have an account?
                <Link to="/register"> Sign Up</Link>
              </p>

              <span></span>
            </div>

            {/* FOOTER */}
            <div className="login-footer">
              Together, let's reduce food waste and spread happiness.
            </div>

          </div>
        </section>
      </div>
    </div>
  );
}
