-- Historial de evaluaciones. RLS: lectura pública, sin escritura desde el cliente.
-- La API (route handler) escribe con SUPABASE_SECRET_KEY (rol service_role), que nunca se expone.

create table if not exists public.evaluaciones (
  id bigint generated always as identity primary key,
  fecha_hora timestamptz not null default now(),
  observador text not null default 'ANON',
  id_caso text not null,
  tipo_caso text not null,
  estado text not null,
  categoria_salida text not null,
  puntaje_difuso numeric,
  gravedad numeric,
  riesgo numeric,
  evolucion numeric,
  senal_critica boolean not null default false,
  exposicion_ambiente boolean not null default false,
  fuera_de_alcance boolean not null default false,
  orientacion text not null,
  justificacion text not null,
  trazabilidad text not null
);

create index if not exists evaluaciones_fecha_hora_idx
  on public.evaluaciones (fecha_hora desc);

alter table public.evaluaciones enable row level security;

-- RLS no sustituye a los privileges de tabla: Postgres evalúa GRANT antes que la política.
grant select on table public.evaluaciones to anon, authenticated;
grant insert, select on table public.evaluaciones to service_role;

-- Público, solo lectura. No hay políticas INSERT/UPDATE/DELETE para anon/authenticated.
drop policy if exists "lectura_publica_evaluaciones" on public.evaluaciones;
create policy "lectura_publica_evaluaciones"
  on public.evaluaciones for select
  to anon, authenticated
  using (true);

comment on table public.evaluaciones is
  'Evaluaciones del sistema experto difuso. Solo lectura pública; escritura vía clave secreta (service_role) desde la API.';
