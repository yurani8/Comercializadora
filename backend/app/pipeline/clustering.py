"""
==========================================================
MODULO DE IA - SEGMENTACION DE PRODUCTOS (K-MEANS)
==========================================================
Portado desde: Distribuidora_ModeloIA.ipynb (sección K-Means)
Lógica de negocio idéntica al notebook original.
==========================================================
"""

import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.decomposition import PCA

VARIABLES_KMEANS = ["TOTAL_VENTAS", "INVENTARIO_PROMEDIO", "ROTACION", "PRECIO_PROMEDIO"]

TIPO_CLUSTER = {
    0: "Rotación baja",
    1: "Rotación media",
    2: "Rotación alta",
    3: "Rotación muy alta",
}

DESCRIPCION_CLUSTER = {
    0: "Productos que casi nunca se venden.",
    1: "Productos con ventas ocasionales.",
    2: "Productos de media rotación.",
    3: "Productos con alta rotación.",
}


def ejecutar_kmeans(productos: pd.DataFrame, n_clusters: int = 3) -> tuple[pd.DataFrame, dict]:
    """
    Ejecuta el pipeline completo de K-Means: escalado, método del codo,
    coeficiente de silueta, entrenamiento final, PCA para visualización
    y perfilado de clústeres.

    Devuelve (productos_con_cluster, resultado_dict)
    """
    df = productos.copy()
    datos = df[VARIABLES_KMEANS].copy()

    # ESCALADO
    scaler = StandardScaler()
    datos_escalados = scaler.fit_transform(datos)

    # MÉTODO DEL CODO
    inercia = []
    for k in range(2, 11):
        modelo = KMeans(n_clusters=k, random_state=42, n_init=10)
        modelo.fit(datos_escalados)
        inercia.append(float(modelo.inertia_))

    # SILHOUETTE SCORE
    scores = []
    for k in range(2, 11):
        modelo = KMeans(n_clusters=k, random_state=42, n_init=10)
        etiquetas = modelo.fit_predict(datos_escalados)
        score = silhouette_score(datos_escalados, etiquetas)
        scores.append(float(score))

    # MODELO DEFINITIVO
    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    df["Cluster"] = kmeans.fit_predict(datos_escalados)

    # RESUMEN DE CLÚSTERES
    resumen_cluster = (
        df.groupby("Cluster")
        .agg(
            Productos=("ID_PRODUCTO", "count"),
            Cantidad_Vendida=("CANTIDAD_VENDIDA", "mean"),
            Total_Ventas=("TOTAL_VENTAS", "mean"),
            Inventario_Promedio=("INVENTARIO_PROMEDIO", "mean"),
            Rotacion=("ROTACION", "mean"),
            Utilidad=("UTILIDAD_ESTIMADA", "mean"),
            Precio_Venta=("PRECIO_PROMEDIO", "mean"),
        )
        .round(2)
        .reset_index()
    )

    # PCA PARA VISUALIZACIÓN
    pca = PCA(n_components=2)
    componentes = pca.fit_transform(datos_escalados)
    pca_df = pd.DataFrame(componentes, columns=["PC1", "PC2"])
    pca_df["Cluster"] = df["Cluster"].values
    pca_df["PRODUCTO"] = df["PRODUCTO"].values

    # TIPO / DESCRIPCIÓN DE CLÚSTER
    df["Tipo_Cluster"] = df["Cluster"].map(TIPO_CLUSTER)
    df["Descripcion_Cluster"] = df["Cluster"].map(DESCRIPCION_CLUSTER)

    resultado = {
        "codo": {"k": list(range(2, 11)), "inercia": inercia},
        "silueta": {"k": list(range(2, 11)), "score": scores},
        "resumen_cluster": resumen_cluster.to_dict(orient="records"),
        "pca": pca_df.round(4).to_dict(orient="records"),
        "n_clusters": n_clusters,
    }

    return df, resultado
