// Dosificación: node pruebas/dosificacion.js [texto] — base INVENTADA, nunca toca Supabase.
// La tabla, "Prioridades y volumen", los ejercicios y Programa dicen el mismo número, y nada cambia sin que el coach lo toque.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = process.env.RAIZ || path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const MUSCULOS = ['Cuádriceps', 'Isquiotibiales', 'Glúteo', 'Pantorrilla', 'Aductores', 'Pecho', 'Espalda', 'Deltoide anterior', 'Deltoide lateral', 'Deltoide posterior', 'Bíceps', 'Tríceps', 'Abdomen'];
const EJ = [['e2', 'Sentadilla Smith', 0], ['e3', 'Sentadilla Hack', 0], ['e14', 'Extensión de pierna', 0], ['e44', 'Curl femoral acostado', 1], ['e46', 'Curl femoral sentado', 1], ['e31', 'Hip thrust', 2], ['e27', 'Puente de glúteo', 2], ['e61', 'Talones en Smith', 3], ['e68', 'Aducción en máquina', 4], ['e71', 'Press de banca plano', 5], ['e90', 'Fondos', 5], ['e121', 'Remo agarre prono', 6], ['e118', 'Dominadas asistidas', 6], ['e94', 'Press militar', 7], ['e106', 'Elevaciones laterales', 8], ['e110', 'Contractor invertido', 9], ['e146', 'Curl con barra', 10], ['e165', 'Press California', 11], ['e181', 'Crunch en polea', 12]];
const BLOQUE = ['introduccion', 'acumulacion', 'acumulacion', 'mantenimiento', 'mantenimiento', 'descarga'];
// El programa de Azael que no le cuadraba: 5 días, Pecho y Bíceps en 1 serie.
const DIAS = [['Inferior A', [['e2', 3]]], ['Superior A', [['e146', 1]]], ['Inferior B', [['e3', 3]]], ['Superior B', [['e90', 1]]], ['Inferior C', [['e2', 2]]]];
const VACIOS = DIAS.map(([n]) => [n, []]);

// Diego (p2), un programa `px`. Sin decir otra cosa empieza el lunes que viene: todo está por hacerse.
const semilla = ({ dias = DIAS, fases = BLOQUE, inicio = '2027-01-04', extra = '' } = {}) => `;(() => {
  const T = __T, COACH = T.patients.find(p => p.id === 'p2').coach_id, M = ${JSON.stringify(MUSCULOS)};
  const logs = T.workout_logs.filter(l => l.patient_id === 'p2').map(l => l.id);
  T.set_logs = T.set_logs.filter(s => !logs.includes(s.workout_log_id)); T.workout_logs = T.workout_logs.filter(l => l.patient_id !== 'p2'); T.programs = T.programs.filter(p => p.patient_id !== 'p2');
  const EJ = ${JSON.stringify(EJ)}; T.exercises = EJ.map(([id, name, m]) => ({ id, name, muscle_group: M[m], load: 'moderada', pillar: 'hipertrofia' })).concat(T.exercises.filter(x => !EJ.some(e => e[0] === x.id)));
  const fases = ${JSON.stringify(fases)};
  T.programs.push({ id: 'px', patient_id: 'p2', coach_id: COACH, name: 'Bloque de prueba', status: 'active', goal: 'hipertrofia', level: 'I', split: '', days_per_week: ${dias.length}, weeks_total: fases.length, start_date: '${inicio}', created_at: '2026-12-01T10:00:00+00:00', notes: '', profile_prefs: null });
  fases.forEach((phase, i) => {
    const w = i + 1, wid = 'pxw' + w;
    T.program_weeks.push({ id: wid, program_id: 'px', patient_id: 'p2', coach_id: COACH, week_number: w, block: 1, phase, is_deload: false, macro_fase: null, target_sets: null });
    ${JSON.stringify(dias)}.forEach(([name, exs], di) => {
      const did = wid + 'd' + di;
      T.program_days.push({ id: did, program_week_id: wid, program_id: 'px', patient_id: 'p2', coach_id: COACH, day_index: di, name, est_duration_min: 60, warmup: '', cardio: '', exercise_budget: null, day_of_week: di + 1, session_type: 'hipertrofia', scheduled_time: null, sport_subtype: null });
      exs.forEach(([exercise_id, sets], k) => T.program_exercises.push({ id: did + 'x' + k, program_day_id: did, patient_id: 'p2', coach_id: COACH, exercise_id, sets, reps: '10-12', rir: 2, target_rpe: null, load: 'moderada', rest_sec: 90, weight_ref: null, notes: '', sort: k, section: 'principal', pillar: 'hipertrofia', role: null, combo_type: 'normal', combo_group: null, technique: null }));
    });
  });
  ${extra}
})();`;
// Un plan ya guardado: { músculo: [[series de cada sesión], ...una por semana] }
const conPlan = p => `const P = ${JSON.stringify(p)}; Object.keys(P).forEach(g => P[g].forEach((f, i) => f.forEach((sets, di) => T.day_plan.push({ id: 'dp' + g + i + di, program_id: 'px', patient_id: 'p2', coach_id: COACH, week_number: i + 1, day_index: di, muscle_group: g, sets }))));`;
const conPrioridad = p => `Object.entries(${JSON.stringify(p)}).forEach(([g, [priority, target_sets]]) => T.volume_targets.push({ id: 'vt' + g, program_id: 'px', patient_id: 'p2', coach_id: COACH, muscle_group: g, priority, min_sets: 0, max_sets: 0, target_sets }));`;

