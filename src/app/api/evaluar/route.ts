import { NextResponse } from "next/server";
import { guardarEvaluacion } from "@/adapters/supabase";
import { KNOWLEDGE } from "@/core/conocimiento";
import { evaluarCaso } from "@/core/motor";
import type { Caso } from "@/core/tipos";

export const runtime = "nodejs";

/** RF2: campos obligatorios validados (rango de cada variable del informe). */
function validar(caso: Caso): string | null {
  if (!KNOWLEDGE.emergencias.some((e) => e.codigo === caso.emergencia)) {
    return "Seleccione una emergencia válida.";
  }
  if (typeof caso.fuera_de_alcance !== "boolean") {
    return "fuera_de_alcance debe ser booleano.";
  }
  for (const [variable, definicion] of Object.entries(KNOWLEDGE.variables)) {
    const valor = (caso as unknown as Record<string, unknown>)[variable];
    if (valor === null || valor === undefined) continue;
    if (
      typeof valor !== "number" ||
      !Number.isFinite(valor) ||
      valor < definicion.rango[0] ||
      valor > definicion.rango[1]
    ) {
      return `El campo ${variable} debe estar entre ${definicion.rango[0]} y ${definicion.rango[1]}, o ser null.`;
    }
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { caso?: Caso };
    if (!body.caso || typeof body.caso !== "object") {
      return NextResponse.json({ error: "Se requiere el objeto caso." }, { status: 400 });
    }

    const caso = body.caso;
    const invalido = validar(caso);
    if (invalido) return NextResponse.json({ error: invalido }, { status: 400 });

    const resultado = evaluarCaso(caso);
    const guardado = await guardarEvaluacion(resultado);
    return NextResponse.json({ resultado, guardado });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error inesperado." },
      { status: 400 },
    );
  }
}
