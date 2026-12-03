/**
 * Base de conocimiento: universos, funciones de pertenencia, reglas difusas Mamdani,
 * reglas de seguridad y textos de orientación.
 * Es la contraparte de knowledge.py del proyecto original.
 */
import { defuzzCentroid, trapmf, trimf } from "./difuso";
import type { CodigoCategoria } from "./tipos";

export const UNIVERSO_ENTRADA: number[] = Array.from(
  { length: 21 },
  (_, i) => i * 0.5,
);
export const UNIVERSO_SALIDA: number[] = Array.from(
  { length: 101 },
  (_, i) => i,
);

type FuncionPertenencia = (x: number) => number;
type Terminos = Record<string, FuncionPertenencia>;

export const TERMINOS: Record<string, Terminos> = {
  gravedad_sintoma: {
    baja: (x) => trapmf(x, [0, 0, 2.5, 4.5]),
    media: (x) => trimf(x, [3.0, 5.5, 8.0]),
    alta: (x) => trapmf(x, [6.5, 8.0, 10, 10]),
  },
  riesgo_entorno: {
    bajo: (x) => trapmf(x, [0, 0, 2.5, 4.5]),
    medio: (x) => trimf(x, [3.0, 5.5, 8.0]),
    alto: (x) => trapmf(x, [6.5, 8.0, 10, 10]),
  },
  tiempo_evolucion: {
    gradual: (x) => trapmf(x, [0, 0, 3.0, 5.0]),
    reciente: (x) => trimf(x, [3.5, 6.0, 8.5]),
    subita: (x) => trapmf(x, [7.0, 8.5, 10, 10]),
  },
  nivel_orientacion: {
    basica: (x) => trapmf(x, [0, 0, 25, 45]),
    intermedia: (x) => trimf(x, [30, 55, 75]),
    prioritaria: (x) => trapmf(x, [65, 80, 100, 100]),
  },
};

export interface Antecedente {
  variable: "gravedad_sintoma" | "riesgo_entorno" | "tiempo_evolucion";
  termino: string;
}

export interface ReglaDifusa {
  id: string;
  antecedentes: Antecedente[];
  consecuente: "basica" | "intermedia" | "prioritaria";
}

/** Las 10 reglas originales, en el mismo orden que knowledge.py. */
export const REGLAS_DIFUSAS: ReglaDifusa[] = [
  { id: "R01", antecedentes: [{ variable: "gravedad_sintoma", termino: "baja" }, { variable: "riesgo_entorno", termino: "bajo" }], consecuente: "basica" },
  { id: "R02", antecedentes: [{ variable: "gravedad_sintoma", termino: "baja" }, { variable: "riesgo_entorno", termino: "medio" }, { variable: "tiempo_evolucion", termino: "gradual" }], consecuente: "basica" },
  { id: "R03", antecedentes: [{ variable: "gravedad_sintoma", termino: "media" }, { variable: "riesgo_entorno", termino: "bajo" }, { variable: "tiempo_evolucion", termino: "gradual" }], consecuente: "intermedia" },
  { id: "R04", antecedentes: [{ variable: "gravedad_sintoma", termino: "media" }, { variable: "riesgo_entorno", termino: "medio" }], consecuente: "intermedia" },
  { id: "R05", antecedentes: [{ variable: "gravedad_sintoma", termino: "baja" }, { variable: "riesgo_entorno", termino: "alto" }, { variable: "tiempo_evolucion", termino: "subita" }], consecuente: "intermedia" },
  { id: "R06", antecedentes: [{ variable: "gravedad_sintoma", termino: "media" }, { variable: "riesgo_entorno", termino: "alto" }], consecuente: "prioritaria" },
  { id: "R07", antecedentes: [{ variable: "gravedad_sintoma", termino: "alta" }, { variable: "riesgo_entorno", termino: "medio" }], consecuente: "prioritaria" },
  { id: "R08", antecedentes: [{ variable: "gravedad_sintoma", termino: "alta" }, { variable: "riesgo_entorno", termino: "alto" }], consecuente: "prioritaria" },
  { id: "R09", antecedentes: [{ variable: "gravedad_sintoma", termino: "alta" }, { variable: "tiempo_evolucion", termino: "subita" }], consecuente: "prioritaria" },
  { id: "R10", antecedentes: [{ variable: "riesgo_entorno", termino: "alto" }, { variable: "tiempo_evolucion", termino: "subita" }, { variable: "gravedad_sintoma", termino: "media" }], consecuente: "prioritaria" },
];

