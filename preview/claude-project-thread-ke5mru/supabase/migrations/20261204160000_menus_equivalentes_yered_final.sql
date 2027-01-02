-- Yered ya borró sus 4 tiempos de comida y los volvió a crear (los
-- plan_meals tienen IDs nuevos). Se construyen 2 menús por tiempo de comida
-- (incluye Colación matutina) usando SOLO su lista de alimentos disponibles,
-- calculados para cuadrar con el cuadro de equivalentes ya capturado en
-- "⚖️ Equivalentes" para este plan (public.plan_meal_equivalences):
--   Desayuno: 4 carbohidrato, 1 fruta, 1.5 grasa, 5 proteína  (~682 kcal)
--   Colación matutina: 2 carbohidrato, 1 fruta, 1 grasa, 3 proteína (~410 kcal)
--   Comida: 6.5 carbohidrato, 2.5 grasa, 6 proteína, 2 verdura (~947 kcal)
--   Cena: 4.5 carbohidrato, 2 grasa, 4 proteína, 2 verdura (~675 kcal)
-- La cantidad de cada alimento = su portion_g (gramos por ración, ya
-- capturado en el catálogo) x el número de raciones de su grupo.
-- Cena, opción B: scoop de proteína + fruta que mencionaste -- es más ligera
-- que el objetivo de Cena (no trae verdura ni cuadra las 4 raciones de
-- proteína con el whey solo); la dejo igual porque la pediste explícita,
-- pero puede quedar corta en kcal para una cena completa -- lo señalo abajo.

update public.foods set portion_g = 35 where id = '0c276025-3423-48e2-b298-b89564a80da1'; -- Tinga de pollo
update public.foods set portion_g = 20 where id = '535cd3be-f688-41b0-b4cc-cd7a3053e34b'; -- Carnitas
update public.foods set portion_g = 25 where id = '21d9190d-d6f8-489b-a9df-b31c6d048874'; -- Birria
update public.foods set portion_g = 30 where id = '31038bd6-2c18-4e5d-b1fe-9a469d8f12da'; -- Guacamole

insert into public.menus (id, name, slot, dish_type) values
  ('m_yered_desayuno4', 'Quesadillas de queso panela con piña', 'Desayuno', null),
  ('m_yered_desayuno5', 'Burrito de pollo con guacamole y piña', 'Desayuno', null),
  ('m_yered_colacion2', 'Pan con queso panela y piña', 'Colación', null),
  ('m_yered_colacion3', 'Quesadilla de queso panela con guacamole y piña', 'Colación', null),
  ('m_yered_comida4', 'Bowl de carne molida con arroz, champiñones y aguacate', 'Comida', null),
  ('m_yered_comida5', 'Tacos de carnitas y queso panela con nopales y guacamole', 'Comida', null),
  ('m_yered_cena4', 'Tacos de birria y queso panela con nopales y aguacate', 'Cena', null),
  ('m_yered_cena5', 'Licuado de proteína con piña y leche', 'Cena', null);

