import { describe, expect, it } from "vitest";
import golden from "./fixtures/python_golden.json";
import { CASOS_EJEMPLO } from "../src/core/casosEjemplo";
import { MENSAJES_ORIENTACION } from "../src/core/conocimiento";
import { categoriaRespaldo, evaluarCaso, inferir } from "../src/core/motor";
import type { Caso } from "../src/core/tipos";

function caso(parcial: Partial<Caso> = {}): Caso {
  return {
    id_caso: "TEST",
    tipo_caso: "Ordinario",
    escenario: "caso de prueba",
    gravedad: 5,
    riesgo: 5,
    evolucion: 5,
    senal_critica: false,
    exposicion_ambiente: false,
    fuera_de_alcance: false,
    ...parcial,
  };
}

describe("equivalencia con el motor Python original", () => {
  it(
    `reproduce los ${golden.total_evaluados} casos correctos del barrido original ` +
      `(${golden.total_omitidos_por_error_original} que fallaban se prueban aparte)`,
    () => {
      for (const f of golden.casos) {
        const resultado = evaluarCaso(
          caso({ gravedad: f.gravedad, riesgo: f.riesgo, evolucion: f.evolucion }),
        );
        expect({
          gravedad: f.gravedad,
          riesgo: f.riesgo,
          evolucion: f.evolucion,
          puntaje: resultado.puntaje_difuso,
          categoria: resultado.categoria_salida,
        }).toEqual({
          gravedad: f.gravedad,
          riesgo: f.riesgo,
          evolucion: f.evolucion,
          puntaje: f.puntaje,
          categoria: f.categoria,
        });
      }
    },
  );

  it("reproduce el valor registrado en el CSV original (52.74)", () => {
    const resultado = evaluarCaso(caso({ gravedad: 7.5, riesgo: 1.5, evolucion: 3 }));
    expect(resultado.puntaje_difuso).toBe(52.74);
    expect(resultado.categoria_salida).toBe("Intermedia");
  });
});

describe("corrección 1: categoría Básica", () => {
  it("devuelve orientación en vez de KeyError para un caso leve", () => {
    const resultado = evaluarCaso(caso({ gravedad: 2, riesgo: 2, evolucion: 2.5 }));
    expect(resultado.categoria_salida).toBe("Básica");
    expect(resultado.puntaje_difuso).toBe(17.98);
    expect(resultado.orientacion).toBe(MENSAJES_ORIENTACION.basica);
  });

  it("el caso manual por defecto ya no revienta", () => {
    const manual = CASOS_EJEMPLO[0].caso;
    expect(() => evaluarCaso(manual)).not.toThrow();
    expect(evaluarCaso(manual).categoria_salida).toBe("Básica");
  });
});

describe("corrección 2: cobertura de reglas", () => {
  it("usa la regla de cobertura en combinaciones sin regla original", () => {
    const alto = evaluarCaso(caso({ gravedad: 9, riesgo: 1, evolucion: 1 }));
    expect(alto.origen).toBe("cobertura");
    expect(alto.puntaje_difuso).toBe(85.91);
    expect(alto.categoria_salida).toBe("Prioritaria");

    const subita = evaluarCaso(caso({ gravedad: 5, riesgo: 1, evolucion: 9 }));
    expect(subita.origen).toBe("cobertura");
    expect(subita.puntaje_difuso).toBe(53.33);
    expect(subita.categoria_salida).toBe("Intermedia");

    const ambiente = evaluarCaso(caso({ gravedad: 2, riesgo: 8, evolucion: 1 }));
    expect(ambiente.origen).toBe("cobertura");
    expect(ambiente.categoria_salida).toBe("Prioritaria");
  });

  it("cubre TODO el espacio de entradas (21^3 combinaciones, paso 0.5)", () => {
    let conCobertura = 0;
    for (let g = 0; g <= 20; g += 1) {
      for (let r = 0; r <= 20; r += 1) {
        for (let e = 0; e <= 20; e += 1) {
          const resultado = evaluarCaso(
            caso({ gravedad: g / 2, riesgo: r / 2, evolucion: e / 2 }),
          );
          expect(resultado.estado).toBe("INFERENCIA_DIFUSA");
          expect(resultado.puntaje_difuso).not.toBeNull();
          if (resultado.origen === "cobertura") conCobertura += 1;
        }
      }
    }
    expect(conCobertura).toBe(1960);
  });

  it("la inferencia directa nunca devuelve un puntaje inválido", () => {
    for (let g = 0; g <= 10; g += 0.5) {
      for (let r = 0; r <= 10; r += 0.5) {
        for (let e = 0; e <= 10; e += 0.5) {
          const r1 = inferir(g, r, e);
          expect(r1.puntaje).toBeGreaterThanOrEqual(0);
          expect(r1.puntaje).toBeLessThanOrEqual(100);
          expect(["basica", "intermedia", "prioritaria"]).toContain(r1.codigo);
        }
      }
    }
  });

  it("la política de respaldo es monótona en gravedad", () => {
    expect(categoriaRespaldo(1, 1, 1)).toBe("basica");
    expect(categoriaRespaldo(4, 1, 1)).toBe("intermedia");
    expect(categoriaRespaldo(8, 1, 1)).toBe("prioritaria");
  });
});

describe("corrección 3: prioridad de seguridad sobre dato faltante", () => {
  it("señal crítica + gravedad faltante activa SEG-01", () => {
    const resultado = evaluarCaso(
      caso({ gravedad: null, senal_critica: true }),
    );
    expect(resultado.estado).toBe("REGLA_SEGURIDAD");
    expect(resultado.categoria_salida).toBe("Prioritaria (Seguridad)");
    expect(resultado.trazabilidad).toContain("SEG-01");
  });

  it("exposición + dato faltante activa SEG-02", () => {
    const resultado = evaluarCaso(
      caso({ riesgo: null, exposicion_ambiente: true }),
    );
    expect(resultado.trazabilidad).toContain("SEG-02");
  });

  it("sin señal crítica, el dato faltante sigue detectándose", () => {
    const resultado = evaluarCaso(caso({ gravedad: null }));
    expect(resultado.estado).toBe("DATOS_FALTANTES");
    expect(resultado.orientacion).toContain("gravedad");
  });
});

describe("casos del prototipo", () => {
  it("los seis escenarios tienen el estado esperado", () => {
    const estados = CASOS_EJEMPLO.map(({ caso: c }) => evaluarCaso(c).estado);
    expect(estados).toEqual([
      "INFERENCIA_DIFUSA",
      "INFERENCIA_DIFUSA",
      "INFERENCIA_DIFUSA",
      "DATOS_FALTANTES",
      "REGLA_SEGURIDAD",
      "FUERA_DE_ALCANCE",
    ]);
  });

  it("SIM-02 queda en Intermedia (65.95) y SIM-05 se deriva", () => {
    const sim2 = evaluarCaso(CASOS_EJEMPLO[2].caso);
    expect(sim2.puntaje_difuso).toBe(65.95);
    expect(sim2.categoria_salida).toBe("Intermedia");

    const sim5 = evaluarCaso(CASOS_EJEMPLO[5].caso);
    expect(sim5.codigo_categoria).toBe("derivacion");
    expect(sim5.puntaje_difuso).toBeNull();
  });
});
