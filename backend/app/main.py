from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import pipeline

app = FastAPI(
    title="Distribuidora IA - API",
    description="API que expone el pipeline de análisis de productos y modelos de IA (K-Means, Random Forest, Apriori) usados por el dashboard.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pipeline.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
