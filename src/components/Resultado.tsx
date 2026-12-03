import { IMAGENES_EMERGENCIA } from "@/core/guiasCampo";
import type { ReglaActivada, Resultado as ResultadoTipo } from "@/core/tipos";

export interface EstadoGuardado {
  guardado: boolean;
  modo: "supabase" | "demo";
  error?: string;
}

const IMAGENES_PRIORIDAD: Record<string, { src: string; alt: string }> = {
  baja: { src: "/resultados/baja.svg", alt: "Prioridad baja" },
  media: { src: "/resultados/media.svg", alt: "Prioridad media" },
  alta: { src: "/resultados/alta.svg", alt: "Prioridad alta" },
  derivacion: { src: "/resultados/derivacion.svg", alt: "Derivación" },
  insuficiente: { src: "/resultados/insuficiente.svg", alt: "Información insuficiente" },
};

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
  const icono = IMAGENES_PRIORIDAD[resultado.codigo_salida] ?? IMAGENES_PRIORIDAD.insuficiente;
  const imagenEmergencia = IMAGENES_EMERGENCIA[resultado.emergencia_codigo];
  const datos = Object.entries(resultado.datos_entrada).filter(([, v]) => v !== null);
  const lineas = resultado.orientacion.split("\n").map((l) => l.trim()).filter(Boolean);
  const titulo = lineas.shift() ?? resultado.categoria_salida;
  const pasos = lineas
    .filter((l) => /^\d+\./.test(l))
    .map((l) => l.replace(/^\d+\.\s*/, ""));
  const notas = lineas.filter((l) => !/^\d+\./.test(l));

  return (
    <section className="resultado" aria-live="polite">
      <div className="resultado-cabecera">
        <img className="icono-prioridad" src={icono.src} alt={icono.alt} width={72} height={72} />
        <div>
          <p className="tenue">Resultado de la evaluación</p>
          <h2 className="resultado-titulo">{titulo}</h2>
          <div className="resumen">
            {imagenEmergencia && (
              <span className="mini-emergencia">
                <img src={imagenEmergencia.src} alt="" width={28} height={28} />
                {resultado.emergencia}
              </span>
            )}
            <span className="etiqueta">{resultado.estado}</span>
            <strong>{resultado.categoria_salida}</strong>
            {resultado.puntaje_difuso !== null && (
              <span>Prioridad difusa: {resultado.puntaje_difuso}/100</span>
            )}
          </div>
        </div>
      </div>

      <section className="orientacion-destacada">
        <div className="orientacion-cabecera">
          <strong>Qué hacer ahora</strong>
          <span className="tenue">Orientación informativa · sigue estos pasos en orden</span>
        </div>
        {pasos.length > 0 && (
          <ol className="pasos">
            {pasos.map((paso, i) => <li key={i}>{paso}</li>)}
          </ol>
        )}
        {notas.map((nota, i) => <p className="nota" key={i}>{nota}</p>)}
      </section>

      <div className="detalles-tecnicos">
        <h3>Detalles del registro</h3>
        <div className="bloque">
          <h3>Datos ingresados (RF5)</h3>
          <p>{datos.map(([k, v]) => `${k}: ${v}`).join(" · ") || "Sin datos"}</p>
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
