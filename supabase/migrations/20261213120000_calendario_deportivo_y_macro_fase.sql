-- Preparación física vendida sin nutrición (punto 3-4 de la ampliación
-- pedida por el coach): calendario de eventos deportivos del atleta
-- (competencias/evaluaciones con fecha) y una segunda etiqueta de fase por
-- semana -- "capacidad" (preparación general) vs "rendimiento" (preparación
-- específica/puesta a punto) -- independiente del `phase` ya existente
-- (introduccion/acumulacion/mantenimiento/descarga, modelo de bloques de
-- hipertrofia). El coach la asigna manualmente, igual que ya decide
-- `phase` a mano -- la app solo muestra la directriz, nunca la calcula
-- sola a partir de la fecha del evento.

alter table public.program_weeks
  add column if not exists macro_fase text,
  add constraint program_weeks_macro_fase_check
    check (macro_fase in ('capacidad', 'rendimiento') or macro_fase is null);

create table if not exists public.sport_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  coach_id uuid not null,
  event_date date not null,
  name text not null,
  event_type text not null check (event_type in ('competencia', 'evaluacion', 'otro')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists sport_events_patient_idx
  on public.sport_events (patient_id, event_date);

alter table public.sport_events enable row level security;

-- Mismo patrón que fitness_test_results: el paciente solo lee lo propio,
-- el coach administra todo.
create policy "patient reads own sport events"
on public.sport_events for select
using (patient_id = auth.uid());

create policy "coach manages sport events"
on public.sport_events for all
using (is_coach())
with check (is_coach());
