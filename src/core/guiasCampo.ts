/** Preguntas y referencias para ayudar a completar cada campo del informe. */
export interface GuiaCampo {
  pregunta: string;
  referencia: string;
}

export const GUIAS_CAMPOS: Record<string, GuiaCampo> = {
  dolor: {
    pregunta: "¿Cuánto dolor reporta el estudiante?",
    referencia: "0 = sin dolor · 2–3 = leve · 5 = moderado · 8–10 = intenso",
  },
  deformidad_hinchazon: {
    pregunta: "¿Hay deformidad o hinchazón visible en la zona?",
    referencia: "0 = ninguna · 5 = moderada · 8–10 = marcada",
  },
  movimiento: {
    pregunta: "¿Puede mover la zona afectada con normalidad?",
    referencia: "0 = no puede moverla · 5 = limitada · 10 = normal",
  },
  sangrado: {
    pregunta: "¿Cuánta sangre se observa?",
    referencia: "0–2 = escaso · 5 = moderado · 8–10 = abundante",
  },
  profundidad: {
    pregunta: "Qué tan profunda es la herida?",
    referencia: "0–2 = superficial (raspón) · 5 = media · 8–10 = profunda",
  },
  sangrado_tras_presionar: {
    pregunta: "Tras presionar con gasa limpia, ¿continúa el sangrado?",
    referencia: "0 = no · 5 = parcial · 10 = sí, continúa",
  },
  conciencia_golpe: {
    pregunta: "¿Cómo responde el estudiante después del golpe?",
    referencia: "0–2 = alerta · 4–6 = somnoliento o confundido · 8–10 = inconsciente",
  },
  vomitos: {
    pregunta: "¿Ha tenido vómitos tras el golpe?",
    referencia: "0 = ninguno · 5 = pocos · 8–10 = repetidos",
  },
  dolor_cabeza: {
    pregunta: "¿Qué intensidad tiene el dolor de cabeza?",
    referencia: "0–2 = leve · 5 = moderado · 8–10 = intenso",
  },
  sintomas_respiratorios: {
    pregunta: "¿Presenta dificultad o molestia al respirar?",
    referencia: "0 = ninguno · 2–4 = leve · 8–10 = grave (prioridad alta)",
  },
  conciencia_intoxicacion: {
    pregunta: "¿Cómo está el nivel de conciencia del estudiante?",
    referencia: "0–2 = alerta · 4–6 = somnoliento · 8–10 = inconsciente",
  },
  personas_afectadas: {
    pregunta: "¿Cuántas personas presentan síntomas?",
    referencia: "0–30: pocas (0–7) · varias (10–18) · muchas (20–30)",
  },
};

export const GUIA_GENERAL = {
  titulo: "¿Qué debo ingresar?",
  texto:
    "Observa al estudiante sin moverlo si hay dolor fuerte o golpe en la cabeza. " +
    "Cada barra va de 0 a 10 (personas afectadas va de 0 a 30). " +
    "Marca «Sin dato registrado» si no pudiste observar ese dato: el sistema derivará el caso " +
    "y no le asignará prioridad baja.",
};

export const IMAGENES_EMERGENCIA: Record<string, { src: string; alt: string; descripcion: string }> = {
  caida: {
    src: "/emergencias/caida.svg",
    alt: "Ilustración de una caída",
    descripcion: "Caída o golpe: revisa dolor, deformidad y capacidad de movimiento.",
  },
  herida: {
    src: "/emergencias/herida.svg",
    alt: "Ilustración de una herida con vendaje",
    descripcion: "Herida: revisa sangrado, profundidad y si continúa tras presionar.",
  },
  golpe_cabeza: {
    src: "/emergencias/golpe_cabeza.svg",
    alt: "Ilustración de un golpe en la cabeza",
    descripcion: "Golpe en la cabeza: revisa conciencia, vómitos y dolor de cabeza.",
  },
  intoxicacion: {
    src: "/emergencias/intoxicacion.svg",
    alt: "Ilustración de advertencia por intoxicación",
    descripcion: "Intoxicación: revisa respiración, conciencia y personas afectadas.",
  },
};
