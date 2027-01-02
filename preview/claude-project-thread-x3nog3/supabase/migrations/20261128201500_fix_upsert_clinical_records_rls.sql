-- El guardado del expediente del paciente (saveClinicalRecord) usa un
-- "upsert" -- INSERT ... ON CONFLICT (patient_id) DO UPDATE -- para tener un
-- solo registro por paciente. Postgres NO combina correctamente dos
-- políticas RLS separadas (una de INSERT, otra de UPDATE) cuando el
-- statement usa ON CONFLICT DO UPDATE: falla con "new row violates row-level
-- security policy" SIEMPRE, incluso cuando cada política por separado es
-- correcta y aunque no exista fila previa con la que choque. Comprobado
-- directo contra la base de datos (simulando el upsert con el JWT del
-- paciente): con las dos políticas separadas falla 100% de las veces; con
-- una sola política FOR ALL funciona. Se reemplazan por una sola.
drop policy if exists "clinical_records: el paciente escribe su propio expediente" on public.clinical_records;
drop policy if exists "clinical_records: el paciente actualiza su propio expediente" on public.clinical_records;

create policy "clinical_records: el paciente lee/escribe su propio expediente"
on public.clinical_records for all
to authenticated
using (patient_id = auth.uid())
with check (patient_id = auth.uid());
