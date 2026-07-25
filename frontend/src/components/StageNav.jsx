import React from "react";

export default function StageNav({ stages, current, onSelect, unlocked }) {
  const currentIndex = stages.findIndex((s) => s.id === current);

  return (
    <nav className="stage-nav">
      {stages.map((s, i) => {
        const isActive = s.id === current;
        const isDone = i < currentIndex || (unlocked && i <= currentIndex);
        const disabled = i > 0 && !unlocked;
        return (
          <React.Fragment key={s.id}>
            <button
              className={`stage-btn ${isActive ? "active" : ""} ${disabled ? "disabled" : ""}`}
              onClick={() => !disabled && onSelect(s.id)}
              disabled={disabled}
            >
              <span className="stage-index mono">{String(i + 1).padStart(2, "0")}</span>
              <span>{s.label}</span>
            </button>
            {i < stages.length - 1 && <span className="stage-connector" />}
          </React.Fragment>
        );
      })}

      <style>{`
        .stage-nav {
          display: flex;
          align-items: center;
          background: var(--bg-panel);
          border: 1px solid var(--line);
          border-radius: var(--radius);
          padding: 6px;
          overflow-x: auto;
        }
        .stage-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: transparent;
          border: none;
          padding: 10px 16px;
          border-radius: 8px;
          font-size: 13.5px;
          font-weight: 600;
          color: var(--ink-soft);
          white-space: nowrap;
          transition: background 0.15s, color 0.15s;
        }
        .stage-btn .stage-index {
          font-size: 11px;
          font-weight: 500;
          color: var(--ink-soft);
          opacity: 0.7;
        }
        .stage-btn.active {
          background: var(--primary-soft);
          color: var(--primary);
        }
        .stage-btn.active .stage-index {
          color: var(--primary);
          opacity: 1;
        }
        .stage-btn.disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .stage-btn:not(.disabled):hover {
          color: var(--primary);
        }
        .stage-connector {
          flex: 1;
          min-width: 18px;
          height: 0;
          border-top: 1.5px dashed var(--line);
          margin: 0 4px;
        }
      `}</style>
    </nav>
  );
}
