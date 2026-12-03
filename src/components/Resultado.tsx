import type { Resultado as ResultadoTipo } from "@/core/tipos";

export interface EstadoGuardado {
  guardado: boolean;
  modo: "supabase" | "demo";
  error?: string;
}

function Etiqueta({ estado }: { estado: string }) {
  return <span className={`etiqueta etiqueta-${estado.toLowerCase()}`}>{estado}</span>;
}

export function Resultado({
  resultado,
  guardado,
}: {
  resultado: ResultadoTipo;
  guardado: EstadoGuardado | null;
}) {
  return (
    <section className="resultado" aria-live="polite">
      <h2>Resultado de la evaluación</h2>
      <div className="resumen">
        <Etiqueta estado={resultado.estado} />
        <strong>{resultado.categoria_salida}</strong>
        {resultado.puntaje_difuso !== null && (
          <span>Puntaje difuso: {resultado.puntaje_difuso}/100</span>
        )}
      </div>
      <div className="bloque orientacion">
        <h3>Orientación informativa</h3>
        <p>{resultado.orientacion}</p>
      </div>
      <div className="bloque">
        <h3>Explicación</h3>
        <p>{resultado.justificacion}</p>
      </div>
      <div className="bloque">
        <h3>Trazabilidad</h3>
        <pre>{resultado.trazabilidad}</pre>
      </div>
      {guardado && (
        <p className={`aviso ${guardado.guardado ? "exito" : "neutro"}`}>
          {guardado.guardado
            ? "Registro guardado en Supabase."
            : `No se guardó el registro: ${guardado.error ?? "modo demo"}`}
        </p>
      )}
    </section>
  );
}
