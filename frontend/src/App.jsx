import React, { useState } from "react";
import StageNav from "./components/StageNav.jsx";
import UploadStage from "./pages/UploadStage.jsx";
import CleaningStage from "./pages/CleaningStage.jsx";
import AnalysisStage from "./pages/AnalysisStage.jsx";
import AIStage from "./pages/AIStage.jsx";
import ResultsStage from "./pages/ResultsStage.jsx";

export const STAGES = [
  { id: "recoleccion", label: "Recolección" },
  { id: "limpieza", label: "Limpieza" },
  { id: "analisis", label: "Análisis" },
  { id: "ia", label: "Módulo IA" },
  { id: "resultados", label: "Resultados" },
];

export default function App() {
  const [data, setData] = useState(null); // respuesta completa del pipeline
  const [fileName, setFileName] = useState("");
  const [stage, setStage] = useState("recoleccion");

  function handlePipelineDone(respuesta, name) {
    setData(respuesta);
    setFileName(name);
    setStage("limpieza");
  }

  function handleReset() {
    setData(null);
    setFileName("");
    setStage("recoleccion");
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">D·IA</span>
          <div>
            <h1>Distribuidora IA</h1>
            <p className="brand-sub">Rotación de inventario, segmentación y venta cruzada</p>
          </div>
        </div>
        {data && (
          <div className="header-file">
            <span className="mono">{fileName}</span>
            <button className="btn-ghost" onClick={handleReset}>
              Cargar otro archivo
            </button>
          </div>
        )}
      </header>

      <StageNav stages={STAGES} current={stage} onSelect={setStage} unlocked={!!data} />

      <main className="app-main">
        {stage === "recoleccion" && (
          <UploadStage onDone={handlePipelineDone} />
        )}
        {stage === "limpieza" && data && <CleaningStage data={data} />}
        {stage === "analisis" && data && <AnalysisStage data={data} />}
        {stage === "ia" && data && <AIStage data={data} />}
        {stage === "resultados" && data && <ResultsStage data={data} />}

        {stage !== "recoleccion" && !data && (
          <div className="empty-state">
            <p>Primero sube un Excel de ventas en la etapa de Recolección.</p>
            <button className="btn-primary" onClick={() => setStage("recoleccion")}>
              Ir a Recolección
            </button>
          </div>
        )}
      </main>

      <style>{`
        .app-shell {
          max-width: 1240px;
          margin: 0 auto;
          padding: 28px 32px 80px;
        }
        .app-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 28px;
          flex-wrap: wrap;
          gap: 14px;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .brand-mark {
          font-family: var(--font-mono);
          font-size: 13px;
          background: var(--primary);
          color: #fff;
          padding: 8px 10px;
          border-radius: 8px;
          letter-spacing: 0.03em;
        }
        .brand-sub {
          color: var(--ink-soft);
          font-size: 13.5px;
          margin-top: 2px;
        }
        .header-file {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 13px;
          color: var(--ink-soft);
        }
        .app-main {
          margin-top: 28px;
        }
        .empty-state {
          background: var(--bg-panel);
          border: 1px dashed var(--line);
          border-radius: var(--radius);
          padding: 48px;
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 16px;
          align-items: center;
        }
        .btn-primary {
          background: var(--primary);
          color: #fff;
          border: none;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 14px;
        }
        .btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .btn-ghost {
          background: transparent;
          border: 1px solid var(--line);
          padding: 7px 14px;
          border-radius: 8px;
          font-size: 13px;
          color: var(--ink);
        }
        .btn-ghost:hover {
          border-color: var(--primary);
          color: var(--primary);
        }
      `}</style>
    </div>
  );
}
