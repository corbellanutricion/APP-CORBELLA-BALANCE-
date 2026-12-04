-- Agrega al catálogo 5 alimentos que no existían y que un paciente (Yered)
-- reportó como disponibles: tinga de pollo, carnitas, birria, guacamole y
-- chile de árbol. Valores nutricionales por 100 g, estimados a partir de
-- referencias estándar para platillos mexicanos preparados.
insert into public.foods (id, name, category, kcal, protein, carbs, fat, base_unit)
values
  (gen_random_uuid()::text, 'Tinga de pollo', 'proteina', 150, 14, 4, 9, 'g'),
  (gen_random_uuid()::text, 'Carnitas', 'proteina', 280, 24, 0, 20, 'g'),
  (gen_random_uuid()::text, 'Birria', 'proteina', 200, 18, 2, 14, 'g'),
  (gen_random_uuid()::text, 'Guacamole', 'grasa', 150, 2, 8, 14, 'g'),
  (gen_random_uuid()::text, 'Chile de árbol seco', 'verdura', 320, 12, 55, 9, 'g');
