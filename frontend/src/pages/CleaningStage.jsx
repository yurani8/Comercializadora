import React from "react";
import Panel from "../components/Panel.jsx";
import KpiCard from "../components/KpiCard.jsx";

export default function CleaningStage({ data }) {
  const l = data.limpieza;

  return (
    <div>
      <Panel
        title="Limpieza de datos"
        subtitle="Resultado de normalizar fechas, generar IDs únicos y validar tipos de datos"
      >
        <div className="kpi-grid">
          <KpiCard label="Registros originales" value={l.registros_originales.toLocaleString("es-CO")} />
          <KpiCard label="Columnas detectadas" value={l.columnas} accent="teal" />
          <KpiCard
            label="Fechas no reconocidas"
            value={l.fechas_no_parseadas}
            accent={l.fechas_no_parseadas > 0 ? "danger" : "teal"}
          />
          <KpiCard
            label="Filas duplicadas"
            value={l.filas_duplicadas_detectadas}
            accent={l.filas_duplicadas_detectadas > 0 ? "accent" : "teal"}
          />
        </div>
      </Panel>

      <Panel title="Proceso aplicado" subtitle="Idéntico al notebook Distribuidora_Analisisproductos.ipynb">
        <ul className="checklist">
          <li>Se limpian espacios en los nombres de columnas.</li>
          <li>Se parsean fechas en español (con día de la semana, "de", distintos separadores) a formato estándar.</li>
          <li>Se generan <span className="mono">ID_CLIENTE</span>, <span className="mono">ID_PRODUCTO</span> e <span className="mono">ID_VENTA</span> únicos.</li>
          <li>Se eliminan filas sin fecha, cantidad o total de venta válidos, y cantidades ≤ 0.</li>
          <li>Se simula inventario inicial/final día a día por producto para calcular rotación real.</li>
        </ul>
      </Panel>

      <style>{`
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 14px;
        }
        .checklist {
          margin: 0;
          padding-left: 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 13.5px;
        }
      `}</style>
    </div>
  );
}
