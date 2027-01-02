-- Facturación: seguimiento manual de pagos por paciente (mensual/trimestral/
-- semestral/anual) y bloqueo de acceso con pantalla de aviso cuando la
-- membresía vence. No hay cobro dentro de la app -- el coach registra el
-- pago manualmente (monto, método, nota opcional) y el sistema calcula la
-- próxima fecha de vencimiento según la frecuencia configurada.

create table if not exists public.patient_billing (
  patient_id uuid primary key references public.patients(id) on delete cascade,
  frequency text not null default 'mensual' check (frequency in ('mensual', 'trimestral', 'semestral', 'anual')),
  amount numeric,
  last_payment_date date,
  next_due_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.patient_payments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  paid_at date not null default current_date,
  amount numeric,
  method text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists patient_payments_patient_id_idx
  on public.patient_payments (patient_id, paid_at desc);

alter table public.patient_billing enable row level security;
alter table public.patient_payments enable row level security;

-- El paciente solo puede LEER su propio estatus de facturación (para que la
-- app sepa si su membresía está congelada) -- nunca puede escribirlo.
drop policy if exists "patient reads own billing" on public.patient_billing;
create policy "patient reads own billing" on public.patient_billing
  for select
  using (patient_id = auth.uid());

-- El coach administra toda la facturación (único coach en esta app).
drop policy if exists "coach manages billing" on public.patient_billing;
create policy "coach manages billing" on public.patient_billing
  for all
  using (is_coach())
  with check (is_coach());

-- El historial de pagos es de uso interno del coach -- el paciente no
-- necesita verlo, solo saber si está al corriente o congelado.
drop policy if exists "coach manages payments" on public.patient_payments;
create policy "coach manages payments" on public.patient_payments
  for all
  using (is_coach())
  with check (is_coach());
