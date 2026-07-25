"""
==========================================================
MODULO DE IA - PREDICCION DE ROTACION (RANDOM FOREST)
==========================================================
Portado desde: Distribuidora_ModeloIA.ipynb (sección Random Forest
+ Alertas Inteligentes). Lógica de negocio idéntica al notebook.

NOTA DE CORRECCIÓN: en el notebook original, `generar_recomendacion`
comparaba la predicción (que es una categoría de texto: "Baja/Media/
Alta Rotación") contra números (`rotacion < 2`), lo cual nunca se
cumplía. Aquí se mantiene el mismo mensaje y la misma intención de
negocio, pero comparando contra la categoría de texto correcta para
que la recomendación sí se genere.
==========================================================
"""

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

VARIABLES_RF = [
    "CANTIDAD_VENDIDA", "TOTAL_VENTAS", "PRECIO_PROMEDIO", "DIAS_CON_VENTA",
    "INVENTARIO_INICIAL", "ENTRADAS", "INVENTARIO_FINAL", "INVENTARIO_PROMEDIO",
    "VENTA_DIARIA_PROMEDIO", "DIAS_COBERTURA", "ESTADO_STOCK", "PORCENTAJE_COSTO",
    "PRECIO_COMPRA_ESTIMADO", "UTILIDAD_UNITARIA_ESTIMADA", "UTILIDAD_ESTIMADA",
    "MARGEN_UTILIDAD", "PORCENTAJE_VENTAS", "PORCENTAJE_ACUMULADO", "ABC",
]


def generar_alerta(categoria: str) -> str:
    if categoria == "Baja Rotación":
        return "🔴 Crítica"
    elif categoria == "Media Rotación":
        return "🟡 Atención"
    elif categoria == "Alta Rotación":
        return "🟢 Normal"
    else:
        return "Desconocida"


def generar_recomendacion(categoria: str) -> str:
    if categoria == "Baja Rotación":
        return "Aplicar promociones y reducir inventario."
    elif categoria == "Media Rotación":
        return "Monitorear las ventas y ajustar el abastecimiento."
    elif categoria == "Alta Rotación":
        return "Mantener la estrategia actual de abastecimiento."
    else:
        return "Sin recomendación disponible."


def ejecutar_random_forest(productos: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """
    Entrena un RandomForestClassifier para predecir CLASIFICACION_ROTACION,
    evalúa el modelo, calcula importancia de variables y genera alertas y
    recomendaciones de negocio para todos los productos.

    Devuelve (productos_con_predicciones, resultado_dict)
    """
    df = productos.copy()

    X = df[VARIABLES_RF].copy()
    y = df["CLASIFICACION_ROTACION"].astype(str).copy()

    X = pd.get_dummies(X, columns=["ESTADO_STOCK", "ABC"], drop_first=False)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    modelo_rf = RandomForestClassifier(
        n_estimators=300, random_state=42, class_weight="balanced"
    )
    modelo_rf.fit(X_train, y_train)

    y_pred = modelo_rf.predict(X_test)

    accuracy = float(accuracy_score(y_test, y_pred))
    reporte = classification_report(y_test, y_pred, output_dict=True)
    matriz = confusion_matrix(y_test, y_pred).tolist()
    clases = list(modelo_rf.classes_)

    importancia = pd.DataFrame(
        {"Variable": X.columns, "Importancia": modelo_rf.feature_importances_}
    ).sort_values(by="Importancia", ascending=False)

    # ==========================================
    # PREDICCIÓN PARA TODOS LOS PRODUCTOS
    # ==========================================
    df["Rotacion_Predicha"] = modelo_rf.predict(X)
    df["Alerta_Rotacion"] = df["Rotacion_Predicha"].apply(generar_alerta)
    df["Recomendacion"] = df["Rotacion_Predicha"].apply(generar_recomendacion)

    distribucion_alertas = df["Alerta_Rotacion"].value_counts().to_dict()

    resultado = {
        "accuracy": accuracy,
        "classification_report": reporte,
        "confusion_matrix": {"matriz": matriz, "clases": clases},
        "importancia_variables": importancia.round(4).to_dict(orient="records"),
        "distribucion_alertas": distribucion_alertas,
    }

    return df, resultado
