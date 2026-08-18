import React from "react";

// A stylized, static version of the presence bar used across the app —
// this is the "signature element": the product's whole job is turning a
// day into a bar of working/break segments, so the login hero shows one.
const DEMO_TRACK = ["on", "on", "on", "break", "on", "on", "", "", "", "", "", ""];

export default function BrandPanel({ headline, sub }) {
  return (
    <div className="auth-shell__brand">
      <div className="auth-shell__brand-mark">
        <span className="auth-shell__dot" />
        AttendX
      </div>

      <div>
        <div className="auth-shell__headline">
          <h1>{headline}</h1>
          <p>{sub}</p>
        </div>
        <div className="auth-shell__timebar" aria-hidden="true">
          {DEMO_TRACK.map((state, i) => (
            <span key={i} className={state} />
          ))}
        </div>
      </div>

      <div className="auth-shell__foot">ATTENDX ADMIN · 09:00–18:00</div>
    </div>
  );
}
