/**
 * Base de conocimiento cargada desde base_conocimiento.json (archivo separado y
 * editable, RNF6). El motor no contiene reglas ni funciones de pertenencia.
 */
import base from "./base_conocimiento.json";
import { interpMembership, trapmf, trimf } from "./difuso";
import type { Condicion } from "./tipos";

export type TipoFuncion = "trimf" | "trapmf";

export interface DefinicionConjunto {
  tipo: TipoFuncion;
  params: number[];
}

export interface DefinicionVariable {
  rango: [number, number];
  conjuntos: Record<string, DefinicionConjunto>;
}

export interface DefinicionEmergencia {
  codigo: string;
  nombre: string;
  campos: string[];
  requeridos: string[];
}

export interface ReglaSeguridadDef {
  id: string;
  descripcion: string;
  condicion?: Condicion;
  consecuente: string;
  umbral: number;
  orientacion: string;
}

export interface BaseConocimiento {
  version: string;
  fuente: string;
  nota: string;
  salida: { nombre: string; rango: [number, number]; conjuntos: Record<string, DefinicionConjunto> };
  etiquetas: Record<string, string>;
  emergencias: DefinicionEmergencia[];
  variables: Record<string, DefinicionVariable>;
  reglas_difusas: { id: string; condicion: Condicion; consecuente: string }[];
  reglas_seguridad: ReglaSeguridadDef[];
  mensajes: Record<string, string>;
  aviso_permanente: string;
}

export const KNOWLEDGE = base as unknown as BaseConocimiento;

/** Universo de la variable de salida (0..100, paso 1). */
export const UNIVERSO_SALIDA: number[] = Array.from(
  { length: KNOWLEDGE.salida.rango[1] - KNOWLEDGE.salida.rango[0] + 1 },
  (_, i) => KNOWLEDGE.salida.rango[0] + i,
);

export function funcionPertenencia(variable: string, termino: string, x: number): number {
  const def = KNOWLEDGE.variables[variable]?.conjuntos[termino];
  if (!def) return 0;
  return def.tipo === "trapmf"
    ? trapmf(x, def.params as [number, number, number, number])
    : trimf(x, def.params as [number, number, number]);
}

export function vectorPertenencia(variable: string, termino: string): number[] {
  const rango = KNOWLEDGE.variables[variable]?.rango ?? [0, 10];
  const paso = (rango[1] - rango[0]) / 20;
  return Array.from({ length: 21 }, (_, i) =>
    funcionPertenencia(variable, termino, rango[0] + i * paso),
  );
}

export function vectorSalida(consecuente: string): number[] {
  return UNIVERSO_SALIDA.map((y) => {
    const def = KNOWLEDGE.salida.conjuntos[consecuente];
    return def.tipo === "trapmf"
      ? trapmf(y, def.params as [number, number, number, number])
      : trimf(y, def.params as [number, number, number]);
  });
}

export function interpolarConjunto(
  consecuente: string,
  universo: number[],
): number[] {
  const baseMf = vectorSalida(consecuente);
  return universo.map((y) => interpMembership(UNIVERSO_SALIDA, baseMf, y));
}

export function emergenciaPorCodigo(codigo: string): DefinicionEmergencia | undefined {
  return KNOWLEDGE.emergencias.find((e) => e.codigo === codigo);
}
