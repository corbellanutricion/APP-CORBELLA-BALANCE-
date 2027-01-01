// Entrenamiento: node pruebas/entrenamiento.js [texto] — base INVENTADA, nunca toca Supabase.
// La vez pasada, un toque por serie, descanso, qué toca hoy, programa nuevo y subir cargas desde el panel.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const HOY = '2027-01-01T10:00:00'; // viernes

// Diego (p2): bloque de 4 semanas, Torso los lunes y Pierna los viernes. Va en la semana 3: ya hizo Torso y hoy le toca Pierna.
// Antes tuvo otro de 3 semanas que cerró en descarga.
const SEMILLA = `;(() => {
  const T = __T, COACH = T.patients.find(p => p.id === 'p2').coach_id;
  const dia = n => { const d = new Date(2026, 11, 28 + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }; // 0 = lunes de esta semana
  const logs = T.workout_logs.filter(l => l.patient_id === 'p2').map(l => l.id);
  T.set_logs = T.set_logs.filter(s => !logs.includes(s.workout_log_id)); T.workout_logs = T.workout_logs.filter(l => l.patient_id !== 'p2'); T.programs = T.programs.filter(p => p.patient_id !== 'p2');
  // ejercicio, series, repeticiones, RIR, descanso, grupo de biserie, [peso, repeticiones] por semana
  const DIAS = [['Torso', 1, [['e3', 3, '8-10', 2, 90, null, [[50, 8], [50, 9], [52.5, 8], [52.5, 9]]], ['e4', 2, '10-12', 2, 60, 'A', [[40, 10], [40, 10], [40, 10], [40, 10]]], ['e6', 2, '10-12', 2, 60, 'A', [[20, 10], [20, 10], [20, 10], [20, 10]]]]],
    ['Pierna', 5, [['e0', 3, '8-10', 2, 120, null, [[60, 8], [62.5, 8], [65, 8], [65, 9]]], ['e2', 3, '10-12', 2, 90, null, [[80, 12], [80, 12], [85, 10], [85, 11]]]]]];
  const arma = (pr, nombre, status, semanas, inicio, descarga, hecha) => {
    T.programs.push({ id: pr, patient_id: 'p2', coach_id: COACH, name: nombre, status, goal: 'hipertrofia', level: 'I', split: '', days_per_week: 2, weeks_total: semanas, start_date: dia(inicio), created_at: dia(inicio) + 'T10:00:00+00:00', notes: '', profile_prefs: null });
    for (let w = 1; w <= semanas; w++) {
      const wid = pr + 'w' + w, baja = w === descarga;
      T.program_weeks.push({ id: wid, program_id: pr, patient_id: 'p2', coach_id: COACH, week_number: w, block: 1, phase: baja ? 'descarga' : 'acumulacion', is_deload: baja, macro_fase: null, target_sets: null });
      DIAS.forEach(([n, dow, exs], di) => {
        const did = wid + 'd' + di, lid = 'wl_' + did, hizo = hecha(w, di), fecha = dia(inicio + (w - 1) * 7 + dow - 1);
        T.program_days.push({ id: did, program_week_id: wid, program_id: pr, patient_id: 'p2', coach_id: COACH, day_index: di, name: n, est_duration_min: 60, warmup: '', cardio: '', exercise_budget: null, day_of_week: dow, session_type: 'hipertrofia', scheduled_time: null, sport_subtype: null });
        if (hizo) T.workout_logs.push({ id: lid, program_day_id: did, program_id: pr, patient_id: 'p2', coach_id: COACH, week_number: w, date: fecha, session_rpe: 7, duration_min: 60, notes: '', cardio_min: null, cardio_rpe: null });
        exs.forEach(([eid, sets, reps, rir, rest, grupo, marcas], k) => {
          const [kg, r] = marcas[w - 1], peso = baja ? Math.round(kg * 1.6) / 2 : kg, n = baja ? 2 : sets;
          T.program_exercises.push({ id: did + 'x' + k, program_day_id: did, patient_id: 'p2', coach_id: COACH, exercise_id: eid, sets: n, reps, rir, target_rpe: null, load: 'moderada', rest_sec: rest, weight_ref: hizo ? peso : null, notes: baja ? 'Descarga: 20% menos de peso.' : '', sort: k, section: 'principal', pillar: 'hipertrofia', role: null, combo_type: grupo ? 'biserie' : 'normal', combo_group: grupo, technique: null });
          if (hizo) for (let i = 1; i <= n; i++) T.set_logs.push({ id: 'sl_' + did + k + i, workout_log_id: lid, patient_id: 'p2', coach_id: COACH, exercise_id: eid, set_number: i, weight_kg: peso, reps: r, rir, velocity_ms: null, created_at: fecha + 'T18:00:00+00:00' });
        });
      });
    }
  };
  arma('pr_ant', 'Bloque anterior', 'archived', 3, -35, 3, () => true);
  arma('pr_hoy', 'Bloque de hoy', 'active', 4, -14, 0, (w, di) => w < 3 || w === 3 && di === 0);
  T.patient_billing.forEach(b => { b.next_due_date = dia(30); b.manual_freeze = false; });
  T.readiness_checks.push({ id: 'rc_hoy', patient_id: 'p2', coach_id: COACH, date: dia(4), sleep: 4, energy: 4, soreness: 4, nutrition: 4, mood: 4, total: 20, level: 'normal' });
  window.__sonidos = 0; const AC = window.AudioContext; if (AC) window.AudioContext = function () { window.__sonidos++; return new AC(); };
  try { const x = sessionStorage.semilla; if (x) (0, eval)(x); } catch (e) { console.error(e); }
})();`;

