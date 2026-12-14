-- Falta de la migración anterior (20261213120000): el expediente clínico
-- guarda cada sección del ABCDE+entrenamiento en su PROPIA columna jsonb
-- (no es un solo JSON con sub-claves libres), así que la nueva sección
-- "Salud deportiva (PAR-Q+)" necesita su propia columna igual que
-- entrenamiento/estilo_vida -- si no, PostgREST responde "Could not find
-- the 'salud_deportiva' column of 'clinical_records' in the schema cache"
-- al guardar (visto en vivo probando con el paciente de prueba).
alter table public.clinical_records
  add column if not exists salud_deportiva jsonb not null default '{}'::jsonb;
