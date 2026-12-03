/**
 * Motor de decisión. Puerto de engine.py a TypeScript con tres correcciones:
 *  1. Las claves de mensajes son canónicas (sin tilde), evitando el KeyError 'básica'.
 *  2. Regla de cobertura explícita cuando ninguna regla difusa original se activa.
 *  3. Las reglas de seguridad se evalúan ANTES que la validación de datos faltantes.
 */
import {
  ETIQUETAS_CATEGORIA,
  MENSAJES_ORIENTACION,
  REGLAS_DIFUSAS,
  REGLAS_SEGURIDAD,
  TERMINOS,
  UNIVERSO_SALIDA,
  centroideCategoria,
} from "./conocimiento";
import { cortesUniverso, defuzzCentroid, interpMembership } from "./difuso";
import type { Caso, CodigoCategoria, Resultado } from "./tipos";

type CodigoDifuso = "basica" | "intermedia" | "prioritaria";
type OrigenInferencia = "mamdani" | "cobertura";

interface ReglaActiva {
  id: string;
  consecuente: CodigoDifuso;
  fuerza: number;
}

export interface Inferencia {
  puntaje: number;
  codigo: CodigoDifuso;
  origen: OrigenInferencia;
  reglasActivas: ReglaActiva[];
}

function categoriaPorPuntaje(puntaje: number): CodigoDifuso {
  if (puntaje < 40) return "basica";
  if (puntaje < 70) return "intermedia";
  return "prioritaria";
}

/**
 * Política de respaldo documentada: solo se usa si ninguna regla original dispara.
 * Umbrales elegidos sobre los mismos puntos de quiebre de las funciones de pertenencia.
 */
export function categoriaRespaldo(
  gravedad: number,
  riesgo: number,
  evolucion: number,
): CodigoDifuso {
  // La evolución súbita refuerza la atención, pero sola no define prioridad alta:
  // para Prioritaria se requiere gravedad o riesgo ambiental alto.
  if (gravedad >= 6.5 || riesgo >= 6.5) return "prioritaria";
  if (gravedad >= 3 || riesgo >= 3 || evolucion >= 3.5) return "intermedia";
  return "basica";
}

export function inferir(
  gravedad: number,
  riesgo: number,
  evolucion: number,
): Inferencia {
  const valores: Record<string, number> = {
    gravedad_sintoma: gravedad,
    riesgo_entorno: riesgo,
    tiempo_evolucion: evolucion,
  };

  const reglasActivas: ReglaActiva[] = [];
  for (const regla of REGLAS_DIFUSAS) {
    const fuerza = Math.min(
      ...regla.antecedentes.map(
        (a) => TERMINOS[a.variable][a.termino](valores[a.variable]),
      ),
    );
    if (fuerza > 0) {
      reglasActivas.push({ id: regla.id, consecuente: regla.consecuente, fuerza });
    }
  }

  if (reglasActivas.length === 0) {
    const codigo = categoriaRespaldo(gravedad, riesgo, evolucion);
    const puntaje = Math.round(centroideCategoria(codigo) * 100) / 100;
    return { puntaje, codigo, origen: "cobertura", reglasActivas: [] };
  }

  // Agregación max de los consecuentes implicados por el mínimo (Mamdani).
  // Como skfuzzy, se añaden al universo los puntos de cruce de cada corte
  // antes de defuzzificar; el centroide cambia ligeramente con esa grilla.
  const cortes = new Map<CodigoDifuso, number>();
  for (const { consecuente, fuerza } of reglasActivas) {
    cortes.set(consecuente, Math.max(cortes.get(consecuente) ?? 0, fuerza));
  }

  const mfsBase = new Map<CodigoDifuso, number[]>();
  const nuevosPuntos: number[] = [];
  for (const [codigo, corte] of cortes) {
    const mf = UNIVERSO_SALIDA.map(
      (y) => TERMINOS.nivel_orientacion[codigo](y),
    );
    mfsBase.set(codigo, mf);
    nuevosPuntos.push(...cortesUniverso(UNIVERSO_SALIDA, mf, corte));
  }

  const universo = Array.from(
    new Set([...UNIVERSO_SALIDA, ...nuevosPuntos]),
  ).sort((a, b) => a - b);

  const mfSalida = universo.map((y) =>
    Math.max(
      ...Array.from(cortes, ([codigo, corte]) =>
        Math.min(corte, interpMembership(
          UNIVERSO_SALIDA,
          mfsBase.get(codigo)!,
          y,
        )),
      ),
    ),
  );

  const puntaje = Math.round(defuzzCentroid(universo, mfSalida) * 100) / 100;
  return {
    puntaje,
    codigo: categoriaPorPuntaje(puntaje),
    origen: "mamdani",
    reglasActivas,
  };
}

