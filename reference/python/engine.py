from knowledge import construir_sistema_difuso, REGLAS_SEGURIDAD, MENSAJES_ORIENTACION


def evaluar_caso(caso: dict) -> dict:
    """
    caso esperado:
    {
        "id_caso": str,
        "tipo_caso": str,  # "Ordinario", "Limite", "Dato faltante", "Fuera de alcance"
        "escenario": str,
        "gravedad": float | None,
        "riesgo": float | None,
        "evolucion": float | None,
        "senal_critica": bool,
        "exposicion_ambiente": bool,
        "fuera_de_alcance": bool,
    }
    """
    id_caso = caso.get("id_caso", "CASO-SIN-ID")
    tipo_caso = caso.get("tipo_caso", "Ordinario")

    # 1. Verificar si está fuera del alcance del sistema
    if caso.get("fuera_de_alcance", False):
        return {
            "id_caso": id_caso,
            "tipo_caso": tipo_caso,
            "estado": "FUERA_DE_ALCANCE",
            "categoria_salida": "Derivación / Fuera de alcance",
            "puntaje_difuso": None,
            "orientacion": (
                "Este escenario se encuentra fuera del alcance informativo del prototipo "
                "(por ejemplo, solicitud de diagnóstico médico definitivo, receta/medicación "
                "o maniobra clínica especializada). Consulte directamente con personal de salud "
                "o protocolos oficiales."
            ),
            "justificacion": (
                "El caso fue marcado fuera del alcance delimitado del sistema experto "
                "informativo para evitar recomendaciones improcedentes."
            ),
            "trazabilidad": "Regla de alcance: fuera_de_alcance=True -> Sin inferencia difusa.",
        }

    # 2. Verificar datos faltantes
    faltantes = []
    for campo in ["gravedad", "riesgo", "evolucion"]:
        if caso.get(campo) is None:
            faltantes.append(campo)

    if len(faltantes) > 0:
        return {
            "id_caso": id_caso,
            "tipo_caso": tipo_caso,
            "estado": "DATOS_FALTANTES",
            "categoria_salida": "Información insuficiente",
            "puntaje_difuso": None,
            "orientacion": (
                f"Información insuficiente para emitir una orientación completa. "
                f"Faltan completar los siguientes datos: {', '.join(faltantes)}. "
                f"Complete los datos faltantes o aplique observación preventiva y aviso a la "
                f"brigada escolar si existe malestar."
            ),
            "justificacion": (
                f"Se detectaron campos sin valor ({', '.join(faltantes)}). "
                f"El sistema detiene la inferencia difusa para no inferir sobre datos ausentes."
            ),
            "trazabilidad": f"Validación de completitud -> Campos faltantes: {faltantes}.",
        }

    # 3. Reglas de seguridad prioritarias (independientes del puntaje difuso)
    if caso.get("senal_critica", False):
        regla = REGLAS_SEGURIDAD[0]
        return {
            "id_caso": id_caso,
            "tipo_caso": tipo_caso,
            "estado": "REGLA_SEGURIDAD",
            "categoria_salida": "Prioritaria (Seguridad)",
            "puntaje_difuso": None,
            "orientacion": regla["orientacion"],
            "justificacion": regla["justificacion"],
            "trazabilidad": f"Activada {regla['id']} | Entradas: {caso}",
        }

    if caso.get("exposicion_ambiente", False):
        regla = REGLAS_SEGURIDAD[1]
        return {
            "id_caso": id_caso,
            "tipo_caso": tipo_caso,
            "estado": "REGLA_SEGURIDAD",
            "categoria_salida": "Prioritaria (Ambiente/Seguridad)",
            "puntaje_difuso": None,
            "orientacion": regla["orientacion"],
            "justificacion": regla["justificacion"],
            "trazabilidad": f"Activada {regla['id']} | Entradas: {caso}",
        }

    # 4. Inferencia difusa Mamdani
    _, _, _, _, simulador = construir_sistema_difuso()
    g = float(caso["gravedad"])
    r = float(caso["riesgo"])
    e = float(caso["evolucion"])

    simulador.input["gravedad_sintoma"] = g
    simulador.input["riesgo_entorno"] = r
    simulador.input["tiempo_evolucion"] = e
    simulador.compute()

    puntaje = round(float(simulador.output["nivel_orientacion"]), 2)

    if puntaje < 40:
        categoria = "Básica"
    elif puntaje < 70:
        categoria = "Intermedia"
    else:
        categoria = "Prioritaria"

    clave_mensaje = categoria.lower()
    orientacion_texto = MENSAJES_ORIENTACION[clave_mensaje]

    justificacion_texto = (
        f"El motor difuso Mamdani evaluó gravedad={g}, riesgo_entorno={r} y "
        f"tiempo_evolucion={e}, obteniendo un nivel de orientación de {puntaje}/100 "
        f"({categoria})."
    )

    trazabilidad_texto = (
        f"Mamdani scikit-fuzzy -> gravedad={g}, riesgo={r}, evolucion={e} => "
        f"salida={puntaje} ({categoria})."
    )

    return {
        "id_caso": id_caso,
        "tipo_caso": tipo_caso,
        "estado": "INFERENCIA_DIFUSA",
        "categoria_salida": categoria,
        "puntaje_difuso": puntaje,
        "orientacion": orientacion_texto,
        "justificacion": justificacion_texto,
        "trazabilidad": trazabilidad_texto,
    }