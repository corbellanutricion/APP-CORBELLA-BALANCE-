-- Clasificación de ejercicios existentes (fuerza/potencia/accesorios) en las
-- categorías de movimiento por región (Completo/Inferior/Superior) agregadas junto
-- a la escalera de 7 niveles (ver MOVEMENT_CATEGORIES en el bundle). Hecha a mano,
-- ejercicio por ejercicio, según el criterio del coach -- no es una heurística de
-- texto. 19 ejercicios se dejaron sin clasificar a propósito (combos de varios
-- movimientos, cuello, arrastre en trineo) porque no encajan limpio en una sola
-- categoría -- el coach los revisa y asigna a mano desde el catálogo si quiere.

alter table public.exercises
  add column if not exists region text,
  add column if not exists movement_category text;

alter table public.exercises drop constraint if exists exercises_region_check;
alter table public.exercises
  add constraint exercises_region_check
  check (region is null or region in ('Completo', 'Inferior', 'Superior'));

update public.exercises set region = 'Completo', movement_category = 'Empuje · jerks'
  where id in ('e_fp6', 'emxmnt4uuc423');

update public.exercises set region = 'Completo', movement_category = 'Híbridos'
  where id in ('e_cb2', 'eclean15', 'eclean25', 'eclean35', 'eclean45', 'eclean55', 'eclean65', 'eclean75', 'esnatch15', 'esnatch25', 'esnatch35', 'esnatch45', 'esnatch55', 'esnatch65', 'esnatch75');

update public.exercises set region = 'Completo', movement_category = 'Jalón · completo y recepción'
  where id in ('e260', 'e_vp4', 'e_vp5', 'eclean13', 'eclean14', 'eclean16', 'eclean23', 'eclean24', 'eclean26', 'eclean33', 'eclean34', 'eclean36', 'eclean43', 'eclean44', 'eclean46', 'eclean53', 'eclean54', 'eclean56', 'eclean63', 'eclean64', 'eclean66', 'eclean73', 'eclean74', 'eclean76', 'esnatch13', 'esnatch14', 'esnatch16', 'esnatch23', 'esnatch24', 'esnatch26', 'esnatch33', 'esnatch34', 'esnatch36', 'esnatch43', 'esnatch44', 'esnatch46', 'esnatch53', 'esnatch54', 'esnatch56', 'esnatch63', 'esnatch64', 'esnatch66', 'esnatch73', 'esnatch74', 'esnatch76');

update public.exercises set region = 'Completo', movement_category = 'Jalón · extensión'
  where id in ('e_cb1', 'eclean11', 'eclean12', 'eclean21', 'eclean22', 'eclean31', 'eclean32', 'eclean41', 'eclean42', 'eclean51', 'eclean52', 'eclean61', 'eclean62', 'eclean71', 'eclean72', 'emsxjdei5x8z0', 'esnatch11', 'esnatch12', 'esnatch21', 'esnatch22', 'esnatch31', 'esnatch32', 'esnatch41', 'esnatch42', 'esnatch51', 'esnatch52', 'esnatch61', 'esnatch62', 'esnatch71', 'esnatch72');

update public.exercises set region = 'Inferior', movement_category = 'Cadena posterior · rodilla extendida'
  where id in ('e18', 'e19', 'e52', 'e53', 'e54', 'e55', 'e56', 'e57', 'e58', 'e59', 'e_cb11', 'e_cb5', 'e_cb8', 'emqiefra1mf75');

update public.exercises set region = 'Inferior', movement_category = 'Estático · bilateral'
  where id in ('e1', 'e20', 'e4', 'e5', 'e_cb7', 'e_vp17', 'e_vp19', 'e_vp20', 'e_vp21', 'emsxi5uqpk8nb', 'emsxji6brnt9s');

update public.exercises set region = 'Inferior', movement_category = 'Estático · unilateral'
  where id in ('e_cb9', 'emsxi7rf45hnr', 'emsxjp0943kk5');

update public.exercises set region = 'Inferior', movement_category = 'Híbrido'
  where id in ('e_vp26');

update public.exercises set region = 'Inferior', movement_category = 'Vertical (arriba/abajo, step up)'
  where id in ('e_cb10');

update public.exercises set region = 'Superior', movement_category = 'Extensión'
  where id in ('e166');

update public.exercises set region = 'Superior', movement_category = 'Flexión'
  where id in ('e_vp18');

update public.exercises set region = 'Superior', movement_category = 'Horizontal · empuje'
  where id in ('e72', 'e_cb12', 'emvzjdn1j6utc');

update public.exercises set region = 'Superior', movement_category = 'Horizontal · jalón'
  where id in ('e123', 'e_cb15', 'e_cb16', 'e_cb17', 'e_cb18', 'e_cb4', 'e_vp11', 'e_vp2');

update public.exercises set region = 'Superior', movement_category = 'Rotación de hombro'
  where id in ('e_cb19', 'e_vp45');

update public.exercises set region = 'Superior', movement_category = 'Vertical · empuje'
  where id in ('e93', 'e_cb13', 'e_vp1', 'e_vp23', 'e_vp25', 'e_vp7', 'emsxk7wyxen6s');

update public.exercises set region = 'Superior', movement_category = 'Vertical · jalón'
  where id in ('e118', 'e119', 'e120', 'e_cb14', 'e_vp16');
