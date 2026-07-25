"""
==========================================================
ORQUESTADOR DEL PIPELINE COMPLETO
==========================================================
Encadena, en el mismo orden que muestra el diagrama del proyecto:

  Recolección -> Limpieza -> Análisis -> IA -> Resultados

Cada etapa reutiliza exactamente las funciones portadas de los
notebooks (cleaning.py, clustering.py, classification.py,
association.py).
==========================================================
"""

import io
import pandas as pd

from app.pipeline import cleaning, clustering, classification, association
from app.utils.serialization import df_to_records, clean_for_json


def leer_excel(contenido: bytes) -> pd.DataFrame:
    return pd.read_excel(io.BytesIO(contenido))


def ejecutar_pipeline_completo(contenido_excel: bytes) -> dict:
    """
    Ejecuta el pipeline completo sobre el Excel de ventas históricas
    y devuelve un único diccionario JSON-safe con todo lo que necesita
    el frontend, más los DataFrames finales (para exportar a Excel).
    """
    # -------- 1. RECOLECCIÓN --------
    df_raw = leer_excel(contenido_excel)

    # -------- 2. LIMPIEZA --------
    df_ids, resumen_limpieza = cleaning.generar_ids(df_raw)
    productos, ventas_mes, kpis = cleaning.construir_tabla_productos(df_ids)

    # -------- 3. ANÁLISIS (KPIs / ABC / rotación ya calculados en `productos`) --------
    productos_alta = productos[productos["CLASIFICACION_ROTACION"] == "Alta Rotación"].sort_values(
        by="ROTACION", ascending=False
    )
    productos_baja = productos[productos["CLASIFICACION_ROTACION"] == "Baja Rotación"].sort_values(
        by="ROTACION", ascending=True
    )
    productos_criticos = productos[productos["ESTADO_STOCK"] == "Crítico"]
    productos_abc_a = productos[productos["ABC"] == "A"]

    # -------- 4. MÓDULO DE IA --------
    productos_cluster, resultado_kmeans = clustering.ejecutar_kmeans(productos)
    productos_rf, resultado_rf = classification.ejecutar_random_forest(productos_cluster)
    resultado_apriori = association.ejecutar_apriori(df_ids)

    # -------- 5. RESULTADOS / DASHBOARD --------
    respuesta = {
        "limpieza": resumen_limpieza,
        "kpis": clean_for_json(kpis),
        "ventas_mes": df_to_records(ventas_mes),
        "productos": df_to_records(productos_rf),
        "productos_alta_rotacion": df_to_records(productos_alta),
        "productos_baja_rotacion": df_to_records(productos_baja),
        "productos_stock_critico": df_to_records(productos_criticos),
        "productos_abc_a": df_to_records(productos_abc_a),
        "clustering": clean_for_json(resultado_kmeans),
        "random_forest": clean_for_json(resultado_rf),
        "apriori": clean_for_json(resultado_apriori),
    }

    # DataFrames crudos, para exportar a Excel bajo demanda
    dataframes = {
        "Analisis_Productos": productos_rf,
        "Datos_Completos_Ventas": df_ids,
    }

    return respuesta, dataframes
