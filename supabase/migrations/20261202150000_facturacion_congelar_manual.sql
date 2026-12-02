-- El coach pidió además un interruptor manual para congelar a un paciente de
-- inmediato (ej. uno que nunca ha pagado), sin esperar a que se calcule una
-- fecha de vencimiento vencida. manual_freeze gana siempre sobre next_due_date.

alter table public.patient_billing
  add column if not exists manual_freeze boolean not null default false;
