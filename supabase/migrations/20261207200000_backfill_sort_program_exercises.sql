-- Backfill de "sort" para ejercicios que se crearon ANTES de que saveProgramExercise
-- empezara a asignarlo automáticamente (ver migración/fix de orden anterior). Esos
-- ejercicios quedaron con sort = NULL, y como la consulta que arma el programa no
-- tiene ORDER BY, el orden entre ellos (y respecto a otros de su misma sección)
-- dependía de cómo Postgres decidiera devolver las filas -- no garantizado, podía
-- cambiar de una carga a otra. Esto es lo que seguía viéndose como "orden
-- incorrecto" en Entreno del paciente aun después de los fixes anteriores.
--
-- No hay columna de fecha de creación en program_exercises, así que no se puede
-- reconstruir el orden ORIGINAL exacto en el que el coach los agregó. Se les asigna
-- un número de orden determinístico (al final de los que ya tenían sort válido en
-- esa sección, desempatados por id) -- así queda fijo y estable; si no coincide con
-- lo que el coach quería, ahora sí se puede corregir con las flechas ↑↓ del editor
-- (antes ni eso era posible, porque no había ningún sort real que mover).

with maxes as (
  select program_day_id, section, max(sort) as max_sort
  from program_exercises
  group by program_day_id, section
),
to_fix as (
  select
    pe.id,
    coalesce(m.max_sort, -1) + row_number() over (
      partition by pe.program_day_id, pe.section
      order by pe.id
    ) as new_sort
  from program_exercises pe
  join maxes m
    on m.program_day_id = pe.program_day_id
   and m.section = pe.section
  where pe.sort is null
)
update program_exercises pe
set sort = tf.new_sort
from to_fix tf
where pe.id = tf.id;
