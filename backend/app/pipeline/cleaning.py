"""
==========================================================
MODULO DE LIMPIEZA Y ANALISIS DE DATOS
==========================================================
Portado desde: Distribuidora_Analisisproductos.ipynb

Toda la lógica de negocio (fórmulas, umbrales, reglas de
clasificación) se mantiene IDÉNTICA al notebook original.
Lo único que cambia es la forma de entrada/salida: en vez de
`files.upload()` / `files.download()` de Google Colab, las
funciones reciben y devuelven DataFrames de pandas para que
la API pueda usarlas.
==========================================================
"""

import re
import numpy as np
import pandas as pd

SPANISH_TO_MONTH_NUMBER = {
    "enero": "01", "febrero": "02", "marzo": "03", "abril": "04",
    "mayo": "05", "junio": "06", "julio": "07", "agosto": "08",
    "septiembre": "09", "octubre": "10", "noviembre": "11", "diciembre": "12",
}

MESES = {
    1: "Enero", 2: "Febrero", 3: "Marzo", 4: "Abril", 5: "Mayo", 6: "Junio",
    7: "Julio", 8: "Agosto", 9: "Septiembre", 10: "Octubre", 11: "Noviembre", 12: "Diciembre",
}

ORDEN_MESES = list(MESES.values())


def parse_spanish_date(date_string):
    """Parsea fechas en español con distintos formatos a un objeto date."""
    if not isinstance(date_string, str):
        return pd.NaT

    processed_string = date_string.lower()

    # 1. Eliminar el día de la semana y la coma inicial (ej. "viernes, 24 de enero de 2026")
    processed_string = re.sub(r"^[a-z]+,\s*", "", processed_string).strip()

    # 2. Reemplazar nombres de meses en español por su número
    for sp_month, month_num in SPANISH_TO_MONTH_NUMBER.items():
        processed_string = re.sub(r"\b" + sp_month + r"\b", month_num, processed_string)

    # 3. Normalizar separadores comunes a un único '/'
    processed_string = re.sub(r"\s+de\s+", " ", processed_string).strip()
    processed_string = re.sub(r"[^\d\s]+", " ", processed_string).strip()
    processed_string = re.sub(r"\s+", "/", processed_string).strip()

    # 4. Intentar analizar la fecha con formatos explícitos
    formats_to_try = ["%d/%m/%Y", "%d/%m/%y"]
    for fmt in formats_to_try:
        try:
            return pd.to_datetime(processed_string, format=fmt, errors="raise").date()
        except ValueError:
            continue

    # Fallback a 'mixed'
    try:
        return pd.to_datetime(processed_string, format="mixed", dayfirst=True, errors="coerce").date()
    except Exception:
        return pd.NaT


