-- El botón "🥊 Deporte" del calendario semanal (Alto rendimiento) no distinguía
-- qué tipo de sesión deportiva era -- se agrega un sub-tipo opcional
-- (sparring / técnica-táctica / competencia / otro) para esos días.

alter table public.program_days
  add column if not exists sport_subtype text; -- 'sparring' | 'tecnica_tactica' | 'competencia' | 'otro', solo aplica cuando session_type = 'deporte'
