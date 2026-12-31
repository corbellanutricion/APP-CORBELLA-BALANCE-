-- Objetivo privado por paciente (SOLO lo ve el coach): qué busca de verdad, su meta y los
-- rangos con los que la app sugiere revisar calorías.
-- Va en una tabla aparte, y no como columna de `patients`, porque el paciente sí puede leer su
-- propia fila de `patients`: una columna ahí llegaría a su celular aunque no se mostrara.
create table if not exists public.coach_targets (
  patient_id uuid primary key references public.patients(id) on delete cascade,
  objetivo text not null,
  meta_kg numeric(5,1) check (meta_kg is null or meta_kg between 25 and 300),
  meta_fecha date,
  ritmo_min numeric(4,2),          -- % del peso por semana; negativo = bajar. null = el del objetivo
  ritmo_max numeric(4,2),
  semanas smallint check (semanas is null or semanas between 1 and 8),
  ajuste_min smallint,
  ajuste_max smallint,
  piso_kcal smallint,
  sin_sugerencias boolean not null default false,
  ultimo_ajuste date,              -- último cambio de calorías aplicado; el peso se compara desde ahí
  updated_at timestamptz not null default now()
);

alter table public.coach_targets enable row level security;

-- Solo el coach de ese paciente. `patient_id <> auth.uid()` lo cierra también para las cuentas
-- que se administran solas. Un paciente no puede leer, crear ni cambiar nada aquí.
drop policy if exists "coach manages coach_targets" on public.coach_targets;
create policy "coach manages coach_targets" on public.coach_targets
  for all to authenticated
  using (patient_id <> auth.uid() and exists (select 1 from public.patients p where p.id = patient_id and p.coach_id = auth.uid()))
  with check (patient_id <> auth.uid() and exists (select 1 from public.patients p where p.id = patient_id and p.coach_id = auth.uid()));

revoke all on public.coach_targets from anon;
grant select, insert, update, delete on public.coach_targets to authenticated;
