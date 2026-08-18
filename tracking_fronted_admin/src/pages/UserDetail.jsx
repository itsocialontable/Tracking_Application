import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchEmployee, fetchEmployeeHistory } from "../api/admin.js";
import { apiErrorMessage } from "../api/client.js";
import PresenceBar from "../components/PresenceBar.jsx";
import { ActiveBadge } from "../components/StatusBadge.jsx";

function isoDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState({ from: isoDaysAgo(13), to: isoDaysAgo(0) });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [emp, hist] = await Promise.all([
        fetchEmployee(id),
        fetchEmployeeHistory(id, range),
      ]);
      setEmployee(emp);
      setHistory(hist);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't load this employee."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <div className="loading-row">Loading employee…</div>;

  return (
    <div>
      <button className="back-link" onClick={() => navigate("/users")}>
        ← Back to employees
      </button>

      {error && <div className="error-banner" style={{ marginBottom: 20 }}>{error}</div>}

      {employee && (
        <>
          <div className="page-head">
            <div>
              <span className="page-head__eyebrow">{employee.department || "No department"}</span>
              <h1>{employee.name}</h1>
              <p className="page-head__sub">{employee.email}</p>
            </div>
            <ActiveBadge isActive={employee.isActive !== false} />
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Attendance history</h3>
              <form
                style={{ display: "flex", gap: 8, alignItems: "center" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  load();
                }}
              >
                <input
                  type="date"
                  className="search-input"
                  style={{ minWidth: 0 }}
                  value={range.from}
                  onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
                />
                <span style={{ color: "var(--ink-500)", fontSize: 12 }}>to</span>
                <input
                  type="date"
                  className="search-input"
                  style={{ minWidth: 0 }}
                  value={range.to}
                  onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
                />
                <button className="btn btn-ghost btn-sm" type="submit">
                  Apply
                </button>
              </form>
            </div>

            {history.length === 0 ? (
              <div className="empty-state">
                <h4>No sessions in this range</h4>
                <p>Try widening the date range.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check-in</th>
                      <th>Check-out</th>
                      <th>Day</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((s) => {
                      const sid = s.id ?? s._id;
                      const dateLabel = s.date || (s.checkInAt ? new Date(s.checkInAt).toLocaleDateString() : "—");
                      return (
                        <tr key={sid}>
                          <td className="cell-name">{dateLabel}</td>
                          <td className="mono">{s.checkInAt ? new Date(s.checkInAt).toLocaleTimeString() : "—"}</td>
                          <td className="mono">{s.checkOutAt ? new Date(s.checkOutAt).toLocaleTimeString() : "—"}</td>
                          <td>
                            <PresenceBar checkInAt={s.checkInAt} checkOutAt={s.checkOutAt} breaks={s.breaks} />
                          </td>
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
        </>
      )}
    </div>
  );
}
