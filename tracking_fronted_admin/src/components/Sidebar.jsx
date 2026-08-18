import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const LINKS = [
  { to: "/dashboard", label: "Overview" },
  { to: "/users", label: "Employees" },
  { to: "/attendance", label: "Attendance" },
];

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "A";
}

export default function Sidebar() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="auth-shell__dot" />
        AttendX
      </div>

      <nav className="sidebar__nav">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `sidebar__link ${isActive ? "active" : ""}`}
          >
            <span className="dot" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__spacer" />

      <div className="sidebar__admin">
        <div className="sidebar__avatar">{initials(admin?.name)}</div>
        <div style={{ overflow: "hidden" }}>
          <div className="sidebar__admin-name">{admin?.name || "Admin"}</div>
          <div className="sidebar__admin-email">{admin?.email || ""}</div>
        </div>
      </div>
      <button className="sidebar__logout" onClick={handleLogout}>
        Sign out
      </button>
    </aside>
  );
}
