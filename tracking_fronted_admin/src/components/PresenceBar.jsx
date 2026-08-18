import React, { useMemo } from "react";

function toMinutes(iso) {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t / 60000;
}

/**
 * Renders a horizontal segmented bar for one attendance session:
 * teal = working, amber = on break, proportional to actual duration.
 * Falls back to a flat slate bar when the day hasn't started yet.
 */
export default function PresenceBar({ checkInAt, checkOutAt, breaks = [], compact = false }) {
  const segments = useMemo(() => {
    if (!checkInAt) return null;

    const start = toMinutes(checkInAt);
    let end = toMinutes(checkOutAt) ?? toMinutes(new Date().toISOString());
    if (start === null || end === null) return null;
    // Small clock drift between the backend (which stamps checkInAt) and
    // this browser can otherwise make "now" look earlier than check-in,
    // which used to fall back to the flat "not started" bar even though
    // the employee is clearly checked in. Clamp instead of blanking out.
    if (end <= start) end = start + 1;

    const total = end - start;
    const breakRanges = (breaks || [])
      .map((b) => ({ s: toMinutes(b.start ?? b.breakStart), e: toMinutes(b.end ?? b.breakEnd) ?? end }))
      .filter((b) => b.s !== null)
      .sort((a, b) => a.s - b.s);

    const pieces = [];
    let cursor = start;
    for (const b of breakRanges) {
      const bs = Math.max(b.s, cursor);
      const be = Math.min(b.e, end);
      if (bs > cursor) pieces.push({ type: "working", pct: ((bs - cursor) / total) * 100 });
      if (be > bs) pieces.push({ type: "break", pct: ((be - bs) / total) * 100 });
      cursor = Math.max(cursor, be);
    }
    if (cursor < end) pieces.push({ type: "working", pct: ((end - cursor) / total) * 100 });

    return { pieces, totalMinutes: Math.round(total) };
  }, [checkInAt, checkOutAt, breaks]);

  if (!segments) {
    return (
      <div className="presence-bar">
        <div className="presence-bar__track">
          <div className="presence-bar__seg" style={{ width: "100%", background: "var(--signal-slate-tint)" }} />
        </div>
        {!compact && <span className="presence-bar__label">not started</span>}
      </div>
    );
  }

  const hours = Math.floor(segments.totalMinutes / 60);
  const mins = segments.totalMinutes % 60;

  return (
    <div className="presence-bar">
      <div className="presence-bar__track">
        {segments.pieces.map((p, i) => (
          <div key={i} className={`presence-bar__seg ${p.type}`} style={{ width: `${p.pct}%` }} />
        ))}
      </div>
      {!compact && (
        <span className="presence-bar__label">
          {hours}h {mins}m
        </span>
      )}
    </div>
  );
}
