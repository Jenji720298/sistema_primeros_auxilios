/**
 * Adaptador de persistencia. Aísla Supabase del resto de la aplicación.
 * Sin credenciales la app funciona en modo demo: evalúa, pero no guarda.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Caso, RegistroHistorial, Resultado } from "@/core/tipos";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let cliente: SupabaseClient | null = null;

function obtenerCliente(): SupabaseClient | null {
  if (!url || !serviceKey) return null;
  if (!cliente) {
    cliente = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cliente;
}

export function modoAlmacenamiento(): "supabase" | "demo" {
  return url && serviceKey ? "supabase" : "demo";
}

export interface EstadoGuardado {
  guardado: boolean;
  modo: "supabase" | "demo";
  error?: string;
}

export async function guardarEvaluacion(
  resultado: Resultado,
  caso: Caso,
  observador: string,
): Promise<EstadoGuardado> {
  const supabase = obtenerCliente();
  const modo = modoAlmacenamiento();
  if (!supabase) {
    return {
      guardado: false,
      modo,
      error: "Supabase no configurado: la evaluación no se guardó (modo demo).",
    };
  }

  const { error } = await supabase.from("evaluaciones").insert({
    observador: observador || "ANON",
    id_caso: resultado.id_caso,
    tipo_caso: resultado.tipo_caso,
    estado: resultado.estado,
    categoria_salida: resultado.categoria_salida,
    puntaje_difuso: resultado.puntaje_difuso,
    gravedad: caso.gravedad,
    riesgo: caso.riesgo,
    evolucion: caso.evolucion,
    senal_critica: caso.senal_critica,
    exposicion_ambiente: caso.exposicion_ambiente,
    fuera_de_alcance: caso.fuera_de_alcance,
    orientacion: resultado.orientacion,
    justificacion: resultado.justificacion,
    trazabilidad: resultado.trazabilidad,
  });

  if (error) return { guardado: false, modo, error: error.message };
  return { guardado: true, modo };
}

export interface RespuestaHistorial {
  modo: "supabase" | "demo";
  filas: RegistroHistorial[];
  error?: string;
}

export async function listarEvaluaciones(
  limite = 100,
): Promise<RespuestaHistorial> {
  const supabase = obtenerCliente();
  const modo = modoAlmacenamiento();
  if (!supabase) {
    return {
      modo,
      filas: [],
      error: "Supabase no configurado: no hay historial disponible (modo demo).",
    };
  }

  const { data, error } = await supabase
    .from("evaluaciones")
    .select("*")
    .order("fecha_hora", { ascending: false })
    .limit(limite);

  if (error) return { modo, filas: [], error: error.message };
  return { modo, filas: (data ?? []) as RegistroHistorial[] };
}