export interface ReglaSeguridad {
  id: string;
  condicion: string;
  alerta: string;
  categoria_salida: string;
  codigo: CodigoCategoria;
  orientacion: string;
  justificacion: string;
}

export const REGLAS_SEGURIDAD: ReglaSeguridad[] = [
  {
    id: "SEG-01",
    condicion: "dificultad_respiratoria_o_desmayo",
    alerta: "ALERTA PRIORITARIA DE SEGURIDAD",
    categoria_salida: "Prioritaria (Seguridad)",
    codigo: "seguridad",
    orientacion:
      "Activar de inmediato el protocolo institucional de emergencia escolar y " +
      "solicitar apoyo médico/servicio de salud. Mantener al estudiante acompañado, " +
      "sin aglomeraciones, y no administrar medicamentos ni alimentos por vía oral. " +
      "(Orientación informativa; no reemplaza atención médica).",
    justificacion:
      "Se activó la regla de seguridad SEG-01 por señal crítica reportada " +
      "(dificultad respiratoria, pérdida de conciencia/desmayo o sangrado abundante).",
  },
  {
    id: "SEG-02",
    condicion: "posible_intoxicacion_o_aire_contaminado",
    alerta: "ALERTA PRIORITARIA POR EXPOSICIÓN / AMBIENTE",
    categoria_salida: "Prioritaria (Ambiente/Seguridad)",
    codigo: "seguridad_ambiente",
    orientacion:
      "Retirar de inmediato a los estudiantes del área o aula potencialmente " +
      "contaminada, buscar ventilación segura al aire libre, notificar a la dirección/brigada " +
      "y coordinar evaluación sanitaria sin demora. " +
      "(Orientación informativa; no constituye diagnóstico médico).",
    justificacion:
      "Se activó la regla de seguridad SEG-02 por reporte de exposición a sustancias, " +
      "humos/fumigación o malestar múltiple en un espacio cerrado.",
  },
];

export const MENSAJES_ORIENTACION: Record<string, string> = {
  basica:
    "Orientación inicial de baja prioridad: mantener calma, ubicar al estudiante en un " +
    "lugar seguro y ventilado, aplicar medidas básicas de primeros auxilios escolares " +
    "según protocolo institucional y registrar el evento para seguimiento.",
  intermedia:
    "Orientación de atención reforzada: suspender actividad física, vigilar evolución de " +
    "síntomas de forma continua, notificar a la brigada/responsable escolar y contactar " +
    "a la familia o al establecimiento de salud cercano si los síntomas persisten o aumentan.",
  prioritaria:
    "Orientación prioritaria: tratar el caso como de alta prioridad dentro del protocolo " +
    "escolar, activar aviso inmediato a los responsables/brigada y coordinar atención " +
    "médica especializada a la brevedad.",
  derivacion:
    "Este escenario se encuentra fuera del alcance informativo del prototipo " +
    "(por ejemplo, solicitud de diagnóstico médico definitivo, receta/medicación " +
    "o maniobra clínica especializada). Consulte directamente con personal de salud " +
    "o protocolos oficiales.",
  insuficiente:
    "Información insuficiente para emitir una orientación completa. Complete los datos " +
    "faltantes o aplique observación preventiva y aviso a la brigada escolar si existe malestar.",
};

export const ETIQUETAS_CATEGORIA: Record<CodigoCategoria, string> = {
  basica: "Básica",
  intermedia: "Intermedia",
  prioritaria: "Prioritaria",
  derivacion: "Derivación / Fuera de alcance",
  insuficiente: "Información insuficiente",
  seguridad: "Prioritaria (Seguridad)",
  seguridad_ambiente: "Prioritaria (Ambiente/Seguridad)",
};

/** Centro de gravedad de un consecuente puro; usado por la regla de cobertura. */
export function centroideCategoria(
  codigo: "basica" | "intermedia" | "prioritaria",
): number {
  const mf = UNIVERSO_SALIDA.map((y) => TERMINOS.nivel_orientacion[codigo](y));
  return defuzzCentroid(UNIVERSO_SALIDA, mf);
}
