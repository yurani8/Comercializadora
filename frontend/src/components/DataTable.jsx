import React, { useMemo, useState } from "react";

const PAGE_SIZE = 10;

function formatValue(v) {
  if (v === null || v === undefined) return "—";
  if (typeof v === "number") {
    return Number.isInteger(v) ? v.toLocaleString("es-CO") : v.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  }
  return String(v);
}

export default function DataTable({ columns, rows, searchable = true, pageSize = PAGE_SIZE }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!query) return rows;
    const q = query.toLowerCase();
    return rows.filter((row) =>
      columns.some((c) => String(row[c.key] ?? "").toLowerCase().includes(q))
    );
  }, [rows, query, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div className="data-table">
      {searchable && (
        <div className="table-toolbar">
          <input
            className="table-search"
            placeholder="Buscar…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
          <span className="table-count mono">{filtered.length} filas</span>
        </div>
      )}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: "center", color: "var(--ink-soft)" }}>
                  Sin resultados
                </td>
              </tr>
            )}
            {pageRows.map((row, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c.key} className={c.mono ? "mono" : ""}>
                    {c.render ? c.render(row[c.key], row) : formatValue(row[c.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="table-pagination">
          <button className="btn-ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            ← Anterior
          </button>
          <span className="mono">
            {page + 1} / {totalPages}
          </span>
          <button
            className="btn-ghost"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente →
          </button>
        </div>
      )}

      <style>{`
        .table-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .table-search {
          padding: 8px 12px;
          border: 1px solid var(--line);
          border-radius: 8px;
          font-size: 13px;
          width: 220px;
          font-family: var(--font-body);
        }
        .table-search:focus {
          outline: none;
          border-color: var(--primary);
        }
        .table-count {
          font-size: 12px;
          color: var(--ink-soft);
        }
        .table-scroll {
          overflow-x: auto;
          max-height: 480px;
          overflow-y: auto;
          border: 1px solid var(--line);
          border-radius: 8px;
        }
        .table-pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 14px;
          margin-top: 12px;
          font-size: 13px;
        }
      `}</style>
    </div>
  );
}
