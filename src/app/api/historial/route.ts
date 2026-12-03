import { NextResponse } from "next/server";
import { listarEvaluaciones } from "@/adapters/supabase";

export const runtime = "nodejs";

export async function GET() {
  const historial = await listarEvaluaciones();
  return NextResponse.json(historial);
}
