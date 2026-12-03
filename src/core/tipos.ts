/** Contratos del dominio, alineados con el informe (Tablas 1, 2 y 3). */

export type CodigoEmergencia = "caida" | "herida" | "golpe_cabeza" | "intoxicacion";
export type Prioridad = "baja" | "media" | "alta";
export type CodigoSalida = Prioridad | "derivacion" | "insuficiente";

export type Estado =
  | "FUERA_DE_ALCANCE"
  | "REGLA_SEGURIDAD"
  | "DATOS_FALTANTES"
  | "INFERENCIA_DIFUSA";

export interface Caso {
  emergencia: CodigoEmergencia | "";
  fuera_de_alcance: boolean;
  dolor: number | null;
  deformidad_hinchazon: number | null;
  movimiento: number | null;
  sangrado: number | null;
  profundidad: number | null;
  sangrado_tras_presionar: number | null;
  conciencia_golpe: number | null;
  vomitos: number | null;
  dolor_cabeza: number | null;
  sintomas_respiratorios: number | null;
  conciencia_intoxicacion: number | null;
  personas_afectadas: number | null;
}

export interface ReglaActivada {
  id: string;
  grado: number;
  consecuente: string;
}

export interface Resultado {
  emergencia: string;
  emergencia_codigo: string;
  estado: Estado;
  categoria_salida: string;
  codigo_salida: CodigoSalida;
  puntaje_difuso: number | null;
  orientacion: string;
  justificacion: string;
  trazabilidad: string;
  datos_entrada: Record<string, number | null>;
  reglas_activadas: ReglaActivada[];
  reglas_seguridad: ReglaActivada[];
  origen: "mamdani" | "cobertura" | "seguridad" | "derivacion" | "validacion";
}

export interface RegistroHistorial {
  id: number;
  fecha_hora: string;
  emergencia: string;
  estado: string;
  categoria_salida: string;
  puntaje_difuso: number | null;
  datos_caso: Record<string, number | null>;
  reglas_activadas: ReglaActivada[];
  orientacion: string;
  justificacion: string;
  trazabilidad: string;
}

export type Condicion = {
  variable?: string;
  termino?: string;
  op?: "and" | "or";
  antecedentes?: Condicion[];
};
