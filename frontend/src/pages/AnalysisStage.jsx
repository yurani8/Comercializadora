import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import Panel from "../components/Panel.jsx";
import KpiCard from "../components/KpiCard.jsx";
import DataTable from "../components/DataTable.jsx";
import Badge from "../components/Badge.jsx";

const money = (v) =>
  v?.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

const TABS = [
  { id: "todos", label: "Todos los productos" },
  { id: "alta", label: "Alta rotación" },
  { id: "baja", label: "Baja rotación" },
  { id: "critico", label: "Stock crítico" },
  { id: "abc_a", label: "Clase ABC · A" },
];

const productColumns = [
  { key: "ID_PRODUCTO", label: "ID" },
  { key: "PRODUCTO", label: "Producto" },
  { key: "CANTIDAD_VENDIDA", label: "Cant. vendida", mono: true },
  { key: "TOTAL_VENTAS", label: "Ventas", mono: true, render: (v) => money(v) },
  { key: "ROTACION", label: "Rotación", mono: true, render: (v) => v?.toFixed(2) },
  {
    key: "CLASIFICACION_ROTACION",
    label: "Clasificación",
    render: (v) => <Badge>{v}</Badge>,
  },
  { key: "ESTADO_STOCK", label: "Stock", render: (v) => <Badge>{v}</Badge> },
  { key: "ABC", label: "ABC", render: (v) => <Badge>{v}</Badge> },
  { key: "DIAS_COBERTURA", label: "Días cobertura", mono: true, render: (v) => v?.toFixed(1) },
];

export default function AnalysisStage({ data }) {
  const [tab, setTab] = useState("todos");
  const k = data.kpis;

  const rowsByTab = {
    todos: data.productos,
    alta: data.productos_alta_rotacion,
    baja: data.productos_baja_rotacion,
    critico: data.productos_stock_critico,
    abc_a: data.productos_abc_a,
  };

  return (
    <div>
      <Panel title="KPIs generales" subtitle="Calculados sobre el total de ventas históricas cargadas">
        <div className="kpi-grid">
          <KpiCard label="Ventas totales" value={money(k.total_ventas)} />
          <KpiCard label="Unidades vendidas" value={k.cantidad_vendida.toLocaleString("es-CO")} accent="teal" />
          <KpiCard label="Clientes únicos" value={k.clientes} accent="accent" />
          <KpiCard label="Productos" value={k.productos} />
          <KpiCard label="Comprobantes de venta" value={k.ventas} accent="teal" />
        </div>
      </Panel>

      <Panel title="Tendencia de ventas por mes">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data.ventas_mes} margin={{ left: 8, right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis dataKey="MES" tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v) => money(v)} />
            <Bar dataKey="TOTAL_VENTA" fill="var(--primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <Panel
        title="Productos estratégicos"
        subtitle="Rotación, clasificación ABC y estado de stock por producto"
        actions={
          <div className="tab-row">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`tab-btn ${tab === t.id ? "active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                <span className="mono tab-count">{rowsByTab[t.id]?.length ?? 0}</span>
              </button>
            ))}
          </div>
        }
      >
        <DataTable columns={productColumns} rows={rowsByTab[tab] || []} />
      </Panel>

      <style>{`
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
          gap: 14px;
        }
        .tab-row {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .tab-btn {
          background: var(--bg);
          border: 1px solid var(--line);
          border-radius: 20px;
          padding: 6px 12px;
          font-size: 12.5px;
          font-weight: 500;
          color: var(--ink-soft);
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .tab-btn.active {
          background: var(--primary);
          border-color: var(--primary);
          color: #fff;
        }
        .tab-count {
          font-size: 11px;
          opacity: 0.75;
        }
      `}</style>
    </div>
  );
}
