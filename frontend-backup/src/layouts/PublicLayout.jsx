import { Outlet } from "react-router-dom";

// The homepage now has its own Replate navbar and footer,
// so the old shared Navbar and Footer are switched off here.
function PublicLayout() {
  return (
    <main>
      <Outlet />
    </main>
  );
}

export default PublicLayout;