const irA = (p, n) => p.getByRole('button', { name: n, exact: true }).first().click();
const serie = (p, n, ex) => p.getByRole('checkbox', { name: `Serie ${n} de ${ex} hecha` });
const casillas = (p, ex) => p.getByRole('checkbox', { name: new RegExp('^Serie \\d de ' + ex + ' hecha$') });
const reloj = p => p.locator('[role=timer][aria-label^=Descanso]');
// Abre la sesión de hoy desde Hoy
const hoy = async (abrir, extra) => { const p = await abrir('?as=p2', extra); await p.getByText('Hoy te toca').waitFor(); await irA(p, 'Empezar'); await serie(p, 1, 'Sentadilla').waitFor(); return p; };
const guardadas = (p, ex) => p.evaluate(ex => { const l = __T.workout_logs.find(x => x.program_day_id === 'pr_hoyw3d1'); return __T.set_logs.filter(s => l && s.workout_log_id === l.id && s.exercise_id === ex).sort((a, b) => a.set_number - b.set_number).map(s => [s.set_number, s.weight_kg, s.reps, s.rir]); }, ex);
const panel = async (abrir, pestana, extra) => {
  const p = await abrir('', extra); await irA(p, 'Clientes'); await p.getByText('Diego').first().click();
  await p.getByRole('tab', { name: /^Entren/ }).click(); await p.getByRole('tab', { name: pestana, exact: true }).last().click(); return p;
};
const refs = (p, ex) => p.evaluate(ex => [3, 4].map(w => (__T.program_exercises.find(e => e.program_day_id === 'pr_hoyw' + w + 'd1' && e.exercise_id === ex) || {}).weight_ref), ex);

