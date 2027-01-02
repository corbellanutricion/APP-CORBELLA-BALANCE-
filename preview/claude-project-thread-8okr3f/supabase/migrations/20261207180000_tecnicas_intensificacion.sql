-- Técnicas de intensificación (rest-pause, myo-reps, clusters): comparten la
-- misma forma -- serie principal + pausas cortas + mini-series -- así que basta
-- una sola estructura de columnas para las tres. Es aditivo y opcional -- si el
-- coach no elige ninguna, el ejercicio se ve igual que antes.

alter table public.program_exercises
  add column if not exists technique text,
  add column if not exists technique_pause_sec integer,
  add column if not exists technique_rounds integer,
  add column if not exists technique_mini_reps text;

alter table public.program_exercises
  add constraint program_exercises_technique_check
  check (technique is null or technique in ('rest_pause', 'myo_reps', 'cluster'));

alter table public.program_exercises
  add constraint program_exercises_technique_pause_sec_check
  check (technique_pause_sec is null or technique_pause_sec > 0);

alter table public.program_exercises
  add constraint program_exercises_technique_rounds_check
  check (technique_rounds is null or technique_rounds > 0);
