
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../hooks/useAuth";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      // Send login request to backend
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      console.log("Login Response:", response.data);

      // Get token and user details
      console.log("Response keys:", Object.keys(response.data));
      console.log("Token exists:", !!response.data.token);
      console.log("User exists:", !!response.data.user);

// Test browser storage
sessionStorage.setItem("test", "hello");
console.log("Storage test:", sessionStorage.getItem("test"));

const { token, user } = response.data;

      // Check backend response
      if (!token || !user) {
        setMessage("Invalid login response from server.");
        return;
      }

     login(token, user);

console.log(
  "Stored token:",
  !!sessionStorage.getItem("token")
);

      // Display user details in console
      console.log("Logged in user:", user);

      // Redirect to Dashboard
      navigate("/dashboard", { replace: true });

    } catch (error) {
      console.error("Login error:", error);

      setMessage(
        error.response?.data?.message ||
        "Unable to connect to backend"
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Login</h1>

      <form onSubmit={handleLogin}>

        {/* Email Field */}
        <div>
          <label>Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <br />

        {/* Password Field */}
        <div>
          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <br />

        {/* Login Button */}
        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

      </form>

      {/* Success or Error Message */}
      {message && <p>{message}</p>}
    </div>
  );
}

export default Login;
