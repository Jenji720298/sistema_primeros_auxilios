import Link from "next/link";
import { listarEvaluaciones } from "@/adapters/supabase";

export const dynamic = "force-dynamic";

export default async function Historial() {
  const { modo, filas, error } = await listarEvaluaciones();

  return (
    <>
      <h1>Historial de ejecuciones (RF8)</h1>
      {modo === "demo" && (
        <p className="aviso neutro">
          Modo demo: Supabase no está configurado. Copia <code>.env.example</code> a{" "}
          <code>.env.local</code> y aplica las migraciones para guardar y ver registros.
        </p>
      )}
      {error && modo === "supabase" && <p className="aviso error">{error}</p>}
      {filas.length === 0 ? (
        <p>No hay ejecuciones registradas todavía. <Link href="/">Evaluar un caso</Link>.</p>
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
              </tr>
            </thead>
            <tbody>
              {filas.map((fila) => (
                <tr key={fila.id}>
                  <td>{new Date(fila.fecha_hora).toLocaleString("es")}</td>
                  <td>{fila.emergencia}</td>
                  <td>{fila.estado}</td>
                  <td>{fila.categoria_salida}</td>
                  <td>{fila.puntaje_difuso ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
