-- Batería de pruebas físicas, basada en el material "MMA Batería de Pruebas"
-- (Jay Ehrenstein / Apeks Performance), ya usado antes para las
-- progresiones de levantamientos olímpicos (ver migración de
-- 2026-11-22). Los 7 bloques son los mismos de la tabla "Pruebas para el
-- perfil antropométrico, metabólico y de fuerza/potencia/velocidad" del
-- material, en el mismo orden.
--
-- Decisiones de alcance (confirmadas con el usuario):
--   - No se duplican altura/masa corporal/%grasa como "pruebas": ya existen
--     como patients.height_cm/weight_kg y body_metrics.body_fat_pct. Solo
--     se agrega "alcance" (envergadura), que no se trackea en ningún lado.
--   - Normativos: solo los generalizables (1RM relativo a peso corporal,
--     velocidad pico en salto/lanzamiento cargado), por nivel. Se omite el
--     dataset de FC/VO2/lactato por categoría de peso UFC -- es de
--     peleadores profesionales, no aplica a los pacientes de esta app.
--   - El registro de resultados es del lado del coach (sesión de testing
--     supervisada), igual que ya funciona logMeasurements para medidas de
--     cinta -- el paciente solo lee lo propio, no autorregistra todavía.

create table if not exists public.fitness_tests (
  id text primary key,
  name text not null,
  category text not null check (category in (
    'antropometria',
    'potencia_anaerobica_alactica',
    'anaerobico_lactico',
    'aerobico',
    'fuerza',
    'potencia',
    'velocidad'
  )),
  unit text not null,
  protocol text
);

insert into public.fitness_tests (id, name, category, unit, protocol) values
  ('antropometria_alcance', 'Alcance (envergadura)', 'antropometria', 'cm', 'Envergadura brazos en cruz, punta de dedo a punta de dedo.'),
  ('map_10x6s', 'Potencia anaeróbica máxima (10x6s bici)', 'potencia_anaerobica_alactica', 'W/kg', '10 repeticiones de 6s en bici de watts, reportar pico y promedio.'),
  ('rsa_12x20m', 'Sprint repetido 12x20m', 'anaerobico_lactico', 'indice_fatiga', '12 repeticiones de 20m cada 20s, calcular índice de fatiga.'),
  ('test_3min_bici', 'Capacidad anaeróbica láctica (3 min bici)', 'anaerobico_lactico', 'W', 'Esfuerzo máximo de 3 minutos en bici de watts.'),
  ('yoyo_ir2', 'Yo-Yo Intermittent Recovery nivel 2', 'aerobico', 'nivel', 'Preferido sobre IR1/30-15 para atletas de combate por mayor intensidad/demanda láctica.'),
  ('mas', 'Velocidad aeróbica máxima (MAS)', 'aerobico', 'km/h', 'Estimación o test directo de VAM, usar para prescribir intervalos.'),
  ('imtp', 'Jalón isométrico a medio muslo (IMTP)', 'fuerza', 'N', 'Fuerza pico isométrica en posición de medio muslo.'),
  ('1rm_sentadilla', '1RM sentadilla', 'fuerza', 'kg', '1-3RM, reportar también relativo a peso corporal.'),
  ('1rm_press_banca', '1RM press de banca', 'fuerza', 'kg', '1-3RM, reportar también relativo a peso corporal.'),
  ('sentadilla_3rm', 'Sentadilla 3RM', 'fuerza', 'kg', '3 repeticiones máximas, reportar también relativo a peso corporal.'),
  ('press_banca_3rm', 'Press de banca 3RM', 'fuerza', 'kg', '3 repeticiones máximas, reportar también relativo a peso corporal.'),
  ('sentadilla_bulgara_8_12rm', 'Sentadilla búlgara (8-12RM)', 'fuerza', 'kg', 'Carga con la que falla entre 8 y 12 repeticiones por pierna.'),
  ('cmj', 'Salto contramovimiento (CMJ)', 'potencia', 'cm', 'Altura de salto con contramovimiento libre de brazos o con brazos, sin pausa.'),
  ('rsi_drop_jump', 'Salto de profundidad 40cm (RSI)', 'potencia', 'indice', 'Caída desde 40cm, minimizar tiempo de contacto. Índice reactivo = altura salto / tiempo de contacto.'),
  ('sentadilla_salto_carga_0', 'Sentadilla con salto (0% masa corporal)', 'potencia', 'm/s', 'Velocidad pico, sin carga externa. Parte del perfil fuerza-velocidad cargado.'),
  ('sentadilla_salto_carga_50', 'Sentadilla con salto (50% masa corporal)', 'potencia', 'm/s', 'Velocidad pico, carga externa = 50% del peso corporal.'),
  ('sentadilla_salto_carga_100', 'Sentadilla con salto (100% masa corporal)', 'potencia', 'm/s', 'Velocidad pico, carga externa = 100% del peso corporal.'),
  ('lanzamiento_banca_carga_0', 'Lanzamiento de press de banca (0% masa corporal)', 'potencia', 'm/s', 'Velocidad pico, lanzamiento balístico sin carga externa.'),
  ('lanzamiento_banca_carga_50', 'Lanzamiento de press de banca (50% masa corporal)', 'potencia', 'm/s', 'Velocidad pico, carga externa = 50% del peso corporal.'),
  ('lanzamiento_banca_carga_100', 'Lanzamiento de press de banca (100% masa corporal)', 'potencia', 'm/s', 'Velocidad pico, carga externa = 100% del peso corporal.'),
  ('sprint_10m', 'Sprint 10m', 'velocidad', 's', 'Salida parada, tiempo a 10m.'),
  ('sprint_20m', 'Sprint 20m', 'velocidad', 's', 'Salida parada, tiempo a 20m.')