const boton = (p, n) => p.getByRole('button', { name: n, exact: true });
const sub = async (p, n) => { await p.getByRole('tab', { name: n, exact: true }).last().click(); };
const dosificacion = async (abrir, o) => {
  const p = await abrir(semilla(o));
  await boton(p, 'Clientes').first().click(); await p.getByText('Diego').first().click();
  await p.getByRole('tab', { name: /^Entren/ }).click(); await sub(p, 'Dosificación'); await p.getByText('Grupo muscular').first().waitFor();
  return p;
};
const escrituras = p => p.evaluate(() => __writes.length);
const objetivo = (p, g) => p.getByLabel('Objetivo de ' + g, { exact: true });
// [objetivo, día 1, día 2, ...] de un músculo en la tabla
const renglon = async (p, g) => (await p.locator('tr', { has: objetivo(p, g) }).locator('input').evaluateAll(l => l.map(x => +x.value)));
const ver = (p, w) => p.getByRole('button', { name: String(w), exact: true }).click();
const ventana = async p => { await boton(p, 'Prioridades y volumen').click(); await boton(p, 'Aplicar al plan').waitFor(); };
const aplicar = async p => { await boton(p, 'Aplicar al plan').click(); await boton(p, 'Solo prioridades').waitFor({ state: 'detached' }); };
const cerrar = p => boton(p, '✕').last().click();
const numero = (p, n) => p.getByRole('spinbutton', { name: n, exact: true });
const series = (p, g) => numero(p, 'Series por semana de ' + g);
const arranque = (p, k) => numero(p, 'Series con las que arranca ' + k);
const val = async l => +(await l.inputValue());
const guardado = p => p.getByRole('status').getByText(/Guardado\.$/).waitFor();
// Lo que quedó en la base: total por semana, y series de una semana por sesión
const plan = (p, g) => p.evaluate(g => { const o = []; __T.day_plan.filter(x => x.program_id === 'px' && x.muscle_group === g).forEach(x => { o[x.week_number - 1] = (o[x.week_number - 1] || 0) + x.sets; }); return o; }, g);
const sesion = (p, g, w) => p.evaluate(([g, w]) => __T.day_plan.filter(x => x.program_id === 'px' && x.muscle_group === g && x.week_number === w).sort((a, b) => a.day_index - b.day_index).map(x => x.sets), [g, w]);
const ejercicios = (p, g) => p.evaluate(g => { const o = []; __T.program_exercises.forEach(e => { const d = __T.program_days.find(x => x.id === e.program_day_id); if (!d || d.program_id !== 'px' || (__T.exercises.find(x => x.id === e.exercise_id) || {}).muscle_group !== g) return; const w = __T.program_weeks.find(x => x.id === d.program_week_id).week_number; o[w - 1] = (o[w - 1] || 0) + e.sets; }); return o; }, g);
const prioridad = (p, g) => p.evaluate(g => (__T.volume_targets.find(x => x.program_id === 'px' && x.muscle_group === g) || {}).priority, g);

