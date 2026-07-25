import React from "react";

const TONE_MAP = {
  Crítico: "danger",
  Bajo: "warn",
  Normal: "teal",
  Alto: "primary",
  A: "teal",
  B: "warn",
  C: "danger",
  "Alta Rotación": "teal",
  "Media Rotación": "warn",
  "Baja Rotación": "danger",
};

export default function Badge({ children, tone }) {
  const resolvedTone = tone || TONE_MAP[children] || "primary";
  return (
    <span className={`badge badge-${resolvedTone}`}>
      {children}
      <style>{`
        .badge {
          display: inline-block;
          padding: 3px 9px;
          border-radius: 20px;
          font-size: 11.5px;
          font-weight: 600;
          font-family: var(--font-mono);
        }
        .badge-primary { background: var(--primary-soft); color: var(--primary); }
        .badge-teal { background: #E1F1EE; color: var(--teal); }
        .badge-warn { background: var(--warn-soft); color: #8A6318; }
        .badge-danger { background: var(--danger-soft); color: var(--danger); }
        .badge-accent { background: var(--accent-soft); color: #8A5A0F; }
      `}</style>
    </span>
  );
}
