/**
 * Motor Mamdani alineado con el informe:
 * RF3 (inferencia), RF4 (prioridad baja/media/alta), RF5 (datos + reglas y sus grados),
 * RF6 (reglas de seguridad RS1-RS5), RF7 (derivación), RNF2 (trazabilidad).
 * Las reglas y conjuntos NO están aquí: se leen de base_conocimiento.json.
 */
import {
  KNOWLEDGE,
  UNIVERSO_SALIDA,
  emergenciaPorCodigo,
  funcionPertenencia,
  interpolarConjunto,
  vectorSalida,
} from "./conocimiento";
import { cortesUniverso, defuzzCentroid } from "./difuso";
import type {
  Caso,
  CodigoSalida,
  Condicion,
  Prioridad,
  ReglaActivada,
  Resultado,
} from "./tipos";

type Valores = Record<string, number | null>;
const redondear = (x: number) => Math.round(x * 100) / 100;

function valor(caso: Caso, variable: string): number | null {
  const v = (caso as unknown as Valores)[variable];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** AND = mínimo, OR = máximo. Devuelve null si falta alguna variable. */
export function evaluarCondicion(condicion: Condicion, caso: Caso): number | null {
  if (condicion.variable && condicion.termino) {
    const x = valor(caso, condicion.variable);
    if (x === null) return null;
    return funcionPertenencia(condicion.variable, condicion.termino, x);
  }

  const grados = (condicion.antecedentes ?? [])
    .map((hijo) => evaluarCondicion(hijo, caso))
    .filter((g): g is number => g !== null);
  if (grados.length === 0) return null;
  return condicion.op === "or" ? Math.max(...grados) : Math.min(...grados);
}

function clasificar(puntaje: number): Prioridad {
  if (puntaje < 40) return "baja";
  if (puntaje < 70) return "media";
  return "alta";
}

function resumenReglas(reglas: ReglaActivada[]): string {
  return reglas.length
    ? reglas.map((r) => `${r.id}(${r.grado})→${r.consecuente}`).join(", ")
    : "ninguna";
}

/** Cubre combinaciones donde no dispara ninguna regla difusa (evita salidas vacías). */
function categoriaRespaldo(caso: Caso, campos: string[]): Prioridad {
  const valores = campos.map((c) => valor(caso, c)).filter((v): v is number => v !== null);
  if (valores.some((v) => v >= 6.5)) return "alta";
  if (valores.some((v) => v >= 3)) return "media";
  return "baja";
}

export function evaluarCaso(caso: Caso): Resultado {
  const emergencia = emergenciaPorCodigo(caso.emergencia);
  const campos = emergencia?.campos ?? [];
  const datosEntrada = Object.fromEntries(
    campos.map((campo) => [campo, valor(caso, campo)]),
  );
  const comun = {
    emergencia: emergencia?.nombre ?? "",
    emergencia_codigo: emergencia?.codigo ?? "",
    datos_entrada: datosEntrada,
    reglas_activadas: [] as ReglaActivada[],
    reglas_seguridad: [] as ReglaActivada[],
  };

  // RF7: fuera de alcance.
  if (caso.fuera_de_alcance) {
    return {
      ...comun,
      estado: "FUERA_DE_ALCANCE",
      categoria_salida: KNOWLEDGE.etiquetas.derivacion,
      codigo_salida: "derivacion" as CodigoSalida,
      puntaje_difuso: null,
      orientacion: KNOWLEDGE.mensajes.derivacion,
      justificacion: "El caso fue marcado fuera del alcance informativo del prototipo.",
      trazabilidad: JSON.stringify({ RF7: "fuera_de_alcance=true", derivacion: true }),
      origen: "derivacion",
    };
  }

  // RF6: RS1-RS4 se evalúan antes que el puntaje y antes que la completitud.
  const seguridad: ReglaActivada[] = [];
  for (const regla of KNOWLEDGE.reglas_seguridad) {
    if (!regla.condicion || regla.consecuente !== "alta") continue;
    const grado = evaluarCondicion(regla.condicion, caso);
    if (grado !== null && grado >= regla.umbral) {
      seguridad.push({ id: regla.id, grado: redondear(grado), consecuente: regla.consecuente });
    }
  }
  if (seguridad.length > 0) {
    const primera = KNOWLEDGE.reglas_seguridad.find((r) => r.id === seguridad[0].id)!;
    return {
      ...comun,
      estado: "REGLA_SEGURIDAD",
      categoria_salida: KNOWLEDGE.etiquetas.seguridad,
      codigo_salida: "alta",
      puntaje_difuso: null,
      orientacion: primera.orientacion,
      justificacion:
        `Se activaron reglas de seguridad independientes del puntaje: ${resumenReglas(seguridad)}. ` +
        `Prioridad alta asignada por el protocolo, sin depender de la inferencia difusa.`,
      trazabilidad: JSON.stringify({
        RF6: { reglas_seguridad: seguridad, prioridad: "alta" },
        datos_entrada: datosEntrada,
      }),
      reglas_seguridad: seguridad,
      origen: "seguridad",
    };
  }

  // RS5 / RF2: datos insuficientes → derivar y NUNCA prioridad baja.
  const faltantes = emergencia
    ? emergencia.requeridos.filter((campo) => valor(caso, campo) === null)
    : ["emergencia"];
  if (faltantes.length > 0) {
    return {
      ...comun,
      estado: "DATOS_FALTANTES",
      categoria_salida: KNOWLEDGE.etiquetas.insuficiente,
      codigo_salida: "insuficiente",
      puntaje_difuso: null,
      orientacion: KNOWLEDGE.mensajes.insuficiente,
      justificacion:
        `RS5: faltan los campos obligatorios ${faltantes.join(", ")}. ` +
        `No se asigna prioridad baja; se deriva al responsable escolar.`,
      trazabilidad: JSON.stringify({
        RS5: { campos_faltantes: faltantes, nunca_prioridad_baja: true },
        datos_entrada: datosEntrada,
      }),
      origen: "validacion",
    };
  }

  // RF3 + RF5: inferencia Mamdani con reglas y grados de activación.
  const reglas: ReglaActivada[] = [];
  for (const regla of KNOWLEDGE.reglas_difusas) {
    const grado = evaluarCondicion(regla.condicion, caso);
    if (grado !== null && grado > 0) {
      reglas.push({ id: regla.id, grado: redondear(grado), consecuente: regla.consecuente });
    }
  }

  let puntaje: number;
  let origen: Resultado["origen"];
  if (reglas.length === 0) {
    const consecuente = categoriaRespaldo(caso, campos);
    puntaje = redondear(defuzzCentroid(UNIVERSO_SALIDA, vectorSalida(consecuente)));
    origen = "cobertura";
  } else {
    const cortes = new Map<string, number>();
    for (const regla of reglas) {
      cortes.set(regla.consecuente, Math.max(cortes.get(regla.consecuente) ?? 0, regla.grado));
    }
    const nuevosPuntos: number[] = [];
    for (const [consecuente, corte] of cortes) {
      nuevosPuntos.push(
        ...cortesUniverso(UNIVERSO_SALIDA, vectorSalida(consecuente), corte),
      );
    }
    const universo = Array.from(new Set([...UNIVERSO_SALIDA, ...nuevosPuntos])).sort((a, b) => a - b);
    const interpoladas = new Map<string, number[]>();
    for (const consecuente of cortes.keys()) {
      interpoladas.set(consecuente, interpolarConjunto(consecuente, universo));
    }
    const mf = universo.map((_y, i) =>
      Math.max(
        ...Array.from(cortes, ([consecuente, corte]) =>
          Math.min(corte, interpoladas.get(consecuente)![i]),
        ),
      ),
    );
    puntaje = redondear(defuzzCentroid(universo, mf));
    origen = "mamdani";
  }

  const prioridad = clasificar(puntaje);
  const etiqueta = KNOWLEDGE.etiquetas[prioridad];
  return {
    ...comun,
    estado: "INFERENCIA_DIFUSA",
    categoria_salida: etiqueta,
    codigo_salida: prioridad,
    puntaje_difuso: puntaje,
    orientacion: KNOWLEDGE.mensajes[prioridad],
    justificacion:
      `Se evaluaron los datos ${JSON.stringify(datosEntrada)} y se activaron las reglas ` +
      `${resumenReglas(reglas)}. El motor Mamdani obtuvo ${puntaje}/100 (${etiqueta}).`,
    trazabilidad: JSON.stringify({
      RF5: {
        emergencia: emergencia?.codigo,
        datos_entrada: datosEntrada,
        reglas_activadas: reglas,
        reglas_seguridad: seguridad,
        puntaje_difuso: puntaje,
        categoria: etiqueta,
        origen,
      },
    }),
    reglas_activadas: reglas,
    reglas_seguridad: seguridad,
    origen,
  };
}