const pruebas = {
  async 'Hoy dice la sesión del día y Empezar la abre'(abrir) {
    const p = await abrir('?as=p2');
    await p.getByText('Hoy te toca').waitFor();
    igual(await p.getByText('Pierna', { exact: true }).count() > 0, true, 'viernes: Pierna');
    await irA(p, 'Empezar'); await serie(p, 1, 'Sentadilla').waitFor();
    await p.getByText('La vez pasada, 25 dic: 62.5 kg × 8, 8, 8').waitFor();
  },

  async 'con mala señal no vuelve a pedir el cuestionario que ya contestó'(abrir) {
    const p = await abrir('?as=p2'); await p.getByText('Hoy te toca').waitFor();
    await p.evaluate(() => { const g = CBS.getTodayReadiness; CBS.getTodayReadiness = async id => { await new Promise(r => setTimeout(r, 900)); return g.call(CBS, id); }; });
    await irA(p, 'Entreno'); await irA(p, 'Registrar sesión'); await serie(p, 1, 'Sentadilla').waitFor();
  },

  async 'una sesión a medias se retoma desde Hoy y desde Entreno; terminada, ya no'(abrir) {
    const p = await hoy(abrir);
    await serie(p, 1, 'Sentadilla').click(); await p.waitForTimeout(1500); await irA(p, 'Volver');
    await p.getByText('Sin terminar', { exact: true }).waitFor(); await irA(p, 'Continuar'); await serie(p, 2, 'Sentadilla').waitFor();
    igual(await serie(p, 1, 'Sentadilla').getAttribute('aria-checked'), 'true', 'sigue marcada');
    await p.getByRole('radio', { name: /^RPE 7/ }).click(); await p.getByLabel('Duración en minutos').fill('40');
    await p.getByRole('button', { name: 'Terminar y guardar sesión' }).click(); await p.getByRole('button', { name: 'Terminar así' }).click();
    await p.getByRole('button', { name: 'Volver al inicio' }).click(); await irA(p, 'Hoy'); await p.getByText('Hoy ya entrenaste').or(p.getByText('Semana completada')).first().waitFor();
  },

  async 'Hoy avisa la que quedó pendiente'(abrir) {
    const p = await abrir('?as=p2', "__T.workout_logs = __T.workout_logs.filter(l => l.program_day_id !== 'pr_hoyw3d0')");
    await p.getByText('Te quedó pendiente Torso, del lunes.').waitFor();
    await irA(p, 'Hacerla'); await serie(p, 1, 'Press de banca').waitFor();
  },

  async 'un toque guarda peso y repeticiones, y el descanso corre aunque se bloquee'(abrir, ctx) {
    const p = await hoy(abrir);
    await serie(p, 1, 'Sentadilla').click();
    igual((await reloj(p).innerText()).split('\n')[0], '2:00', 'arranca con el descanso del plan');
    await ctx.clock.fastForward(70000); await p.waitForFunction(() => /^0:(50|49)/.test(document.querySelector('[role=timer][aria-label^=Descanso]').innerText));
    await ctx.clock.runFor(51000); await p.getByText('Listo', { exact: true }).waitFor();
    igual(await p.evaluate(() => __sonidos > 0), true, 'suena');
    igual(await guardadas(p, 'e0'), [[1, 62.5, 8, 2]], 'la serie');
    await serie(p, 1, 'Sentadilla').click(); igual(await serie(p, 1, 'Sentadilla').getAttribute('aria-checked'), 'false', 'se puede quitar');
  },

  async 'al acabar un ejercicio pregunta cuántas más podía hacer, y eso es lo que se guarda'(abrir, ctx) {
    const p = await hoy(abrir);
    for (const n of [1, 2, 3]) await serie(p, n, 'Sentadilla').click();
    await p.getByRole('group', { name: 'Repeticiones que te quedaban' }).getByRole('button', { name: '0', exact: true }).click();
    await ctx.clock.runFor(3000);
    igual(await guardadas(p, 'e0'), [[1, 62.5, 8, 2], [2, 62.5, 8, 2], [3, 62.5, 8, 0]], 'RIR de la última');
  },

  async 'biserie: descansa hasta terminar la vuelta'(abrir) {
    const p = await abrir('?as=p2', "__T.workout_logs = __T.workout_logs.filter(l => l.program_day_id !== 'pr_hoyw3d0')");
    await irA(p, 'Hacerla'); await serie(p, 1, 'Remo con barra').click(); await p.waitForTimeout(200);
    igual(await reloj(p).count(), 0, 'después del primero no descansa');
    await serie(p, 1, 'Curl con barra').click(); await reloj(p).waitFor();
    igual(/Sigue: Remo con barra, serie 2 de 2/.test(await reloj(p).innerText()), true, 'regresa al primero');
  },

  async 'si tú le subes el peso, se lo dice'(abrir) {
    const pon = (w, kg) => `__T.program_exercises.find(e => e.program_day_id === 'pr_hoyw${w}d1' && e.exercise_id === 'e0').weight_ref = ${kg};`;
    const p = await hoy(abrir, pon(3, 67.5));
    await p.getByText('Tu coach te subió a 67.5 kg.').waitFor(); await p.getByText('La vez pasada, 25 dic: 62.5 kg × 8, 8, 8').waitFor();
    await serie(p, 1, 'Sentadilla').click(); await p.waitForFunction(() => __T.set_logs.some(s => s.weight_kg === 67.5));
  },

  async 'un peso copiado a otras semanas no es una indicación: vale lo que levantó'(abrir) {
    const pon = (w, kg) => `__T.program_exercises.find(e => e.program_day_id === 'pr_hoyw${w}d1' && e.exercise_id === 'e0').weight_ref = ${kg};`;
    const p = await hoy(abrir, pon(3, 60) + pon(4, 60));
    igual(await p.getByText(/Tu coach te subió/).count(), 0, 'no dice que se lo subiste');
    await serie(p, 1, 'Sentadilla').click(); await p.waitForTimeout(1500);
    igual(await guardadas(p, 'e0'), [[1, 62.5, 8, 2]], 'el último peso real');
  },

  async 'las libras se recuerdan y se guarda en kg'(abrir) {
    const p = await hoy(abrir);
    await irA(p, 'kg → lb'); await p.getByText('La vez pasada, 25 dic: 137.8 lb × 8, 8, 8').waitFor();
    await serie(p, 1, 'Sentadilla').click(); await p.waitForTimeout(1500);
    igual(await guardadas(p, 'e0'), [[1, 62.5, 8, 2]], 'en la base sigue en kg');
    await irA(p, 'Volver'); await irA(p, 'Hoy'); await p.getByText('Te falta terminarla').waitFor(); await irA(p, 'Continuar');
    await p.getByText('La vez pasada, 25 dic: 137.8 lb × 8, 8, 8').waitFor();
  },

  async 'al terminar dice en qué subió y guarda el peso del día'(abrir) {
    const p = await hoy(abrir);
    await p.getByLabel(/Peso.*serie 1.*Sentadilla/i).or(p.locator('input[type=number]').first()).first().fill('65');
    for (const ex of ['Sentadilla', 'Hip thrust']) for (const c of await casillas(p, ex).all()) if (await c.getAttribute('aria-checked') !== 'true') await c.click();
    await p.getByRole('button', { name: 'Terminar y guardar sesión' }).click();
    await p.getByText('Falta decir qué tan pesada fue la sesión.').waitFor();
    await p.getByRole('radio', { name: /^RPE 8/ }).click(); await p.getByLabel('Duración en minutos').fill('60');
    await p.getByRole('button', { name: 'Terminar y guardar sesión' }).click();
    await p.getByText('Subiste en 1 de 2 ejercicios').waitFor(); await p.getByText('Récord de peso').waitFor();
    igual(await refs(p, 'e0'), [65, null], 'peso del día, solo en esa sesión');
  },

  async 'sin señal la sesión se queda en el teléfono y llega después'(abrir, ctx) {
    const p = await hoy(abrir);
    await ctx.setOffline(true);
    for (const ex of ['Sentadilla', 'Hip thrust']) for (const c of await casillas(p, ex).all()) await c.click();
    await p.getByRole('radio', { name: /^RPE 7/ }).click(); await p.getByLabel('Duración en minutos').fill('60');
    await p.getByRole('button', { name: 'Terminar y guardar sesión' }).click(); await p.getByText('¡Sesión completada!').waitFor();
    igual(await guardadas(p, 'e0'), [], 'todavía no llega');
    await ctx.setOffline(false);
    await p.waitForFunction(() => __T.workout_logs.some(l => l.program_day_id === 'pr_hoyw3d1' && l.session_rpe === 7));
    await p.waitForFunction(() => (JSON.parse(localStorage.cb_pending_workout_sessions || '[]')).length === 0);
    igual([(await guardadas(p, 'e0')).length, (await guardadas(p, 'e2')).length, (await refs(p, 'e0'))[0]], [3, 3, 62.5], 'completa');
  },

  async 'cardio: en hipertrofia dice los minutos; en alto rendimiento, también el sistema'(abrir) {
    const pon = goal => `__T.programs.find(x => x.id === 'pr_hoy').goal = '${goal}'; __T.program_exercises.push({ ...__T.program_exercises.find(e => e.program_day_id === 'pr_hoyw3d1'), id: 'cardio1', pillar: 'sistemas_energeticos', energy_system: 'alactico', energy_quality: 'potencia', duration_min: 20, sort: 9 });`;
    for (const [goal, sale] of [['hipertrofia', false], ['rendimiento', true]]) {
      const p = await abrir('?as=p2', pon(goal)); await p.getByText('Hoy te toca').waitFor(); await irA(p, 'Entreno'); await p.getByText(/\b20 min/).first().waitFor();
      igual(/Aláctico/.test(await p.locator('main').innerText()), sale, goal); await p.close();
    }
  },

  async 'modo tablet: un toque, descanso y cierre en la misma pantalla'(abrir) {
    const p = await hoy(abrir);
    await irA(p, 'Tablet'); await p.getByText('Sentadilla').first().waitFor();
    await p.getByRole('checkbox').or(p.getByRole('button', { name: /hecha/i })).first().click();
    await reloj(p).waitFor();
    await p.waitForTimeout(1500); igual(await guardadas(p, 'e0'), [[1, 62.5, 8, 2]], 'la serie');
  },

  async 'Progreso: su fuerza, ejercicio por ejercicio'(abrir) {
    const p = await abrir('?as=p2'); await p.getByText('Hoy te toca').waitFor();
    await irA(p, 'Progreso'); await irA(p, 'Fuerza');
    await p.getByText(/^Subiste en 2 de 5 ejercicios/).waitFor();
    await p.getByRole('button', { name: /^Sentadilla/ }).click(); await p.getByText(/^Tu récord: 62.5 kg × 8/).waitFor();
  },

  async 'un programa copiado de uno que cerró en descarga sale con sus series completas'(abrir) {
    const p = await abrir('');
    await p.getByRole('button', { name: 'Clientes', exact: true }).waitFor();
    const r = await p.evaluate(async () => {
      const x = await CBS.createProgram('p2', __T.patients.find(p => p.id === 'p2').coach_id, { name: 'Nuevo', goal: 'hipertrofia', weeksTotal: 3, daysPerWeek: 2, startDate: '2027-01-04', dayNames: ['Torso', 'Pierna'], duplicateFromProgramId: 'pr_ant' });
      const ds = __T.program_days.filter(d => __T.program_weeks.some(w => w.id === d.program_week_id && w.program_id === x.programId)).map(d => d.id);
      const e = __T.program_exercises.filter(e => ds.includes(e.program_day_id));
      return [x.error, e.length, [...new Set(e.filter(z => z.exercise_id === 'e0').map(z => z.sets))], e.filter(z => z.weight_ref != null).length, e.filter(z => /Descarga/.test(z.notes || '')).length];
    });
    igual(r, [null, 15, [3], 0, 0], 'error, ejercicios, series, pesos viejos, notas de descarga');
  },

  async 'Copiar a las semanas siguientes no arrastra el peso de una semana'(abrir) {
    const p = await panel(abrir, 'Programa');
    await p.getByRole('button', { name: '2', exact: true }).click(); await irA(p, 'Copiar a las semanas siguientes');
    await p.waitForFunction(() => { const e = __T.program_exercises.filter(x => x.program_day_id === 'pr_hoyw4d1'); return e.length === 2 && e.every(x => x.weight_ref == null); });
  },

  async 'panel: lo que hizo junto al plan, y Subir con Deshacer'(abrir) {
    const p = await panel(abrir, 'Programa');
    await p.getByText(/^Hizo:\s*52\.5 kg × 8, 8, 8/).first().waitFor(); await p.getByText('Subió 2.5 kg').first().waitFor();
    await p.getByText('Listo para subir').waitFor(); await p.getByRole('button', { name: 'Subir', exact: true }).click();
    await p.waitForFunction(() => __T.program_exercises.find(e => e.program_day_id === 'pr_hoyw3d1' && e.exercise_id === 'e2').weight_ref === 85);
    igual((await refs(p, 'e2'))[1], null, 'solo la próxima sesión');
    await p.getByText('Esta semana sale con').waitFor();
    await p.getByRole('button', { name: /^Deshacer/ }).first().click();
    await p.waitForFunction(() => __T.program_exercises.find(e => e.program_day_id === 'pr_hoyw3d1' && e.exercise_id === 'e2').weight_ref == null);
  },

  async 'Analítica: sube con un toque, se deshace, y repetir una marca no es récord'(abrir) {
    const p = await panel(abrir, 'Analítica');
    await p.getByText('1 ejercicio listo para subir').waitFor(); await p.getByText('Va en 80 kg × 12, 12, 12').waitFor();
    await p.getByRole('button', { name: 'Subir', exact: true }).first().click();
    await p.waitForFunction(() => __T.program_exercises.find(e => e.program_day_id === 'pr_hoyw3d1' && e.exercise_id === 'e2').weight_ref === 85);
    await p.getByRole('button', { name: /^Deshacer/ }).first().click();
    await p.waitForFunction(() => __T.program_exercises.find(e => e.program_day_id === 'pr_hoyw3d1' && e.exercise_id === 'e2').weight_ref == null);
    await irA(p, 'Ver todas las gráficas');
    const t = await p.getByText(/récords? personal(es)? en 7 días/).innerText();
    igual(t.split(': ')[1].split(', ').sort(), ['Press de banca', 'Sentadilla'], 'solo lo que mejoró');
  },

  async 'Historial: la semana a medias no se compara'(abrir) {
    const p = await panel(abrir, 'Historial'); await p.getByText(/Semana 3/).first().waitFor();
    igual(/[-−]\d+\s?%/.test(await p.locator('main').last().innerText()), false, 'no dice que bajó');
  },

  async 'panel en el celular: nada se sale de la pantalla'(abrir) {
    const p = await abrir('', null, 390); await irA(p, 'Clientes'); await p.getByText('Diego').first().click(); await p.getByRole('tab', { name: /^Entren/ }).click();
    for (const t of ['Programa', 'Analítica', 'Historial']) {
      await p.getByRole('tab', { name: t, exact: true }).last().click(); await p.waitForTimeout(700);
      igual(await p.evaluate(() => { const w = innerWidth, m = [...document.querySelectorAll('main *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > w + 1 && !e.closest('[style*="overflow-x"],[style*="overflow: auto"],svg')); return m.slice(0, 3).map(e => e.tagName + ' ' + (e.textContent || '').slice(0, 40)); }), [], t);
    }
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : u === '/supabase.js' ? d + SEMILLA : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(), url = `http://localhost:${srv.address().port}/`, cola = Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])), res = [];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let x; (x = cola.shift());) {
    const [nombre, f] = x, ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(10000); await ctx.clock.install({ time: new Date(HOY) });
    const abrir = async (q, extra, ancho) => {
      const p = await ctx.newPage(); if (q === '') await p.setViewportSize({ width: ancho || 1366, height: 800 });
      p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept());
      if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
      await p.goto(url + q); return p;
    };
    try { await f(abrir, ctx); if (errores.length) throw new Error('error en la página: ' + errores[0]); res.push('BIEN  ' + nombre); }
    catch (e) { const p = ctx.pages().pop(); if (p && process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${nombre.slice(0, 18).replace(/\W+/g, '_')}.png` }).catch(() => {}); res.push('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); }
    await ctx.close();
  } }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(res.join('\n'));
  const malas = res.filter(r => r.startsWith('MAL')).length;
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
