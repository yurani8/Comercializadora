import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({ baseURL: API_BASE });

export async function ejecutarPipeline(file, onUploadProgress) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/api/pipeline/run", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
  return data;
}

export async function recalcularApriori(runId, minSupport, minConfidence) {
  const { data } = await api.post("/api/pipeline/apriori", null, {
    params: { run_id: runId, min_support: minSupport, min_confidence: minConfidence },
  });
  return data;
}

export function urlDescarga(runId, nombreArchivo) {
  return `${API_BASE}/api/pipeline/download/${runId}/${nombreArchivo}`;
}

export default api;
