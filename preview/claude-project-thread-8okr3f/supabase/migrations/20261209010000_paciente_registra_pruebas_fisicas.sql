-- El coach quiere poder trabajar la batería de pruebas a distancia: que el
-- paciente registre sus propios resultados desde su app cuando no están
-- juntos en sesión, igual que ya puede registrar su peso y sus medidas.
-- Antes el paciente solo podía LEER sus propios resultados (el registro
-- era exclusivamente del lado del coach).
drop policy if exists "patient logs own fitness test results" on public.fitness_test_results;
create policy "patient logs own fitness test results" on public.fitness_test_results
  for insert
  with check (patient_id = auth.uid());
