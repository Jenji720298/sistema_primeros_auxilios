import numpy as np
import skfuzzy as fuzz
from skfuzzy import control as ctrl


def construir_sistema_difuso():
    # 1. Definir universos (rangos de 0 a 10 para entradas, 0 a 100 para salida)
    gravedad = ctrl.Antecedent(np.arange(0, 10.1, 0.5), "gravedad_sintoma")
    riesgo = ctrl.Antecedent(np.arange(0, 10.1, 0.5), "riesgo_entorno")
    evolucion = ctrl.Antecedent(np.arange(0, 10.1, 0.5), "tiempo_evolucion")

    orientacion = ctrl.Consequent(np.arange(0, 100.1, 1.0), "nivel_orientacion")

    # 2. Funciones de pertenencia (triangulares y trapezoidales simples)
    gravedad["baja"] = fuzz.trapmf(gravedad.universe, [0, 0, 2.5, 4.5])
    gravedad["media"] = fuzz.trimf(gravedad.universe, [3.0, 5.5, 8.0])
    gravedad["alta"] = fuzz.trapmf(gravedad.universe, [6.5, 8.0, 10, 10])

    riesgo["bajo"] = fuzz.trapmf(riesgo.universe, [0, 0, 2.5, 4.5])
    riesgo["medio"] = fuzz.trimf(riesgo.universe, [3.0, 5.5, 8.0])
    riesgo["alto"] = fuzz.trapmf(riesgo.universe, [6.5, 8.0, 10, 10])

    evolucion["gradual"] = fuzz.trapmf(evolucion.universe, [0, 0, 3.0, 5.0])
    evolucion["reciente"] = fuzz.trimf(evolucion.universe, [3.5, 6.0, 8.5])
    evolucion["subita"] = fuzz.trapmf(evolucion.universe, [7.0, 8.5, 10, 10])

    orientacion["basica"] = fuzz.trapmf(orientacion.universe, [0, 0, 25, 45])
    orientacion["intermedia"] = fuzz.trimf(orientacion.universe, [30, 55, 75])
    orientacion["prioritaria"] = fuzz.trapmf(orientacion.universe, [65, 80, 100, 100])

    # 3. Reglas difusas tipo Mamdani ("SI ... ENTONCES ...")
    reglas = [
        ctrl.Rule(gravedad["baja"] & riesgo["bajo"], orientacion["basica"]),
        ctrl.Rule(gravedad["baja"] & riesgo["medio"] & evolucion["gradual"], orientacion["basica"]),
        ctrl.Rule(gravedad["media"] & riesgo["bajo"] & evolucion["gradual"], orientacion["intermedia"]),
        ctrl.Rule(gravedad["media"] & riesgo["medio"], orientacion["intermedia"]),
        ctrl.Rule(gravedad["baja"] & riesgo["alto"] & evolucion["subita"], orientacion["intermedia"]),
        ctrl.Rule(gravedad["media"] & riesgo["alto"], orientacion["prioritaria"]),
        ctrl.Rule(gravedad["alta"] & riesgo["medio"], orientacion["prioritaria"]),
        ctrl.Rule(gravedad["alta"] & riesgo["alto"], orientacion["prioritaria"]),
        ctrl.Rule(gravedad["alta"] & evolucion["subita"], orientacion["prioritaria"]),
        ctrl.Rule(riesgo["alto"] & evolucion["subita"] & gravedad["media"], orientacion["prioritaria"]),
    ]

    sistema_ctrl = ctrl.ControlSystem(reglas)
    simulador = ctrl.ControlSystemSimulation(sistema_ctrl)
    return gravedad, riesgo, evolucion, orientacion, simulador


# Reglas de seguridad independientes (no dependen de promedios difusos)
REGLAS_SEGURIDAD = [
    {
        "id": "SEG-01",
        "condicion": "dificultad_respiratoria_o_desmayo",
        "alerta": "ALERTA PRIORITARIA DE SEGURIDAD",
        "orientacion": (
            "Activar de inmediato el protocolo institucional de emergencia escolar y "
            "solicitar apoyo médico/servicio de salud. Mantener al estudiante acompañado, "
            "sin aglomeraciones, y no administrar medicamentos ni alimentos por vía oral. "
            "(Orientación informativa; no reemplaza atención médica)."
        ),
        "justificacion": (
            "Se activó la regla de seguridad SEG-01 por señal crítica reportada "
            "(dificultad respiratoria, pérdida de conciencia/desmayo o sangrado abundante)."
        ),
    },
    {
        "id": "SEG-02",
        "condicion": "posible_intoxicacion_o_aire_contaminado",
        "alerta": "ALERTA PRIORITARIA POR EXPOSICIÓN / AMBIENTE",
        "orientacion": (
            "Retirar de inmediato a los estudiantes del área o aula potencialmente "
            "contaminada, buscar ventilación segura al aire libre, notificar a la dirección/brigada "
            "y coordinar evaluación sanitaria sin demora. "
            "(Orientación informativa; no constituye diagnóstico médico)."
        ),
        "justificacion": (
            "Se activó la regla de seguridad SEG-02 por reporte de exposición a sustancias, "
            "humos/fumigación o malestar múltiple en un espacio cerrado."
        ),
    },
]

MENSAJES_ORIENTACION = {
    "basica": (
        "Orientación inicial de baja prioridad: mantener calma, ubicar al estudiante en un "
        "lugar seguro y ventilado, aplicar medidas básicas de primeros auxilios escolares "
        "según protocolo institucional y registrar el evento para seguimiento."
    ),
    "intermedia": (
        "Orientación de atención reforzada: suspender actividad física, vigilar evolución de "
        "síntomas de forma continua, notificar a la brigada/responsable escolar y contactar "
        "a la familia o al establecimiento de salud cercano si los síntomas persisten o aumentan."
    ),
    "prioritaria": (
        "Orientación prioritaria: tratar el caso como de alta prioridad dentro del protocolo "
        "escolar, activar aviso inmediato a los responsables/brigada y coordinar atención "
        "médica especializada a la brevedad."
    ),
}