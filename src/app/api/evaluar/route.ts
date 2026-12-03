import { NextResponse } from "next/server";
import { guardarEvaluacion } from "@/adapters/supabase";
import { evaluarCaso } from "@/core/motor";
import type { Caso } from "@/core/tipos";

export const runtime = "nodejs";

function validar(caso: Caso): string | null {
  for (const campo of ["gravedad", "riesgo", "evolucion"] as const) {
    const valor = caso[campo];
    if (valor !== null && (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0 || valor > 10)) {
      return `El campo ${campo} debe estar entre 0 y 10, o ser null.`;
    }
  }
  for (const campo of ["senal_critica", "exposicion_ambiente", "fuera_de_alcance"] as const) {
    if (typeof caso[campo] !== "boolean") return `El campo ${campo} debe ser booleano.`;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { caso?: Caso; observador?: string };
    if (!body.caso || typeof body.caso !== "object") {
      return NextResponse.json({ error: "Se requiere el objeto caso." }, { status: 400 });
    }

    const caso = body.caso;
    const invalido = validar(caso);
    if (invalido) return NextResponse.json({ error: invalido }, { status: 400 });

    const observador =
      typeof body.observador === "string" && body.observador.trim()
        ? body.observador.trim().slice(0, 120)
        : "ANON";

    const resultado = evaluarCaso(caso);
    const guardado = await guardarEvaluacion(resultado, caso, observador);
    return NextResponse.json({ resultado, guardado });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado." },
      { status: 400 },
    );
  }
}
