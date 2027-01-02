// Perfil del cliente: node pruebas/perfiles.js — base INVENTADA, nunca toca Supabase.
// El perfil solo muestra u oculta: la base de todos sigue ahí y nada guardado cambia. En hipertrofia y salud, lo de atletas
// no sale ni con datos guardados de antes: se enciende en "Perfil".
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

// p2 Diego: hipertrofia. p1 Mariana: híbrido. p6 Jorge: alto rendimiento, con velocidad. p5 Ana: solo nutrición. p4 Luis: solo entrenamiento.
const SEMILLA = `;(() => {
  const T = __T, dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const meta = { pr0: 'hibrido', pr1: 'hipertrofia', pr5: 'rendimiento' };
  T.programs.forEach(p => { if (meta[p.id]) p.goal = meta[p.id]; });
  T.program_days.filter(d => d.program_id === 'pr1').forEach(d => { d.session_type = 'hipertrofia'; d.sport_subtype = null; if (/^Sparring/.test(d.name)) d.name = 'Completo'; });
  T.exercises.forEach(e => { if (e.id === 'e0') e.velocity_category = 'inferior'; if (e.id === 'e3') e.velocity_category = 'empuje'; });
  T.velocity_zones = [{ id: 'potencia', name: 'Potencia', sort: 1, reps_min: 3, reps_max: 5, load_pct_min: 40, load_pct_max: 60, total_volume: {} }];
  T.fitness_tests = [{ id: 'cmj', name: 'Salto', category: 'potencia', unit: 'cm' }];
  T.program_exercises.filter(e => e.program_day_id.startsWith('pr5') && e.exercise_id === 'e0').forEach(e => { e.velocity_zone = 'potencia'; e.zone_level = 'general'; });
  T.program_exercises.filter(e => e.exercise_id === 'e0').forEach(e => { e.pillar = 'fuerza'; });
  T.workout_logs.filter(l => l.patient_id === 'p6').forEach(l => T.set_logs.filter(s => s.workout_log_id === l.id && s.exercise_id === 'e0').forEach(s => { s.velocity_ms = 0.82; }));
  T.patient_billing.forEach(b => { b.next_due_date = dia(25); b.manual_freeze = false; });
  T.patients.forEach(p => T.readiness_checks.push({ id: 'rc' + p.id, patient_id: p.id, date: dia(0), sleep: 4, energy: 4, soreness: 4, nutrition: 4, mood: 4, total: 20, level: 'normal' }));
  try { const x = sessionStorage.semilla; if (x) (0, eval)(x); } catch (e) { console.error(e); }
})();`;

const PROGRESO = '[data-screen-label="Cliente · Progreso"] button[aria-pressed]';
const irA = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
const comoPaciente = async (abrir, id, nombre, extra) => { const p = await abrir('?as=' + id, extra); await p.getByText('Hola, ' + nombre).waitFor(); return p; };
const comoCoach = async (abrir, nombre, extra) => {
  const p = await abrir('', extra);
  await irA(p, 'Clientes'); await p.getByText(nombre).first().click();
  await p.getByRole('tab', { name: 'Resumen' }).waitFor();
  return p;
};
const entreno = async p => { await p.getByRole('tab', { name: 'Entreno' }).click(); await p.getByRole('tab', { name: 'Programa' }).waitFor(); };
const sub = async (p, n) => { await p.getByRole('tab', { name: n, exact: true }).last().click(); };
const modalidad = (p, n) => p.locator('button[aria-pressed=true]').filter({ hasText: n }); // la elegida al crear un programa
const guarda = (p, n) => p.getByRole('switch', { name: n });
// Lápiz del primer ejercicio con ese nombre en el programa (la revisión de la semana, arriba, también los nombra)
const editar = async (p, nombre = 'Sentadilla') => {
  await p.waitForFunction(x => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data === x && n.parentElement.tagName !== 'OPTION') return true; }, nombre);
  await p.evaluate(x => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data === x && n.parentElement.tagName !== 'OPTION' && !n.parentElement.closest('[data-revision-semana]')) break; let e = n.parentElement; while (e.querySelectorAll('button').length < 4) e = e.parentElement; const b = e.querySelectorAll('button'); b[b.length - 3].click(); }, nombre);
  await p.getByText('Editar ejercicio').waitFor();
};
const foto = p => p.evaluate(() => JSON.stringify(__T));
const nada = async (p, donde, ...textos) => { for (const t of textos) igual(await p.getByText(t).count(), 0, donde + ', sobra ' + t); };
const ATLETA = [/combate/i, /sparring/i, /competencia/i, /competitivo/i, /deportivo/i, /atleta/i, /taper/i, /Periodización macro/];

