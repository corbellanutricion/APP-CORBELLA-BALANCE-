-- El paciente no tenía ninguna forma de llenar/corregir su fecha de
-- nacimiento, talla o peso si su cuenta fue creada directamente por el coach
-- (flujo "pedir expediente a cualquier paciente") en vez del autorregistro
-- -- ese flujo nunca pasa por el paso "ficha" donde se pide esto. El coach sí
-- puede llenarlos (botón "Editar"), pero el paciente no.
--
-- Igual que mark_expediente_submitted: en vez de darle al paciente una
-- política de UPDATE sobre toda su fila en patients (lo que reabriría el
-- hueco de seguridad cerrado en la auditoría del 2026-11-28), se usa una
-- función SECURITY DEFINER que SOLO puede tocar estas tres columnas.
create or replace function public.update_patient_antropometricos(
  p_birth_date date,
  p_height_cm numeric,
  p_weight_kg numeric
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.patients
  set birth_date = p_birth_date, height_cm = p_height_cm, weight_kg = p_weight_kg
  where id = auth.uid();
$$;
grant execute on function public.update_patient_antropometricos(date, numeric, numeric) to authenticated;
