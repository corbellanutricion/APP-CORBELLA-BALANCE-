-- Punto 3-4 de preparación física: documentar explícitamente cuál de los 3
-- modelos de planificación ("Modelos de periodización y programación",
-- Jay Ehrenstein/Apeks Performance Institute) sigue un programa -- hoy es
-- 100% implícito en qué fases macro va eligiendo el coach semana a semana.
-- El coach lo marca a mano; no se calcula ni se fuerza nada automáticamente.
alter table public.programs
  add column if not exists periodization_model text,
  add constraint programs_periodization_model_check
    check (periodization_model in ('tradicional', 'corto_plazo', 'alto_rendimiento') or periodization_model is null);
