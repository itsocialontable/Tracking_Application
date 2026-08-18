import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchAttendanceSession } from "../api/admin.js";
import { apiErrorMessage } from "../api/client.js";
import PresenceBar from "../components/PresenceBar.jsx";
import { getSocket } from "../socket.js";

// Normalizes a break entry's start/end regardless of which field name the
// backend used for it.
function breakStart(b) {
  return b.start ?? b.breakStart ?? b.startedAt ?? b.startTime ?? null;
}
function breakEnd(b) {
  return b.end ?? b.breakEnd ?? b.endedAt ?? b.endTime ?? null;
}

export default function AttendanceSession() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openShot, setOpenShot] = useState(null); // screenshot currently shown full-size, or null
  const [liveConnected, setLiveConnected] = useState(false);

  // Ticks once a minute so the "live" minute counters below keep advancing
  // while a session is still open (no checkOutAt yet).
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  function mergeScreenshots(prevShots, incomingShots) {
    const byId = new Map(prevShots.map((s) => [s.id, s]));
    incomingShots.forEach((s) => {
      const sid = s.id ?? s._id ?? `${s.takenAt}`;
      if (!byId.has(sid)) byId.set(sid, { ...s, id: sid });
    });
    return [...byId.values()].sort(
      (a, b) => new Date(b.takenAt || 0) - new Date(a.takenAt || 0)
    );
  }

  useEffect(() => {
    let cancelled = false;
    fetchAttendanceSession(id)
      .then((data) => !cancelled && setSession(data))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load this session.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Live screenshots: desktop app captures one -> backend emits
  // "screenshot:new" -> we push it straight into this session's grid.
  // We also (a) show whether the live socket is actually connected, and
  // (b) poll the REST endpoint as a safety net every 30s — so if a
  // "screenshot:new" event ever gets dropped (tunnel hiccup, backend
  // restart, tab was backgrounded, etc.) the grid still catches up on its
  // own instead of silently going stale.
  useEffect(() => {
    const socket = getSocket();

    function handleNewScreenshot(payload) {
      // payload = { userId, attendanceId, url, takenAt, takenAtIST }
      if (!payload || String(payload.attendanceId) !== String(id)) return; // not this session

      setSession((prev) => {
        if (!prev) return prev;
        const existing = prev.screenshots || [];
        const shot = {
          id: `${payload.userId}-${payload.takenAt}`,
          url: payload.url,
          takenAt: payload.takenAt,
          takenAtIST: payload.takenAtIST,
        };
        if (existing.some((s) => s.id === shot.id)) return prev;
        return { ...prev, screenshots: [shot, ...existing] };
      });
    }

    function handleConnect() {
      setLiveConnected(true);
    }
    function handleDisconnect() {
      setLiveConnected(false);
    }

    setLiveConnected(socket.connected);
    socket.on("screenshot:new", handleNewScreenshot);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    const pollTimer = setInterval(() => {
      fetchAttendanceSession(id)
        .then((fresh) => {
          setSession((prev) => {
            if (!prev) return fresh;
            return { ...fresh, screenshots: mergeScreenshots(prev.screenshots || [], fresh.screenshots || []) };
          });
        })
        .catch(() => {
          // silent — this is just a background safety net, the manual
          // load above already surfaces real errors to the user
        });
    }, 30000);

    return () => {
      socket.off("screenshot:new", handleNewScreenshot);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      clearInterval(pollTimer);
    };
  }, [id]);

  // Backend fields (workingMinutes / totalBreakMinutes) often only get
  // filled in once the employee checks out. While a session is still open
  // we compute both live from checkInAt + breaks instead of showing 0/—,
  // so admins see real numbers for someone who is currently working.
  const liveMinutes = useMemo(() => {
    if (!session?.checkInAt) return null;
    const start = new Date(session.checkInAt).getTime();
    const end = session.checkOutAt ? new Date(session.checkOutAt).getTime() : nowTick;
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;

    const breaks = session.breaks || [];
    let breakMs = 0;
    breaks.forEach((b) => {
      const s = new Date(breakStart(b) ?? "").getTime();
      if (Number.isNaN(s)) return;
      const eRaw = breakEnd(b);
      const e = eRaw ? new Date(eRaw).getTime() : end;
      if (e > s) breakMs += Math.min(e, end) - s;
    });

    const totalMs = end - start;
    const breakMinutes = Math.round(breakMs / 60000);
    const workingMinutes = Math.max(0, Math.round((totalMs - breakMs) / 60000));
    return { workingMinutes, breakMinutes };
  }, [session, nowTick]);

  const workingMinutesDisplay = session?.workingMinutes ?? liveMinutes?.workingMinutes ?? null;
  const breakMinutesDisplay = session?.totalBreakMinutes ?? liveMinutes?.breakMinutes ?? null;

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>
        ← Back
      </button>

      {loading && <div className="loading-row">Loading session…</div>}
      {error && <div className="error-banner">{error}</div>}

      {session && (
        <>
          <div className="page-head">
            <div>
              <span className="page-head__eyebrow">Session detail</span>
              <h1>{session.user?.name || session.userName || "Attendance session"}</h1>
              <p className="page-head__sub">
                {session.date || (session.checkInAt ? new Date(session.checkInAt).toLocaleDateString() : "")}
              </p>
            </div>
          </div>

          <div className="detail-grid">
            <div className="panel">
              <div className="panel__head">
                <h3>Summary</h3>
              </div>
              <div style={{ padding: "6px 20px 20px" }}>
                <div style={{ marginBottom: 16 }}>
                  <PresenceBar checkInAt={session.checkInAt} checkOutAt={session.checkOutAt} breaks={session.breaks} />
                </div>
                <div className="kv">
                  <span>Check-in</span>
                  <span>{session.checkInAt ? new Date(session.checkInAt).toLocaleString() : "—"}</span>
                </div>
                <div className="kv">
                  <span>Check-out</span>
                  <span>{session.checkOutAt ? new Date(session.checkOutAt).toLocaleString() : "—"}</span>
                </div>
                <div className="kv">
                  <span>Working minutes</span>
                  <span>{workingMinutesDisplay ?? "—"}{!session.checkOutAt && workingMinutesDisplay != null ? " (live)" : ""}</span>
                </div>
                <div className="kv">
                  <span>Break minutes</span>
                  <span>{breakMinutesDisplay ?? "—"}{!session.checkOutAt && breakMinutesDisplay != null ? " (live)" : ""}</span>
                </div>
                <div className="kv">
                  <span>Breaks taken</span>
                  <span>{(session.breaks || []).length}</span>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel__head">
                <h3>Breaks</h3>
              </div>
              {(session.breaks || []).length === 0 ? (
                <div className="empty-state">
                  <p>No breaks recorded for this session.</p>
                </div>
              ) : (
                <div style={{ padding: "6px 20px 20px" }}>
                  {(session.breaks || []).map((b, i) => (
                    <div className="kv" key={i}>
                      <span>Break {i + 1}</span>
                      <span>
                        {breakStart(b) ? new Date(breakStart(b)).toLocaleTimeString() : "—"} →{" "}
                        {breakEnd(b) ? new Date(breakEnd(b)).toLocaleTimeString() : "ongoing"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="panel" style={{ marginTop: 16 }}>
            <div className="panel__head">
              <h3>Screenshots</h3>
              <span className={`badge ${liveConnected ? "badge-brand" : "badge-slate"}`} title={liveConnected ? "Live feed connected" : "Live feed disconnected — new screenshots may be delayed up to 30s"}>
                <span className="dot" />
                {liveConnected ? "Live" : "Reconnecting…"}
              </span>
            </div>
            {(session.screenshots || []).length === 0 ? (
              <div className="empty-state">
                <h4>No screenshots for this session</h4>
                <p>Screenshots captured during the day will appear here.</p>
              </div>
            ) : (
              <div style={{ padding: "16px 20px" }}>
                <div className="screenshot-grid">
                  {(session.screenshots || []).map((s, i) => (
                    <button
                      type="button"
                      className="screenshot-thumb screenshot-thumb--btn"
                      key={s.id ?? i}
                      onClick={() => setOpenShot(s)}
                      title="Click to open full size"
                    >
                      <img src={s.url ?? s.thumbnailUrl} alt={`Screenshot ${i + 1}`} loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {session.recordingUrl && (
            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel__head">
                <h3>Screen recording</h3>
              </div>
              <div style={{ padding: "16px 20px" }}>
                <video src={session.recordingUrl} controls style={{ width: "100%", borderRadius: 8 }} />
              </div>
            </div>
          )}

          {openShot && (
            <div className="lightbox-overlay" onMouseDown={(e) => e.target === e.currentTarget && setOpenShot(null)}>
              <div className="lightbox-card">
                <div className="lightbox-card__head">
                  <span>{openShot.takenAtIST || (openShot.takenAt ? new Date(openShot.takenAt).toLocaleString() : "Screenshot")}</span>
                  <div style={{ display: "flex", gap: 8 }}>
                    <a
                      className="btn btn-ghost btn-sm"
                      href={openShot.url ?? openShot.thumbnailUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in new tab
                    </a>
                    <button className="modal-card__close" onClick={() => setOpenShot(null)} aria-label="Close">
                      ✕
                    </button>
                  </div>
                </div>
                <img
                  src={openShot.url ?? openShot.thumbnailUrl}
                  alt="Screenshot full size"
                  className="lightbox-card__img"
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
