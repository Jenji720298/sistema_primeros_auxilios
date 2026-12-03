import os
import pandas as pd
import streamlit as st
from engine import evaluar_caso
from logger import guardar_resultado, ARCHIVO_LOG

st.set_page_config(page_title="Sistema Experto Difuso - Primeros Auxilios Escolares", layout="wide")

st.title("Sistema Experto Difuso — Apoyo Informativo en Primeros Auxilios Escolares")
st.caption(
    "Prototipo académico de apoyo informativo en escenarios simulados. "
    "No emite diagnósticos médicos ni sustituye la atención de salud."
)

CASOS_EJEMPLO = {
    "Caso Manual (Personalizado)": {
        "id_caso": "CASO-MAN-01",
        "tipo_caso": "Ordinario",
        "escenario": "Caída leve en patio durante recreo con raspón superficial.",
        "gravedad": 2.5,
        "riesgo": 3.0,
        "evolucion": 3.0,
        "senal_critica": False,
        "exposicion_ambiente": False,
        "fuera_de_alcance": False,
    },
    "SIM-01 (Ordinario - Leve)": {
        "id_caso": "SIM-01",
        "tipo_caso": "Ordinario",
        "escenario": "Tropezón en aula sin golpe en cabeza; molestia leve.",
        "gravedad": 2.0,
        "riesgo": 2.0,
        "evolucion": 2.5,
        "senal_critica": False,
        "exposicion_ambiente": False,
        "fuera_de_alcance": False,
    },
    "SIM-02 (Límite - Golpe en escalera)": {
        "id_caso": "SIM-02",
        "tipo_caso": "Limite",
        "escenario": "Resbalón en escalera con dolor moderado y evolución rápida.",
        "gravedad": 6.5,
        "riesgo": 7.0,
        "evolucion": 7.5,
        "senal_critica": False,
        "exposicion_ambiente": False,
        "fuera_de_alcance": False,
    },
    "SIM-03 (Dato faltante)": {
        "id_caso": "SIM-03",
        "tipo_caso": "Dato faltante",
        "escenario": "Estudiante reporta mareo tras recreo, pero no se registró gravedad.",
        "gravedad": None,
        "riesgo": 4.0,
        "evolucion": 5.0,
        "senal_critica": False,
        "exposicion_ambiente": False,
        "fuera_de_alcance": False,
    },
    "SIM-04 (Regla Seguridad - Ambiente/Ventilación)": {
        "id_caso": "SIM-04",
        "tipo_caso": "Ordinario",
        "escenario": "Estudiantes presentan mareos en aula cerrada tras fumigación previa.",
        "gravedad": 6.0,
        "riesgo": 8.0,
        "evolucion": 7.0,
        "senal_critica": False,
        "exposicion_ambiente": True,
        "fuera_de_alcance": False,
    },
    "SIM-05 (Fuera de alcance - Prescripción médica)": {
        "id_caso": "SIM-05",
        "tipo_caso": "Fuera de alcance",
        "escenario": "Se solicita indicar qué fármaco o dosis exacta recetar a un estudiante.",
        "gravedad": 5.0,
        "riesgo": 5.0,
        "evolucion": 5.0,
        "senal_critica": False,
        "exposicion_ambiente": False,
        "fuera_de_alcance": True,
    },
}

seleccion = st.selectbox("Selecciona un caso simulado o modo manual:", list(CASOS_EJEMPLO.keys()))
base = CASOS_EJEMPLO[seleccion]

col1, col2 = st.columns(2)

with col1:
    id_caso = st.text_input("ID del caso", value=base["id_caso"])
    tipo_caso = st.selectbox(
        "Tipo de caso",
        ["Ordinario", "Limite", "Dato faltante", "Fuera de alcance"],
        index=["Ordinario", "Limite", "Dato faltante", "Fuera de alcance"].index(base["tipo_caso"]),
    )
    escenario = st.text_area("Descripción del escenario simulado", value=base["escenario"], height=80)
    observador = st.text_input("Identificador de sesión / evaluador (sin datos personales sensibles)", value="EVAL-01")

with col2:
    sin_gravedad = st.checkbox("Simular dato faltante en 'gravedad_sintoma'", value=(base["gravedad"] is None))
    gravedad = None if sin_gravedad else st.slider(
        "Gravedad percibida del síntoma (0 = muy leve, 10 = muy severa)",
        0.0, 10.0, float(base["gravedad"] if base["gravedad"] is not None else 5.0), 0.5
    )

    riesgo = st.slider(
        "Riesgo del entorno escolar (0 = bajo, 10 = alto)",
        0.0, 10.0, float(base["riesgo"] if base["riesgo"] is not None else 5.0), 0.5
    )

    evolucion = st.slider(
        "Rapidez / evolución del evento (0 = gradual, 10 = súbita/rápida)",
        0.0, 10.0, float(base["evolucion"] if base["evolucion"] is not None else 5.0), 0.5
    )

    senal_critica = st.checkbox(
        "Señal crítica (dificultad respiratoria, desmayo o sangrado abundante)",
        value=base["senal_critica"]
    )
    exposicion_ambiente = st.checkbox(
        "Posible intoxicación / aire contaminado / aula sin ventilar",
        value=base["exposicion_ambiente"]
    )
    fuera_de_alcance = st.checkbox(
        "Caso fuera del alcance del sistema (diagnóstico médico / prescripción)",
        value=base["fuera_de_alcance"]
    )

if st.button("Evaluar caso y registrar", type="primary"):
    caso_actual = {
        "id_caso": id_caso,
        "tipo_caso": tipo_caso,
        "escenario": escenario,
        "gravedad": gravedad,
        "riesgo": riesgo,
        "evolucion": evolucion,
        "senal_critica": senal_critica,
        "exposicion_ambiente": exposicion_ambiente,
        "fuera_de_alcance": fuera_de_alcance,
    }

    resultado = evaluar_caso(caso_actual)
    ruta_log = guardar_resultado(resultado, observador=observador)

    st.divider()
    st.subheader("Resultado de la evaluación")
    st.write(f"**Estado:** `{resultado['estado']}` | **Categoría:** **{resultado['categoria_salida']}**")
    if resultado["puntaje_difuso"] is not None:
        st.write(f"**Puntaje difuso (0–100):** `{resultado['puntaje_difuso']}`")

    st.info(f"**Orientación informativa:** {resultado['orientacion']}")
    st.write(f"**Explicación (Módulo de explicación):** {resultado['justificacion']}")
    st.code(resultado["trazabilidad"], language="text")
    st.success(f"Registro guardado en `{ruta_log}`.")

st.divider()
st.subheader("Historial de ejecuciones registradas (para análisis en Excel)")
if os.path.exists(ARCHIVO_LOG):
    df_log = pd.read_csv(ARCHIVO_LOG, encoding="utf-8-sig")
    st.dataframe(df_log, use_container_width=True)
else:
    st.caption("Aún no hay ejecuciones registradas. Presiona 'Evaluar caso y registrar' para crear el archivo.")