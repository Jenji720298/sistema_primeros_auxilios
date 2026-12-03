"""Genera fixtures dorados ejecutando el motor Python ORIGINAL (sin modificar).

Uso (en Windows, con el venv original disponible):
  $env:PYTHONPATH = "<raiz del proyecto>\\.venv\\Lib\\site-packages"
  python reference/generar_fixtures.py

Solo se guardan las combinaciones que el motor original evalúa sin excepción.
Los casos que fallaban en el original se cubren con pruebas explícitas en tests/motor.test.ts.
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ / "python"))

from engine import evaluar_caso  # noqa: E402


def construir_caso(g, r, e):
    return {
        "id_caso": "GOLDEN",
        "tipo_caso": "Ordinario",
        "escenario": " fixture generado automáticamente",
        "gravedad": float(g),
        "riesgo": float(r),
        "evolucion": float(e),
        "senal_critica": False,
        "exposicion_ambiente": False,
        "fuera_de_alcance": False,
    }


def main():
    casos = []
    fallidos = 0
    for g in range(11):
        for r in range(11):
            for e in range(11):
                try:
                    resultado = evaluar_caso(construir_caso(g, r, e))
                except Exception:
                    fallidos += 1
                    continue
                casos.append(
                    {
                        "gravedad": float(g),
                        "riesgo": float(r),
                        "evolucion": float(e),
                        "puntaje": resultado["puntaje_difuso"],
                        "categoria": resultado["categoria_salida"],
                    }
                )

    destino = RAIZ.parent / "tests" / "fixtures" / "python_golden.json"
    contenido = {
        "descripcion": "Salidas del motor Python original sobre el barrido entero 0..10 (paso 1)",
        "fuente": "reference/python/engine.py + knowledge.py (copia sin modificar)",
        "total_evaluados": len(casos),
        "total_omitidos_por_error_original": fallidos,
        "casos": casos,
    }
    destino.write_text(
        json.dumps(contenido, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(
        f"fixtures: {len(casos)} correctos, {fallidos} omitidos -> "
        f"{destino.relative_to(RAIZ.parent)}"
    )


if __name__ == "__main__":
    main()
