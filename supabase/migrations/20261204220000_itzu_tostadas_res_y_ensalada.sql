-- Paciente ITZU (c417579c-0623-41f4-a11b-318de0a30f29), plan activo
-- ac06c699-4ee6-407d-90b5-ca8122bc30c3. Se agregan 2 menús nuevos como
-- SEGUNDA opción (no se toca lo que ya tenía en Comida/Cena):
--   Cena: "Tostadas de res con verdura" (objetivo Cena: 545 kcal / 36 P /
--     49 C / 22 G -- 3 carbohidrato, 2 grasa, 4 proteína, 1 verdura).
--   Comida: "Ensalada verde con carne de res y camote cocido" (objetivo
--     Comida: 640 kcal / 40 P / 68 C / 22 G -- 4 carbohidrato, 2 grasa,
--     4 proteína, 2 verdura).
-- Carne de res = "Filete de res (sirloin)" (f70), el mismo que ya usa en
-- sus otros menús de Comida/Cena.

insert into public.menus (id, name, slot, dish_type) values
  ('m_itzu_cena1', 'Tostadas de res con verdura', 'Cena', null),
  ('m_itzu_comida1', 'Ensalada verde con carne de res y camote cocido', 'Comida', null);

insert into public.menu_items (menu_id, food_id, qty) values
  -- Cena: 518 kcal, 40 P, 47 C, 21 G
  ('m_itzu_cena1', 'f32', 45),     -- Tostada de Maíz Horneada (3 ración x 15g)
  ('m_itzu_cena1', 'f70', 120),    -- Filete de res (sirloin) (4 ración x 30g)
  ('m_itzu_cena1', 'f35', 60),     -- Aguacate (2 ración x 30g)
  ('m_itzu_cena1', 'f53', 100),    -- Calabacita (zucchini) (1 ración x 100g)
  ('m_itzu_cena1', 'f56', 80),     -- Jitomate (tomate Rojo)
  -- Comida: 614 kcal, 42 P, 73 C, 19 G
  ('m_itzu_comida1', 'f129', 280), -- Camote cocido (4 ración x 70g)
  ('m_itzu_comida1', 'f70', 120),  -- Filete de res (sirloin) (4 ración x 30g)
  ('m_itzu_comida1', 'f35', 60),   -- Aguacate (2 ración x 30g)
  ('m_itzu_comida1', 'f55', 200),  -- Lechuga Romana (2 ración x 100g)
  ('m_itzu_comida1', 'f54', 80);   -- Pepino

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items)
select pm.id, 'c417579c-0623-41f4-a11b-318de0a30f29', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', v.menu_id, 1, v.custom_items::jsonb
from public.plan_meals pm
join (values
  ('Cena', 'm_itzu_cena1', '[{"foodId":"f32","qty":45},{"foodId":"f70","qty":120},{"foodId":"f35","qty":60},{"foodId":"f53","qty":100},{"foodId":"f56","qty":80}]'),
  ('Comida', 'm_itzu_comida1', '[{"foodId":"f129","qty":280},{"foodId":"f70","qty":120},{"foodId":"f35","qty":60},{"foodId":"f55","qty":200},{"foodId":"f54","qty":80}]')
) as v(meal_name, menu_id, custom_items) on v.meal_name = pm.name
where pm.nutrition_plan_id = 'ac06c699-4ee6-407d-90b5-ca8122bc30c3';