const pruebas = {
  async 'lo de Azael: 2 series en la tabla son 2 en la ventana y 2 en los ejercicios'(abrir) {
    const p = await dosificacion(abrir), antes = await escrituras(p);
    igual(await renglon(p, 'Pecho'), [1, 0, 0, 0, 1, 0], 'como estaba');
    await ventana(p); igual(await val(series(p, 'Pecho')), 1, 'la ventana abre con lo de la tabla'); igual(await boton(p, 'Aplicar al plan').isDisabled(), true, 'sin mover nada no hay qué aplicar');
    await cerrar(p); igual(await escrituras(p), antes, 'abrir y cerrar no guarda nada');
    await objetivo(p, 'Pecho').fill('2'); await p.getByText('Pecho: 2 series de la S1 a la S6. Guardado.').waitFor();
    igual([await renglon(p, 'Pecho'), await plan(p, 'Pecho')], [[2, 0, 0, 0, 2, 0], [2, 2, 2, 2, 2, 2]], 'tabla y base');
    igual(await ejercicios(p, 'Pecho'), [1, 1, 1, 1, 1, 1], 'los ejercicios no cambian solos');
    await ventana(p); igual([await val(series(p, 'Pecho')), await p.getByRole('button', { name: 'Quitar Pecho del día 4' }).innerText()], [2, 'Pecho 2✕'], 'la ventana dice 2');
    igual([await val(arranque(p, 'Mantenimiento')), await boton(p, 'Poner 2 a los 2 músculos').count()], [2, 1], 'Mantenimiento dice 2 y ofrece subir también Bíceps'); await cerrar(p);
    await p.getByText('Los ejercicios todavía llevan otras series en Pecho.').waitFor();
    await boton(p, 'Pasar series a los ejercicios').last().click(); await p.getByText('Superior B, S1 a S6').waitFor(); await boton(p, 'Cambiar 1 ejercicio').click();
    await p.getByText('1 ejercicio cambió en S1 a S6.').waitFor();
    igual([await ejercicios(p, 'Pecho'), await ejercicios(p, 'Bíceps')], [[2, 2, 2, 2, 2, 2], [1, 1, 1, 1, 1, 1]], 'solo cambió Pecho');
    await boton(p, 'Deshacer en los ejercicios').click(); await p.getByText('Los ejercicios todavía llevan otras series en Pecho.').waitFor(); igual(await ejercicios(p, 'Pecho'), [1, 1, 1, 1, 1, 1], 'se deshace');
  },

  async 'aplicar la ventana conserva lo ajustado a mano'(abrir) {
    // Cuádriceps ajustado día por día, que no sigue la progresión de las fases
    const mano = [[5, 0, 3, 0, 2], [5, 0, 3, 0, 2], [6, 0, 4, 0, 2], [6, 0, 4, 0, 2], [6, 0, 4, 0, 2], [3, 0, 2, 0, 1]];
    const p = await dosificacion(abrir, { extra: conPlan({ 'Cuádriceps': mano }) + conPrioridad({ 'Cuádriceps': ['Primaria', 10] }) });
    await ventana(p); await p.getByRole('button', { name: 'Una más: Series por semana de Pecho' }).click(); await p.getByText('Cambia Pecho. Lo demás se queda como está en tu tabla.').waitFor();
    await aplicar(p); await boton(p, 'Cancelar').click(); // se ofrece pasar las series a los ejercicios
    igual(await Promise.all([1, 2, 3, 4, 5, 6].map(w => sesion(p, 'Cuádriceps', w))), mano, 'Cuádriceps quedó igual');
    igual([await plan(p, 'Pecho'), await val(objetivo(p, 'Pecho'))], [[2, 2, 2, 2, 2, 2], 2], 'y Pecho cambió en los dos lados');
  },

  async 'cada prioridad arranca con las series que el coach ponga'(abrir) {
    const p = await dosificacion(abrir, { dias: VACIOS });
    await ventana(p); await boton(p, 'Glúteo y pierna').click();
    igual(await Promise.all(['Cuádriceps', 'Espalda', 'Abdomen', 'Pecho'].map(async g => val(series(p, g)))), [8, 6, 2, 2], 'sugerido: Mantenimiento arranca en 2');
    await arranque(p, 'Primaria').fill('10'); igual(await Promise.all(['Cuádriceps', 'Isquiotibiales', 'Glúteo'].map(async g => val(series(p, g)))), [10, 10, 10], 'todas las primarias');
    await p.getByText('Llega a 12 en la S2').waitFor();
    await series(p, 'Glúteo').fill('12'); await arranque(p, 'Primaria').fill('9'); igual(await Promise.all(['Cuádriceps', 'Isquiotibiales', 'Glúteo'].map(async g => val(series(p, g)))), [9, 9, 12], 'la que ajustó aparte se queda');
    await boton(p, 'Poner 9 a los 3 músculos').click(); igual(await val(series(p, 'Glúteo')), 9, 'o todas igual');
    await boton(p, 'Deshacer').last().click(); igual(await val(series(p, 'Glúteo')), 12, 'deshacer');
    await boton(p, 'Puedes iniciar en 8').click(); igual(await val(arranque(p, 'Primaria')), 8, 'regresa a lo sugerido');
    // Un músculo que entra después toma el número de su prioridad
    await arranque(p, 'Secundaria').fill('7'); await p.getByRole('button', { name: /^Secundaria/ }).click(); await boton(p, 'Pecho, Mantenimiento').click(); igual(await val(series(p, 'Pecho')), 7, 'entra con 7');
    await aplicar(p);
    igual([await plan(p, 'Cuádriceps'), await plan(p, 'Pecho'), await plan(p, 'Bíceps'), await prioridad(p, 'Pecho')], [[8, 10, 12, 12, 12, 6], [7, 8, 9, 9, 9, 5], [2, 2, 2, 2, 2, 2], 'Secundaria'], 'lo que quedó guardado');
    igual(await Promise.all(MUSCULOS.map(async g => (await plan(p, g))[0] === await val(objetivo(p, g)))), MUSCULOS.map(() => true), 'la tabla dice lo mismo en todos');
  },

  async 'un programa que ya llevaba 1 serie se queda así, y con un toque todos pasan a 2'(abrir) {
    const uno = d => BLOQUE.map(() => DIAS.map((_, i) => i === d ? 1 : 0)), deMant = ['Pecho', 'Bíceps', 'Tríceps'], llevan = p => Promise.all(deMant.map(async g => val(series(p, g))));
    const p = await dosificacion(abrir, { extra: conPlan({ Pecho: uno(3), 'Bíceps': uno(1), 'Tríceps': uno(1) }) + conPrioridad(Object.fromEntries(deMant.map(g => [g, ['Mantenimiento', 1]]))) });
    await ventana(p); igual([await llevan(p), await val(arranque(p, 'Mantenimiento'))], [[1, 1, 1], 1], 'abre como estaba');
    await series(p, 'Pecho').fill('2'); igual([await val(arranque(p, 'Mantenimiento')), await p.getByRole('button', { name: /^Poner 1 a los/ }).count()], [1, 0], 'no ofrece bajar Pecho a 1');
    await boton(p, 'Puedes iniciar en 2').click(); igual([await llevan(p), await val(arranque(p, 'Mantenimiento'))], [[2, 2, 2], 2], 'un toque');
    await boton(p, 'Deshacer').last().click(); igual(await llevan(p), [2, 1, 1], 'y se deshace');
  },

  async 'en descarga quedan al menos 2 series por sesión, y el coach lo puede cambiar'(abrir) {
    const p = await dosificacion(abrir, { dias: VACIOS });
    await ventana(p); await boton(p, 'Torso').click();
    await p.getByLabel('Semana que ves en el reparto').selectOption({ label: 'Semana 6' });
    const uno = async () => (await p.getByRole('button', { name: /^Quitar .* del día/ }).allInnerTexts()).filter(t => / 1✕$/.test(t)).length;
    igual(await uno(), 0, 'nadie queda en 1 serie');
    const min = p.getByLabel('Mínimo de series por sesión en descarga'); await min.selectOption('1'); igual(await uno() > 0, true, 'con mínimo de 1 sí'); await p.getByText('Quedan con 1 sola serie en alguna sesión').waitFor();
    await boton(p, 'Dejar 2 como mínimo').click(); igual(await uno(), 0, 'un toque las sube a 2');
  },

  async 'Objetivo se reparte, sigue a las semanas que vienen y se deshace; un día se suma solo'(abrir) {
    const p = await dosificacion(abrir, { extra: conPlan({ 'Cuádriceps': [[3, 0, 3, 0, 2], [4, 0, 3, 0, 3], [4, 0, 4, 0, 4], [4, 0, 4, 0, 4], [4, 0, 4, 0, 4], [2, 0, 2, 0, 2]] }) + conPrioridad({ 'Cuádriceps': ['Primaria', 8] }) });
    await objetivo(p, 'Cuádriceps').click(); await p.keyboard.type('12'); await p.keyboard.press('Enter'); await guardado(p); // pasa por "1": se calcula desde 8, no desde 1
    igual([await renglon(p, 'Cuádriceps'), await plan(p, 'Cuádriceps')], [[12, 4, 0, 4, 0, 4], [12, 14, 16, 16, 16, 8]], 'sube igual en todas');
    await boton(p, 'Deshacer').click(); await p.waitForFunction(() => __T.day_plan.filter(x => x.program_id === 'px' && x.muscle_group === 'Cuádriceps' && x.week_number === 1).reduce((a, x) => a + x.sets, 0) === 8);
    igual(await plan(p, 'Cuádriceps'), [8, 10, 12, 12, 12, 6], 'un solo Deshacer regresa todo');
    await p.getByLabel('Cuádriceps en Inferior B').fill('5'); await guardado(p); igual([await renglon(p, 'Cuádriceps'), await sesion(p, 'Cuádriceps', 2)], [[10, 3, 0, 5, 0, 2], [4, 0, 5, 0, 3]], 'un día: se suma y sigue');
    await objetivo(p, 'Cuádriceps').fill(''); await p.keyboard.press('Tab'); igual(await val(objetivo(p, 'Cuádriceps')), 10, 'vacío no cambia nada');
    await p.getByLabel('A qué semanas se aplica lo que cambies en la tabla').selectOption('semana'); await ver(p, 3); await objetivo(p, 'Cuádriceps').fill('9'); await guardado(p); igual((await plan(p, 'Cuádriceps')).slice(2, 4), [9, 14], 'solo esa semana');
    await objetivo(p, 'Espalda').fill('4'); await guardado(p); igual(await sesion(p, 'Espalda', 3), [0, 4, 0, 0, 0], 'sin días todavía: va en uno de los suyos');
  },

  async 'equivocarse y regresar al número de antes deja el plan como estaba'(abrir) {
    const filas = [[0, 2, 0, 0, 0], [0, 2, 0, 3, 0], [0, 2, 0, 3, 0], [0, 2, 0, 4, 0], [0, 2, 0, 4, 0], [0, 2, 0, 2, 0]];
    const p = await dosificacion(abrir, { extra: conPlan({ 'Tríceps': filas }) + conPrioridad({ 'Tríceps': ['Secundaria', 6] }) });
    const c = p.getByLabel('Tríceps en Superior B'); await c.click(); await p.keyboard.type('5'); await guardado(p); igual((await plan(p, 'Tríceps')).slice(0, 3), [7, 5, 5], 'esta semana; las que ya tenían ese día se quedan');
    await p.keyboard.press('Backspace'); await p.keyboard.type('0'); await p.waitForFunction(() => __T.day_plan.find(x => x.muscle_group === 'Tríceps' && x.week_number === 1 && x.day_index === 3).sets === 0); await guardado(p);
    igual(await Promise.all([1, 2, 3, 4, 5, 6].map(w => sesion(p, 'Tríceps', w))), filas, 'todas las semanas');
  },

  async 'cambiar la prioridad en la tabla da lo mismo que en la ventana'(abrir) {
    const a = await dosificacion(abrir); await a.getByLabel('Prioridad de Pecho').selectOption('Primaria'); await guardado(a);
    const b = await dosificacion(abrir); await ventana(b); await boton(b, 'Pecho, Mantenimiento').click(); await aplicar(b);
    const de = async p => [await prioridad(p, 'Pecho'), ...await Promise.all([1, 2, 3, 4, 5, 6].map(w => sesion(p, 'Pecho', w)))];
    igual(await de(a), await de(b), 'mismos números'); igual((await plan(a, 'Pecho')), [8, 10, 12, 12, 12, 6], 'arranca en 8');
    await boton(a, 'Deshacer').click(); await a.waitForFunction(() => __T.volume_targets.find(x => x.program_id === 'px' && x.muscle_group === 'Pecho').priority === 'Mantenimiento'); igual(await plan(a, 'Pecho'), [1, 1, 1, 1, 1, 1], 'se deshace');
  },

  async 'las semanas que ya pasaron y lo registrado no se tocan'(abrir) {
    // Va en la semana 3 y ya hizo su primera sesión de esta semana
    const p = await dosificacion(abrir, { inicio: '2026-12-14', extra: "T.workout_logs.push({ id: 'wlx', program_day_id: 'pxw3d0', program_id: 'px', patient_id: 'p2', coach_id: COACH, week_number: 3, date: '2026-12-28', session_rpe: 7, duration_min: 60, notes: '' });" + conPlan({ 'Cuádriceps': BLOQUE.map(() => [3, 0, 3, 0, 2]) }) + conPrioridad({ 'Cuádriceps': ['Primaria', 8] }) });
    await ventana(p); igual(await numero(p, 'Series con las que arranca Primaria').inputValue(), '8', 'lleva 8'); await p.getByText('En la S3 lleva').first().waitFor();
    await series(p, 'Cuádriceps').fill('11'); await aplicar(p); await p.getByText('Ajusta las series de los ejercicios').waitFor();
    igual((await plan(p, 'Cuádriceps')).slice(0, 3), [8, 8, 11], 'el plan cambia desde la semana 3');
    await p.getByRole('button', { name: /^Cambiar \d+ ejercicio/ }).click(); await p.getByText(/cambi(ó|aron) en S3 a S6/).waitFor();
    igual((await ejercicios(p, 'Cuádriceps')).slice(0, 2), [8, 8], 'ejercicios pasados iguales'); igual(await p.evaluate(() => __T.program_exercises.filter(e => e.program_day_id === 'pxw3d0').map(e => e.sets)), [3], 'la sesión registrada no cambió');
    await ver(p, 1); igual(await p.getByLabel('A qué semanas se aplica lo que cambies en la tabla').locator('option').allInnerTexts(), ['Solo esta semana'], 'una semana pasada no arrastra a las demás');
  },

  async 'generar el programa respeta las 2 series y la tabla queda con lo mismo que los ejercicios'(abrir) {
    const p = await dosificacion(abrir, { dias: VACIOS }); await ventana(p); await boton(p, 'Glúteo y pierna').click(); await aplicar(p);
    await boton(p, 'Generar programa').click(); await p.getByText(/Con las indirectas ya llegan a su número/).waitFor(); await boton(p, 'Poner ejercicios').click();
    await p.getByText('Los ejercicios llevan las series de tu plan.').waitFor();
    for (const g of ['Pecho', 'Bíceps', 'Tríceps', 'Deltoide anterior', 'Deltoide posterior']) igual(await ejercicios(p, g), [2, 2, 2, 2, 2, 2], g + ', en ejercicios');
    igual(await Promise.all(MUSCULOS.map(async g => [await val(objetivo(p, g)), (await ejercicios(p, g))[0]].join())), await Promise.all(MUSCULOS.map(async g => { const n = (await plan(p, g))[0]; return [n, n].join(); })), 'tabla, base y ejercicios');
  },

  async 'pasar series avisa lo que falta y lo que sobra, y al revés la tabla toma lo de los ejercicios'(abrir) {
    const p = await dosificacion(abrir, { extra: conPlan({ Pecho: BLOQUE.map(() => [0, 0, 0, 3, 0]), 'Bíceps': BLOQUE.map(() => [0, 0, 0, 2, 0]), Espalda: BLOQUE.map(() => [0, 4, 0, 0, 0]) }) });
    await boton(p, 'Pasar series a los ejercicios').last().click();
    await p.getByText('Con series en la tabla y sin ejercicios: Espalda (Superior A) y Bíceps (Superior B).').waitFor(); await p.getByText('En 0 en la tabla, pero con ejercicios: Bíceps (Superior A).').waitFor();
    await boton(p, 'Dejar la tabla como los ejercicios').click(); await p.waitForFunction(() => __T.day_plan.filter(x => x.muscle_group === 'Pecho').every(x => x.sets === (x.day_index === 3 ? 1 : 0)));
    igual([await ejercicios(p, 'Pecho'), await sesion(p, 'Bíceps', 1), await sesion(p, 'Espalda', 1)], [[1, 1, 1, 1, 1, 1], [0, 1, 0, 2, 0], [0, 4, 0, 0, 0]], 'los ejercicios no cambiaron y lo que no tiene ejercicios se queda');
  },

  async 'cambiar series en Programa también cambia la tabla, si iban iguales'(abrir) {
    const p = await dosificacion(abrir, { extra: conPlan({ Pecho: BLOQUE.map(() => [0, 0, 0, 1, 0]), 'Bíceps': BLOQUE.map(() => [0, 3, 0, 0, 0]) }) });
    await boton(p, 'Ir a Programa').click(); await boton(p, 'Una serie más en Fondos').click(); await p.waitForFunction(() => __T.day_plan.find(x => x.muscle_group === 'Pecho' && x.week_number === 1 && x.day_index === 3).sets === 2);
    await boton(p, 'Una serie más en Curl con barra').click(); await p.waitForFunction(() => __T.program_exercises.find(x => x.id === 'pxw1d1x0').sets === 2); await p.waitForTimeout(100);
    igual([await plan(p, 'Pecho'), await plan(p, 'Bíceps')], [[2, 1, 1, 1, 1, 1], [3, 3, 3, 3, 3, 3]], 'Bíceps ya era distinto: se queda');
    await sub(p, 'Dosificación'); igual([await val(objetivo(p, 'Pecho')), await val(objetivo(p, 'Bíceps'))], [2, 3], 'se ve al regresar');
  },

  async 'si no se guarda, lo dice y se puede reintentar; Programa espera a que termine'(abrir) {
    const p = await dosificacion(abrir); await p.evaluate(() => { const f = window.CBS.upsertDayPlan; window.CBS.upsertDayPlan = async () => { window.CBS.upsertDayPlan = f; return { error: 'sin conexión' }; }; });
    await objetivo(p, 'Pecho').fill('2'); await p.getByText('No se guardó: sin conexión').waitFor(); igual([await val(objetivo(p, 'Pecho')), await plan(p, 'Pecho')], [2, []], 'su número sigue en pantalla');
    await boton(p, 'Reintentar').click(); await guardado(p); igual(await plan(p, 'Pecho'), [2, 2, 2, 2, 2, 2], 'guardado');
    await p.evaluate(() => { const f = window.CBS.upsertDayPlan; window.CBS.upsertDayPlan = async r => { await new Promise(s => setTimeout(s, 400)); return f(r); }; });
    await objetivo(p, 'Pecho').fill('3'); await sub(p, 'Programa'); await p.getByText('Superior B').first().waitFor(); await sub(p, 'Dosificación'); igual(await val(objetivo(p, 'Pecho')), 3, 'no se pierde al cambiar de pestaña');
  },

  async 'una semana sin una de sus sesiones no corre los números de día'(abrir) {
    // En la semana 2 quitaron la primera sesión: la segunda sigue siendo la segunda
    const p = await dosificacion(abrir, { extra: "T.program_days = T.program_days.filter(d => d.id !== 'pxw2d0'); T.program_exercises = T.program_exercises.filter(e => e.program_day_id !== 'pxw2d0');" + conPlan({ 'Bíceps': BLOQUE.map(() => [0, 2, 0, 0, 0]) }) });
    await ver(p, 2); igual(await renglon(p, 'Bíceps'), [2, 2, 0, 0, 0], 'Superior A es la primera columna de esa semana');
    await p.getByLabel('Bíceps en Superior A').fill('3'); await guardado(p); igual([await sesion(p, 'Bíceps', 2), await sesion(p, 'Bíceps', 3)], [[0, 3, 0, 0, 0], [0, 3, 0, 0, 0]], 'guarda en su día');
  },

  async 'Por semana y Analítica usan el mismo plan'(abrir) {
    const p = await dosificacion(abrir, { inicio: '2026-12-28', extra: conPrioridad({ Pecho: ['Mantenimiento', 9] }) + conPlan({ Espalda: BLOQUE.map(() => [0, 4, 0, 0, 0]), 'Cuádriceps': BLOQUE.map(() => [3, 0, 3, 0, 2]) }) + "T.workout_logs.push({ id: 'wlx', program_day_id: 'pxw1d3', program_id: 'px', patient_id: 'p2', coach_id: COACH, week_number: 1, date: '2026-12-31', session_rpe: 7, duration_min: 60, notes: '' }); T.set_logs.push({ id: 'slx', workout_log_id: 'wlx', patient_id: 'p2', coach_id: COACH, exercise_id: 'e90', set_number: 1, weight_kg: 20, reps: 10, rir: 2 });" });
    await boton(p, 'Por semana').or(p.getByRole('tab', { name: 'Por semana' })).first().click(); await p.getByTitle(/series de Pecho entre los días de la Semana 1/).click();
    await p.getByLabel('Total de Pecho, semana 1').fill('4'); await p.waitForFunction(() => __T.day_plan.some(x => x.muscle_group === 'Pecho' && x.sets === 4)); igual(await plan(p, 'Pecho'), [4], 'solo la semana 1');
    await p.getByText('Semanas 1 a 6: 4, 1, 1, 1, 1, 1.').waitFor(); await boton(p, 'Cerrar').last().click();
    await sub(p, 'Analítica'); await boton(p, 'Ver todas las gráficas').click();
    const radar = p.getByText('Balance muscular').locator('xpath=ancestor::*[.//*[name()="svg"]][1]'); await radar.waitFor();
    // La línea punteada es la meta: Cuádriceps 8 (la orilla), Espalda 4 y Pecho 4, no el 9 guardado en su prioridad
    igual(await radar.locator('polygon[stroke-dasharray]').evaluate(x => x.getAttribute('points').split(' ').map(q => q.split(',').map(Number)).map(([a, b]) => Math.round(8 * Math.hypot(a - 160, b - 160) / 116))), [8, 4, 4], 'meta en Analítica');
  },

  async 'programa nuevo: un paso lleva al otro y todo termina con el mismo número'(abrir) {
    const p = await dosificacion(abrir); await boton(p, '+ Nuevo').click(); await boton(p, 'Crear y armar').click();
    await boton(p, 'Torso').click(); await arranque(p, 'Primaria').fill('9'); await aplicar(p);
    await p.getByText('Armar las sesiones').waitFor(); await boton(p, 'Poner ejercicios').click(); await boton(p, 'Ir a Programa').waitFor({ state: 'detached' });
    const r = await p.evaluate(() => { const T = __T, pr = T.programs.filter(x => x.patient_id === 'p2').pop().id, dias = T.program_days.filter(d => d.program_id === pr || T.program_weeks.some(w => w.id === d.program_week_id && w.program_id === pr)); const sem = d => T.program_weeks.find(w => w.id === d.program_week_id).week_number;
      const ej = {}, pl = {}; dias.forEach(d => T.program_exercises.filter(e => e.program_day_id === d.id && e.section === 'principal').forEach(e => { const k = sem(d) + '|' + d.day_index + '|' + T.exercises.find(x => x.id === e.exercise_id).muscle_group; ej[k] = (ej[k] || 0) + e.sets; }));
      T.day_plan.filter(x => x.program_id === pr && x.sets).forEach(x => { pl[x.week_number + '|' + x.day_index + '|' + x.muscle_group] = x.sets; });
      const tot = g => Object.keys(pl).filter(k => k.startsWith('1|') && k.endsWith('|' + g)).reduce((a, k) => a + pl[k], 0);
      return { otro: pr !== 'px', n: Object.keys(pl).length, distintos: Object.keys({ ...ej, ...pl }).filter(k => ej[k] !== pl[k]), pecho: tot('Pecho') }; });
    igual([r.otro, r.n > 50, r.distintos, r.pecho], [true, true, [], 9], 'plan y ejercicios iguales en todas las semanas');
  },

  async 'clonar copia la semana tal cual y se deshace'(abrir) {
    const p = await dosificacion(abrir, { extra: conPlan({ 'Cuádriceps': [[3, 0, 3, 0, 2], [4, 0, 3, 0, 3], [4, 0, 4, 0, 4], [4, 0, 4, 0, 4], [4, 0, 4, 0, 4], [2, 0, 2, 0, 2]] }) });
    await ver(p, 2); await boton(p, 'Clonar a las semanas siguientes').click(); await boton(p, 'Sí, clonar').click(); await guardado(p);
    igual([await plan(p, 'Cuádriceps'), await sesion(p, 'Cuádriceps', 5)], [[8, 10, 10, 10, 10, 10], [4, 0, 3, 0, 3]], 'desde la 2');
    await boton(p, 'Deshacer').click(); await p.waitForFunction(() => __T.day_plan.filter(x => x.muscle_group === 'Cuádriceps' && x.week_number === 6).reduce((a, x) => a + x.sets, 0) === 6); igual(await plan(p, 'Cuádriceps'), [8, 10, 12, 12, 12, 6], 'como estaba');
  },

  async 'cambio de fase a mitad del bloque: lo hecho se queda y la descarga sale de la semana que lleva'(abrir) {
    // Terminó la semana 3 y levantó menos que la anterior en todo. El aviso sale al revisar la semana, arriba de la ficha.
    const p = await dosificacion(abrir, { inicio: '2026-12-14', extra: conPlan({ 'Cuádriceps': [[3, 0, 3, 0, 2], [4, 0, 3, 0, 3], [4, 0, 4, 0, 4], [4, 0, 4, 0, 4], [4, 0, 4, 0, 4], [2, 0, 2, 0, 2]] }) + conPrioridad({ 'Cuádriceps': ['Primaria', 8] }) + `[1, 2, 3].forEach(w => [[0, 'e2'], [1, 'e146'], [2, 'e3'], [3, 'e90'], [4, 'e2']].forEach(([d, e]) => { const id = 'wl' + w + d; T.workout_logs.push({ id, program_day_id: 'pxw' + w + 'd' + d, program_id: 'px', patient_id: 'p2', coach_id: COACH, week_number: w, date: ['2026-12-14', '2026-12-21', '2026-12-28'][w - 1], session_rpe: 7, duration_min: 60, notes: '' }); T.set_logs.push({ id: 's' + id, workout_log_id: id, patient_id: 'p2', coach_id: COACH, exercise_id: e, set_number: 1, weight_kg: [60, 62, 52][w - 1], reps: 10, rir: 2 }); }));` });
    await boton(p, 'Ver cómo quedaría con descarga').click(); await boton(p, 'Aplicar al plan').waitFor(); await aplicar(p); await p.getByText('Ajusta las series de los ejercicios').waitFor();
    igual([await plan(p, 'Cuádriceps'), await sesion(p, 'Cuádriceps', 4)], [[8, 10, 12, 6, 10, 12], [2, 0, 2, 0, 2]], 'plan'); igual(await p.evaluate(() => __T.program_weeks.filter(w => w.program_id === 'px').map(w => w.phase)), ['introduccion', 'acumulacion', 'acumulacion', 'descarga', 'introduccion', 'acumulacion'], 'fases'); // con 2 semanas por delante no pone otra descarga
    igual(await p.getByText('También poner el RIR de cada fase').locator('input').isChecked(), true, 'ofrece poner el RIR');
  },

  async 'un plan de más de 1000 casillas se lee completo'(abrir) {
    const largo = Array.from({ length: 16 }, (_, i) => i ? 'acumulacion' : 'introduccion');
    const p = await dosificacion(abrir, { dias: VACIOS, fases: largo, extra: conPlan(Object.fromEntries(MUSCULOS.map((g, k) => [g, largo.map(() => [k + 1, 0, 0, 0, 1])]))) });
    igual(await p.evaluate(() => __T.day_plan.filter(x => x.program_id === 'px').length), 1040, 'casillas'); await ver(p, 16);
    igual(await Promise.all(MUSCULOS.map(g => renglon(p, g))), MUSCULOS.map((_, k) => [k + 2, k + 1, 0, 0, 0, 1]), 'semana 16');
  },

  async 'si el plan no se puede leer, lo dice y no enseña una tabla a medias'(abrir) {
    const p = await dosificacion(abrir, { extra: conPlan({ Pecho: BLOQUE.map(() => [0, 0, 0, 2, 0]) }) }), antes = await escrituras(p); await sub(p, 'Programa'); await p.getByText('Superior B').first().waitFor();
    await p.evaluate(() => { const f = CB_SUPA.from; window.__sinRed = true; CB_SUPA.from = t => { const q = f.call(CB_SUPA, t); if (t === 'day_plan' && window.__sinRed) q.run = () => ({ data: null, error: { message: 'sin conexión' } }); return q; }; });
    await sub(p, 'Dosificación'); await p.getByText('No se pudo leer el plan de series: sin conexión. No se cambió nada.').waitFor(); igual(await p.getByText('Grupo muscular').count(), 0, 'sin tabla');
    await p.evaluate(() => { window.__sinRed = false; }); await boton(p, 'Reintentar').click(); await p.getByText('Grupo muscular').waitFor(); igual([await renglon(p, 'Pecho'), await escrituras(p)], [[2, 0, 0, 0, 2, 0], antes], 'regresa completa, sin escribir nada');
    // Lo que no se guardó en la tabla se guarda antes de aplicar la ventana
    await p.evaluate(() => { const f = CBS.upsertDayPlan; CBS.upsertDayPlan = async () => { CBS.upsertDayPlan = f; return { error: 'sin conexión' }; }; }); await objetivo(p, 'Pecho').fill('3'); await p.getByText('No se guardó: sin conexión').waitFor();
    await ventana(p); await series(p, 'Bíceps').fill('2'); await aplicar(p); igual([await plan(p, 'Pecho'), await plan(p, 'Bíceps')], [[3, 3, 3, 3, 3, 2], [2, 2, 2, 2, 2, 2]], 'los dos quedan guardados');
  },

  async 'cabe en el celular'(abrir) {
    const p = await dosificacion(abrir); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200);
    const sobra = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    igual(await sobra(), 0, 'Dosificación'); await ventana(p); igual(await sobra(), 0, 'ventana'); igual(await p.evaluate(() => [...document.querySelectorAll('input[aria-label^="Series"]')].every(x => { const r = x.getBoundingClientRect(); return r.right <= innerWidth && r.width >= 30; })), true, 'los números se ven completos');
  }
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch();
  let mal = 0;
  for (const nombre of Object.keys(pruebas).filter(n => n.includes(process.argv[2] || ''))) {
    const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block' }), errores = [], t = Date.now();
    ctx.setDefaultTimeout(8000); await ctx.clock.install({ time: new Date('2027-01-01T10:00:00') });
    const abrir = async sem => {
      const p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept());
      await p.route('**/supabase.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + sem }));
      await p.goto('http://localhost:' + srv.address().port + '/'); return p;
    };
    try { await pruebas[nombre](abrir); if (errores.length) throw new Error('error en la página: ' + errores[0]); console.log('✓ ' + nombre + ' (' + (Date.now() - t) + ' ms)'); } catch (e) { mal++; console.log('✗ ' + nombre + '\n   ' + e.message.split('\n').slice(0, 5).join('\n   ')); if (process.env.FOTO) await ctx.pages().slice(-1)[0].screenshot({ path: process.env.FOTO }); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(mal ? mal + ' prueba(s) con falla' : 'Todo bien'); process.exit(mal ? 1 : 0);
})();
