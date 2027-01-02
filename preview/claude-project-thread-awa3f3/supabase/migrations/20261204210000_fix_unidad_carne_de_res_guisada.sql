-- La app muestra la "medida casera" (household_measure) en vez de gramos
-- cuando existe (ver "App del Cliente", measureOf()). Este alimento traía
-- household_measure='onza' con household_measure_g=85 -- mal calibrado
-- (85g no es 1 onza, son casi 3) -- lo que hacía que Yered viera cantidades
-- raras en "onzas" en vez de gramos. Se quita la medida casera para que
-- caiga al fallback en gramos, que es como se quiere mostrar.
update public.foods
set household_measure = null, household_measure_g = null
where id = 'usda171205'; -- Carne de res para guiso, guisada
