# Distribuidora IA — App Web

App web que reproduce el pipeline de tus notebooks (**Distribuidora_Analisisproductos.ipynb** y
**Distribuidora_ModeloIA.ipynb**) como una aplicación de dos partes:

- **backend/** — API en Python con **FastAPI**. Contiene, tal cual, la lógica de limpieza,
  KPIs, K-Means, Random Forest y Apriori de tus notebooks, adaptada para recibir el Excel
  por HTTP en vez de `files.upload()` de Colab.
- **frontend/** — App en **React + Vite** con las 5 etapas del diagrama: Recolección,
  Limpieza, Análisis, Módulo de IA y Resultados.

No se eliminó ninguna fórmula, umbral ni configuración de modelo de tus notebooks — solo se
reorganizó el código en funciones reutilizables. La única corrección real fue en
`generar_recomendacion` (ver comentario en `backend/app/pipeline/classification.py`): en el
notebook comparaba la predicción categórica del Random Forest contra números, así que nunca
generaba texto; aquí compara contra las mismas categorías que predice el modelo.

## Estructura

```
distribuidora-app/
├── backend/
│   ├── app/
│   │   ├── main.py                 # App FastAPI + CORS
│   │   ├── state.py                # Guarda resultados por run_id (para descargas)
│   │   ├── routers/pipeline.py     # Endpoints /api/pipeline/...
│   │   ├── pipeline/
│   │   │   ├── cleaning.py         # Notebook Analisisproductos: limpieza + KPIs + features
│   │   │   ├── clustering.py       # Notebook ModeloIA: K-Means
│   │   │   ├── classification.py   # Notebook ModeloIA: Random Forest + alertas
│   │   │   ├── association.py      # Notebook ModeloIA: Apriori (venta cruzada)
│   │   │   └── runner.py           # Encadena todo el pipeline
│   │   └── utils/serialization.py  # DataFrame -> JSON seguro (maneja NaN, categorías, etc.)
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── pages/       # UploadStage, CleaningStage, AnalysisStage, AIStage, ResultsStage
    │   ├── components/  # StageNav, Panel, KpiCard, DataTable, Badge
    │   └── api/client.js
    └── package.json
```

## Cómo correrlo en VS Code

Abre la carpeta `distribuidora-app` en VS Code y usa **dos terminales** (Terminal → Nueva
terminal), una para el backend y otra para el frontend.

### 1. Backend (FastAPI)

> **Compatibilidad:** el proyecto está probado para **Python 3.13.x**. Las versiones de
> `numpy`/`pandas`/`scikit-learn` de los notebooks originales (numpy 1.26, scikit-learn <1.6)
> **no tienen wheels para 3.13**, así que `requirements.txt` pide versiones mínimas más nuevas
> (numpy ≥2.1, scikit-learn ≥1.6, pandas ≥2.2.3) que sí lo soportan. La única línea de código
> que tuvo que ajustarse por esto fue `basket.applymap(...)` → `basket.map(...)` en
> `association.py` (Apriori), porque `applymap` está obsoleto desde pandas 2.1. El resto de la
> lógica es idéntica a los notebooks.

```bash
cd backend
python3.13 -m venv .venv

# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Verifica que quedó arriba entrando a **http://localhost:8000/api/health** (debe responder
`{"status":"ok"}`) o a la documentación interactiva en **http://localhost:8000/docs**.

### 2. Frontend (React + Vite)

En otra terminal:

```bash
cd frontend
npm install
cp .env.example .env   # en Windows: copy .env.example .env
npm run dev
```

Abre **http://localhost:5173**. Sube tu Excel de ventas históricas (columnas: `FECHA`,
`CLIENTE`, `PRODUCTO`, `CANTIDAD`, `TOTAL_VENTA`) y el pipeline completo corre automáticamente.

## Extensiones recomendadas de VS Code

- Python (ms-python.python)
- Pylance
- ES7+ React/Redux/React-Native snippets
- ESLint

## Notas sobre el flujo de datos

- El Excel se sube **una sola vez por sesión**; el backend lo procesa en memoria (no lo guarda
  en disco) y devuelve todo el resultado en una sola respuesta JSON.
- Como confirmaste que el archivo de Apriori es el mismo Excel de ventas históricas, el módulo
  de venta cruzada reutiliza el DataFrame ya generado en la etapa de limpieza (con
  `ID_VENTA`, `PRODUCTO`, `CANTIDAD`) en vez de pedir un segundo archivo.
- Los Excel de resultados (`Analisis_Productos.xlsx`, `Datos_Completos_Ventas.xlsx`) se generan
  bajo demanda en la etapa de Resultados, usando un `run_id` que identifica la última ejecución
  en memoria del servidor.
- Los umbrales de Apriori (soporte y confianza mínimos) se pueden recalcular desde la interfaz
  sin volver a subir el archivo ni re-entrenar los otros modelos.

## Siguientes pasos sugeridos (opcionales)

- Persistir resultados en disco o base de datos si vas a tener varios usuarios a la vez.
- Agregar autenticación si la app va a desplegarse fuera de tu red local.
- Dockerizar backend y frontend para desplegar en un servidor.
"# Comercializadora" 
