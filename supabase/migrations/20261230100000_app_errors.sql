-- Errores de la app reportados desde los celulares (pacientes y coach).
-- Cuando algo truena en la app, el propio celular deja aquí un renglón con quién fue,
-- qué pasó y en qué teléfono/versión, y el coach lo ve en Configuración > "Errores de la app".
-- (La tabla error_logs de la migración 20260911160000 es otra cosa: errores de las Edge Functions.)
--
-- Seguridad:
--   * Cualquier sesión iniciada puede INSERTAR, pero solo a su propio nombre (user_id = auth.uid())
--     y con tope de 30 reportes por hora, para que un ciclo de errores no llene la tabla.
--   * Solo el coach puede LEER y BORRAR. Un paciente nunca ve errores de nadie.
--   * Solo guarda el mensaje técnico, el lugar del código, el teléfono y la versión:
--     NO guarda datos de salud, ni contenido del plan, ni la dirección completa con tokens.

create table if not exists public.app_errors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid(),
  role text,
  kind text not null default 'error',
  message text not null check (char_length(message) <= 1000),
  where_at text check (char_length(where_at) <= 500),
  route text check (char_length(route) <= 300),
  stack text check (char_length(stack) <= 4000),
  user_agent text check (char_length(user_agent) <= 400),
  app_build text check (char_length(app_build) <= 100),
  standalone boolean,
  created_at timestamptz not null default now()
);

create index if not exists app_errors_created_at_idx on public.app_errors (created_at desc);
create index if not exists app_errors_user_created_idx on public.app_errors (user_id, created_at desc);

alter table public.app_errors enable row level security;

-- Cuenta los reportes recientes de una persona. Es SECURITY DEFINER porque quien inserta
-- no puede leer la tabla (RLS), y sin esto el tope por hora nunca vería nada.
create or replace function public.app_errors_recent_count(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.app_errors
  where user_id = p_user and created_at > now() - interval '1 hour'
$$;

revoke all on function public.app_errors_recent_count(uuid) from public;
grant execute on function public.app_errors_recent_count(uuid) to authenticated;

drop policy if exists "users insert own app_errors" on public.app_errors;
create policy "users insert own app_errors" on public.app_errors
  for insert to authenticated
  with check (user_id = auth.uid() and public.app_errors_recent_count(auth.uid()) < 30);

drop policy if exists "coach reads app_errors" on public.app_errors;
create policy "coach reads app_errors" on public.app_errors
  for select to authenticated
  using (auth.uid() = '29e3fed0-eb0d-4912-b6b2-9a9b6879d399'::uuid);

drop policy if exists "coach deletes app_errors" on public.app_errors;
create policy "coach deletes app_errors" on public.app_errors
  for delete to authenticated
  using (auth.uid() = '29e3fed0-eb0d-4912-b6b2-9a9b6879d399'::uuid);

grant insert, select, delete on public.app_errors to authenticated;
grant all on public.app_errors to service_role;
