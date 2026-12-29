-- Historial de facturación: registro de cada congelar/descongelar manual y
-- cada pago registrado, para que el coach pueda ver qué pasó y cuándo sin
-- tener que revisarlo directo en la base de datos (ver caso Edith,
-- 2026-12-29 -- "Descongelar" parecía no haber hecho nada y no había forma
-- de saber, desde la app, cuándo fue el último cambio real).

create table if not exists public.patient_billing_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  event_type text not null check (event_type in ('freeze', 'unfreeze', 'payment', 'plan_updated')),
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists patient_billing_events_patient_id_idx
  on public.patient_billing_events (patient_id, created_at desc);

alter table public.patient_billing_events enable row level security;

-- Igual que patient_payments: de uso interno del coach, el paciente no
-- necesita verlo.
drop policy if exists "coach manages billing events" on public.patient_billing_events;
create policy "coach manages billing events" on public.patient_billing_events
  for all
  using (is_coach())
  with check (is_coach());
