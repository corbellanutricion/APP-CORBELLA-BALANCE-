-- Los ejercicios de "sistemas_energeticos" (elíptica, bicicleta, caminadora, trote
-- continuo, remo, etc.) se habían sembrado con muscle_group = 'Cuerpo completo'
-- (migración 20261111210000_training_rendimiento_pillars.sql) solo como placeholder
-- para que el pilar no quedara vacío -- esa migración decía explícitamente "se pueden
-- sumar más después desde el catálogo". El problema: 'Cuerpo completo' también lo usan
-- ejercicios de fuerza reales (arranque, trap bar, etc.), así que al filtrar por grupo
-- muscular, la elíptica/bicicleta/caminadora aparecían mezcladas ahí en vez de tener su
-- propio grupo -- justo lo que el coach reportó ("aparece en cuerpo continuo").
--
-- Se crea el grupo muscular "Sistemas energéticos" (no cuenta como volumen de
-- hipertrofia, igual que Movilidad/Estiramiento) y se reasignan a él TODOS los
-- ejercicios cuyo pilar ya es 'sistemas_energeticos' -- no solo los 7 sembrados
-- originalmente, por si el coach agregó más desde el catálogo admin.

insert into public.muscle_groups (name, counts_as_volume) values ('Sistemas energéticos', false)
on conflict (name) do nothing;

update public.exercises
set muscle_group = 'Sistemas energéticos'
where pillar = 'sistemas_energeticos';
