-- Agrega "dropset" a las técnicas de intensificación (junto a rest-pause, myo-reps,
-- cluster) y su parámetro propio: % de reducción de peso por bajada. El coach pidió
-- que el selector de "Tipo de serie" (Normal/Biserie/Triserie) y el de técnica de
-- intensificación vivan en el mismo control -- eso es solo UI, aquí solo se agrega
-- el valor nuevo y su columna.

alter table public.program_exercises
  drop constraint if exists program_exercises_technique_check;

alter table public.program_exercises
  add constraint program_exercises_technique_check
  check (technique is null or technique in ('rest_pause', 'myo_reps', 'cluster', 'dropset'));

alter table public.program_exercises
  add column if not exists technique_drop_pct integer;

alter table public.program_exercises
  add constraint program_exercises_technique_drop_pct_check
  check (technique_drop_pct is null or technique_drop_pct > 0);
