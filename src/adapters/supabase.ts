/**
 * Adaptador de persistencia (RF8). Aísla Supabase del resto de la aplicación.
 * RNF5: no se almacena ningún identificador personal; el observador se eliminó.
 * Sin credenciales la app evalúa en modo demo, pero no guarda.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { RegistroHistorial, Resultado } from "@/core/tipos";

const urlCruda = process.env.NEXT_PUBLIC_SUPABASE_URL;
const url = urlCruda
  ? urlCruda.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "")
  : undefined;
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

export interface EstadoGuardado {
  guardado: boolean;
  modo: "supabase" | "demo";
  error?: string;
}

export async function guardarEvaluacion(resultado: Resultado): Promise<EstadoGuardado> {
  const supabase = clienteAdmin();
  const modo = modoAlmacenamiento();
  if (!supabase) {
    return {
      guardado: false,
      modo,
      error:
        "Falta SUPABASE_SECRET_KEY en el servidor; la evaluación no se guardó. " +
        "La clave publishable solo permite lectura.",
    };
  }

  const { error } = await supabase.from("evaluaciones").insert({
    // Columna heredada NOT NULL: se usa un identificador de ejecución, sin datos personales.
    id_caso: `EJEC-${Date.now().toString(36)}`,
    emergencia: resultado.emergencia,
    estado: resultado.estado,
    categoria_salida: resultado.categoria_salida,
    puntaje_difuso: resultado.puntaje_difuso,
    datos_caso: resultado.datos_entrada,
    reglas_activadas: resultado.reglas_activadas,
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
  desde?: string,
  hasta?: string,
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

  let consulta = supabase
    .from("evaluaciones")
    .select("id, fecha_hora, emergencia, estado, categoria_salida, puntaje_difuso, datos_caso, reglas_activadas, orientacion, justificacion, trazabilidad")
    .order("fecha_hora", { ascending: false })
    .limit(limite);

  if (desde) consulta = consulta.gte("fecha_hora", `${desde}T00:00:00`);
  if (hasta) consulta = consulta.lte("fecha_hora", `${hasta}T23:59:59`);

  const { data, error } = await consulta;

  if (error) return { modo, filas: [], error: error.message };
  return { modo, filas: (data ?? []) as RegistroHistorial[] };
}
