"""
==========================================================
MODULO DE IA - REGLAS DE ASOCIACION / VENTA CRUZADA (APRIORI)
==========================================================
Portado desde: Distribuidora_ModeloIA.ipynb (sección Apriori).
Lógica de negocio idéntica al notebook original.

En el notebook, este análisis parte de un archivo distinto
("Analisis_Productos_Completo2.xlsx") con las ventas a nivel de
transacción. En esta app, dado que el usuario confirmó que es el
mismo Excel de ventas históricas, se usa el DataFrame ya generado
por `generar_ids` (que ya contiene ID_VENTA, PRODUCTO y CANTIDAD).
==========================================================
"""

import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules


def ejecutar_apriori(
    ventas: pd.DataFrame, min_support: float = 0.10, min_confidence: float = 0.20
) -> dict:
    """
    Construye la matriz de transacciones (ID_VENTA x PRODUCTO), calcula
    itemsets frecuentes y reglas de asociación, y arma recomendaciones
    de venta cruzada legibles para el negocio.
    """
    ventas = ventas.copy()
    ventas["CANTIDAD"] = pd.to_numeric(ventas["CANTIDAD"], errors="coerce").fillna(0)

    # Creación de matriz de transacciones
    basket = (
        ventas.groupby(["ID_VENTA", "PRODUCTO"])["CANTIDAD"]
        .sum()
        .unstack()
        .fillna(0)
    )

    # Convertir a valores binarios
    basket = basket.map(lambda x: 1 if x > 0 else 0)

    if basket.shape[0] < 2 or basket.shape[1] < 2:
        return {
            "reglas": [],
            "mensaje": "No hay suficientes transacciones con más de un producto para calcular reglas de asociación.",
        }

    # Búsqueda de itemsets frecuentes
    frecuentes = apriori(basket, min_support=min_support, use_colnames=True)

    if frecuentes.empty:
        return {
            "reglas": [],
            "mensaje": f"Ningún conjunto de productos alcanzó el soporte mínimo ({min_support}). Prueba con un valor más bajo.",
        }

    frecuentes["longitud"] = frecuentes["itemsets"].apply(len)

    # Reglas de asociación
    reglas = association_rules(frecuentes, metric="confidence", min_threshold=min_confidence)

    if reglas.empty:
        return {
            "reglas": [],
            "mensaje": f"No se encontraron reglas con confianza mínima ({min_confidence}). Prueba con un valor más bajo.",
        }

    reglas = reglas[["antecedents", "consequents", "support", "confidence", "lift"]]
    reglas = reglas.sort_values(by="lift", ascending=False)

    # RECOMENDACIONES
    recomendaciones = reglas.copy()
    recomendaciones["PRODUCTO"] = recomendaciones["antecedents"].apply(lambda x: ", ".join(list(x)))
    recomendaciones["Producto_Recomendado"] = recomendaciones["consequents"].apply(
        lambda x: ", ".join(list(x))
    )
    recomendaciones["Recomendacion"] = (
        "Si el cliente compra "
        + recomendaciones["PRODUCTO"]
        + ", se recomienda ofrecer "
        + recomendaciones["Producto_Recomendado"]
    )

    recomendaciones = recomendaciones[
        ["PRODUCTO", "Producto_Recomendado", "support", "confidence", "lift", "Recomendacion"]
    ].round({"support": 4, "confidence": 4, "lift": 4})

    return {"reglas": recomendaciones.to_dict(orient="records"), "mensaje": None}
