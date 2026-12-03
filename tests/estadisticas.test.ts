import { describe, expect, it } from "vitest";
import { filasACsv, resumir } from "../src/core/estadisticas";
import type { RegistroHistorial } from "../src/core/tipos";

function fila(id: number, emergencia: string, categoria: string, reglas: string[], orientacion = "Orientación"): RegistroHistorial {
  return {
    id,
    fecha_hora: "2026-12-03T01:00:00Z",
    emergencia,
    estado: "INFERENCIA_DIFUSA",
    categoria_salida: categoria,
    puntaje_difuso: 50,
    datos_caso: { dolor: 2 },
    reglas_activadas: reglas.map((r) => ({ id: r, grado: 1, consecuente: "baja" })),
    orientacion,
    justificacion: "justificación",
    trazabilidad: "{}",
  };
}

describe("dashboard del historial", () => {
  it("cuenta por emergencia, categoría y reglas más activadas", () => {
    const resumen = resumir([
      fila(1, "Caída o golpe", "Baja", ["R1"]),
      fila(2, "Caída o golpe", "Alta", ["R3", "R1"]),
      fila(3, "Herida o corte", "Baja", ["R4"]),
    ]);
    expect(resumen.total).toBe(3);
    expect(resumen.porEmergencia).toEqual([
      { nombre: "Caída o golpe", total: 2 },
      { nombre: "Herida o corte", total: 1 },
    ]);
    expect(resumen.porCategoria).toEqual([
      { nombre: "Baja", total: 2 },
      { nombre: "Alta", total: 1 },
    ]);
    expect(resumen.reglasFrecuentes.slice(0, 2)).toEqual([
      { nombre: "R1", total: 2 },
      { nombre: "R3", total: 1 },
    ]);
  });
});

describe("exportación CSV", () => {
  it("incluye BOM, cabeceras y escapa comillas y fórmulas", () => {
    const csv = filasACsv([fila(1, "Intoxicación", "Alta", ["R10"], "=SUM(A1)")]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"fecha_hora","emergencia","estado"');
    expect(csv).toContain('"\'=SUM(A1)"');
    expect(csv).toContain('"Intoxicación"');
    expect(csv).toContain('"[{""id"":""R10""');
  });
});
