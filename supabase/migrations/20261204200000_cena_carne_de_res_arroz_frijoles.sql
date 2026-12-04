-- Reemplaza "Tacos de birria..." en Cena por "Carne de res con arroz,
-- frijol negro y aguacate" (734 kcal objetivo: 752 kcal, 61 P, 82 C, 21 G).
-- La otra opción de Cena (Tacos de pollo y carne molida) no se toca.

delete from public.plan_meal_options where menu_id = 'm_yered_cena4';

insert into public.menus (id, name, slot, dish_type) values
  ('m_yered_cena7', 'Carne de res con arroz, frijol negro y aguacate', 'Cena', null);
insert into public.menu_items (menu_id, food_id, qty) values
  ('m_yered_cena7', 'f22', 175),         -- Arroz Blanco Cocido
  ('m_yered_cena7', 'f113', 60),         -- Frijol negro cocido
  ('m_yered_cena7', 'usda171205', 150),  -- Carne de res para guiso, guisada
  ('m_yered_cena7', 'f35', 60),          -- Aguacate
  ('m_yered_cena7', 'f56', 100),         -- Jitomate
  ('m_yered_cena7', 'f164', 100);        -- Cebolla

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items)
select pm.id, '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_cena7', 1,
  '[{"foodId":"f22","qty":175},{"foodId":"f113","qty":60},{"foodId":"usda171205","qty":150},{"foodId":"f35","qty":60},{"foodId":"f56","qty":100},{"foodId":"f164","qty":100}]'::jsonb
from public.plan_meals pm
where pm.nutrition_plan_id = '70e69191-104d-40ba-bfd7-4b72897ff001' and pm.name = 'Cena';