def generar_ids(df_raw: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """
    ==========================================
    GENERAR IDs ÚNICOS
    ==========================================
    Limpia columnas, normaliza FECHA y genera ID_CLIENTE, ID_PRODUCTO, ID_VENTA.
    """
    df = df_raw.copy()

    # 1. Limpiar nombres de columnas
    df.columns = df.columns.str.strip()

    # 2. Convertir FECHA a date (parser robusto en español)
    df["FECHA"] = df["FECHA"].apply(parse_spanish_date)

    nat_count = int(df["FECHA"].isna().sum())

    # 3. Generar ID_CLIENTE
    df["ID_CLIENTE"] = df["CLIENTE"].factorize()[0] + 1
    df["ID_CLIENTE"] = "C" + df["ID_CLIENTE"].astype(str).str.zfill(4)

    # 4. Generar ID_PRODUCTO
    df["ID_PRODUCTO"] = df["PRODUCTO"].factorize()[0] + 1
    df["ID_PRODUCTO"] = "P" + df["ID_PRODUCTO"].astype(str).str.zfill(4)

    # 5. Generar ID_VENTA (agrupando por cliente + fecha)
    df["ID_VENTA"] = df.groupby(["ID_CLIENTE", df["FECHA"]]).ngroup() + 1
    df["ID_VENTA"] = "V" + df["ID_VENTA"].astype(str).str.zfill(4)

    duplicados = int(df.duplicated().sum())

    resumen_limpieza = {
        "registros_originales": int(len(df_raw)),
        "columnas": int(len(df.columns)),
        "fechas_no_parseadas": nat_count,
        "filas_duplicadas_detectadas": duplicados,
    }

    return df, resumen_limpieza


def estado_stock(dias: float) -> str:
    if dias <= 3:
        return "Crítico"
    elif dias <= 7:
        return "Bajo"
    elif dias <= 30:
        return "Normal"
    else:
        return "Alto"


def clasificacion_abc(valor: float) -> str:
    if valor <= 0.80:
        return "A"
    elif valor <= 0.95:
        return "B"
    else:
        return "C"


def construir_tabla_productos(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, dict]:
    """
    Ejecuta toda la ingeniería de variables (equivalente a las celdas
    9 a 44 del notebook Distribuidora_Analisisproductos.ipynb):
    KPIs generales, ventas diarias, simulación de inventario, rotación,
    días de cobertura, estado de stock, utilidades, clasificación ABC,
    ranking y ventas por mes.

    Devuelve: (productos, ventas_mes, kpis)
    """

    # ==========================================================
    # PREPARACIÓN DE DATOS PARA EL ANÁLISIS
    # ==========================================================
    df_ventas = df.copy()

    df_ventas["FECHA"] = pd.to_datetime(df_ventas["FECHA"], errors="coerce")
    df_ventas["CANTIDAD"] = pd.to_numeric(df_ventas["CANTIDAD"], errors="coerce")
    df_ventas["TOTAL_VENTA"] = pd.to_numeric(df_ventas["TOTAL_VENTA"], errors="coerce")

    df_ventas = df_ventas.dropna(
        subset=["ID_PRODUCTO", "PRODUCTO", "FECHA", "CANTIDAD", "TOTAL_VENTA"]
    )
    df_ventas = df_ventas[df_ventas["CANTIDAD"] > 0].copy()

    # ==========================================
    # KPIs GENERALES
    # ==========================================
    kpis = {
        "total_ventas": float(df_ventas["TOTAL_VENTA"].sum()),
        "cantidad_vendida": float(df_ventas["CANTIDAD"].sum()),
        "clientes": int(df_ventas["CLIENTE"].nunique()),
        "productos": int(df_ventas["ID_PRODUCTO"].nunique()),
        "ventas": int(df_ventas["ID_VENTA"].nunique()),
    }

    # ==========================================================
    # VENTAS DIARIAS POR PRODUCTO
    # ==========================================================
    ventas_diarias = df_ventas.groupby(
        ["ID_PRODUCTO", "FECHA"], as_index=False
    ).agg(
        PRODUCTO=("PRODUCTO", "first"),
        CANTIDAD_VENDIDA=("CANTIDAD", "sum"),
        TOTAL_VENTAS=("TOTAL_VENTA", "sum"),
    )
    ventas_diarias = ventas_diarias.sort_values(["ID_PRODUCTO", "FECHA"]).reset_index(drop=True)

    # ==========================================================
    # ESTADÍSTICAS DE VENTAS POR PRODUCTO
    # ==========================================================
    estadisticas_producto = ventas_diarias.groupby("ID_PRODUCTO", as_index=False).agg(
        PRODUCTO=("PRODUCTO", "first"),
        TOTAL_UNIDADES_VENDIDAS=("CANTIDAD_VENDIDA", "sum"),
        PROMEDIO_VENTA_DIARIA=("CANTIDAD_VENDIDA", "mean"),
        MAXIMA_VENTA_DIARIA=("CANTIDAD_VENDIDA", "max"),
        DIAS_CON_VENTA=("FECHA", "nunique"),
    )

    # ==========================================================
    # INVENTARIO INICIAL ESTIMADO
    # ==========================================================
    np.random.seed(42)

    estadisticas_producto["DIAS_COBERTURA_INICIAL"] = np.random.randint(
        7, 21, size=len(estadisticas_producto)
    )
    estadisticas_producto["INVENTARIO_INICIAL_BASE"] = np.ceil(
        estadisticas_producto["PROMEDIO_VENTA_DIARIA"]
        * estadisticas_producto["DIAS_COBERTURA_INICIAL"]
    ).astype(int)

    # ==========================================================
    # CREAR TABLA DE INVENTARIO
    # ==========================================================
    inventario = ventas_diarias.merge(
        estadisticas_producto[["ID_PRODUCTO", "INVENTARIO_INICIAL_BASE"]],
        on="ID_PRODUCTO",
        how="left",
    )
    inventario = inventario.sort_values(["ID_PRODUCTO", "FECHA"]).reset_index(drop=True)

    # ==========================================================
    # SIMULACIÓN SECUENCIAL DEL INVENTARIO
    # ==========================================================
    inventario["ENTRADAS"] = 0
    inventario["INVENTARIO_INICIAL"] = 0
    inventario["INVENTARIO_FINAL"] = 0

    for producto in inventario["ID_PRODUCTO"].unique():
        indices = inventario[inventario["ID_PRODUCTO"] == producto].index
        inventario_actual = int(inventario.loc[indices[0], "INVENTARIO_INICIAL_BASE"])

        for indice in indices:
            cantidad_vendida = inventario.loc[indice, "CANTIDAD_VENDIDA"]

            inventario.loc[indice, "INVENTARIO_INICIAL"] = inventario_actual

            if inventario_actual <= cantidad_vendida * 3:
                entrada = int(np.ceil(cantidad_vendida * np.random.uniform(5, 10)))
            else:
                entrada = np.random.choice(
                    [0, 0, 0, int(np.ceil(cantidad_vendida * np.random.uniform(2, 5)))]
                )

            inventario.loc[indice, "ENTRADAS"] = entrada

            inventario_final = inventario_actual + entrada - cantidad_vendida
            inventario_final = max(0, inventario_final)

            inventario.loc[indice, "INVENTARIO_FINAL"] = inventario_final
            inventario_actual = inventario_final

    # ==========================================================
    # INVENTARIO PROMEDIO Y ROTACIÓN DIARIA
    # ==========================================================
    inventario["INVENTARIO_PROMEDIO"] = (
        inventario["INVENTARIO_INICIAL"] + inventario["INVENTARIO_FINAL"]
    ) / 2

    inventario["ROTACION"] = np.where(
        inventario["INVENTARIO_PROMEDIO"] > 0,
        inventario["CANTIDAD_VENDIDA"] / inventario["INVENTARIO_PROMEDIO"],
        0,
    )

    inventario_simulado = inventario[
        [
            "ID_PRODUCTO", "FECHA", "PRODUCTO", "CANTIDAD_VENDIDA", "TOTAL_VENTAS",
            "ENTRADAS", "INVENTARIO_INICIAL", "INVENTARIO_FINAL", "INVENTARIO_PROMEDIO", "ROTACION",
        ]
    ].copy()

    # ==========================================================
    # TABLA RESUMEN DE PRODUCTOS
    # ==========================================================
    df_ventas["PRECIO_UNITARIO"] = df_ventas["TOTAL_VENTA"] / df_ventas["CANTIDAD"]

    productos = df_ventas.groupby("ID_PRODUCTO", as_index=False).agg(
        PRODUCTO=("PRODUCTO", "first"),
        CANTIDAD_VENDIDA=("CANTIDAD", "sum"),
        TOTAL_VENTAS=("TOTAL_VENTA", "sum"),
        PRECIO_PROMEDIO=("PRECIO_UNITARIO", "mean"),
        DIAS_CON_VENTA=("FECHA", "nunique"),
    )

    # Último inventario registrado por producto
    ultimo_inventario = (
        inventario_simulado.sort_values("FECHA").groupby("ID_PRODUCTO").tail(1)
    )
    ultimo_inventario = ultimo_inventario[
        ["ID_PRODUCTO", "INVENTARIO_INICIAL", "ENTRADAS", "INVENTARIO_FINAL"]
    ]
    productos = productos.merge(ultimo_inventario, on="ID_PRODUCTO", how="left")

    inventario_promedio_producto = inventario_simulado.groupby(
        "ID_PRODUCTO", as_index=False
    ).agg(INVENTARIO_PROMEDIO=("INVENTARIO_PROMEDIO", "mean"))
    productos = productos.merge(inventario_promedio_producto, on="ID_PRODUCTO", how="left")

    # ==========================================================
    # ROTACIÓN GENERAL POR PRODUCTO
    # ==========================================================
    productos["ROTACION"] = np.where(
        productos["INVENTARIO_PROMEDIO"] > 0,
        productos["CANTIDAD_VENDIDA"] / productos["INVENTARIO_PROMEDIO"],
        0,
    )

    # ==========================================================
    # CLASIFICACIÓN DE ROTACIÓN
    # ==========================================================
    productos["CLASIFICACION_ROTACION"] = pd.qcut(
        productos["ROTACION"],
        q=3,
        labels=["Baja Rotación", "Media Rotación", "Alta Rotación"],
        duplicates="drop",
    )

    # ==========================================================
    # VENTA DIARIA PROMEDIO Y DÍAS DE COBERTURA
    # ==========================================================
    productos["VENTA_DIARIA_PROMEDIO"] = np.where(
        productos["DIAS_CON_VENTA"] > 0,
        productos["CANTIDAD_VENDIDA"] / productos["DIAS_CON_VENTA"],
        0,
    )
    productos["DIAS_COBERTURA"] = np.where(
        productos["VENTA_DIARIA_PROMEDIO"] > 0,
        productos["INVENTARIO_FINAL"] / productos["VENTA_DIARIA_PROMEDIO"],
        0,
    )

    # ==========================================================
    # ESTADO DEL STOCK
    # ==========================================================
    productos["ESTADO_STOCK"] = productos["DIAS_COBERTURA"].apply(estado_stock)

    # ==========================================================
    # PRECIO DE COMPRA ESTIMADO / UTILIDAD
    # ==========================================================
    np.random.seed(42)
    productos["PORCENTAJE_COSTO"] = np.random.uniform(0.60, 0.85, len(productos))
    productos["PRECIO_COMPRA_ESTIMADO"] = (
        productos["PRECIO_PROMEDIO"] * productos["PORCENTAJE_COSTO"]
    ).round(2)

    productos["UTILIDAD_UNITARIA_ESTIMADA"] = (
        productos["PRECIO_PROMEDIO"] - productos["PRECIO_COMPRA_ESTIMADO"]
    )
    productos["UTILIDAD_ESTIMADA"] = (
        productos["UTILIDAD_UNITARIA_ESTIMADA"] * productos["CANTIDAD_VENDIDA"]
    )
    productos["MARGEN_UTILIDAD"] = np.where(
        productos["PRECIO_PROMEDIO"] > 0,
        (productos["UTILIDAD_UNITARIA_ESTIMADA"] / productos["PRECIO_PROMEDIO"]) * 100,
        0,
    )

    # ==========================================================
    # CLASIFICACIÓN ABC
    # ==========================================================
    productos = productos.sort_values(by="TOTAL_VENTAS", ascending=False).reset_index(drop=True)
    productos["PORCENTAJE_VENTAS"] = productos["TOTAL_VENTAS"] / productos["TOTAL_VENTAS"].sum()
    productos["PORCENTAJE_ACUMULADO"] = productos["PORCENTAJE_VENTAS"].cumsum()
    productos["ABC"] = productos["PORCENTAJE_ACUMULADO"].apply(clasificacion_abc)

    # ==========================================================
    # RANKING DE PRODUCTOS
    # ==========================================================
    productos["RANKING"] = (
        productos["TOTAL_VENTAS"].rank(method="dense", ascending=False).astype(int)
    )

    # ==========================================================
    # VENTAS POR MES
    # ==========================================================
    df_ventas["MES"] = df_ventas["FECHA"].dt.month.map(MESES)
    ventas_mes = df_ventas.groupby("MES")["TOTAL_VENTA"].sum().reset_index()
    ventas_mes["MES"] = pd.Categorical(ventas_mes["MES"], categories=ORDEN_MESES, ordered=True)
    ventas_mes = ventas_mes.sort_values("MES").reset_index(drop=True)

    return productos, ventas_mes, kpis
