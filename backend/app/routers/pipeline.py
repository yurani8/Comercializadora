import io
import uuid

import pandas as pd
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.pipeline.runner import ejecutar_pipeline_completo
from app.pipeline import association
from app import state

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])

EXTENSIONES_VALIDAS = (".xlsx", ".xls")


@router.post("/run")
async def run_pipeline(file: UploadFile = File(...)):
    """
    Recibe el Excel de ventas históricas y ejecuta todo el pipeline:
    limpieza -> análisis -> IA (K-Means, Random Forest, Apriori).
    Devuelve un run_id (para descargar los Excel de resultados) y
    todos los datos que necesita el dashboard.
    """
    if not file.filename.lower().endswith(EXTENSIONES_VALIDAS):
        raise HTTPException(status_code=400, detail="El archivo debe ser un Excel (.xlsx o .xls)")

    contenido = await file.read()
    if not contenido:
        raise HTTPException(status_code=400, detail="El archivo está vacío")

    try:
        respuesta, dataframes = ejecutar_pipeline_completo(contenido)
    except KeyError as e:
        raise HTTPException(
            status_code=422,
            detail=f"Falta la columna requerida {e} en el Excel. Columnas esperadas: FECHA, CLIENTE, PRODUCTO, CANTIDAD, TOTAL_VENTA.",
        )
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"No se pudo procesar el archivo: {e}")

    run_id = str(uuid.uuid4())
    state.guardar(run_id, dataframes)

    respuesta["run_id"] = run_id
    return respuesta


@router.post("/apriori")
async def recalcular_apriori(
    run_id: str = Query(...),
    min_support: float = Query(0.10, ge=0.01, le=1.0),
    min_confidence: float = Query(0.20, ge=0.01, le=1.0),
):
    """Recalcula las reglas de asociación con nuevos umbrales, sin rehacer todo el pipeline."""
    dataframes = state.obtener(run_id)
    if dataframes is None:
        raise HTTPException(status_code=404, detail="run_id no encontrado. Vuelve a subir el archivo.")

    resultado = association.ejecutar_apriori(
        dataframes["Datos_Completos_Ventas"], min_support=min_support, min_confidence=min_confidence
    )
    return resultado


@router.get("/download/{run_id}/{nombre_archivo}")
async def descargar_excel(run_id: str, nombre_archivo: str):
    """
    Descarga uno de los Excel generados por el pipeline:
    - Analisis_Productos.xlsx  (equivalente al notebook de análisis + IA)
    - Datos_Completos_Ventas.xlsx (usado para Apriori)
    """
    dataframes = state.obtener(run_id)
    if dataframes is None:
        raise HTTPException(status_code=404, detail="run_id no encontrado. Vuelve a subir el archivo.")

    clave = nombre_archivo.replace(".xlsx", "")
    if clave not in dataframes:
        raise HTTPException(status_code=404, detail="Archivo no disponible")

    buffer = io.BytesIO()
    dataframes[clave].to_excel(buffer, index=False)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{clave}.xlsx"'},
    )
