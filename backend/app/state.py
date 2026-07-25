"""
Almacén simple en memoria para guardar los DataFrames resultantes de la
última ejecución del pipeline por sesión (run_id), y así poder generar
los Excel de descarga (equivalentes a los .to_excel() de los notebooks)
sin tener que reprocesar todo.

Para una app de un solo usuario / uso local esto es suficiente. Si más
adelante se necesita multiusuario persistente, esto se reemplaza por
una base de datos o almacenamiento en disco por sesión.
"""

from typing import Dict
import pandas as pd

_STORE: Dict[str, Dict[str, pd.DataFrame]] = {}


def guardar(run_id: str, dataframes: Dict[str, pd.DataFrame]) -> None:
    _STORE[run_id] = dataframes


def obtener(run_id: str) -> Dict[str, pd.DataFrame] | None:
    return _STORE.get(run_id)
