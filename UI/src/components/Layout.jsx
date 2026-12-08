import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Layout() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // A team's schedule and results pages belong to My Teams.
  const onTeamPage = /^\/teams\/[^/]+\/(schedule|results)$/.test(pathname);

  function handleSignOut() {
    signOut();
    navigate("/signin", { replace: true });
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            CFB Tracker
          </NavLink>

          <nav className="nav" aria-label="Main">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive || onTeamPage ? "active" : ""}`}
            >
              My Teams
            </NavLink>
            <NavLink to="/teams" end className="nav-link">
              Browse Teams
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className="nav-link">
                Admin
              </NavLink>
            )}
          </nav>

          <div className="account">
            <span className="account-name" title={user.AppUserEmail}>
              {user.FirstName} {user.LastName}
            </span>
            {isAdmin && <span className="badge">Admin</span>}
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
