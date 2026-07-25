import React, { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  ScatterChart,
  Scatter,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import Panel from "../components/Panel.jsx";
import KpiCard from "../components/KpiCard.jsx";
import DataTable from "../components/DataTable.jsx";
import Badge from "../components/Badge.jsx";
import { recalcularApriori } from "../api/client.js";

const CLUSTER_COLORS = ["#1F4B43", "#E0952B", "#2F8C82", "#C1483C", "#5B655F"];

function ClusterScatter({ pca }) {
  const clusters = [...new Set(pca.map((p) => p.Cluster))].sort((a, b) => a - b);
  return (
    <ResponsiveContainer width="100%" height={320}>
      <ScatterChart margin={{ left: 8, right: 20, top: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
        <XAxis type="number" dataKey="PC1" name="Componente 1" tick={{ fontSize: 11 }} />
        <YAxis type="number" dataKey="PC2" name="Componente 2" tick={{ fontSize: 11 }} />
        <Tooltip
          cursor={{ strokeDasharray: "3 3" }}
          formatter={(v, n) => [Number(v).toFixed(2), n]}
          labelFormatter={() => ""}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload;
            return (
              <div className="chart-tooltip">
                <b>{p.PRODUCTO}</b>
                <br />
                Clúster {p.Cluster}
              </div>
            );
          }}
        />
        <Legend />
        {clusters.map((c, i) => (
          <Scatter
            key={c}
            name={`Clúster ${c}`}
            data={pca.filter((p) => p.Cluster === c)}
            fill={CLUSTER_COLORS[i % CLUSTER_COLORS.length]}
          />
        ))}
      </ScatterChart>
      <style>{`.chart-tooltip { background: #fff; border: 1px solid var(--line); padding: 6px 10px; border-radius: 6px; font-size: 12px; }`}</style>
    </ResponsiveContainer>
  );
}

function ConfusionMatrix({ matriz, clases }) {
  const max = Math.max(...matriz.flat());
  return (
    <div className="cm-wrap">
      <table className="cm-table">
        <thead>
          <tr>
            <th></th>
            {clases.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matriz.map((fila, i) => (
            <tr key={i}>
              <th>{clases[i]}</th>
              {fila.map((val, j) => {
                const intensity = max ? val / max : 0;
                return (
                  <td
                    key={j}
                    className="mono cm-cell"
                    style={{
                      background: `rgba(31, 75, 67, ${0.08 + intensity * 0.55})`,
                      color: intensity > 0.55 ? "#fff" : "var(--ink)",
                    }}
                  >
                    {val}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="cm-caption">Filas = valor real · Columnas = predicción del modelo</p>
      <style>{`
        .cm-table th, .cm-table td { text-align: center; font-size: 12px; }
        .cm-cell { font-weight: 600; min-width: 70px; }
        .cm-caption { font-size: 12px; color: var(--ink-soft); margin-top: 8px; }
      `}</style>
    </div>
  );
}

const productAIColumns = [
  { key: "ID_PRODUCTO", label: "ID" },
  { key: "PRODUCTO", label: "Producto" },
  { key: "Cluster", label: "Clúster", render: (v) => <Badge tone="primary">{v}</Badge> },
  { key: "Tipo_Cluster", label: "Perfil" },
  { key: "Rotacion_Predicha", label: "Rotación predicha", render: (v) => <Badge>{v}</Badge> },
  { key: "Alerta_Rotacion", label: "Alerta" },
  { key: "Recomendacion", label: "Recomendación" },
];

const reglasColumns = [
  { key: "PRODUCTO", label: "Si compra" },
  { key: "Producto_Recomendado", label: "Ofrecer" },
  { key: "support", label: "Soporte", mono: true, render: (v) => v?.toFixed(3) },
  { key: "confidence", label: "Confianza", mono: true, render: (v) => v?.toFixed(3) },
  { key: "lift", label: "Lift", mono: true, render: (v) => v?.toFixed(2) },
];

export default function AIStage({ data }) {
  const { clustering, random_forest: rf, apriori, run_id } = data;

  const [apr, setApr] = useState(apriori);
  const [minSupport, setMinSupport] = useState(0.1);
  const [minConfidence, setMinConfidence] = useState(0.2);
  const [loadingApriori, setLoadingApriori] = useState(false);

  const codoData = clustering.codo.k.map((k, i) => ({ k, inercia: clustering.codo.inercia[i] }));
  const siluetaData = clustering.silueta.k.map((k, i) => ({ k, score: clustering.silueta.score[i] }));

  const alertasData = Object.entries(rf.distribucion_alertas).map(([alerta, cantidad]) => ({
    alerta,
    cantidad,
  }));

  const importanciaTop = rf.importancia_variables.slice(0, 10);

  async function handleRecalcularApriori() {
    setLoadingApriori(true);
    try {
      const nuevo = await recalcularApriori(run_id, minSupport, minConfidence);
      setApr(nuevo);
    } catch (e) {
      setApr({ reglas: [], mensaje: "No se pudo recalcular. Revisa el backend." });
    } finally {
      setLoadingApriori(false);
    }
  }

  return (
    <div>
      <Panel
        title="Segmentación de productos (K-Means)"
        subtitle={`${clustering.n_clusters} clústeres definidos sobre ventas, inventario, rotación y precio`}
      >
        <div className="ai-grid">
          <div>
            <p className="chart-title">Método del codo</p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={codoData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="k" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="inercia" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div>
            <p className="chart-title">Coeficiente de silueta</p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={siluetaData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="k" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <p className="chart-title" style={{ marginTop: 18 }}>
          Visualización de clústeres (PCA)
        </p>
        <ClusterScatter pca={clustering.pca} />

        <p className="chart-title" style={{ marginTop: 18 }}>
          Perfil promedio por clúster
        </p>
        <DataTable
          columns={[
            { key: "Cluster", label: "Clúster", render: (v) => <Badge tone="primary">{v}</Badge> },
            { key: "Productos", label: "Productos", mono: true },
            { key: "Cantidad_Vendida", label: "Cant. vendida", mono: true },
            { key: "Total_Ventas", label: "Ventas", mono: true },
            { key: "Inventario_Promedio", label: "Inventario prom.", mono: true },
            { key: "Rotacion", label: "Rotación", mono: true },
            { key: "Utilidad", label: "Utilidad", mono: true },
            { key: "Precio_Venta", label: "Precio", mono: true },
          ]}
          rows={clustering.resumen_cluster}
          searchable={false}
        />
      </Panel>

      <Panel
        title="Predicción de rotación (Random Forest)"
        subtitle="Clasifica cada producto en Baja / Media / Alta rotación y genera alertas de negocio"
      >
        <div className="kpi-grid">
          <KpiCard label="Accuracy del modelo" value={(rf.accuracy * 100).toFixed(1)} suffix="%" accent="teal" />
          <KpiCard label="Clases predichas" value={rf.confusion_matrix.clases.length} />
        </div>

        <div className="ai-grid" style={{ marginTop: 18 }}>
          <div>
            <p className="chart-title">Matriz de confusión</p>
            <ConfusionMatrix matriz={rf.confusion_matrix.matriz} clases={rf.confusion_matrix.clases} />
          </div>
          <div>
            <p className="chart-title">Distribución de alertas</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={alertasData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="alerta" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="cantidad" radius={[4, 4, 0, 0]}>
                  {alertasData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={
                        entry.alerta.includes("Crítica")
                          ? "var(--danger)"
                          : entry.alerta.includes("Atención")
                          ? "var(--warn)"
                          : "var(--teal)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <p className="chart-title" style={{ marginTop: 18 }}>
          Importancia de variables
        </p>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={importanciaTop} layout="vertical" margin={{ left: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
            <XAxis type="number" tick={{ fontSize: 11 }} />
            <YAxis type="category" dataKey="Variable" tick={{ fontSize: 11 }} width={160} />
            <Tooltip />
            <Bar dataKey="Importancia" fill="var(--primary)" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>

        <p className="chart-title" style={{ marginTop: 18 }}>
          Alertas y recomendaciones por producto
        </p>
        <DataTable columns={productAIColumns} rows={data.productos} />
      </Panel>

      <Panel
        title="Venta cruzada (Apriori)"
        subtitle="Reglas de asociación entre productos comprados juntos"
        actions={
          <div className="apriori-controls">
            <label>
              Soporte mín.
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="1"
                value={minSupport}
                onChange={(e) => setMinSupport(parseFloat(e.target.value))}
              />
            </label>
            <label>
              Confianza mín.
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="1"
                value={minConfidence}
                onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
              />
            </label>
            <button className="btn-primary" onClick={handleRecalcularApriori} disabled={loadingApriori}>
              {loadingApriori ? "Calculando…" : "Recalcular"}
            </button>
          </div>
        }
      >
        {apr.mensaje && <p className="apriori-msg">{apr.mensaje}</p>}
        {apr.reglas.length > 0 && <DataTable columns={reglasColumns} rows={apr.reglas} />}
      </Panel>

      <style>{`
        .ai-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        @media (max-width: 760px) {
          .ai-grid { grid-template-columns: 1fr; }
        }
        .chart-title {
          font-size: 12.5px;
          font-weight: 600;
          color: var(--ink-soft);
          text-transform: uppercase;
          letter-spacing: 0.03em;
          margin-bottom: 8px;
        }
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
          gap: 14px;
        }
        .apriori-controls {
          display: flex;
          gap: 14px;
          align-items: flex-end;
          flex-wrap: wrap;
        }
        .apriori-controls label {
          display: flex;
          flex-direction: column;
          font-size: 11.5px;
          color: var(--ink-soft);
          gap: 4px;
        }
        .apriori-controls input {
          padding: 6px 8px;
          border: 1px solid var(--line);
          border-radius: 6px;
          width: 80px;
          font-family: var(--font-mono);
          font-size: 12.5px;
        }
        .apriori-msg {
          color: var(--ink-soft);
          font-size: 13.5px;
          padding: 14px;
          background: var(--bg);
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}
