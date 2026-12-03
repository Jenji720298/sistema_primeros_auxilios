import type { Caso } from "./tipos";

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

function caso(valores: Partial<Caso>): Caso {
  return { ...VACIO, ...valores };
}

/** Escenarios del informe: cuatro emergencias y los casos límite L1, L2, L5 y L7. */
export const CASOS_EJEMPLO: { nombre: string; caso: Caso }[] = [
  {
    nombre: "Caída leve (prioridad baja)",
    caso: caso({ emergencia: "caida", dolor: 2, deformidad_hinchazon: 1, movimiento: 9 }),
  },
  {
    nombre: "Herida superficial (prioridad baja)",
    caso: caso({
      emergencia: "herida",
      sangrado: 1,
      profundidad: 1,
      sangrado_tras_presionar: 0,
    }),
  },
  {
    nombre: "L1 — dolor entre leve y moderado (referencia media)",
    caso: caso({ emergencia: "caida", dolor: 3.5, deformidad_hinchazon: 2, movimiento: 8 }),
  },
  {
    nombre: "L2 — dolor intenso sin movimiento (referencia alta)",
    caso: caso({ emergencia: "caida", dolor: 9, deformidad_hinchazon: 2, movimiento: 0 }),
  },
  {
    nombre: "L5 — cambio leve de conciencia (referencia alta)",
    caso: caso({ emergencia: "golpe_cabeza", conciencia_golpe: 4, vomitos: 0, dolor_cabeza: 3 }),
  },
  {
    nombre: "L7 — síntoma respiratorio leve (referencia alta)",
    caso: caso({
      emergencia: "intoxicacion",
      sintomas_respiratorios: 2,
      conciencia_intoxicacion: 1,
      personas_afectadas: 2,
    }),
  },
  {
    nombre: "Datos faltantes (RS5: derivar, nunca baja)",
    caso: caso({ emergencia: "caida", dolor: null, deformidad_hinchazon: 2, movimiento: 8 }),
  },
  {
    nombre: "Fuera de alcance (RF7)",
    caso: caso({ emergencia: "intoxicacion", fuera_de_alcance: true }),
  },
];
