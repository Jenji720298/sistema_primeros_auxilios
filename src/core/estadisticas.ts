/** Agregaciones del historial y exportación CSV (RF8). Funciones puras y testeables. */
import type { ReglaActivada, RegistroHistorial } from "./tipos";

export interface Conteo {
  nombre: string;
  total: number;
}

export interface Resumen {
  total: number;
  porEmergencia: Conteo[];
  porCategoria: Conteo[];
  reglasFrecuentes: Conteo[];
}

function contar(valores: string[]): Conteo[] {
  const mapa = new Map<string, number>();
  for (const valor of valores) {
    const nombre = valor.trim() || "Sin dato";
    mapa.set(nombre, (mapa.get(nombre) ?? 0) + 1);
  }
  return Array.from(mapa, ([nombre, total]) => ({ nombre, total })).sort(
    (a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre),
  );
}

export function resumir(filas: RegistroHistorial[]): Resumen {
  const reglas: string[] = [];
  for (const fila of filas) {
    for (const regla of (fila.reglas_activadas ?? []) as ReglaActivada[]) {
      if (regla?.id) reglas.push(regla.id);
    }
  }
  return {
    total: filas.length,
    porEmergencia: contar(filas.map((f) => f.emergencia)),
    porCategoria: contar(filas.map((f) => f.categoria_salida)),
    reglasFrecuentes: contar(reglas).slice(0, 8),
  };
}

/** Escapa comillas y neutraliza fórmulas de Excel (celdas que empiezan con = + - @). */
function celda(valor: unknown): string {
  let texto = valor === null || valor === undefined ? "" : String(valor);
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

export function filasACsv(filas: RegistroHistorial[]): string {
  const cabeceras = [
    "fecha_hora",
    "emergencia",
    "estado",
    "categoria_salida",
    "puntaje_difuso",
    "datos_caso",
    "reglas_activadas",
    "orientacion",
    "justificacion",
    "trazabilidad",
  ];
  const lineas = [cabeceras.map(celda).join(",")];
  for (const fila of filas) {
    lineas.push(
      [
        fila.fecha_hora,
        fila.emergencia,
        fila.estado,
        fila.categoria_salida,
        fila.puntaje_difuso,
        JSON.stringify(fila.datos_caso ?? {}),
        JSON.stringify(fila.reglas_activadas ?? []),
        fila.orientacion,
        fila.justificacion,
        fila.trazabilidad,
      ].map(celda).join(","),
    );
  }
  return `\uFEFF${lineas.join("\r\n")}\r\n`;
}
