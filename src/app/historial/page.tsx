import Link from "next/link";
import { listarEvaluaciones } from "@/adapters/supabase";

export const dynamic = "force-dynamic";

export default async function Historial() {
  const { modo, filas, error } = await listarEvaluaciones();

  return (
    <>
      <h1>Historial de evaluaciones</h1>
      {modo === "demo" && (
        <p className="aviso neutro">
          Modo demo: Supabase no está configurado. Copia <code>.env.example</code> a{" "}
          <code>.env.local</code> y aplica la migración para guardar y ver registros.
        </p>
      )}
      {error && modo === "supabase" && <p className="aviso error">{error}</p>}
      {filas.length === 0 ? (
        <p>No hay evaluaciones registradas todavía.{" "}
          <Link href="/">Evaluar un caso</Link>.
        </p>
      ) : (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>ID caso</th>
                <th>Estado</th>
                <th>Categoría</th>
                <th>Puntaje</th>
                <th>Evaluador</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((fila) => (
                <tr key={fila.id}>
                  <td>{new Date(fila.fecha_hora).toLocaleString("es")}</td>
                  <td>{fila.id_caso}</td>
                  <td>{fila.estado}</td>
                  <td>{fila.categoria_salida}</td>
                  <td>{fila.puntaje_difuso ?? "—"}</td>
                  <td>{fila.observador}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
