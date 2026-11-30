import { NavLink, Outlet } from "react-router-dom";

function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="sidebar-brand" to="/" aria-label="Dewey home">
          Dewey
        </NavLink>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <NavLink to="/" end className="sidebar-link">
            Recording
          </NavLink>
          <NavLink to="/transcript" className="sidebar-link">
            Transcript
          </NavLink>
          <NavLink to="/api-page" className="sidebar-link">
            API
          </NavLink>
        </nav>
      </aside>
      <div className="workspace">
        <Outlet />
      </div>
    </div>
  );
}

export default AppLayout;
