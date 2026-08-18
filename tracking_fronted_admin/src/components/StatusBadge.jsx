import React from "react";

const MAP = {
  active: { cls: "badge-brand", label: "Active" },
  working: { cls: "badge-brand", label: "Working" },
  "checked-in": { cls: "badge-brand", label: "Checked in" },
  break: { cls: "badge-amber", label: "On break" },
  "on-break": { cls: "badge-amber", label: "On break" },
  "checked-out": { cls: "badge-red", label: "Checked out" },
  inactive: { cls: "badge-slate", label: "Inactive" },
  offline: { cls: "badge-slate", label: "Not started" },
  default: { cls: "badge-slate", label: "Unknown" },
};

export default function StatusBadge({ status }) {
  const key = String(status || "").toLowerCase().trim();
  const conf = MAP[key] || { cls: "badge-slate", label: status || "—" };
  return (
    <span className={`badge ${conf.cls}`}>
      <span className="dot" />
      {conf.label}
    </span>
  );
}

export function ActiveBadge({ isActive }) {
  return isActive ? (
    <span className="badge badge-brand">
      <span className="dot" /> Active
    </span>
  ) : (
    <span className="badge badge-slate">
      <span className="dot" /> Disabled
    </span>
  );
}
