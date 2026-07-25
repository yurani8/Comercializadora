import React from "react";

export default function Panel({ title, subtitle, actions, children }) {
  return (
    <section className="panel">
      {(title || actions) && (
        <div className="panel-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p className="panel-sub">{subtitle}</p>}
          </div>
          {actions && <div className="panel-actions">{actions}</div>}
        </div>
      )}
      <div className="panel-body">{children}</div>

      <style>{`
        .panel {
          background: var(--bg-panel);
          border: 1px solid var(--line);
          border-radius: var(--radius);
          padding: 20px 22px;
          margin-bottom: 20px;
        }
        .panel-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
          gap: 12px;
          flex-wrap: wrap;
        }
        .panel-sub {
          color: var(--ink-soft);
          font-size: 13px;
          margin-top: 4px;
        }
      `}</style>
    </section>
  );
}
