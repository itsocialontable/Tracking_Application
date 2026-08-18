import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listAllAttendance, listEmployees } from "../api/admin.js";
import { apiErrorMessage } from "../api/client.js";
import PresenceBar from "../components/PresenceBar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

// Backend sometimes sends its own `status` string (e.g. "active",
// "checked-in", "on-break"...) which doesn't always match the handful of
// keys the dashboard counts by ("working" / "break" / "checked-out" /
// "offline"). Previously an unrecognized status was trusted as-is, so it
// silently created its own bucket in `counts` and never got added to
// "Working now" or "On break" — even though the badge below still showed
// the right label. This maps known synonyms onto our canonical keys, and
// falls back to computing the status from checkInAt/checkOutAt/breaks for
// anything it doesn't recognize.
const STATUS_ALIASES = {
  working: "working",
  active: "working",
  "checked-in": "working",
  "checked_in": "working",
  online: "working",
  break: "break",
  "on-break": "break",
  "on_break": "break",
  paused: "break",
  "checked-out": "checked-out",
  "checked_out": "checked-out",
  offline: "checked-out",
  inactive: "offline",
  "not-started": "offline",
  "not_started": "offline",
};

function computeStatus(record) {
  if (!record.checkInAt) return "offline";
  if (record.checkOutAt) return "checked-out";
  const openBreak = (record.breaks || []).some((b) => (b.start ?? b.breakStart) && !(b.end ?? b.breakEnd));
  return openBreak ? "break" : "working";
}

function deriveStatus(record) {
  const raw = String(record.status || "").toLowerCase().trim();
  if (raw && STATUS_ALIASES[raw]) return STATUS_ALIASES[raw];
  return computeStatus(record);
}

export default function Dashboard() {
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [emps, att] = await Promise.all([
          listEmployees().catch(() => []),
          listAllAttendance().catch(() => []),
        ]);
        if (!cancelled) {
          setEmployees(emps);
          setAttendance(att);
        }
      } catch (err) {
        if (!cancelled) setError(apiErrorMessage(err, "Couldn't load dashboard data."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    const counts = { working: 0, break: 0, "checked-out": 0, offline: 0 };
    attendance.forEach((r) => {
      const s = deriveStatus(r);
      counts[s] = (counts[s] || 0) + 1;
    });
    const trackedIds = new Set(attendance.map((r) => r.userId ?? r.user?.id));
    const untouched = employees.filter((e) => e.isActive !== false && !trackedIds.has(e.id ?? e._id)).length;
    return {
      total: employees.length,
      working: counts.working,
      break: counts.break,
      checkedOut: counts["checked-out"],
      notStarted: counts.offline + untouched,
    };
  }, [attendance, employees]);

  return (
    <div>
      <div className="page-head">
        <div>
          <span className="page-head__eyebrow">Today</span>
          <h1>Overview</h1>
          <p className="page-head__sub">A live read on who's working, who's on break, and who hasn't checked in yet.</p>
        </div>
        <Link to="/users" className="btn btn-primary">
          + Add employee
        </Link>
      </div>

      {error && <div className="error-banner" style={{ marginBottom: 20 }}>{error}</div>}

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__label">Employees</div>
          <div className="stat-card__value">{stats.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Working now</div>
          <div className="stat-card__value brand">{stats.working}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">On break</div>
          <div className="stat-card__value amber">{stats.break}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Checked out</div>
          <div className="stat-card__value red">{stats.checkedOut}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel__head">
          <h3>Today's attendance</h3>
          <Link to="/attendance" className="btn btn-ghost btn-sm">
            View full log
          </Link>
        </div>

        {loading ? (
          <div className="loading-row">Loading attendance…</div>
        ) : attendance.length === 0 ? (
          <div className="empty-state">
            <h4>Nothing tracked yet today</h4>
            <p>Once employees check in, their status will show up here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Status</th>
                  <th>Today</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                </tr>
              </thead>
              <tbody>
                {attendance.slice(0, 8).map((r) => {
                  const name = r.user?.name || r.userName || r.name || "—";
                  const dept = r.user?.department || r.department || "";
                  return (
                    <tr key={r.id ?? r._id ?? `${r.userId}-${r.checkInAt}`}>
                      <td>
                        <div className="cell-name">{name}</div>
                        {dept && <div className="cell-sub">{dept}</div>}
                      </td>
                      <td>
                        <StatusBadge status={deriveStatus(r)} />
                      </td>
                      <td>
                        <PresenceBar checkInAt={r.checkInAt} checkOutAt={r.checkOutAt} breaks={r.breaks} />
                      </td>
                      <td className="mono">{r.checkInAt ? new Date(r.checkInAt).toLocaleTimeString() : "—"}</td>
                      <td className="mono">{r.checkOutAt ? new Date(r.checkOutAt).toLocaleTimeString() : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
