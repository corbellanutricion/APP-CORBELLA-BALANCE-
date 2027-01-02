-- Componentes de la sesión de entrenamiento (C1-C7, documento del usuario):
-- "Calidad de tejido" (C1, liberación miofascial) y "Recuperación" (C7,
-- respiraciones/estrategias externas/alimentación/actividad de recuperación)
-- no tenían pilar propio -- se agregan al vocabulario de pilares, igual que
-- cuando se agregaron 'core'/'balance'. Puramente nuevos valores permitidos;
-- no reclasifica nada existente (el coach los asigna a mano desde el
-- catálogo cuando quiera).

alter table public.exercises drop constraint if exists exercises_pillar_check;
alter table public.exercises
  add constraint exercises_pillar_check
  check (pillar is null or pillar in (
    'calidad_tejido', 'movilidad', 'activacion', 'core', 'balance', 'pliometria',
    'balisticos', 'potencia', 'fuerza', 'accesorios', 'hipertrofia',
    'sistemas_energeticos', 'recuperacion', 'estiramientos'
  ));

alter table public.program_exercises drop constraint if exists program_exercises_pillar_check;
alter table public.program_exercises
  add constraint program_exercises_pillar_check
  check (pillar is null or pillar in (
    'calidad_tejido', 'movilidad', 'activacion', 'core', 'balance', 'pliometria',
    'balisticos', 'potencia', 'fuerza', 'accesorios', 'hipertrofia',
    'sistemas_energeticos', 'recuperacion', 'estiramientos'
  ));
