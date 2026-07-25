import React from "react";

export default function KpiCard({ label, value, accent = "primary", suffix = "" }) {
  return (
    <div className={`kpi-card kpi-${accent}`}>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value mono">
        {value}
        {suffix && <span className="kpi-suffix">{suffix}</span>}
      </p>

      <style>{`
        .kpi-card {
          background: var(--bg-panel);
          border: 1px solid var(--line);
          border-radius: var(--radius);
          padding: 16px 18px;
          border-left: 3px solid var(--primary);
        }
        .kpi-card.kpi-accent { border-left-color: var(--accent); }
        .kpi-card.kpi-teal { border-left-color: var(--teal); }
        .kpi-card.kpi-danger { border-left-color: var(--danger); }
        .kpi-label {
          font-size: 12px;
          color: var(--ink-soft);
          text-transform: uppercase;
          letter-spacing: 0.03em;
          margin-bottom: 8px;
        }
        .kpi-value {
          font-size: 24px;
          font-weight: 600;
          color: var(--ink);
        }
        .kpi-suffix {
          font-size: 13px;
          color: var(--ink-soft);
          margin-left: 4px;
        }
      `}</style>
    </div>
  );
}
