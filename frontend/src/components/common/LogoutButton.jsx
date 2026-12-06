import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export default function LogoutButton() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      style={{
        marginLeft: 14,
        padding: "8px 14px",
        border: "1px solid currentColor",
        borderRadius: 8,
        background: "transparent",
        color: "inherit",
        cursor: "pointer",
        fontWeight: 600,
      }}
    >
      Logout
    </button>
  );
}
