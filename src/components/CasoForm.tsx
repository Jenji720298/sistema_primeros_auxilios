"use client";

import { useState } from "react";
import { CASOS_EJEMPLO } from "@/core/casosEjemplo";
import { KNOWLEDGE } from "@/core/conocimiento";
import { GUIAS_CAMPOS, GUIA_GENERAL, IMAGENES_EMERGENCIA, type GuiaCampo } from "@/core/guiasCampo";
import type { Caso, CodigoEmergencia, Resultado } from "@/core/tipos";
import { Resultado as VistaResultado, type EstadoGuardado } from "./Resultado";

const ETIQUETAS: Record<string, string> = {
  dolor: "Dolor",
  deformidad_hinchazon: "Deformidad o hinchazón",
  movimiento: "Capacidad de movimiento",
  sangrado: "Cantidad de sangrado",
  profundidad: "Profundidad de la herida",
  sangrado_tras_presionar: "Sangrado tras presionar",
  conciencia_golpe: "Nivel de conciencia",
  vomitos: "Vómitos",
  dolor_cabeza: "Dolor de cabeza",
  sintomas_respiratorios: "Síntomas respiratorios",
  conciencia_intoxicacion: "Nivel de conciencia",
  personas_afectadas: "Personas afectadas",
};

function casoVacio(emergencia: CodigoEmergencia): Caso {
  const base: Record<string, unknown> = { emergencia, fuera_de_alcance: false };
  for (const variable of Object.keys(KNOWLEDGE.variables)) base[variable] = null;
  return base as unknown as Caso;
}

export function CasoForm() {
  const [nombreCaso, setNombreCaso] = useState(CASOS_EJEMPLO[0].nombre);
  const [caso, setCaso] = useState<Caso>({ ...CASOS_EJEMPLO[0].caso });
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [guardado, setGuardado] = useState<EstadoGuardado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const emergencia = KNOWLEDGE.emergencias.find((e) => e.codigo === caso.emergencia);
  const personalizado = nombreCaso === "Personalizado";

  function cambiarEmergencia(codigo: CodigoEmergencia) {
    setCaso(casoVacio(codigo));
    setNombreCaso("Personalizado");
    limpiar();
  }

  function cambiarCaso(nombre: string) {
    setNombreCaso(nombre);
    const encontrado = CASOS_EJEMPLO.find((x) => x.nombre === nombre);
    if (encontrado) {
      setCaso({ ...encontrado.caso });
    } else {
      // "Personalizado": se limpian los datos pero se conserva la emergencia activa.
      const codigo = caso.emergencia || KNOWLEDGE.emergencias[0].codigo;
      setCaso(casoVacio(codigo as CodigoEmergencia));
    }
    limpiar();
  }

  function limpiar() {
    setResultado(null);
    setGuardado(null);
    setError(null);
  }

  function actualizar(clave: keyof Caso, valor: number | null | boolean) {
    setCaso((anterior) => ({ ...anterior, [clave]: valor }));
  }

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCargando(true);
    limpiar();
    try {
      const respuesta = await fetch("/api/evaluar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caso }),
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

  return (
    <>
      <form className="formulario" onSubmit={enviar}>
        <div className="grupo ancho">
          <label htmlFor="caso">Caso simulado</label>
          <select id="caso" value={nombreCaso} onChange={(e) => cambiarCaso(e.target.value)}>
            {KNOWLEDGE.emergencias.map((e) => (
              <optgroup key={e.codigo} label={e.nombre}>
                {CASOS_EJEMPLO.filter((x) => x.caso.emergencia === e.codigo).map(({ nombre }) => (
                  <option key={nombre} value={nombre}>{nombre}</option>
                ))}
              </optgroup>
            ))}
            <option value="Personalizado">Personalizado</option>
          </select>
        </div>
        <div className="grupo ancho">
          <label htmlFor="emergencia">Tipo de emergencia (RF1)</label>
          <select
            id="emergencia"
            value={caso.emergencia}
            disabled={!personalizado}
            onChange={(e) => cambiarEmergencia(e.target.value as CodigoEmergencia)}
          >
            {KNOWLEDGE.emergencias.map((e) => (
              <option key={e.codigo} value={e.codigo}>{e.nombre}</option>
            ))}
          </select>
          {!personalizado && (
            <p className="pista">Selecciona «Personalizado» para cambiar la emergencia.</p>
          )}
        </div>

        <section className="alcance">
          <label className="casilla">
            <input
              type="checkbox"
              checked={caso.fuera_de_alcance}
              onChange={(e) => actualizar("fuera_de_alcance", e.target.checked)}
            />
            <span>
              <strong>Caso fuera de alcance (RF7)</strong>
              <span className="tenue">
                Marcar cuando se solicite un diagnóstico o una prescripción médica.
                No cambia la emergencia seleccionada y deriva el caso sin inferencia difusa.
              </span>
            </span>
          </label>
        </section>

        {!caso.fuera_de_alcance && caso.emergencia && IMAGENES_EMERGENCIA[caso.emergencia] && (
          <section className="guia-visual">
            <img
              src={IMAGENES_EMERGENCIA[caso.emergencia].src}
              alt={IMAGENES_EMERGENCIA[caso.emergencia].alt}
              width={80}
              height={80}
            />
            <div>
              <strong>{emergencia?.nombre}</strong>
              <p>{IMAGENES_EMERGENCIA[caso.emergencia].descripcion}</p>
              <p className="tenue">{GUIA_GENERAL.texto}</p>
            </div>
          </section>
        )}

        <div className="columna">
          {emergencia?.campos.map((campo) => {
            const def = KNOWLEDGE.variables[campo];
            return (
              <Campo
                key={campo}
                variable={campo}
                etiqueta={ETIQUETAS[campo] ?? campo}
                min={def.rango[0]}
                max={def.rango[1]}
                valor={(caso as unknown as Record<string, number | null>)[campo]}
                guia={GUIAS_CAMPOS[campo]}
                onChange={(v) => actualizar(campo as keyof Caso, v)}
              />
            );
          })}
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

function Campo({
  variable,
  etiqueta,
  min,
  max,
  valor,
  guia,
  onChange,
}: {
  variable: string;
  etiqueta: string;
  min: number;
  max: number;
  valor: number | null;
  guia?: GuiaCampo;
  onChange: (valor: number | null) => void;
}) {
  const sinDato = valor === null;
  return (
    <div className="grupo">
      <label className="casilla">
        <input
          type="checkbox"
          checked={sinDato}
          onChange={(e) => onChange(e.target.checked ? null : (min + max) / 2)}
        />
        Sin dato registrado (datos faltantes)
      </label>
      <label htmlFor={variable}>
        {etiqueta}: <strong>{sinDato ? "—" : valor.toFixed(1)}</strong>
      </label>
      <input
        id={variable}
        type="range"
        min={min}
        max={max}
        step={max > 10 ? 1 : 0.5}
        value={valor ?? (min + max) / 2}
        disabled={sinDato}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {guia && (
        <details className="ayuda">
          <summary>¿Qué debo ingresar aquí?</summary>
          <p>{guia.pregunta}</p>
          <p className="tenue">{guia.referencia}</p>
        </details>
      )}
    </div>
  );
}
