-- Paciente Yered (8bad41bf-ce60-4f37-9ea9-2185c4581e9e) mandó la lista de
-- alimentos que SÍ tiene disponibles. Se crean 3 menús nuevos (uno por
-- tiempo de comida) hechos exclusivamente con esos alimentos y se agregan
-- como opción EXTRA a su plan activo (70e69191-104d-40ba-bfd7-4b72897ff001),
-- sin tocar las opciones que ya tenía -- varias de las cuales usan
-- ingredientes que ella no reportó como disponibles (pavo, tilapia, atún,
-- lomo de cerdo, huevo). El coach decide si las deja, las usa en vez de las
-- otras, o las ajusta.
-- Macros calculadas a mano por alimento x cantidad para que cada menú caiga
-- dentro del rango que ya traían las demás opciones de ese mismo tiempo de
-- comida (Desayuno ~950-1010 kcal, Comida ~850-935 kcal, Cena ~700-765 kcal).

insert into public.menus (id, name, slot, dish_type) values
  ('m_yered_desayuno1', 'Burritos de pollo con frijoles negros y queso', 'Desayuno', null),
  ('m_yered_comida1', 'Bowl de pollo con arroz, frijoles negros y verduras', 'Comida', null),
  ('m_yered_cena1', 'Tacos de carne molida con nopales y queso panela', 'Cena', null);

insert into public.menu_items (menu_id, food_id, qty) values
  -- Desayuno: ~929 kcal, 68 P, 92 C, 32 G
  ('m_yered_desayuno1', 'f29', 120),   -- Tortilla de Harina
  ('m_yered_desayuno1', 'f2', 130),    -- Pechuga de Pollo sin Piel Cocida
  ('m_yered_desayuno1', 'f113', 100),  -- Frijol negro cocido
  ('m_yered_desayuno1', 'f99', 30),    -- Queso cheddar
  ('m_yered_desayuno1', 'f35', 50),    -- Aguacate
  ('m_yered_desayuno1', 'f56', 40),    -- Jitomate
  ('m_yered_desayuno1', 'f164', 20),   -- Cebolla
  -- Comida: ~916 kcal, 67 P, 98 C, 29 G
  ('m_yered_comida1', 'f2', 160),          -- Pechuga de Pollo sin Piel Cocida
  ('m_yered_comida1', 'f22', 200),         -- Arroz Blanco Cocido
  ('m_yered_comida1', 'f113', 80),         -- Frijol negro cocido
  ('m_yered_comida1', 'f53', 100),         -- Calabacita (zucchini)
  ('m_yered_comida1', 'usda170427', 50),   -- Pimientos verdes crudos
  ('m_yered_comida1', 'f164', 30),         -- Cebolla
  ('m_yered_comida1', 'f56', 40),          -- Jitomate
  ('m_yered_comida1', 'f35', 150),         -- Aguacate
  -- Cena: ~732 kcal, 60 P, 69 C, 25 G
  ('m_yered_cena1', 'f3', 200),            -- Carne Molida 95/5
  ('m_yered_cena1', 'f31', 120),           -- Tortilla de Maíz
  ('m_yered_cena1', 'usda169388', 100),    -- Nopales cocidos sin sal
  ('m_yered_cena1', 'f15', 40),            -- Queso Panela
  ('m_yered_cena1', 'f56', 50),            -- Jitomate
  ('m_yered_cena1', 'f164', 30),           -- Cebolla
  ('m_yered_cena1', 'usda169395', 15),     -- Chiles serranos crudos
  ('m_yered_cena1', 'f35', 60);            -- Aguacate

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items) values
  ('da11f1df-1630-46e2-81b2-97aac68464e5', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_desayuno1', 1,
    '[{"foodId":"f29","qty":120},{"foodId":"f2","qty":130},{"foodId":"f113","qty":100},{"foodId":"f99","qty":30},{"foodId":"f35","qty":50},{"foodId":"f56","qty":40},{"foodId":"f164","qty":20}]'::jsonb),
  ('64e9c840-8c1f-47a5-ac7f-07a83032e68c', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_comida1', 1,
    '[{"foodId":"f2","qty":160},{"foodId":"f22","qty":200},{"foodId":"f113","qty":80},{"foodId":"f53","qty":100},{"foodId":"usda170427","qty":50},{"foodId":"f164","qty":30},{"foodId":"f56","qty":40},{"foodId":"f35","qty":150}]'::jsonb),
  ('fc581395-4452-4b97-9ee3-aeea819ce454', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_cena1', 1,
    '[{"foodId":"f3","qty":200},{"foodId":"f31","qty":120},{"foodId":"usda169388","qty":100},{"foodId":"f15","qty":40},{"foodId":"f56","qty":50},{"foodId":"f164","qty":30},{"foodId":"usda169395","qty":15},{"foodId":"f35","qty":60}]'::jsonb);
