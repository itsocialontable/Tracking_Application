import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listAllAttendance } from "../api/admin.js";
import { apiErrorMessage } from "../api/client.js";
import PresenceBar from "../components/PresenceBar.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

function deriveStatus(record) {
  if (record.status) return record.status;
  if (!record.checkInAt) return "offline";
  if (record.checkOutAt) return "checked-out";
  const openBreak = (record.breaks || []).some((b) => (b.start ?? b.breakStart) && !(b.end ?? b.breakEnd));
  return openBreak ? "break" : "working";
}

export default function Attendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    listAllAttendance()
      .then((data) => !cancelled && setRecords(data))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load attendance records.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const name = r.user?.name || r.userName || r.name || "";
      const dept = r.user?.department || r.department || "";
      return name.toLowerCase().includes(q) || dept.toLowerCase().includes(q);
    });
  }, [records, search]);

  return (
    <div>
      <div className="page-head">
        <div>
          <span className="page-head__eyebrow">Oversight</span>
          <h1>Attendance</h1>
          <p className="page-head__sub">Every employee's attendance record, in one place.</p>
        </div>
      </div>

      {error && <div className="error-banner" style={{ marginBottom: 20 }}>{error}</div>}

      <div className="panel">
        <div className="panel__head">
          <h3>{filtered.length} {filtered.length === 1 ? "record" : "records"}</h3>
          <input
            className="search-input"
            placeholder="Search by employee or department…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="loading-row">Loading attendance…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <h4>No attendance records</h4>
            <p>Records will appear here as employees check in.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Status</th>
                  <th>Session</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const sid = r.id ?? r._id;
                  const uid = r.userId ?? r.user?.id ?? r.user?._id;
                  const name = r.user?.name || r.userName || r.name || "—";
                  const dept = r.user?.department || r.department || "";
                  return (
                    <tr key={sid ?? `${uid}-${r.checkInAt}`}>
                      <td>
                        {uid ? (
                          <Link to={`/users/${uid}`} style={{ textDecoration: "none" }}>
                            <div className="cell-name">{name}</div>
                            {dept && <div className="cell-sub">{dept}</div>}
                          </Link>
                        ) : (
                          <>
                            <div className="cell-name">{name}</div>
                            {dept && <div className="cell-sub">{dept}</div>}
                          </>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={deriveStatus(r)} />
                      </td>
                      <td>
                        <PresenceBar checkInAt={r.checkInAt} checkOutAt={r.checkOutAt} breaks={r.breaks} />
                      </td>
                      <td className="mono">{r.checkInAt ? new Date(r.checkInAt).toLocaleTimeString() : "—"}</td>
                      <td className="mono">{r.checkOutAt ? new Date(r.checkOutAt).toLocaleTimeString() : "—"}</td>
                      <td>
                        {sid && (
                          <Link to={`/attendance/session/${sid}`} className="btn btn-ghost btn-sm">
                            Details
                          </Link>
                        )}
                      </td>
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
