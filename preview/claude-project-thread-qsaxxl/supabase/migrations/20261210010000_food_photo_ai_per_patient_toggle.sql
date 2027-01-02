-- El análisis de comida por foto con IA pasa de ser un interruptor global
-- (FOOD_PHOTO_AI_ENABLED en el bundle, todo o nada) a uno por paciente que
-- el coach activa a mano -- cada foto analizada cuesta dinero real en la
-- cuenta de Anthropic. Default false: ningún paciente lo tiene activado
-- hasta que el coach lo prenda explícitamente desde su ficha.
alter table public.patients
  add column if not exists food_photo_ai_enabled boolean not null default false;
