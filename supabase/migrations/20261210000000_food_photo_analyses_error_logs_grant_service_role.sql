-- Mismo gotcha que ya se arregló para foods/patients/push_subscriptions (ver
-- 20260913191000_foods_grant_service_role.sql): el comentario original de
-- estas dos tablas decía "la service_role key se salta RLS de todos modos",
-- lo cual es cierto para RLS pero no cubre el GRANT básico de SQL, que es un
-- sistema de permisos aparte y nunca se agregó. Sin este grant, el INSERT
-- (y el SELECT de conteo en food_photo_analyses) falla con "permission
-- denied for table X" -- y como ambos llamados están en catches vacíos a
-- propósito (para no tumbar el análisis de foto ni el resto del reporte de
-- error), esa falla nunca se vio en ningún lado.
grant select, insert on public.food_photo_analyses to service_role;
grant insert on public.error_logs to service_role;
