import { describe, expect, it } from "vitest";
import baseConocimiento from "../src/core/base_conocimiento.json";
import { CASOS_EJEMPLO } from "../src/core/casosEjemplo";
import { KNOWLEDGE } from "../src/core/conocimiento";
import { evaluarCaso } from "../src/core/motor";
import type { Caso, CodigoEmergencia } from "../src/core/tipos";

const VACIO: Caso = {
  emergencia: "",
  fuera_de_alcance: false,
  dolor: null,
  deformidad_hinchazon: null,
  movimiento: null,
  sangrado: null,
  profundidad: null,
  sangrado_tras_presionar: null,
  conciencia_golpe: null,
  vomitos: null,
  dolor_cabeza: null,
  sintomas_respiratorios: null,
  conciencia_intoxicacion: null,
  personas_afectadas: null,
};

const caso = (parcial: Partial<Caso>): Caso => ({ ...VACIO, ...parcial });
const ejemplo = (nombre: string) => CASOS_EJEMPLO.find((x) => x.nombre.startsWith(nombre))!.caso;

describe("RF1 / RNF6: base de conocimiento del informe", () => {
  it("carga 4 emergencias, 12 variables, 11 reglas difusas y 5 de seguridad desde el archivo editable", () => {
    expect(KNOWLEDGE.emergencias).toHaveLength(4);
    expect(Object.keys(KNOWLEDGE.variables)).toHaveLength(12);
    expect(KNOWLEDGE.reglas_difusas).toHaveLength(11);
    expect(KNOWLEDGE.reglas_seguridad).toHaveLength(5);
    expect(baseConocimiento.reglas_difusas.map((r) => r.id)).toEqual(
      KNOWLEDGE.reglas_difusas.map((r) => r.id),
    );
  });
});

describe("RF2 / RF3 / RF4: validación e inferencia por emergencia", () => {
  it("cada emergencia con datos completos produce prioridad baja/media/alta", () => {
    const casos: Caso[] = [
      caso({ emergencia: "caida", dolor: 2, deformidad_hinchazon: 1, movimiento: 9 }),
      caso({ emergencia: "herida", sangrado: 1, profundidad: 1, sangrado_tras_presionar: 0 }),
      caso({ emergencia: "golpe_cabeza", conciencia_golpe: 1, vomitos: 0, dolor_cabeza: 1 }),
      caso({ emergencia: "intoxicacion", sintomas_respiratorios: 0, conciencia_intoxicacion: 1, personas_afectadas: 2 }),
    ];
    for (const c of casos) {
      const r = evaluarCaso(c);
      expect(r.estado).toBe("INFERENCIA_DIFUSA");
      expect(["baja", "media", "alta"]).toContain(r.codigo_salida);
      expect(r.puntaje_difuso).toBeGreaterThanOrEqual(0);
      expect(r.puntaje_difuso).toBeLessThanOrEqual(100);
    }
  });

  it("el barrido de cada emergencia nunca queda sin salida", () => {
    for (const emergencia of KNOWLEDGE.emergencias) {
      const campos = emergencia.campos as (keyof Caso)[];
      for (let a = 0; a <= 10; a += 2) {
        for (let b = 0; b <= 10; b += 2) {
          for (let c = 0; c <= 10; c += 2) {
            const valores = Object.fromEntries(campos.map((k) => [k, a === 0 ? 0 : a]));
            valores[campos[0]] = a;
            valores[campos[1]] = b;
            valores[campos[2]] = c;
            const r = evaluarCaso(caso({ emergencia: emergencia.codigo as CodigoEmergencia, ...valores }));
            expect(r.categoria_salida).toBeTruthy();
            expect(r.puntaje_difuso ?? 0).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });
});

describe("RF5 / RNF2: explicación con grados y trazabilidad", () => {
  it("informa datos, reglas activadas y su grado de activación", () => {
    const r = evaluarCaso(ejemplo("L2"));
    expect(r.reglas_activadas.length).toBeGreaterThan(0);
    expect(r.reglas_activadas[0]).toHaveProperty("id");
    expect(r.reglas_activadas[0]).toHaveProperty("grado");
    expect(r.justificacion).toContain("dolor");
    const traza = JSON.parse(r.trazabilidad);
    expect(traza.RF5.datos_entrada).toHaveProperty("dolor");
    expect(traza.RF5.reglas_activadas).toEqual(r.reglas_activadas);
  });
});

describe("RF6: reglas de seguridad independientes del puntaje", () => {
  it("RS1 inconsciencia fuerza prioridad alta", () => {
    const r = evaluarCaso(caso({ emergencia: "golpe_cabeza", conciencia_golpe: 10, vomitos: 0, dolor_cabeza: 0 }));
    expect(r.estado).toBe("REGLA_SEGURIDAD");
    expect(r.reglas_seguridad.map((x) => x.id)).toContain("RS1");
    expect(r.codigo_salida).toBe("alta");
  });

  it("RS2 vómitos repetidos, RS3 respiratorios graves y RS4 sangrado continuo", () => {
    expect(evaluarCaso(caso({ emergencia: "golpe_cabeza", conciencia_golpe: 1, vomitos: 10, dolor_cabeza: 1 })).reglas_seguridad.map((x) => x.id)).toContain("RS2");
    expect(evaluarCaso(caso({ emergencia: "intoxicacion", sintomas_respiratorios: 10, conciencia_intoxicacion: 1, personas_afectadas: 1 })).reglas_seguridad.map((x) => x.id)).toContain("RS3");
    expect(evaluarCaso(caso({ emergencia: "herida", sangrado: 10, profundidad: 5, sangrado_tras_presionar: 10 })).reglas_seguridad.map((x) => x.id)).toContain("RS4");
  });

  it("la seguridad gana aunque falten datos", () => {
    const r = evaluarCaso(caso({ emergencia: "golpe_cabeza", conciencia_golpe: 10, vomitos: null, dolor_cabeza: null }));
    expect(r.estado).toBe("REGLA_SEGURIDAD");
  });
});

describe("RF7 / RS5: derivación y datos insuficientes", () => {
  it("fuera de alcance se deriva", () => {
    const r = evaluarCaso(
      caso({ emergencia: "intoxicacion", fuera_de_alcance: true }),
    );
    expect(r.estado).toBe("FUERA_DE_ALCANCE");
    expect(r.puntaje_difuso).toBeNull();
  });

  it("datos faltantes derivan y nunca asignan prioridad baja", () => {
    const r = evaluarCaso(ejemplo("Datos faltantes"));
    expect(r.estado).toBe("DATOS_FALTANTES");
    expect(JSON.parse(r.trazabilidad).RS5.nunca_prioridad_baja).toBe(true);
    expect(r.codigo_salida).not.toBe("baja");
  });
});

describe("Casos límite del informe", () => {
  it("L1 → media; L2, L5 y L7 → alta", () => {
    expect(evaluarCaso(ejemplo("L1")).codigo_salida).toBe("media");
    expect(evaluarCaso(ejemplo("L2")).codigo_salida).toBe("alta");
    expect(evaluarCaso(ejemplo("L5")).codigo_salida).toBe("alta");
    expect(evaluarCaso(ejemplo("L7")).codigo_salida).toBe("alta");
  });
});

describe("Orientación informativa destacada", () => {
  it("incluye título y pasos numerados", () => {
    const r = evaluarCaso(ejemplo("Caída leve"));
    expect(r.orientacion).toContain("\n1.");
    expect(r.orientacion.split("\n").length).toBeGreaterThan(5);
  });
});
