/** Contratos compartidos del dominio. Sin dependencias de frameworks. */

export type TipoCaso =
  | "Ordinario"
  | "Limite"
  | "Dato faltante"
  | "Fuera de alcance";

export interface Caso {
  id_caso: string;
  tipo_caso: TipoCaso;
  escenario: string;
  gravedad: number | null;
  riesgo: number | null;
  evolucion: number | null;
  senal_critica: boolean;
  exposicion_ambiente: boolean;
  fuera_de_alcance: boolean;
}

export type Estado =
  | "FUERA_DE_ALCANCE"
  | "REGLA_SEGURIDAD"
  | "DATOS_FALTANTES"
  | "INFERENCIA_DIFUSA";

export type CodigoCategoria =
  | "basica"
  | "intermedia"
  | "prioritaria"
  | "derivacion"
  | "insuficiente"
  | "seguridad"
  | "seguridad_ambiente";

export type Origen =
  | "mamdani"
  | "cobertura"
  | "regla_seguridad"
  | "alcance"
  | "validacion";

export interface Resultado {
  id_caso: string;
  tipo_caso: TipoCaso;
  estado: Estado;
  categoria_salida: string;
  codigo_categoria: CodigoCategoria;
  puntaje_difuso: number | null;
  orientacion: string;
  justificacion: string;
  trazabilidad: string;
  origen: Origen;
}

export interface RegistroHistorial {
  id: number;
  fecha_hora: string;
  observador: string;
  id_caso: string;
  tipo_caso: string;
  estado: string;
  categoria_salida: string;
  puntaje_difuso: number | null;
  gravedad: number | null;
  riesgo: number | null;
  evolucion: number | null;
  senal_critica: boolean;
  exposicion_ambiente: boolean;
  fuera_de_alcance: boolean;
  orientacion: string;
  justificacion: string;
  trazabilidad: string;
}
