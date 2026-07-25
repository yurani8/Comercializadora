import React from "react";
import Panel from "../components/Panel.jsx";
import KpiCard from "../components/KpiCard.jsx";
import Badge from "../components/Badge.jsx";
import { urlDescarga } from "../api/client.js";

const money = (v) =>
  v?.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

export default function ResultsStage({ data }) {
  const { kpis, productos, productos_alta_rotacion, productos_baja_rotacion, productos_stock_critico, random_forest, run_id } = data;

  const topAlta = productos_alta_rotacion.slice(0, 5);
  const topBaja = productos_baja_rotacion.slice(0, 5);
  const topCriticos = productos_stock_critico.slice(0, 5);

  return (
    <div>
      <Panel title="Dashboard ejecutivo" subtitle="Resumen general del análisis y el modelo de IA">
        <div className="kpi-grid">
          <KpiCard label="Ventas totales" value={money(kpis.total_ventas)} />
          <KpiCard label="Productos analizados" value={kpis.productos} accent="teal" />
          <KpiCard
            label="Productos alta rotación"
            value={productos_alta_rotacion.length}
            accent="teal"
          />
          <KpiCard
            label="Productos baja rotación"
            value={productos_baja_rotacion.length}
            accent="danger"
          />
          <KpiCard
            label="Stock crítico"
            value={productos_stock_critico.length}
            accent="danger"
          />
          <KpiCard label="Accuracy modelo IA" value={(random_forest.accuracy * 100).toFixed(1)} suffix="%" accent="accent" />
        </div>
      </Panel>

      <div className="result-cols">
        <Panel title="Top 5 · Alta rotación">
          <MiniList rows={topAlta} valueKey="ROTACION" fmt={(v) => v.toFixed(2)} tone="teal" />
        </Panel>
        <Panel title="Top 5 · Baja rotación">
          <MiniList rows={topBaja} valueKey="ROTACION" fmt={(v) => v.toFixed(2)} tone="danger" />
        </Panel>
        <Panel title="Stock crítico">
          <MiniList rows={topCriticos} valueKey="DIAS_COBERTURA" fmt={(v) => `${v.toFixed(1)} días`} tone="danger" />
        </Panel>
      </div>

      <Panel title="Reportes descargables" subtitle="Archivos generados por el pipeline, listos para compartir">
        <div className="downloads">
          <a className="download-card" href={urlDescarga(run_id, "Analisis_Productos.xlsx")}>
            <span className="dl-icon">⇩</span>
            <div>
              <p className="dl-title">Analisis_Productos.xlsx</p>
              <p className="dl-sub">Productos + rotación + clúster + predicciones IA</p>
            </div>
          </a>
          <a className="download-card" href={urlDescarga(run_id, "Datos_Completos_Ventas.xlsx")}>
            <span className="dl-icon">⇩</span>
            <div>
              <p className="dl-title">Datos_Completos_Ventas.xlsx</p>
              <p className="dl-sub">Ventas con IDs generados, base para Apriori</p>
            </div>
          </a>
        </div>
      </Panel>

      <style>{`
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 14px;
        }
        .result-cols {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        @media (max-width: 900px) {
          .result-cols { grid-template-columns: 1fr; }
        }
        .downloads {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 14px;
        }
        .download-card {
          display: flex;
          align-items: center;
          gap: 12px;
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 14px 16px;
          text-decoration: none;
          color: var(--ink);
          transition: border-color 0.15s, background 0.15s;
        }
        .download-card:hover {
          border-color: var(--primary);
          background: var(--primary-soft);
        }
        .dl-icon {
          font-size: 18px;
          color: var(--primary);
        }
        .dl-title {
          font-weight: 600;
          font-size: 13.5px;
          font-family: var(--font-mono);
        }
        .dl-sub {
          font-size: 12px;
          color: var(--ink-soft);
          margin-top: 2px;
        }
      `}</style>
    </div>
  );
}

function MiniList({ rows, valueKey, fmt, tone }) {
  if (!rows.length) return <p className="mini-empty">Sin datos</p>;
  return (
    <ul className="mini-list">
      {rows.map((r) => (
        <li key={r.ID_PRODUCTO}>
          <span className="mini-name">{r.PRODUCTO}</span>
          <Badge tone={tone}>{fmt(r[valueKey])}</Badge>
        </li>
      ))}
      <style>{`
        .mini-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .mini-list li { display: flex; justify-content: space-between; align-items: center; font-size: 13px; gap: 10px; }
        .mini-name { color: var(--ink); }
        .mini-empty { color: var(--ink-soft); font-size: 13px; }
      `}</style>
    </ul>
  );
}
