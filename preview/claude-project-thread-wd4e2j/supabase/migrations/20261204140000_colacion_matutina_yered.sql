-- Yered reportó hambre a media mañana -- se agrega una Colación matutina a
-- su plan activo (70e69191-104d-40ba-bfd7-4b72897ff001) sin tocar Desayuno,
-- Comida ni Cena (se mantienen iguales). Se recorre el "sort" de Comida/Cena
-- para que la colación quede entre Desayuno y Comida.
update public.plan_meals set sort = 2 where id = '64e9c840-8c1f-47a5-ac7f-07a83032e68c'; -- Comida
update public.plan_meals set sort = 3 where id = 'fc581395-4452-4b97-9ee3-aeea819ce454'; -- Cena

insert into public.menus (id, name, slot, dish_type) values
  ('m_yered_colacion1', 'Queso panela con piña', 'Colación', null);

insert into public.menu_items (menu_id, food_id, qty) values
  ('m_yered_colacion1', 'f15', 80),  -- Queso Panela
  ('m_yered_colacion1', 'f43', 150); -- Piña

with nueva_colacion as (
  insert into public.plan_meals (nutrition_plan_id, patient_id, coach_id, name, time, sort)
  values ('70e69191-104d-40ba-bfd7-4b72897ff001', '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'Colación matutina', '10:30', 1)
  returning id
)
insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items)
select id, '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', 'm_yered_colacion1', 1,
  '[{"foodId":"f15","qty":80},{"foodId":"f43","qty":150}]'::jsonb
from nueva_colacion;
