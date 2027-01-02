-- "Papaya" (f45) estaba mal categorizada como 'carbohidrato' en vez de
-- 'fruta' -- por eso no aparecía al filtrar/generar por el grupo Fruta
-- (solo aparecía "Papayas crudas", la del import USDA). Se corrige la
-- categoría; no afecta los 5 menús que ya la usan (la cantidad/macros no
-- cambian, category es solo metadata de agrupación).
update public.foods set category = 'fruta' where id = 'f45'; -- Papaya
