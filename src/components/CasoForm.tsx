"use client";

import { useState } from "react";
import { CASOS_EJEMPLO } from "@/core/casosEjemplo";
import type { Caso, Resultado, TipoCaso } from "@/core/tipos";
import { Resultado as VistaResultado, type EstadoGuardado } from "./Resultado";

const TIPOS: TipoCaso[] = ["Ordinario", "Limite", "Dato faltante", "Fuera de alcance"];

export function CasoForm() {
  const [nombreCaso, setNombreCaso] = useState(CASOS_EJEMPLO[0].nombre);
  const [caso, setCaso] = useState<Caso>({ ...CASOS_EJEMPLO[0].caso });
  const [observador, setObservador] = useState("EVAL-01");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [guardado, setGuardado] = useState<EstadoGuardado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  function cambiarCaso(nombre: string) {
    setNombreCaso(nombre);
    const encontrado = CASOS_EJEMPLO.find((x) => x.nombre === nombre);
    if (encontrado) setCaso({ ...encontrado.caso });
    setResultado(null);
    setGuardado(null);
    setError(null);
  }

  function actualizar<K extends keyof Caso>(clave: K, valor: Caso[K]) {
    setCaso((anterior) => ({ ...anterior, [clave]: valor }));
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCargando(true);
    setError(null);
    setResultado(null);
    setGuardado(null);
    try {
      const respuesta = await fetch("/api/evaluar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caso, observador }),
      });
      const datos = (await respuesta.json()) as {
        resultado?: Resultado;
        guardado?: EstadoGuardado;
        error?: string;
      };
      if (!respuesta.ok || !datos.resultado) {
        setError(datos.error ?? "No se pudo evaluar el caso.");
        return;
      }
      setResultado(datos.resultado);
      setGuardado(datos.guardado ?? null);
    } catch {
      setError("No se pudo contactar con el servidor.");
    } finally {
      setCargando(false);
    }
  }

  const sinGravedad = caso.gravedad === null;

  return (
    <>
      <form className="formulario" onSubmit={enviar}>
        <div className="grupo ancho">
          <label htmlFor="caso">Caso simulado</label>
          <select
            id="caso"
            value={nombreCaso}
            onChange={(e) => cambiarCaso(e.target.value)}
          >
            {CASOS_EJEMPLO.map(({ nombre }) => (
              <option key={nombre} value={nombre}>
                {nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="columnas">
          <div className="columna">
            <div className="grupo">
              <label htmlFor="id_caso">ID del caso</label>
              <input
                id="id_caso"
                value={caso.id_caso}
                onChange={(e) => actualizar("id_caso", e.target.value)}
              />
            </div>
            <div className="grupo">
              <label htmlFor="tipo_caso">Tipo de caso</label>
              <select
                id="tipo_caso"
                value={caso.tipo_caso}
                onChange={(e) => actualizar("tipo_caso", e.target.value as TipoCaso)}
              >
                {TIPOS.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>
            <div className="grupo">
              <label htmlFor="escenario">Descripción del escenario</label>
              <textarea
                id="escenario"
                rows={3}
                value={caso.escenario}
                onChange={(e) => actualizar("escenario", e.target.value)}
              />
            </div>
            <div className="grupo">
              <label htmlFor="observador">Identificador de sesión / evaluador</label>
              <input
                id="observador"
                value={observador}
                onChange={(e) => setObservador(e.target.value)}
              />
            </div>
          </div>

          <div className="columna">
            <label className="casilla">
              <input
                type="checkbox"
                checked={sinGravedad}
                onChange={(e) =>
                  actualizar("gravedad", e.target.checked ? null : 5)
                }
              />
              Simular dato faltante en gravedad
            </label>
            <Slider
              etiqueta="Gravedad percibida del síntoma"
              valor={caso.gravedad ?? 5}
              deshabilitado={sinGravedad}
              onChange={(v) => actualizar("gravedad", v)}
            />
            <Slider
              etiqueta="Riesgo del entorno escolar"
              valor={caso.riesgo ?? 5}
              onChange={(v) => actualizar("riesgo", v)}
            />
            <Slider
              etiqueta="Rapidez / evolución del evento"
              valor={caso.evolucion ?? 5}
              onChange={(v) => actualizar("evolucion", v)}
            />
            <label className="casilla">
              <input
                type="checkbox"
                checked={caso.senal_critica}
                onChange={(e) => actualizar("senal_critica", e.target.checked)}
              />
              Señal crítica (dificultad respiratoria, desmayo o sangrado abundante)
            </label>
            <label className="casilla">
              <input
                type="checkbox"
                checked={caso.exposicion_ambiente}
                onChange={(e) => actualizar("exposicion_ambiente", e.target.checked)}
              />
              Posible intoxicación / aire contaminado / aula sin ventilar
            </label>
            <label className="casilla">
              <input
                type="checkbox"
                checked={caso.fuera_de_alcance}
                onChange={(e) => actualizar("fuera_de_alcance", e.target.checked)}
              />
              Fuera del alcance (diagnóstico médico / prescripción)
            </label>
          </div>
        </div>

        <button type="submit" disabled={cargando} className="boton-principal">
          {cargando ? "Evaluando…" : "Evaluar caso y registrar"}
        </button>
      </form>

      {error && <p className="aviso error">{error}</p>}
      {resultado && <VistaResultado resultado={resultado} guardado={guardado} />}
    </>
  );
}

function Slider({
  etiqueta,
  valor,
  deshabilitado = false,
  onChange,
}: {
  etiqueta: string;
  valor: number;
  deshabilitado?: boolean;
  onChange: (valor: number) => void;
}) {
  return (
    <div className="grupo">
      <label htmlFor={etiqueta}>
        {etiqueta}: <strong>{valor.toFixed(2)}</strong>
      </label>
      <input
        id={etiqueta}
        type="range"
        min={0}
        max={10}
        step={0.5}
        value={valor}
        disabled={deshabilitado}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
