-- Ajuste pedido: el licuado de proteína se mueve de Cena a Colación
-- matutina (se le agrega aguacate y se reajustan piña/leche para cuadrar
-- mejor con los 355 kcal de Colación). En Cena se recupera una opción con
-- carne y pollo juntos (carne molida + pechuga de pollo), para llegar a
-- los 730 kcal de Cena -- la otra opción de Cena (tacos de birria) se deja
-- igual, ya cuadraba bien.
-- Objetivos recordados: Desayuno 683 kcal, Colación 355 kcal,
-- Comida 948 kcal, Cena 730 kcal (sin cambios en Desayuno/Comida).

-- Se desvincula el licuado de Cena y el "Pan con queso panela" de Colación
-- (se usa por menu_id, no por plan_meal_id, porque los plan_meal se han
-- estado recreando en la app).
delete from public.plan_meal_options where menu_id in ('m_yered_cena5', 'm_yered_colacion2');

-- El menú del licuado (m_yered_cena5) se reutiliza pero ahora como Colación:
-- se le agrega aguacate y se ajustan piña/leche. 364 kcal, 35 P, 37 C, 11 G.
update public.menus set slot = 'Colación' where id = 'm_yered_cena5';
update public.menu_items set qty = 180 where menu_id = 'm_yered_cena5' and food_id = 'f43'; -- Piña
update public.menu_items set qty = 220 where menu_id = 'm_yered_cena5' and food_id = 'f91'; -- Leche entera
insert into public.menu_items (menu_id, food_id, qty) values ('m_yered_cena5', 'f35', 20); -- Aguacate

-- Nueva opción de Cena con carne y pollo: 707 kcal, 55 P, 76 C, 23 G.
insert into public.menus (id, name, slot, dish_type) values
  ('m_yered_cena6', 'Tacos de pollo y carne molida con nopales y aguacate', 'Cena', null);
insert into public.menu_items (menu_id, food_id, qty) values
  ('m_yered_cena6', 'f31', 135),   -- Tortilla de Maíz (4.5 ración x 30g)
  ('m_yered_cena6', 'f2', 90),     -- Pechuga de Pollo sin Piel Cocida (3 ración x 30g)
  ('m_yered_cena6', 'f4', 70),     -- Carne Molida 90/10 (2 ración x 35g)
  ('m_yered_cena6', 'f35', 60),    -- Aguacate (2 ración x 30g)
  ('m_yered_cena6', 'usda169388', 298); -- Nopales cocidos sin sal (2 ración x 149g)

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items)
select pm.id, '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', v.menu_id, 1, v.custom_items::jsonb
from public.plan_meals pm
join (values
  ('Colación matutina', 'm_yered_cena5', '[{"foodId":"f18","qty":30},{"foodId":"f43","qty":180},{"foodId":"f91","qty":220},{"foodId":"f35","qty":20}]'),
  ('Cena', 'm_yered_cena6', '[{"foodId":"f31","qty":135},{"foodId":"f2","qty":90},{"foodId":"f4","qty":70},{"foodId":"f35","qty":60},{"foodId":"usda169388","qty":298}]')
) as v(meal_name, menu_id, custom_items) on v.meal_name = pm.name
where pm.nutrition_plan_id = '70e69191-104d-40ba-bfd7-4b72897ff001';
