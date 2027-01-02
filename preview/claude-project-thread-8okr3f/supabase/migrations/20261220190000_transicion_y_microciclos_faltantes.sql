-- Dos arreglos al sistema de periodización macro/micro (material del usuario,
-- Jay Ehrenstein/Apeks "Periodización - Estrategias de planificación"):
--
-- 1) macro_fase: el constraint solo permitía 'capacidad'/'rendimiento', pero
--    la UI (MacroFaseCard) ya ofrece 'especifico_fase1/2/3' desde hace rato --
--    nadie los ha seleccionado todavía (verificado: solo 'capacidad' existe
--    en producción, 2 filas), pero habría fallado contra la base de datos en
--    cuanto alguien lo intentara. Se agregan esos 3 valores que ya existían
--    en el código, más 'transicion' (Periodo de Transición -- enlace entre
--    macrociclos, reduce sustancialmente el entrenamiento manteniendo
--    capacidades básicas, 2-6 semanas, pág. 11 del material).
--
-- 2) phase (microciclo): el modelo real tiene 6 tipos de microciclo
--    (Introductorio/Desarrollo-Acumulación/Impacto/Base/Recuperación-Descarga/
--    Competitivo, pág. 17) pero el constraint solo tenía 4. Se agregan 'base'
--    (semana de mantenimiento estable, sin progresión) y 'competitivo'
--    (semana de evento/competencia).

alter table public.program_weeks
  drop constraint if exists program_weeks_macro_fase_check,
  add constraint program_weeks_macro_fase_check
    check (macro_fase in ('capacidad', 'rendimiento', 'especifico_fase1', 'especifico_fase2', 'especifico_fase3', 'transicion') or macro_fase is null);

alter table public.program_weeks
  drop constraint if exists program_weeks_phase_check,
  add constraint program_weeks_phase_check
    check (phase in ('introduccion', 'acumulacion', 'mantenimiento', 'descarga', 'base', 'competitivo') or phase is null);
