-- El plan de Yered se volvió a recrear (plan_meals con IDs nuevos otra vez,
-- 0 opciones en los 4 tiempos) y además cambiaron 2 raciones en el cuadro
-- de Equivalentes: Colación matutina proteína 3->2, Cena proteína 4->5.
-- Los menús ya armados siguen existiendo en el catálogo global -- solo se
-- ajustan las cantidades que cambiaron y se vuelven a enlazar los 8 menús
-- (2 por tiempo de comida) a los plan_meal_id actuales, buscándolos por
-- nombre para no depender de un ID que puede volver a cambiar.

-- Colación matutina: proteína 3->2 raciones (Queso Panela 120g -> 80g)
update public.menu_items set qty = 80 where menu_id = 'm_yered_colacion2' and food_id = 'f15';
update public.menu_items set qty = 80 where menu_id = 'm_yered_colacion3' and food_id = 'f15';

-- Cena: proteína 4->5 raciones (Queso Panela 40g -> 80g, Birria sin cambio)
update public.menu_items set qty = 80 where menu_id = 'm_yered_cena4' and food_id = 'f15';

insert into public.plan_meal_options (plan_meal_id, patient_id, coach_id, menu_id, scale, custom_items)
select pm.id, '8bad41bf-ce60-4f37-9ea9-2185c4581e9e', '29e3fed0-eb0d-4912-b6b2-9a9b6879d399', v.menu_id, 1, v.custom_items::jsonb
from public.plan_meals pm
join (values
  ('Desayuno', 'm_yered_desayuno6', '[{"foodId":"f31","qty":120},{"foodId":"f2","qty":150},{"foodId":"f35","qty":45},{"foodId":"f43","qty":120},{"foodId":"f56","qty":100},{"foodId":"f164","qty":100}]'),
  ('Desayuno', 'm_yered_desayuno7', '[{"foodId":"f29","qty":90},{"foodId":"f2","qty":90},{"foodId":"f15","qty":80},{"foodId":"f35","qty":45},{"foodId":"f43","qty":120},{"foodId":"f59","qty":100},{"foodId":"usda170427","qty":149}]'),
  ('Colación matutina', 'm_yered_colacion2', '[{"foodId":"f27","qty":60},{"foodId":"f15","qty":80},{"foodId":"f35","qty":30},{"foodId":"f43","qty":120}]'),
  ('Colación matutina', 'm_yered_colacion3', '[{"foodId":"f31","qty":60},{"foodId":"f15","qty":80},{"foodId":"31038bd6-2c18-4e5d-b1fe-9a469d8f12da","qty":30},{"foodId":"f43","qty":120}]'),
  ('Comida', 'm_yered_comida4', '[{"foodId":"f22","qty":325},{"foodId":"f4","qty":210},{"foodId":"f35","qty":75},{"foodId":"f59","qty":200}]'),
  ('Comida', 'm_yered_comida5', '[{"foodId":"f31","qty":195},{"foodId":"535cd3be-f688-41b0-b4cc-cd7a3053e34b","qty":60},{"foodId":"f15","qty":120},{"foodId":"31038bd6-2c18-4e5d-b1fe-9a469d8f12da","qty":75},{"foodId":"usda169388","qty":298}]'),
  ('Cena', 'm_yered_cena4', '[{"foodId":"f31","qty":135},{"foodId":"21d9190d-d6f8-489b-a9df-b31c6d048874","qty":75},{"foodId":"f15","qty":80},{"foodId":"f35","qty":60},{"foodId":"usda169388","qty":298}]'),
  ('Cena', 'm_yered_cena5', '[{"foodId":"f18","qty":30},{"foodId":"f43","qty":120},{"foodId":"f91","qty":240}]')
) as v(meal_name, menu_id, custom_items) on v.meal_name = pm.name
where pm.nutrition_plan_id = '70e69191-104d-40ba-bfd7-4b72897ff001';