const pruebas = {
  async 'paciente: cada perfil ve lo suyo y la base es de todos'(abrir) {
    const base = ['Peso', 'Fuerza', 'Sesiones', 'Medidas', 'Fotos'];
    for (const [id, nombre, prog, ms] of [['p2', 'Diego', [...base, 'Calendario'], false], ['p1', 'Mariana', [...base, 'Pruebas', 'Calendario'], false], ['p6', 'Jorge', [...base, 'Pruebas', 'Calendario'], true]]) {
      const p = await comoPaciente(abrir, id, nombre);
      await irA(p, 'Progreso'); await p.waitForTimeout(150);
      igual(await p.locator(PROGRESO).allInnerTexts(), prog, nombre + ', Progreso');
      await irA(p, 'Entreno');
      const b = p.getByRole('button', { name: /Registrar sesión|Editar registro/ }).first();
      await b.or(p.getByText('Registrada').first()).first().waitFor();
      if (!(await b.count())) await p.getByText('Registrada').first().click();
      const lista = await p.locator('body').innerText();
      igual(/\bFuerza\b(?! base)/.test(lista.replace('Bloque de fuerza', '')), id === 'p6', nombre + ', etiqueta "Fuerza" solo en rendimiento');
      await b.click(); await p.getByText('Hecha', { exact: true }).first().waitFor(); // encabezado de las series: ya está en la sesión
      const t = await p.locator('body').innerText();
      igual([/kg|lb/i.test(t), /reps/i.test(t), /RIR/.test(t), await p.getByRole('radio', { name: /^RPE \d/ }).count() > 0, /min/i.test(t), /m\/s/i.test(t)], [true, true, true, true, true, ms], nombre + ', sesión');
    }
    const ana = await comoPaciente(abrir, 'p5', 'Ana');
    await irA(ana, 'Progreso'); await ana.waitForTimeout(150);
    igual(await ana.locator(PROGRESO).allInnerTexts(), ['Peso', 'Medidas', 'Fotos', 'Calendario'], 'solo nutrición');
  },

  async 'paciente: lo que ya tiene datos se ve siempre, y sin señal en duda se muestra'(abrir) {
    let p = await comoPaciente(abrir, 'p2', 'Diego', "T_ = __T; T_.fitness_test_results.push({ id: 'r', patient_id: 'p2', test_id: 'cmj', test_date: '2026-01-05', value: 40 });");
    await irA(p, 'Progreso'); await irA(p, 'Pruebas'); await p.getByText('40 cm').waitFor();
    p = await comoPaciente(abrir, 'p5', 'Ana', "__T.workout_logs.push({ id: 'viejo', patient_id: 'p5', date: '2026-01-05', week_number: 1, session_rpe: 7 });");
    await irA(p, 'Progreso'); await irA(p, 'Sesiones'); await p.getByText(/RPE 7/).waitFor();
    p = await comoPaciente(abrir, 'p2', 'Diego');
    await p.evaluate(() => { const f = CB_SUPA.from.bind(CB_SUPA); CB_SUPA.from = t => t === 'fitness_test_results' ? { select: () => ({ eq: () => ({ limit: async () => ({ data: null, error: { message: 'sin señal' } }), order: async () => ({ data: null, error: { message: 'sin señal' } }) }) }) } : f(t); });
    await irA(p, 'Progreso'); await p.getByRole('button', { name: 'Pruebas', exact: true }).waitFor();
  },

  async 'check-in: no pregunta por un servicio que no tiene, lo demás igual'(abrir) {
    const saca = async (id, nombre) => {
      const p = await comoPaciente(abrir, id, nombre);
      await p.getByText('Check-in semanal').click(); await p.getByText('Fatiga/cansancio').waitFor(); await p.waitForTimeout(150);
      const t = await p.locator('body').innerText();
      return [/Apego al plan nutricional/.test(t), /Apego al entrenamiento/.test(t), /Fatiga\/cansancio/.test(t), /Hambre\/antojos/.test(t), /Digestión/.test(t), /Motivación/.test(t), /sesiones esta semana/.test(t)];
    };
    igual(await saca('p2', 'Diego'), [true, true, true, true, true, true, true], 'ambos servicios');
    igual(await saca('p5', 'Ana'), [true, false, true, true, true, true, false], 'solo nutrición');
    igual(await saca('p4', 'Luis'), [false, true, true, true, true, true, true], 'solo entrenamiento');
  },

  async 'coach: hipertrofia sin nada de preparación física; se enciende en Perfil para una persona y se queda'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez');
    const antes = await foto(p); await p.evaluate(() => { __writes.length = 0; });
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByRole('button', { name: /Registrar medidas/ }).waitFor(); await p.waitForTimeout(300); await nada(p, 'Progreso', /pruebas físicas/i, ...ATLETA);
    await entreno(p);
    igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'pestaña Atleta');
    await editar(p);
    await nada(p, 'Editar ejercicio', /Zona de velocidad|velocidad de barra/, /^Pilar$/, /Calculadora de periodización/, ...ATLETA);
    for (const t of ['Series', 'Reps objetivo', 'RIR objetivo', 'RPE objetivo (opcional)', 'Carga']) igual(await p.getByText(t, { exact: true }).count() > 0, true, 'la base sigue: ' + t);
    await irA(p, 'Más opciones: tipo de ejercicio y % de 1RM'); await p.getByText(/^Pilar$/).waitFor(); await p.getByText(/Calculadora de periodización/).waitFor();
    await irA(p, 'Cancelar');
    await sub(p, 'Calendario'); await p.getByText(/Asigna cada sesión a un día/).waitFor(); await nada(p, 'Calendario', /deporte/i, ...ATLETA);
    await sub(p, 'Dosificación'); await p.getByText('Periodización del mesociclo').waitFor(); await nada(p, 'Dosificación', ...ATLETA);
    const SECCIONES = ['Velocidad de barra', 'Competencias y fases', 'Pruebas físicas', 'Perfil del atleta'];
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(SECCIONES.map(n => guarda(p, n).getAttribute('aria-checked'))), ['false', 'false', 'false', 'false'], 'interruptores apagados');
    for (const n of ['Velocidad de barra', 'Competencias y fases', 'Perfil del atleta']) await guarda(p, n).click();
    await irA(p, 'Guardar'); await p.getByText(/Periodización macro/).waitFor();
    await sub(p, 'Calendario'); await p.getByText('Calendario deportivo').waitFor();
    await sub(p, 'Programa'); await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor(); await irA(p, 'Cancelar');
    await sub(p, 'Atleta'); await p.getByText(/Cualidades físicas/).waitFor();
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(SECCIONES.map(n => guarda(p, n).getAttribute('aria-checked'))), ['true', 'true', 'false', 'true'], 'interruptores encendidos');
    await guarda(p, 'Velocidad de barra').click(); await guarda(p, 'Pruebas físicas').click(); await irA(p, 'Guardar');
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByText('Batería de pruebas físicas').waitFor();
    igual([await foto(p) === antes, await p.evaluate(() => __writes.length)], [true, 0], 'encender secciones no escribe nada en la base');
    // Al volver a abrir la app sigue encendido solo para él
    await p.reload(); await irA(p, 'Clientes'); await p.getByText('Diego Ramírez').first().click(); await entreno(p);
    await p.getByRole('tab', { name: 'Atleta' }).waitFor(); await editar(p);
    igual(await p.getByText('Zona de velocidad (VBT)').count(), 0, 'apagar también se respeta');
    await irA(p, 'Cancelar'); await p.goto(p.url().split('#')[0]); await irA(p, 'Clientes'); await p.getByText('Luis Herrera').first().click(); await entreno(p);
    igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'no se enciende para otra persona');
  },

  async 'coach: híbrido trae velocidad, pruebas y competencias, sin la pestaña Atleta'(abrir) {
    const p = await comoCoach(abrir, 'Mariana López');
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByText('Batería de pruebas físicas').waitFor();
    await entreno(p);
    igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'pestaña Atleta');
    await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor();
    await p.getByText(/^Pilar$/).waitFor(); await p.getByText(/Calculadora de periodización/).waitFor();
    igual(await p.getByRole('button', { name: /Más opciones/ }).count(), 0, 'todo a la vista en híbrido');
    await irA(p, 'Cancelar');
    await sub(p, 'Calendario'); await p.getByText('Calendario deportivo').waitFor();
    await sub(p, 'Dosificación'); await p.getByText(/Periodización macro/).waitFor();
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    igual(await Promise.all(['Velocidad de barra', 'Competencias y fases', 'Pruebas físicas', 'Perfil del atleta'].map(n => guarda(p, n).getAttribute('aria-checked'))), ['true', 'true', 'true', 'false'], 'interruptores');
  },

  async 'coach: en hipertrofia lo de atletas no sale ni con datos guardados, y al encenderlo ahí siguen'(abrir) {
    const p = await comoCoach(abrir, 'Diego Ramírez', `const T = __T, pr1 = T.programs.find(x => x.id === 'pr1'); pr1.periodization_model = 'corto_plazo';
      T.program_weeks.filter(w => w.program_id === 'pr1').forEach(w => { w.macro_fase = 'capacidad'; });
      T.program_days.filter(d => d.program_id === 'pr1' && d.day_index === 1).forEach(d => { d.session_type = 'deporte'; d.sport_subtype = 'sparring'; });
      T.fitness_test_results.push({ id: 'r', patient_id: 'p2', test_id: 'cmj', test_date: '2026-01-05', value: 40 }); T.athlete_profiles.push({ patient_id: 'p2', fuerza: 4 });
      const en = new Date(); en.setDate(en.getDate() + 12); T.sport_events.push({ id: 's', patient_id: 'p2', name: 'Carrera', event_date: en.toISOString().slice(0, 10), event_type: 'competencia', notes: '' });
      T.program_exercises.filter(e => e.program_day_id.startsWith('pr1') && e.exercise_id === 'e0').forEach(e => { e.velocity_zone = 'potencia'; });`);
    const antes = await foto(p);
    await p.getByRole('tab', { name: 'Progreso' }).click(); await p.getByText('Batería de pruebas físicas').waitFor(); await p.getByText(/40 cm/).waitFor(); // resultados del cliente: siempre se ven
    await entreno(p); await p.waitForTimeout(300); igual(await p.getByRole('tab', { name: 'Atleta' }).count(), 0, 'pestaña Atleta');
    await nada(p, 'Programa', ...ATLETA);
    await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor(); await nada(p, 'Editar ejercicio', ...ATLETA); await irA(p, 'Cancelar'); // ese ejercicio ya la trae: se puede quitar
    await editar(p, 'Press de banca'); igual(await p.getByText('Zona de velocidad (VBT)').count(), 0, 'velocidad en los demás ejercicios'); await irA(p, 'Cancelar');
    const calendario = async () => { await sub(p, 'Calendario'); await p.getByText(/Asigna cada sesión a un día/).waitFor(); };
    await calendario(); igual(await p.getByRole('button', { name: /^(Deporte|Prep\. física|Técnica|Sparring|Competencia)/ }).allInnerTexts(), ['Deporte: sparring'], 'solo el día que ya lo era'); await nada(p, 'Calendario', /Calendario deportivo/, /Carrera/);
    await sub(p, 'Dosificación'); await p.getByText('Periodización del mesociclo').waitFor(); await nada(p, 'Dosificación', ...ATLETA);
    await p.getByRole('button', { name: /^Perfil:/ }).click();
    const SEC = ['Pruebas físicas', 'Competencias y fases', 'Velocidad de barra', 'Perfil del atleta'];
    igual(await Promise.all(SEC.map(async n => [await guarda(p, n).getAttribute('aria-checked'), await guarda(p, n).isDisabled()])), [['true', true], ['false', false], ['false', false], ['false', false]], 'interruptores');
    igual(await p.getByText('Tiene datos guardados. Enciéndelo para verlos.').count(), 2, 'avisa que hay datos guardados');
    for (const n of ['Competencias y fases', 'Perfil del atleta']) await guarda(p, n).click();
    await irA(p, 'Guardar'); await p.getByText(/Periodización macro/).waitFor(); await p.getByText(/Modelo de COMBATE A CORTO PLAZO/).waitFor(); await p.getByText(/Taper -- faltan/).waitFor();
    await p.getByRole('tab', { name: 'Atleta' }).waitFor(); await calendario(); await p.getByText('Carrera').waitFor();
    igual(await foto(p) === antes, true, 'nada guardado cambió');
    // Ese día se puede regresar a normal con un toque, y ya no ofrece deporte
    await p.getByRole('button', { name: /^Perfil:/ }).click(); await guarda(p, 'Competencias y fases').click(); await irA(p, 'Guardar');
    await calendario(); await p.getByRole('button', { name: 'Deporte: sparring' }).click(); await p.getByRole('button', { name: /^Deporte/ }).waitFor({ state: 'detached' });
    igual(await p.evaluate(() => { const w = __T.program_weeks.find(x => x.program_id === 'pr1' && x.week_number === 1).id; const d = __T.program_days.find(x => x.program_week_id === w && x.day_index === 1); return [d.session_type, d.sport_subtype]; }), [null, null], 'se quitó');
  },

  async 'coach: en hipertrofia la semana pasa por sus cuatro fases, y una vieja de competencia se puede cambiar'(abrir) {
    const SEM = "__T.program_weeks.filter(w => ['pr0', 'pr1'].includes(w.program_id)).forEach(w => { w.phase = { 1: null, 2: 'competitivo', 3: 'base' }[w.week_number] || (w.week_number === 1 ? null : 'acumulacion'); });";
    const ciclo = async (nombre, prog, sem, n) => {
      const p = await comoCoach(abrir, nombre, SEM); await entreno(p); await sub(p, 'Dosificación');
      const b = p.locator('button[title="Clic para cambiar la fase de esta semana"]').nth(sem - 1); await b.waitFor(); const r = [];
      const fase = () => p.evaluate(([a, s]) => __T.program_weeks.find(w => w.program_id === a && w.week_number === s).phase, [prog, sem]);
      for (let i = 0; i < n; i++) { const era = await fase(); await b.click(); await p.waitForFunction(([a, s, x]) => __T.program_weeks.find(w => w.program_id === a && w.week_number === s).phase !== x, [prog, sem, era]); r.push(await fase()); await p.waitForTimeout(120); }
      return [p, r];
    };
    const HIP = ['introduccion', 'acumulacion', 'mantenimiento', 'descarga'];
    igual((await ciclo('Diego Ramírez', 'pr1', 1, 5))[1], [...HIP, null], 'hipertrofia');
    const [p] = await ciclo('Diego Ramírez', 'pr1', 1, 1); // con todas las semanas en alguna fase, la ventana abre con esas
    await p.getByRole('button', { name: '2', exact: true }).click(); await p.getByText('La semana 2 quedó como "Competitivo", que es de preparación física. Tócala arriba para cambiarla.').waitFor();
    await irA(p, 'Prioridades y volumen'); await irA(p, 'Ajustar series, días y fases a mano');
    const fases = s => p.getByLabel('Fase de la semana ' + s, { exact: true }).locator('option').evaluateAll(l => l.map(o => o.value));
    igual([await fases(1), await fases(2), await fases(3)], [HIP, ['introduccion', 'acumulacion', 'mantenimiento', 'competitivo', 'descarga'], ['introduccion', 'acumulacion', 'base', 'mantenimiento', 'descarga']], 'opciones en la ventana');
    igual((await ciclo('Diego Ramírez', 'pr1', 2, 1))[1], ['descarga'], 'de competencia pasa a descarga');
    igual((await ciclo('Diego Ramírez', 'pr1', 3, 1))[1], ['mantenimiento'], 'de base pasa a mantenimiento');
    igual((await ciclo('Mariana López', 'pr0', 1, 7))[1], ['introduccion', 'acumulacion', 'base', 'mantenimiento', 'competitivo', 'descarga', null], 'híbrido conserva las seis');
  },

  async 'coach: en hipertrofia el cardio conserva su tipo a la vista'(abrir) {
    const p = await comoCoach(abrir, 'Luis Herrera', "const T = __T, pr = T.programs.find(x => x.patient_id === 'p4'); pr.goal = 'hipertrofia'; T.program_exercises.filter(e => e.program_day_id.startsWith(pr.id) && e.exercise_id === 'e0').forEach(e => { e.pillar = 'sistemas_energeticos'; });");
    await entreno(p); await editar(p); await p.getByText(/^Pilar$/).waitFor(); await p.getByText('Sistema energético', { exact: true }).waitFor();
  },

  async 'coach: la lista de Clientes dice el perfil de cada programa'(abrir) {
    const p = await abrir(''); await irA(p, 'Clientes'); await p.getByText('Diego Ramírez').first().waitFor(); await p.getByText('Híbrido').first().waitFor();
    const dice = n => p.evaluate(x => { const w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (t.data === x) break; let e = t.parentElement; while (!/Programa/.test(e.innerText)) e = e.parentElement; return ['Hipertrofia y salud', 'Híbrido', 'Alto rendimiento'].filter(y => e.innerText.includes(y)); }, n);
    igual([await dice('Diego Ramírez'), await dice('Mariana López'), await dice('Jorge Medina'), await dice('Ana Beltrán')], [['Hipertrofia y salud'], ['Híbrido'], ['Alto rendimiento'], []], 'perfil en la lista');
  },

  async 'coach: cambiar de perfil solo cambia la modalidad, y regresar deja todo igual'(abrir) {
    const p = await comoCoach(abrir, 'Jorge Medina', "__T.program_days.filter(d => d.program_id === 'pr5' && d.day_index === 2).forEach(d => { d.session_type = 'deporte'; d.sport_subtype = 'sparring'; });");
    const antes = await foto(p); await entreno(p);
    const cambia = async a => { await p.getByRole('button', { name: /^Perfil:/ }).click(); await p.getByRole('radio', { name: new RegExp('^' + a) }).click(); await irA(p, 'Guardar'); await p.getByRole('button', { name: new RegExp('^Perfil: ' + a) }).waitFor(); };
    await cambia('Hipertrofia y salud');
    igual(await p.evaluate(a => { const b = JSON.parse(a); b.programs.find(x => x.id === 'pr5').goal = 'hipertrofia'; return JSON.stringify(b) === JSON.stringify(__T); }, antes), true, 'solo cambió la modalidad');
    await sub(p, 'Calendario'); await p.getByRole('button', { name: 'Deporte: sparring', exact: true }).waitFor(); igual(await p.getByRole('button', { name: /^Deporte/ }).count(), 1, 'deporte solo en el día que ya lo era');
    await sub(p, 'Programa'); await editar(p); await p.getByText('Zona de velocidad (VBT)').waitFor(); await irA(p, 'Cancelar');
    await cambia('Alto rendimiento');
    igual(await foto(p) === antes, true, 'al regresar queda idéntico');
    await editar(p); await p.getByText(/Atletas de combate/).waitFor(); await irA(p, 'Cancelar');
    // Si no se pudo guardar, avisa y no aparenta el cambio
    await p.evaluate(() => { CBS.setProgramMeta = async () => ({ error: 'sin señal' }); });
    await p.getByRole('button', { name: /^Perfil:/ }).click(); await p.getByRole('radio', { name: /^Híbrido/ }).click(); await irA(p, 'Guardar');
    await p.getByText('No se guardó: sin señal').waitFor();
    igual(await foto(p) === antes, true, 'sin guardar no cambia nada');
  },

  async 'coach: el programa nuevo respeta la modalidad y la velocidad no se pasa a otra persona'(abrir, avisos) {
    let p = await comoCoach(abrir, 'Jorge Medina'); await entreno(p); await irA(p, '+ Nuevo');
    await modalidad(p, 'Alto rendimiento').waitFor();
    p = await comoCoach(abrir, 'Diego Ramírez'); await entreno(p); await irA(p, '+ Nuevo');
    await modalidad(p, 'Hipertrofia y salud').waitFor();
    const zonas = q => q.evaluate(() => { const act = __T.programs.find(x => x.patient_id === 'p2' && x.status === 'active').id, de = id => __T.program_exercises.filter(e => { const d = __T.program_days.find(y => y.id === e.program_day_id); const w = d && __T.program_weeks.find(y => y.id === d.program_week_id); return w && w.program_id === id; }); const n = de(act), j = de('pr5'); return [act !== 'pr1', n.length > 0, n.some(e => e.velocity_zone), n.filter(e => e.exercise_id === 'e0').every(e => String(e.rir) === '2' && e.sets === 3), j.some(e => e.velocity_zone)]; });
    const deJorge = p.locator('select[aria-label="Plantilla de otro cliente"] option').filter({ hasText: 'Jorge Medina' });
    await p.getByText(/Solo salen programas de Hipertrofia y salud/).waitFor(); igual([await deJorge.count(), await p.locator('select[aria-label="Plantilla de otro cliente"] option').filter({ hasText: 'Mariana' }).count()], [0, 0], 'plantillas de atletas en hipertrofia');
    await p.locator('button[aria-pressed]').filter({ hasText: 'Alto rendimiento' }).click(); const opcion = await deJorge.getAttribute('value');
    await p.getByLabel('Plantilla de otro cliente').selectOption(opcion);
    await modalidad(p, 'Alto rendimiento').waitFor();
    await p.getByText(/La modalidad quedó en Alto rendimiento/).waitFor();
    await p.locator('button[aria-pressed]').filter({ hasText: 'Hipertrofia y salud' }).click(); igual(await p.getByText(/La modalidad quedó en/).count(), 0, 'el aviso se quita al corregir'); await irA(p, 'Crear programa');
    await p.getByText('Nuevo programa de entrenamiento').waitFor({ state: 'detached' });
    igual(await zonas(p), [true, true, false, true, true], 'copia a hipertrofia: ejercicios sí, velocidad no, y el original intacto');
    igual(avisos.some(a => /No copié la velocidad de barra de \d+ ejercicio/.test(a)), true, 'lo avisa');
  },

  async 'coach: el ejemplo de sesión extra habla de cardio en hipertrofia y de sparring en híbrido'(abrir, avisos) {
    for (const n of ['Diego Ramírez', 'Mariana López']) { const p = await comoCoach(abrir, n); await entreno(p); await sub(p, 'Calendario'); await p.getByRole('button', { name: '+ sesión' }).first().click(); await p.waitForTimeout(200); }
    igual(avisos, ['Nombre de la nueva sesión (ej. "Cardio PM"):', 'Nombre de la nueva sesión (ej. "Sparring PM"):'], 'ejemplos');
  },

  async 'los m/s que registra el atleta se ven en Historial y en sus Sesiones'(abrir) {
    let p = await comoCoach(abrir, 'Jorge Medina'); await entreno(p); await sub(p, 'Historial');
    await p.getByText('Pierna', { exact: true }).last().click(); await p.getByText(/0\.82 m\/s/).first().waitFor();
    p = await comoPaciente(abrir, 'p6', 'Jorge'); await irA(p, 'Progreso'); await irA(p, 'Sesiones');
    await p.getByText(/, semana \d+/).first().waitFor();
    for (const t of await p.getByText(/, semana \d+/).all()) { await t.click(); if (await p.getByText(/0\.82 m\/s/).count()) return; }
    throw new Error('no aparecen en Sesiones');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (u === '/supabase.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + SEMILLA); }
    fs.readFile(path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const url = 'http://localhost:' + srv.address().port + '/';
  const nav = await chromium.launch(), solo = process.argv[2];
  const res = await Promise.all(Object.entries(pruebas).filter(([n]) => !solo || n.includes(solo)).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [], avisos = [];
    ctx.setDefaultTimeout(15000);
    const abrir = async (q, extra) => {
      const p = await ctx.newPage();
      p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => { avisos.push(d.message()); d.accept(); });
      if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
      await p.goto(url + q); return p;
    };
    try {
      await f(abrir, avisos);
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      return 'BIEN  ' + nombre;
    } catch (e) {
      const p = ctx.pages().pop(); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-mal.png' }).catch(() => {});
      return 'MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ');
    } finally { await ctx.close(); }
  }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(res.join('\n'));
  const malas = res.filter(r => r.startsWith('MAL')).length;
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