insert into public.menu_items (menu_id, food_id, qty) values
  -- Desayuno A: 694 kcal, 44 P, 77 C, 24 G
  ('m_yered_desayuno4', 'f31', 120),   -- Tortilla de Maíz (4 ración x 30g)
  ('m_yered_desayuno4', 'f15', 200),   -- Queso Panela (5 ración x 40g)
  ('m_yered_desayuno4', 'f35', 45),    -- Aguacate (1.5 ración x 30g)
  ('m_yered_desayuno4', 'f43', 120),   -- Piña (1 ración x 120g)
  -- Desayuno B: 741 kcal, 58 P, 79 C, 21 G
  ('m_yered_desayuno5', 'f29', 120),   -- Tortilla de Harina (4 x 30g)
  ('m_yered_desayuno5', 'f2', 150),    -- Pechuga de Pollo sin Piel Cocida (5 x 30g)
  ('m_yered_desayuno5', '31038bd6-2c18-4e5d-b1fe-9a469d8f12da', 45), -- Guacamole (1.5 x 30g)
  ('m_yered_desayuno5', 'f43', 120),   -- Piña (1 x 120g)
  -- Colación A: 447 kcal, 28 P, 50 C, 15 G
  ('m_yered_colacion2', 'f27', 60),    -- Pan Blanco (2 x 30g)
  ('m_yered_colacion2', 'f15', 120),   -- Queso Panela (3 x 40g)
  ('m_yered_colacion2', 'f35', 30),    -- Aguacate (1 x 30g)
  ('m_yered_colacion2', 'f43', 120),   -- Piña (1 x 120g)
  -- Colación B: 416 kcal, 26 P, 47 C, 14 G
  ('m_yered_colacion3', 'f31', 60),    -- Tortilla de Maíz (2 x 30g)
  ('m_yered_colacion3', 'f15', 120),   -- Queso Panela (3 x 40g)
  ('m_yered_colacion3', '31038bd6-2c18-4e5d-b1fe-9a469d8f12da', 30), -- Guacamole (1 x 30g)
  ('m_yered_colacion3', 'f43', 120),   -- Piña (1 x 120g)
  -- Comida A: 956 kcal, 58 P, 104 C, 34 G
  ('m_yered_comida4', 'f22', 325),     -- Arroz Blanco Cocido (6.5 x 50g)
  ('m_yered_comida4', 'f4', 210),      -- Carne Molida 90/10 (6 x 35g)
  ('m_yered_comida4', 'f35', 75),      -- Aguacate (2.5 x 30g)
  ('m_yered_comida4', 'f59', 200),     -- Champiñones (2 x 100g)
  -- Comida B: 930 kcal, 53 P, 106 C, 37 G
  ('m_yered_comida5', 'f31', 195),     -- Tortilla de Maíz (6.5 x 30g)
  ('m_yered_comida5', '535cd3be-f688-41b0-b4cc-cd7a3053e34b', 60),  -- Carnitas (3 x 20g)
  ('m_yered_comida5', 'f15', 120),     -- Queso Panela (3 x 40g)
  ('m_yered_comida5', '31038bd6-2c18-4e5d-b1fe-9a469d8f12da', 75),  -- Guacamole (2.5 x 30g)
  ('m_yered_comida5', 'usda169388', 298), -- Nopales cocidos sin sal (2 x 149g)
  -- Cena A: 645 kcal, 34 P, 78 C, 26 G
  ('m_yered_cena4', 'f31', 135),       -- Tortilla de Maíz (4.5 x 30g)
  ('m_yered_cena4', '21d9190d-d6f8-489b-a9df-b31c6d048874', 75),  -- Birria (3 x 25g)
  ('m_yered_cena4', 'f15', 40),        -- Queso Panela (1 x 40g)
  ('m_yered_cena4', 'f35', 60),        -- Aguacate (2 x 30g)
  ('m_yered_cena4', 'usda169388', 298), -- Nopales cocidos sin sal (2 x 149g)
  -- Cena B (scoop de proteína con fruta -- más ligera, ver nota arriba): 314 kcal, 35 P, 28 C, 8 G
  ('m_yered_cena5', 'f18', 30),        -- Whey Protein Aislada (polvo), 1 scoop
  ('m_yered_cena5', 'f43', 120),       -- Piña
  ('m_yered_cena5', 'f91', 240);       -- Leche entera

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items) values
  ('38e7ed09-eecf-4df4-a6d7-83e86c4d6c71', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_desayuno4', 1,
    '[{"foodId":"f31","qty":120},{"foodId":"f15","qty":200},{"foodId":"f35","qty":45},{"foodId":"f43","qty":120}]'::jsonb),
  ('38e7ed09-eecf-4df4-a6d7-83e86c4d6c71', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_desayuno5', 1,
    '[{"foodId":"f29","qty":120},{"foodId":"f2","qty":150},{"foodId":"31038bd6-2c18-4e5d-b1fe-9a469d8f12da","qty":45},{"foodId":"f43","qty":120}]'::jsonb),
  ('5caa436b-023a-4ebc-bc18-4ddc7783c47c', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_colacion2', 1,
    '[{"foodId":"f27","qty":60},{"foodId":"f15","qty":120},{"foodId":"f35","qty":30},{"foodId":"f43","qty":120}]'::jsonb),
  ('5caa436b-023a-4ebc-bc18-4ddc7783c47c', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_colacion3', 1,
    '[{"foodId":"f31","qty":60},{"foodId":"f15","qty":120},{"foodId":"31038bd6-2c18-4e5d-b1fe-9a469d8f12da","qty":30},{"foodId":"f43","qty":120}]'::jsonb),
  ('29f66f4a-9262-4b9b-84fe-5d51d0a15745', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_comida4', 1,
    '[{"foodId":"f22","qty":325},{"foodId":"f4","qty":210},{"foodId":"f35","qty":75},{"foodId":"f59","qty":200}]'::jsonb),
  ('29f66f4a-9262-4b9b-84fe-5d51d0a15745', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_comida5', 1,
    '[{"foodId":"f31","qty":195},{"foodId":"535cd3be-f688-41b0-b4cc-cd7a3053e34b","qty":60},{"foodId":"f15","qty":120},{"foodId":"31038bd6-2c18-4e5d-b1fe-9a469d8f12da","qty":75},{"foodId":"usda169388","qty":298}]'::jsonb),
  ('439bec88-4ac9-4e24-918c-11891fff6e3e', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_cena4', 1,
    '[{"foodId":"f31","qty":135},{"foodId":"21d9190d-d6f8-489b-a9df-b31c6d048874","qty":75},{"foodId":"f15","qty":40},{"foodId":"f35","qty":60},{"foodId":"usda169388","qty":298}]'::jsonb),
  ('439bec88-4ac9-4e24-918c-11891fff6e3e', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_cena5', 1,
    '[{"foodId":"f18","qty":30},{"foodId":"f43","qty":120},{"foodId":"f91","qty":240}]'::jsonb);
