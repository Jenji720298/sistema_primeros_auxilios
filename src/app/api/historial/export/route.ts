import { listarEvaluaciones } from "@/adapters/supabase";
import { filasACsv } from "@/core/estadisticas";

export const runtime = "nodejs";

function fechaValida(valor: string | null): string | undefined {
  return valor && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : undefined;
}

export async function GET(request: Request) {
  const parametros = new URL(request.url).searchParams;
  const desde = fechaValida(parametros.get("desde"));
  const hasta = fechaValida(parametros.get("hasta"));

  const { filas, error } = await listarEvaluaciones(1000, desde, hasta);
  if (error) return new Response(error, { status: 502 });

  return new Response(filasACsv(filas), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="evaluaciones.csv"',
    },
  });
}