on conflict (id) do nothing;

alter table public.fitness_tests enable row level security;

drop policy if exists "p_fitness_tests_read" on public.fitness_tests;
create policy "p_fitness_tests_read" on public.fitness_tests
  for select to public using (auth.uid() is not null);

drop policy if exists "p_fitness_tests_write" on public.fitness_tests;
create policy "p_fitness_tests_write" on public.fitness_tests
  for all to public using (is_coach()) with check (is_coach());

-- Normativos generalizables (James et al. 2016a) -- NO incluye datos por
-- categoría de peso UFC (específicos de MMA profesional, no aplican aquí).
create table if not exists public.fitness_test_norms (
  id uuid primary key default gen_random_uuid(),
  test_id text not null references public.fitness_tests (id),
  level text not null check (level in ('profesional', 'semi_profesional', 'amateur')),
  value numeric not null,
  notes text,
  unique (test_id, level)
);

insert into public.fitness_test_norms (test_id, level, value, notes) values
  ('1rm_sentadilla', 'profesional', 2.05, 'Relativo a peso corporal (kg/kg). James et al. 2016a'),
  ('1rm_sentadilla', 'semi_profesional', 1.84, 'Relativo a peso corporal (kg/kg). James et al. 2016a'),
  ('1rm_sentadilla', 'amateur', 1.56, 'Relativo a peso corporal (kg/kg). James et al. 2016a'),
  ('1rm_press_banca', 'profesional', 1.40, 'Relativo a peso corporal (kg/kg). James et al. 2016a'),
  ('1rm_press_banca', 'semi_profesional', 1.25, 'Relativo a peso corporal (kg/kg). James et al. 2016a'),
  ('1rm_press_banca', 'amateur', 1.15, 'Relativo a peso corporal (kg/kg). James et al. 2016a'),
  ('sentadilla_salto_carga_0', 'profesional', 4.1, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_0', 'semi_profesional', 3.8, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_0', 'amateur', 3.2, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_50', 'profesional', 2.7, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_50', 'semi_profesional', 2.5, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_50', 'amateur', 2.3, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_100', 'profesional', 2.0, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_100', 'semi_profesional', 1.86, 'Velocidad pico (m/s). James et al. 2016a'),
  ('sentadilla_salto_carga_100', 'amateur', 1.75, 'Velocidad pico (m/s). James et al. 2016a')
on conflict (test_id, level) do nothing;

alter table public.fitness_test_norms enable row level security;

drop policy if exists "p_fitness_test_norms_read" on public.fitness_test_norms;
create policy "p_fitness_test_norms_read" on public.fitness_test_norms
  for select to public using (auth.uid() is not null);

drop policy if exists "p_fitness_test_norms_write" on public.fitness_test_norms;
create policy "p_fitness_test_norms_write" on public.fitness_test_norms
  for all to public using (is_coach()) with check (is_coach());

create table if not exists public.fitness_test_results (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  test_id text not null references public.fitness_tests (id),
  coach_id uuid,
  test_date date not null,
  value numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists fitness_test_results_patient_idx
  on public.fitness_test_results (patient_id, test_date desc);

alter table public.fitness_test_results enable row level security;

-- El paciente solo lee lo propio -- el registro es del lado del coach
-- (sesión de testing supervisada), igual que ya pasa con body_metrics.
drop policy if exists "patient reads own fitness test results" on public.fitness_test_results;
create policy "patient reads own fitness test results" on public.fitness_test_results
  for select using (patient_id = auth.uid());

drop policy if exists "coach manages fitness test results" on public.fitness_test_results;
create policy "coach manages fitness test results" on public.fitness_test_results
  for all using (is_coach()) with check (is_coach());
