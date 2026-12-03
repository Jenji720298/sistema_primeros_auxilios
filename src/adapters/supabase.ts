/**
 * Adaptador de persistencia. Aísla Supabase del resto de la aplicación.
 * Sin credenciales la app funciona en modo demo: evalúa, pero no guarda.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Caso, RegistroHistorial, Resultado } from "@/core/tipos";

// La URL del proyecto suele copiarse con /rest/v1/; createClient necesita la raíz.
const urlCruda = process.env.NEXT_PUBLIC_SUPABASE_URL;
const url = urlCruda
  ? urlCruda.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "")
  : undefined;

// Nombres actuales de Supabase; se aceptan los legacy como alternativa.
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

let publico: SupabaseClient | null = null;
let admin: SupabaseClient | null = null;

function clientePublico(): SupabaseClient | null {
  if (!url || !publishableKey) return null;
  if (!publico) {
    publico = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return publico;
}

function clienteAdmin(): SupabaseClient | null {
  if (!url || !secretKey) return null;
  if (!admin) {
    admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}

export function modoAlmacenamiento(): "supabase" | "demo" {
  return url && publishableKey ? "supabase" : "demo";
}

export function puedeEscribir(): boolean {
  return Boolean(url && secretKey);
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
  const supabase = clienteAdmin();
  const modo = modoAlmacenamiento();
  if (!supabase) {
    return {
      guardado: false,
      modo,
      error:
        "Falta SUPABASE_SECRET_KEY en el servidor (clave secreta); " +
        "la evaluación no se guardó. La clave publishable solo permite lectura.",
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
  const supabase = clientePublico();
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
