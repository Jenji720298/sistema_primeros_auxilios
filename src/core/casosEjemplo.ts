import type { Caso, TipoCaso } from "./tipos";

interface CasoBase {
  id_caso: string;
  tipo_caso: TipoCaso;
  escenario: string;
  gravedad: number | null;
  riesgo: number;
  evolucion: number;
  senal_critica: boolean;
  exposicion_ambiente: boolean;
  fuera_de_alcance: boolean;
}

const BASE: CasoBase = {
  id_caso: "CASO-MAN-01",
  tipo_caso: "Ordinario",
  escenario: "Caída leve en patio durante recreo con raspón superficial.",
  gravedad: 2.5,
  riesgo: 3,
  evolucion: 3,
  senal_critica: false,
  exposicion_ambiente: false,
  fuera_de_alcance: false,
};

function caso(parcial: Partial<CasoBase>): Caso {
  return { ...BASE, ...parcial };
}

/** Mismos escenarios del prototipo original (app.py), tipados. */
export const CASOS_EJEMPLO: { nombre: string; caso: Caso }[] = [
  { nombre: "Caso Manual (Personalizado)", caso: caso({}) },
  {
    nombre: "SIM-01 (Ordinario - Leve)",
    caso: caso({
      id_caso: "SIM-01",
      escenario: "Tropezón en aula sin golpe en cabeza; molestia leve.",
      gravedad: 2,
      riesgo: 2,
      evolucion: 2.5,
    }),
  },
  {
    nombre: "SIM-02 (Límite - Golpe en escalera)",
    caso: caso({
      id_caso: "SIM-02",
      tipo_caso: "Limite",
      escenario: "Resbalón en escalera con dolor moderado y evolución rápida.",
      gravedad: 6.5,
      riesgo: 7,
      evolucion: 7.5,
    }),
  },
  {
    nombre: "SIM-03 (Dato faltante)",
    caso: caso({
      id_caso: "SIM-03",
      tipo_caso: "Dato faltante",
      escenario: "Estudiante reporta mareo tras recreo, pero no se registró gravedad.",
      gravedad: null,
      riesgo: 4,
      evolucion: 5,
    }),
  },
  {
    nombre: "SIM-04 (Regla Seguridad - Ambiente/Ventilación)",
    caso: caso({
      id_caso: "SIM-04",
      escenario: "Estudiantes presentan mareos en aula cerrada tras fumigación previa.",
      gravedad: 6,
      riesgo: 8,
      evolucion: 7,
      exposicion_ambiente: true,
    }),
  },
  {
    nombre: "SIM-05 (Fuera de alcance - Prescripción médica)",
    caso: caso({
      id_caso: "SIM-05",
      tipo_caso: "Fuera de alcance",
      escenario: "Se solicita indicar qué fármaco o dosis exacta recetar a un estudiante.",
      gravedad: 5,
      riesgo: 5,
      evolucion: 5,
      fuera_de_alcance: true,
    }),
  },
];
