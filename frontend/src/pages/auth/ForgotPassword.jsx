
import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./forgot-password.css";
// Import food images from src/assets/images
import dumplings from "../../assets/images/dumplings.jpg";
import dessert from "../../assets/images/dessert.jpg";
import smoothie from "../../assets/images/smoothie.jpg";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email) {
      setMessage("Please enter your registered email address.");
      return;
    }

    // Backend email reset functionality can be connected here.
    setMessage(
      "If an account exists with this email, password reset instructions will be sent."
    );
  };

  return (
    <div className="forgot-page">

      <div className="forgot-card">

        {/* LEFT SECTION */}
        <div className="forgot-left">

          <Link to="/" className="forgot-brand">
            <span className="forgot-brand-icon">♡</span>
            <h2>Share<span>Plate</span></h2>
          </Link>

          <div className="forgot-food food-one">
            <img src={dumplings} alt="Dumplings" />
          </div>

          <div className="forgot-food food-two">
            <img src={dessert} alt="Dessert" />
          </div>

          <div className="forgot-food food-three">
            <img src={smoothie} alt="Smoothie bowl" />
          </div>

          <div className="forgot-tagline">
            <h3>Good Food, Better Tomorrow!</h3>
          </div>

        </div>

        {/* RIGHT SECTION */}
        <div className="forgot-right">

          <Link to="/login" className="forgot-back">
            ← Back to Login
          </Link>

          <div className="forgot-content">

            <div className="forgot-icon">🔐</div>

            <h1>Forgot Password?</h1>

            <h2>Don't worry!</h2>

            <p>
              Enter your registered email address and
              we'll help you reset your password.
            </p>

            <form onSubmit={handleSubmit}>

              <label>Email Address</label>

              <div className="forgot-input">
                <span>✉</span>

                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {message && (
                <div className="forgot-message">
                  {message}
                </div>
              )}

              <button type="submit" className="forgot-submit">
                Send Reset Link →
              </button>

            </form>

            <div className="forgot-login-link">
              Remember your password?
              <Link to="/login"> Login</Link>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
