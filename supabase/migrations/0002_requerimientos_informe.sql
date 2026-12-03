-- RF8/RNF5: el registro ahora guarda emergencia, datos del caso y reglas activadas.
-- Se elimina la obligatoriedad de tipo_caso (columna heredada del prototipo anterior).
-- La clave publishable no permite DDL: ejecutar este archivo en Supabase → SQL Editor.

alter table public.evaluaciones
  add column if not exists emergencia text,
  add column if not exists datos_caso jsonb not null default '{}'::jsonb,
  add column if not exists reglas_activadas jsonb not null default '[]'::jsonb;

alter table public.evaluaciones alter column tipo_caso drop not null;

grant select on table public.evaluaciones to anon, authenticated;
grant insert, select on table public.evaluaciones to service_role;
