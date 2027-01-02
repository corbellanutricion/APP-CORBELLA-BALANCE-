-- Ajuste de Desayuno a petición: en vez de las 2 opciones anteriores, deja
-- "Tacos de pollo" y "Quesadillas de pollo con queso", ambas con verduras
-- de su lista (jitomate/cebolla en los tacos, champiñones/pimiento en las
-- quesadillas) -- la verdura no estaba en el cuadro de Equivalentes de
-- Desayuno, se agrega como relleno igual que se agregó la fruta en Cena.
-- Objetivo de Desayuno (sin cambios): 4 carbohidrato, 1 fruta, 1.5 grasa,
-- 5 proteína (~682 kcal).

delete from public.plan_meal_options where menu_id in ('m_yered_desayuno4', 'm_yered_desayuno5');
delete from public.menu_items where menu_id in ('m_yered_desayuno4', 'm_yered_desayuno5');
delete from public.menus where id in ('m_yered_desayuno4', 'm_yered_desayuno5');

insert into public.menus (id, name, slot, dish_type) values
  ('m_yered_desayuno6', 'Tacos de pollo con jitomate y cebolla', 'Desayuno', null),
  ('m_yered_desayuno7', 'Quesadillas de pollo con queso, champiñones y pimiento', 'Desayuno', null);

insert into public.menu_items (menu_id, food_id, qty) values
  -- Tacos de pollo: 699 kcal, 57 P, 87 C, 16 G
  ('m_yered_desayuno6', 'f31', 120),   -- Tortilla de Maíz (4 ración x 30g)
  ('m_yered_desayuno6', 'f2', 150),    -- Pechuga de Pollo sin Piel Cocida (5 ración x 30g)
  ('m_yered_desayuno6', 'f35', 45),    -- Aguacate (1.5 ración x 30g)
  ('m_yered_desayuno6', 'f43', 120),   -- Piña (1 ración x 120g)
  ('m_yered_desayuno6', 'f56', 100),   -- Jitomate
  ('m_yered_desayuno6', 'f164', 100),  -- Cebolla
  -- Quesadillas de pollo con queso: 727 kcal, 55 P, 76 C, 23 G
  ('m_yered_desayuno7', 'f29', 90),    -- Tortilla de Harina (3 ración x 30g)
  ('m_yered_desayuno7', 'f2', 90),     -- Pechuga de Pollo sin Piel Cocida (3 ración x 30g)
  ('m_yered_desayuno7', 'f15', 80),    -- Queso Panela (2 ración x 40g)
  ('m_yered_desayuno7', 'f35', 45),    -- Aguacate (1.5 ración x 30g)
  ('m_yered_desayuno7', 'f43', 120),   -- Piña (1 ración x 120g)
  ('m_yered_desayuno7', 'f59', 100),   -- Champiñones
  ('m_yered_desayuno7', 'usda170427', 149); -- Pimientos verdes crudos

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items)
select pm.id, '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', v.menu_id, 1, v.custom_items::jsonb
from public.plan_meals pm
join (values
  ('m_yered_desayuno6', '[{"foodId":"f31","qty":120},{"foodId":"f2","qty":150},{"foodId":"f35","qty":45},{"foodId":"f43","qty":120},{"foodId":"f56","qty":100},{"foodId":"f164","qty":100}]'),
  ('m_yered_desayuno7', '[{"foodId":"f29","qty":90},{"foodId":"f2","qty":90},{"foodId":"f15","qty":80},{"foodId":"f35","qty":45},{"foodId":"f43","qty":120},{"foodId":"f59","qty":100},{"foodId":"usda170427","qty":149}]')
) as v(menu_id, custom_items) on true
where pm.nutrition_plan_id = '70e69191-104d-40ba-bfd7-4b72897ff001' and pm.name = 'Desayuno';
