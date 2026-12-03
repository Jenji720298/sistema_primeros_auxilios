from datetime import datetime
import os
import pandas as pd

ARCHIVO_LOG = "registro_pruebas.csv"


def guardar_resultado(resultado: dict, observador: str = "Prueba") -> str:
    fila = {
        "fecha_hora": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "observador": observador,
        "id_caso": resultado.get("id_caso", ""),
        "tipo_caso": resultado.get("tipo_caso", ""),
        "estado": resultado.get("estado", ""),
        "categoria_salida": resultado.get("categoria_salida", ""),
        "puntaje_difuso": resultado.get("puntaje_difuso", ""),
        "orientacion": resultado.get("orientacion", ""),
        "justificacion": resultado.get("justificacion", ""),
        "trazabilidad": resultado.get("trazabilidad", ""),
    }

    df_nuevo = pd.DataFrame([fila])

    if os.path.exists(ARCHIVO_LOG):
        df_nuevo.to_csv(ARCHIVO_LOG, mode="a", header=False, index=False, encoding="utf-8-sig")
    else:
        df_nuevo.to_csv(ARCHIVO_LOG, mode="w", header=True, index=False, encoding="utf-8-sig")

    return ARCHIVO_LOG