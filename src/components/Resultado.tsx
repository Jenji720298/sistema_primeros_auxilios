import type { Resultado as ResultadoTipo, ReglaActivada } from "@/core/tipos";

export interface EstadoGuardado {
  guardado: boolean;
  modo: "supabase" | "demo";
  error?: string;
}

function TablaReglas({ titulo, reglas }: { titulo: string; reglas: ReglaActivada[] }) {
  return (
    <div className="bloque">
      <h3>{titulo}</h3>
      {reglas.length === 0 ? (
        <p>Ninguna.</p>
      ) : (
        <table>
          <thead><tr><th>Regla</th><th>Grado de activación</th><th>Consecuente</th></tr></thead>
          <tbody>
            {reglas.map((r) => (
              <tr key={r.id}><td>{r.id}</td><td>{r.grado}</td><td>{r.consecuente}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function Resultado({
  resultado,
  guardado,
}: {
  resultado: ResultadoTipo;
  guardado: EstadoGuardado | null;
}) {
  const datos = Object.entries(resultado.datos_entrada).filter(([, v]) => v !== null);
  return (
    <section className="resultado" aria-live="polite">
      <h2>Resultado de la evaluación</h2>
      <div className="resumen">
        <strong>{resultado.emergencia}</strong>
        <span className="etiqueta">{resultado.estado}</span>
        <strong>{resultado.categoria_salida}</strong>
        {resultado.puntaje_difuso !== null && (
          <span>Prioridad difusa: {resultado.puntaje_difuso}/100</span>
        )}
      </div>
      <p className="advertencia">{resultado.aviso}</p>
      <div className="bloque">
        <h3>Datos ingresados (RF5)</h3>
        <p>{datos.map(([k, v]) => `${k}: ${v}`).join(" · ") || "Sin datos"}</p>
      </div>
      <div className="bloque orientacion">
        <h3>Orientación informativa</h3>
        <p>{resultado.orientacion}</p>
      </div>
      <div className="bloque">
        <h3>Explicación</h3>
        <p>{resultado.justificacion}</p>
      </div>
      <TablaReglas titulo="Reglas difusas activadas (RF5)" reglas={resultado.reglas_activadas} />
      <TablaReglas titulo="Reglas de seguridad activadas (RF6)" reglas={resultado.reglas_seguridad} />
      <div className="bloque">
        <h3>Trazabilidad (RNF2)</h3>
        <pre>{resultado.trazabilidad}</pre>
      </div>
      {guardado && (
        <p className={`aviso ${guardado.guardado ? "exito" : "neutro"}`}>
          {guardado.guardado
            ? "Ejecución registrada (RF8)."
            : `No se guardó el registro: ${guardado.error ?? "modo demo"}`}
        </p>
      )}
    </section>
  );
}
