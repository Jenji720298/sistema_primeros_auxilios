import Link from "next/link";
import { listarEvaluaciones } from "@/adapters/supabase";
import { resumir, type Conteo } from "@/core/estadisticas";

export const dynamic = "force-dynamic";

type Params = { searchParams: Promise<{ desde?: string; hasta?: string }> };

function fechaValida(valor?: string): string {
  return valor && /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : "";
}

function Bloque({ titulo, datos, maximo }: { titulo: string; datos: Conteo[]; maximo: number }) {
  return (
    <section className="tarjeta">
      <h2>{titulo}</h2>
      {datos.length === 0 ? (
        <p className="tenue">Sin datos en el periodo.</p>
      ) : (
        <ul className="barras">
          {datos.map((dato) => (
            <li key={dato.nombre}>
              <div className="barra-etiqueta">
                <span>{dato.nombre}</span><strong>{dato.total}</strong>
              </div>
              <div className="barra">
                <div style={{ width: `${Math.max(6, (dato.total / maximo) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Historial({ searchParams }: Params) {
  const params = await searchParams;
  const desde = fechaValida(params.desde);
  const hasta = fechaValida(params.hasta);
  const { modo, filas, error } = await listarEvaluaciones(500, desde || undefined, hasta || undefined);
  const resumen = resumir(filas);
  const maximo = Math.max(
    1,
    ...resumen.porEmergencia.map((x) => x.total),
    ...resumen.porCategoria.map((x) => x.total),
    ...resumen.reglasFrecuentes.map((x) => x.total),
  );
  const consulta = new URLSearchParams();
  if (desde) consulta.set("desde", desde);
  if (hasta) consulta.set("hasta", hasta);
  const sufijo = consulta.toString() ? `?${consulta.toString()}` : "";

  return (
    <>
      <h1>Historial de ejecuciones (RF8)</h1>
      <div className="panel">
        <form method="get" className="filtros">
          <label>Desde <input type="date" name="desde" defaultValue={desde} /></label>
          <label>Hasta <input type="date" name="hasta" defaultValue={hasta} /></label>
          <button type="submit" className="boton-principal">Aplicar filtro</button>
          <Link href="/historial" className="boton-secundario">Limpiar</Link>
        </form>
        <a className="boton-secundario" href={`/api/historial/export${sufijo}`}>
          Descargar CSV
        </a>
      </div>

      {modo === "demo" && (
        <p className="aviso neutro">
          Modo demo: Supabase no está configurado. Copia <code>.env.example</code> a{" "}
          <code>.env.local</code> y aplica las migraciones para guardar y ver registros.
        </p>
      )}
      {error && modo === "supabase" && <p className="aviso error">{error}</p>}

      <section className="resumen-tarjetas">
        <div className="tarjeta total">
          <h2>Evaluaciones</h2>
          <p className="numero">{resumen.total}</p>
          <p className="tenue">Registros en el periodo seleccionado</p>
        </div>
        <Bloque titulo="Por emergencia (RF1)" datos={resumen.porEmergencia} maximo={maximo} />
        <Bloque titulo="Por categoría (RF4)" datos={resumen.porCategoria} maximo={maximo} />
        <Bloque titulo="Reglas más activadas (RF5)" datos={resumen.reglasFrecuentes} maximo={maximo} />
      </section>

      <h2>Detalle de ejecuciones</h2>
      {filas.length === 0 ? (
        <p>No hay ejecuciones registradas en este periodo. <Link href="/">Evaluar un caso</Link>.</p>
      ) : (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Emergencia</th>
                <th>Estado</th>
                <th>Categoría</th>
                <th>Puntaje</th>
                <th>Reglas</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((fila) => (
                <tr key={fila.id}>
                  <td>{new Date(fila.fecha_hora).toLocaleString("es")}</td>
                  <td>{fila.emergencia || "—"}</td>
                  <td>{fila.estado}</td>
                  <td>{fila.categoria_salida}</td>
                  <td>{fila.puntaje_difuso ?? "—"}</td>
                  <td>{(fila.reglas_activadas ?? []).map((r) => r.id).join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