function resultadoBase(caso: Caso): Pick<Resultado, "id_caso" | "tipo_caso"> {
  return {
    id_caso: caso.id_caso || "CASO-SIN-ID",
    tipo_caso: caso.tipo_caso || "Ordinario",
  };
}

/** Evalúa un caso y devuelve siempre un resultado (nunca lanza por entradas válidas). */
export function evaluarCaso(caso: Caso): Resultado {
  const base = resultadoBase(caso);

  // 1. Alcance del sistema (se mantiene como primera comprobación).
  if (caso.fuera_de_alcance) {
    return {
      ...base,
      estado: "FUERA_DE_ALCANCE",
      categoria_salida: ETIQUETAS_CATEGORIA.derivacion,
      codigo_categoria: "derivacion",
      puntaje_difuso: null,
      orientacion: MENSAJES_ORIENTACION.derivacion,
      justificacion:
        "El caso fue marcado fuera del alcance delimitado del sistema experto " +
        "informativo para evitar recomendaciones improcedentes.",
      trazabilidad: "Regla de alcance: fuera_de_alcance=True -> Sin inferencia difusa.",
      origen: "alcance",
    };
  }

  // 2 y 3. Reglas de seguridad PRIMERO (corrección del orden original).
  if (caso.senal_critica) {
    const regla = REGLAS_SEGURIDAD[0];
    return {
      ...base,
      estado: "REGLA_SEGURIDAD",
      categoria_salida: regla.categoria_salida,
      codigo_categoria: regla.codigo,
      puntaje_difuso: null,
      orientacion: regla.orientacion,
      justificacion: regla.justificacion,
      trazabilidad: `Activada ${regla.id} | Entradas: ${JSON.stringify(caso)}`,
      origen: "regla_seguridad",
    };
  }

  if (caso.exposicion_ambiente) {
    const regla = REGLAS_SEGURIDAD[1];
    return {
      ...base,
      estado: "REGLA_SEGURIDAD",
      categoria_salida: regla.categoria_salida,
      codigo_categoria: regla.codigo,
      puntaje_difuso: null,
      orientacion: regla.orientacion,
      justificacion: regla.justificacion,
      trazabilidad: `Activada ${regla.id} | Entradas: ${JSON.stringify(caso)}`,
      origen: "regla_seguridad",
    };
  }

  // 4. Completitud de datos (después de las reglas de seguridad).
  const faltantes: string[] = [];
  for (const campo of ["gravedad", "riesgo", "evolucion"] as const) {
    if (caso[campo] === null || caso[campo] === undefined) faltantes.push(campo);
  }
  if (faltantes.length > 0) {
    return {
      ...base,
      estado: "DATOS_FALTANTES",
      categoria_salida: ETIQUETAS_CATEGORIA.insuficiente,
      codigo_categoria: "insuficiente",
      puntaje_difuso: null,
      orientacion:
        `Información insuficiente para emitir una orientación completa. ` +
        `Faltan completar los siguientes datos: ${faltantes.join(", ")}. ` +
        `Complete los datos faltantes o aplique observación preventiva y aviso a la ` +
        `brigada escolar si existe malestar.`,
      justificacion:
        `Se detectaron campos sin valor (${faltantes.join(", ")}). ` +
        `El sistema detiene la inferencia difusa para no inferir sobre datos ausentes.`,
      trazabilidad: `Validación de completitud -> Campos faltantes: ${JSON.stringify(faltantes)}.`,
      origen: "validacion",
    };
  }

  // 5. Inferencia difusa Mamdani.
  const g = Number(caso.gravedad);
  const r = Number(caso.riesgo);
  const e = Number(caso.evolucion);
  const inferencia = inferir(g, r, e);
  const etiqueta = ETIQUETAS_CATEGORIA[inferencia.codigo as CodigoCategoria];
  const notaCobertura =
    inferencia.origen === "cobertura"
      ? " Se aplicó la regla de cobertura porque ninguna regla difusa original se activó con estas entradas."
      : "";

  return {
    ...base,
    estado: "INFERENCIA_DIFUSA",
    categoria_salida: etiqueta,
    codigo_categoria: inferencia.codigo,
    puntaje_difuso: inferencia.puntaje,
    orientacion: MENSAJES_ORIENTACION[inferencia.codigo],
    justificacion:
      `El motor difuso Mamdani evaluó gravedad=${g}, riesgo_entorno=${r} y ` +
      `tiempo_evolucion=${e}, obteniendo un nivel de orientación de ` +
      `${inferencia.puntaje}/100 (${etiqueta}).${notaCobertura}`,
    trazabilidad:
      `Mamdani TS -> gravedad=${g}, riesgo=${r}, evolucion=${e}, ` +
      `reglas_activas=[${inferencia.reglasActivas.map((x) => x.id).join(", ")}] ` +
      `=> salida=${inferencia.puntaje} (${etiqueta}); origen=${inferencia.origen}.`,
    origen: inferencia.origen,
  };
}
