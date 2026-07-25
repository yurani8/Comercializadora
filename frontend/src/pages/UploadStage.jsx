import React, { useRef, useState } from "react";
import Panel from "../components/Panel.jsx";
import { ejecutarPipeline } from "../api/client.js";

export default function UploadStage({ onDone }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  function pickFile(f) {
    if (!f) return;
    if (!/\.xlsx?$/i.test(f.name)) {
      setError("El archivo debe ser un Excel (.xlsx o .xls)");
      return;
    }
    setError(null);
    setFile(f);
  }

  async function handleRun() {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const respuesta = await ejecutarPipeline(file);
      onDone(respuesta, file.name);
    } catch (e) {
      const detail = e?.response?.data?.detail;
      setError(detail || "Ocurrió un error al procesar el archivo. Revisa el backend.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Panel
        title="Recolección de datos"
        subtitle="Sube el Excel con las ventas históricas (columnas: FECHA, CLIENTE, PRODUCTO, CANTIDAD, TOTAL_VENTA)."
      >
        <div
          className={`dropzone ${dragOver ? "drag-over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            pickFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            hidden
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          <p className="dz-icon">⇧</p>
          <p className="dz-title">
            {file ? file.name : "Arrastra tu archivo aquí o haz clic para elegirlo"}
          </p>
          <p className="dz-hint">Formatos aceptados: .xlsx, .xls</p>
        </div>

        {error && <p className="dz-error">{error}</p>}

        <div className="dz-actions">
          <button className="btn-primary" onClick={handleRun} disabled={!file || loading}>
            {loading ? "Procesando pipeline…" : "Ejecutar pipeline completo"}
          </button>
          {loading && (
            <p className="dz-hint">
              Limpieza → cálculo de KPIs → K-Means → Random Forest → Apriori. Puede tardar unos segundos.
            </p>
          )}
        </div>
      </Panel>

      <Panel title="¿Qué hace el pipeline?" subtitle="Mismo flujo que tus notebooks de Colab, ahora como API">
        <ol className="steps-list">
          <li><b>Limpieza:</b> normaliza fechas, genera IDs, elimina duplicados y valida tipos.</li>
          <li><b>Análisis:</b> rotación, cobertura de stock, clasificación ABC, KPIs y tendencias.</li>
          <li><b>Módulo IA:</b> segmentación K-Means, predicción de rotación con Random Forest, alertas y reglas de venta cruzada (Apriori).</li>
          <li><b>Resultados:</b> dashboard ejecutivo y descarga de los Excel generados.</li>
        </ol>
      </Panel>

      <style>{`
        .dropzone {
          border: 1.5px dashed var(--line);
          border-radius: var(--radius);
          padding: 44px 20px;
          text-align: center;
          cursor: pointer;
          transition: border-color 0.15s, background 0.15s;
        }
        .dropzone.drag-over, .dropzone:hover {
          border-color: var(--primary);
          background: var(--primary-soft);
        }
        .dz-icon {
          font-size: 22px;
          color: var(--primary);
          margin-bottom: 8px;
        }
        .dz-title {
          font-weight: 600;
          font-size: 14.5px;
        }
        .dz-hint {
          color: var(--ink-soft);
          font-size: 12.5px;
          margin-top: 6px;
        }
        .dz-error {
          color: var(--danger);
          font-size: 13px;
          margin-top: 12px;
        }
        .dz-actions {
          margin-top: 18px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          align-items: flex-start;
        }
        .steps-list {
          margin: 0;
          padding-left: 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 13.5px;
          color: var(--ink);
        }
      `}</style>
    </div>
  );
}
