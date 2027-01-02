// Avisos de semana concluida: node pruebas/revision.js [texto] — base INVENTADA, nunca toca Supabase.
// Dicen a quién revisar, en qué fase va y qué dato lo sustenta. Nunca cambian un programa ni escriben en la base.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = process.env.RAIZ || path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const boton = (p, n) => p.getByRole('button', { name: n, exact: true });

// Hoy es sábado 2 de enero de 2027. Programas de lunes, miércoles y viernes, dos ejercicios por sesión; `va` es la semana del
// calendario en la que están. `kg` y `reps` dicen qué levantó en cada semana.
const AYUDA = `
  const EJ = [['a', 'Sentadilla', 'Cuádriceps'], ['b', 'Curl femoral', 'Isquiotibiales'], ['c', 'Press de banca', 'Pecho'], ['d', 'Remo', 'Espalda'], ['e', 'Elevación lateral', 'Deltoide lateral'], ['f', 'Curl', 'Bíceps']];
  const LUNES = '2026-12-28', BLOQUE = ['introduccion', 'acumulacion', 'acumulacion', 'acumulacion', 'mantenimiento', 'descarga'];
  const prog = (va, o = {}) => ({ id: 'pz', patient_id: 'z', goal: o.goal || 'hipertrofia', level: 'I', startDate: o.sinFecha ? null : CB.addDays(LUNES, -(va - 1) * 7), daysPerWeek: 3, weeksTotal: (o.fases || BLOQUE).length,
    weeks: (o.fases || BLOQUE).map((phase, i) => ({ week: i + 1, phase, days: [0, 1, 2].map(d => ({ id: 'w' + (i + 1) + 'd' + d, dayIndex: d, name: 'Sesión ' + (d + 1), dayOfWeek: [1, 3, 5][d], sessionType: 'hipertrofia', done: false,
      exercises: (o.vacias || []).includes(i + 1) ? [] : [0, 1].map(k => EJ[d * 2 + k]).map(([id, name, group]) => ({ id: 'w' + (i + 1) + 'd' + d + id, exerciseId: id, name, group, sets: o.series ? o.series(i + 1, group) : 3, reps: o.reps || '8-12', rir: o.rir ? o.rir(i + 1) : 2, load: 'moderada', section: 'principal', pillar: 'hipertrofia', notes: '' })) })) })) });
  const regs = (pr, hasta, o = {}) => pr.weeks.filter(w => w.week <= hasta).flatMap(w => w.days.filter((d, k) => d.exercises.length && !(o.falta && o.falta(w.week, k))).map(d => ({
    id: 'l' + d.id, program_day_id: d.id, week_number: w.week, date: o.fecha ? o.fecha(w.week, d.dayIndex) : CB.addDays(pr.startDate || CB.addDays(LUNES, -28), (w.week - 1) * 7 + d.dayOfWeek - 1), session_rpe: o.rpe ? o.rpe(w.week) : 7, duration_min: o.min ? o.min(w.week) : 60, notes: o.notas && o.notas[d.id] || '', dayName: d.name,
    rxByExercise: Object.fromEntries(d.exercises.map(e => [e.exerciseId, { load: e.load, reps: e.reps, rir: e.rir }])),
    sets: d.exercises.flatMap(e => Array.from({ length: e.sets }, (_, n) => ({ exercise_id: e.exerciseId, set_number: n + 1, weight_kg: o.kg ? o.kg(w.week, e.exerciseId) : 40, reps: o.reps ? o.reps(w.week, e.exerciseId) : 8 + w.week, rir: o.rir ? o.rir(w.week) : e.rir, exercises: { name: e.name, muscle_group: e.group } }))) })))
    .sort((a, b) => a.date < b.date ? 1 : -1);
  const prep = (pr, logs, f) => logs.map(l => ({ patient_id: 'z', date: l.date, ...f(l.week_number) }));
  const rev = (pr, logs, datos = {}) => cbRevisar({ id: 'z', name: 'Zoe Prueba' }, pr, logs, { readiness: [], checkins: [], ...datos }, cbAlertasDe(pr, logs, datos.previos || []));
  const dice = f => f && [f.semana, ...f.motivos.map(m => m.clave + ' ' + m.nivel)];
`;
// Lo mismo, pero guardado en la base inventada como el programa activo de un cliente.
const enBase = cuerpo => `;(() => { const CB = { TODAY: '2027-01-02', addDays: (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); } }; ${AYUDA}
  const T = __T, COACH = T.patients[0].coach_id;
  T.exercises.push(...EJ.map(([id, name, muscle_group]) => ({ id, name, muscle_group, load: 'moderada', pillar: 'hipertrofia' })));
  const pon = (pid, pr, logs) => {
    const de = { patient_id: pid, coach_id: COACH }, g = 'z' + pid, viejos = T.workout_logs.filter(l => l.patient_id === pid).map(l => l.id);
    T.programs = T.programs.filter(x => x.patient_id !== pid); T.workout_logs = T.workout_logs.filter(l => l.patient_id !== pid); T.set_logs = T.set_logs.filter(x => !viejos.includes(x.workout_log_id)); T.checkins = T.checkins.filter(c => c.patient_id !== pid);
    T.programs.push({ id: g, ...de, name: 'Bloque de ' + pid, status: 'active', goal: pr.goal, level: 'I', split: '', days_per_week: 3, weeks_total: pr.weeks.length, start_date: pr.startDate, created_at: '2026-11-01T10:00:00+00:00', notes: '' });
    pr.weeks.forEach(w => { const wid = g + 'w' + w.week; T.program_weeks.push({ id: wid, program_id: g, ...de, week_number: w.week, block: 1, phase: w.phase, is_deload: false, macro_fase: null, target_sets: null });
      w.days.forEach(d => { T.program_days.push({ id: g + d.id, program_week_id: wid, program_id: g, ...de, day_index: d.dayIndex, name: d.name, est_duration_min: 60, warmup: '', cardio: '', exercise_budget: null, day_of_week: d.dayOfWeek, session_type: 'hipertrofia', scheduled_time: null, sport_subtype: null });
        d.exercises.forEach((e, k) => T.program_exercises.push({ id: g + e.id, program_day_id: g + d.id, ...de, exercise_id: e.exerciseId, sets: e.sets, reps: e.reps, rir: e.rir, target_rpe: null, load: 'moderada', rest_sec: 90, weight_ref: null, notes: '', sort: k, section: 'principal', pillar: 'hipertrofia', role: null, combo_type: 'normal', combo_group: null })); }); });
    logs.forEach(l => { const id = g + l.id; T.workout_logs.push({ id, program_day_id: g + l.program_day_id, program_id: g, ...de, week_number: l.week_number, date: l.date, session_rpe: l.session_rpe, duration_min: l.duration_min, notes: l.notes }); l.sets.forEach(x => T.set_logs.push({ id: id + x.exercise_id + x.set_number, workout_log_id: id, ...de, exercise_id: x.exercise_id, set_number: x.set_number, weight_kg: x.weight_kg, reps: x.reps, rir: x.rir, velocity_ms: null })); });
  };
  ${cuerpo}
})();`;
// Sofía (p3) bajó 10% en su cuarta semana y le sigue otra de acumulación.
const CAIDA = `{ const pr = prog(VA, { fases: ['introduccion', 'acumulacion', 'acumulacion', 'acumulacion', 'acumulacion', 'mantenimiento', 'descarga', 'introduccion'], series: w => w < 4 ? 2 + w : 6 }); pon('p3', pr, regs(pr, 4, { kg: w => w === 4 ? 36 : 40, reps: () => 10 })); }`;
const calcula = (p, cuerpo) => p.evaluate(new Function('return (() => {' + AYUDA + cuerpo + '})()'));

const pruebas = {
  async 'sabe cuándo terminó una semana, también con quien va atrasado o no registró'(abrir) {
    const p = await abrir();
    const r = await calcula(p, `
      const s = (pr, logs, hoy) => { CB.TODAY = hoy || '2027-01-02'; const w = cbSemanaConcluida(pr, logs); CB.TODAY = '2027-01-02'; return w && w.week; };
      const pr = prog(4), todo = regs(pr, 4), sin = (w, d) => todo.filter(l => !(l.week_number === w && l.program_day_id.endsWith('d' + d)));
      return {
        completa: s(pr, todo), jueves: s(pr, todo.map(l => l.program_day_id === 'w4d2' ? { ...l, date: '2026-12-31' } : l), '2026-12-31'),
        viernesSinIr: s(pr, sin(4, 2), '2027-01-01'), viernesAbierta: s(pr, todo.map(l => l.program_day_id === 'w4d2' ? { ...l, session_rpe: null } : l), '2027-01-01'), sabadoSinIr: s(pr, sin(4, 2)),
        // Lunes y miércoles hizo sesiones de la semana 3: va atrasado, la 4 no ha terminado. La 3 tampoco, le falta una.
        atrasado: s(pr, regs(pr, 3).filter(l => l.program_day_id !== 'w3d2').map(l => l.week_number === 3 ? { ...l, date: CB.addDays(l.date, 7) } : l)),
        atrasadoCompleto: s(pr, regs(pr, 3).map(l => l.week_number === 3 ? { ...l, date: CB.addDays(l.date, 7) } : l)),
        nada: s(pr, regs(pr, 3)), nueva: s(prog(1), [], '2026-12-29'), porEmpezar: s(prog(0), []), terminoHaceMucho: s(prog(9), regs(prog(9), 6)),
        sinFecha: s(prog(4, { sinFecha: 1 }), regs(prog(4), 3)), sinDias: s({ ...pr, weeks: pr.weeks.map(w => ({ ...w, days: w.days.map(d => ({ ...d, dayOfWeek: null })) })) }, sin(4, 2)),
      };`);
    igual(r, { completa: 4, jueves: 4, viernesSinIr: 3, viernesAbierta: 3, sabadoSinIr: 4, atrasado: 2, atrasadoCompleto: 3, nada: 4, nueva: null, porEmpezar: null, terminoHaceMucho: 6, sinFecha: 3, sinDias: 3 }, 'semana concluida');
  },

  async 'cada aviso sale con su caso y lo que va bien no avisa nada'(abrir) {
    const p = await abrir();
    const r = await calcula(p, `
      const sube = { series: w => w === 6 ? 2 : Math.min(6, 2 + w) }, o = {}; // suben en acumulación y bajan en descarga
      const caso = (k, va, hasta, a = {}, b = {}, d) => { const pr = prog(va, { ...sube, ...a }), logs = regs(pr, hasta, b); o[k] = rev(pr, logs, typeof d === 'function' ? d(pr, logs) : d); };
      caso('bien', 3, 3);
      caso('semana1', 1, 1, { series: w => w < 2 ? 3 : 4 });
      caso('semana1igual', 1, 1, { series: () => 3 });
      caso('pesado', 1, 1, { series: w => w < 2 ? 3 : 4 }, { reps: (w, e) => e === 'a' ? 5 : e === 'c' ? 15 : 10 });
      caso('cayo', 4, 4, { fases: ['introduccion', 'acumulacion', 'acumulacion', 'acumulacion', 'acumulacion', 'descarga'] }, { kg: w => w === 4 ? 36 : 40, reps: () => 10 });
      caso('cayoYaVieneDescarga', 5, 5, {}, { kg: w => w === 5 ? 36 : 40, reps: w => w === 5 ? 10 : 8 + w });
      caso('estancado', 3, 3, {}, { reps: () => 10 });
      caso('musculo', 3, 3, {}, { reps: (w, e) => e === 'c' ? 10 : 8 + w });
      caso('nada1', 3, 2); caso('nada2', 4, 2); caso('poco', 3, 3, {}, { falta: (w, d) => w === 3 && d > 0 }); caso('casi', 3, 3, {}, { falta: (w, d) => w === 3 && d > 1 });
      caso('fin', 6, 6); caso('finHaceDos', 8, 6); caso('finArmado', 6, 6, {}, {}, { borradores: [{ patient_id: 'z', name: 'Bloque 2', created_at: '2026-12-30' }] }); caso('vacia', 3, 3, { vacias: [4] }); caso('salioDeDescarga', 3, 3, { fases: ['acumulacion', 'mantenimiento', 'descarga', 'introduccion', 'acumulacion'], series: w => w === 3 ? 2 : 4 });
      caso('carga', 3, 3, {}, { min: w => w === 3 ? 150 : 60 }, pr => ({ previos: [1, 2, 3].flatMap(w => [0, 2, 4].map(d => ({ date: CB.addDays(pr.startDate, -w * 7 + d), session_rpe: 7, duration_min: 60, set_logs: [] }))) }));
      caso('cansado', 4, 4, { fases: ['introduccion', 'acumulacion', 'acumulacion', 'acumulacion', 'acumulacion', 'descarga'] }, { reps: (w, e) => w < 4 ? 8 + w : 'ab'.includes(e) ? 12 : 11 }, (pr, logs) => ({ readiness: prep(pr, logs, w => ({ total: w === 4 ? 14 : 19, soreness: 3 })) }));
      caso('cansadoPeroSube', 4, 4, {}, {}, (pr, logs) => ({ readiness: prep(pr, logs, w => ({ total: w === 4 ? 14 : 19, soreness: 3 })) }));
      caso('adolorido', 1, 1, { series: w => w < 2 ? 3 : 4 }, {}, (pr, logs) => ({ readiness: prep(pr, logs, () => ({ total: 17, soreness: 2 })) }));
      caso('listos', 3, 3, { reps: '8-10', rir: () => 2 }, { reps: (w, e) => e === 'd' ? 9 + w : 7 + w, rir: () => 2 });
      caso('molestia', 3, 3, {}, { notas: { w2d1: 'Me molestó el hombro al bajar', w3d1: 'Otra vez dolor de hombro en la banca' } });
      caso('mencion', 3, 3, {}, { notas: { w3d1: 'Sin dolor de rodilla, pero me molestó el hombro' } });
      caso('molestiaVieja', 3, 3, {}, { notas: { w1d1: 'Me molestó el hombro' } });
      caso('atleta', 3, 3, { goal: 'rendimiento' }, { reps: () => 10 });
      window.__o = o;
      return Object.fromEntries(Object.entries(o).map(([k, f]) => [k, dice(f)]));`);
    igual(r, {
      bien: [3], semana1: [1, 'primera 1'], semana1igual: [1, 'sin-subir 1'], pesado: [1, 'rango 1'], cayo: [4, 'cayo 2'], cayoYaVieneDescarga: [5], estancado: [3, 'estancado 1'], musculo: [3, 'musculo 1'],
      nada1: [3, 'sin-registro 1'], nada2: [4, 'sin-registro 2'], poco: [3, 'poco-registro 1'], casi: [3], fin: [6, 'fin 2'], finHaceDos: [6, 'fin 2'], finArmado: [6, 'fin 2'], vacia: [3, 'vacia 2'], salioDeDescarga: [3, 'descarga 1'], carga: [3, 'carga 2'],
      cansado: [4, 'cansancio 1'], cansadoPeroSube: [4], adolorido: [1, 'adolorido 1'], listos: [3, 'pesos 1'], molestia: [3, 'molestia 2'], mencion: [3, 'mencion 1'], molestiaVieja: [3], atleta: [3]
    }, 'avisos');
    const t = await p.evaluate(() => Object.fromEntries(Object.entries(__o).map(([k, f]) => [k, [f.que, f.por, f.preguntas.map(x => x[1]).join(' | ')]])));
    if (process.env.TEXTOS) Object.entries(t).forEach(([k, v]) => console.log(k + '\n   ' + v.join('\n   ')));
    igual(t.bien, ['Va bien', 'Subió en 6 de 6 ejercicios. Sigue la semana 4, con 6 series más.', '3 de 3 sesiones | Sí | Sin dato | Sin dato'], 'bien');
    igual(t.semana1, ['Terminó su primera semana: revisa cómo le fue', 'Registró 3 de 3 sesiones y sus pesos quedaron en el rango. Todavía no hay otra semana para comparar.', '3 de 3 sesiones | Aún no se sabe | Sin dato | Sin dato'], 'primera semana');
    igual(t.cayo, ['Bajó el rendimiento: revisa si toca descarga', 'Levantó 10% menos que en su mejor semana; bajó en 6 de 6 ejercicios.', '3 de 3 sesiones | Bajó | Sin dato | Sin dato'], 'cayó');
    igual(t.cayoYaVieneDescarga, ['Sin avisos', 'Bajó 14.3% contra su mejor semana, y ya sigue su descarga.', '3 de 3 sesiones | Bajó | Sin dato | Sin dato'], 'la descarga ya está puesta');
    igual(t.musculo.slice(0, 2), ['No subas series de pecho todavía', 'Lleva 2 semanas sin avanzar y la semana 4 le suma 1.'], 'un músculo quieto');
    igual(t.nada1.slice(0, 2), ['Pregúntale antes de ajustar', 'No registró ninguna sesión. No se sabe si no entrenó o no lo anotó.'], 'una semana sin registro');
    igual(t.nada2.slice(0, 2), ['Escríbele: lleva 2 semanas sin registrar', 'Su última sesión fue el 18 dic. No se sabe si no entrenó o no lo anotó.'], 'dos semanas sin registro');
    igual(t.poco[2], '1 de 3 sesiones | Aún no se sabe | Sin dato | Sin dato', 'con una sesión no dice si progresa');
    igual(t.cansado[1], 'Preparación 14 de 25; lo suyo es 19. Subió en 2 de 6 ejercicios.', 'cansancio contra lo suyo');
    igual(t.adolorido[2].split(' | ')[2], 'Sigue adolorido', 'no dice que se recupera');
    igual(t.molestia[1], 'La mencionó 2 días en 2 semanas. Esos días coincidió: Press de banca y Remo.', 'molestia');
    igual(t.finHaceDos[1], 'Lleva 2 semanas sin programa. En el bloque subió en 6 de 6 ejercicios.', 'sin programa');
    igual(t.finArmado.slice(0, 2), ['Terminó su programa: falta activar el siguiente bloque', '“Bloque 2” ya está en borrador. En el bloque subió en 6 de 6 ejercicios.'], 'el siguiente bloque ya está armado');
  },

  async 'el RIR que pide el programa no inventa una caída ni esconde un avance'(abrir) {
    const p = await abrir();
    const r = await calcula(p, `
      const fases = ['introduccion', 'acumulacion', 'acumulacion', 'mantenimiento', 'mantenimiento', 'descarga'], rir = w => [3, 2, 2, 1, 0, 3][w - 1], pr = prog(5, { fases, rir, series: () => 4 });
      const f = reps => { const x = leerFase(pr, regs(pr, 5, { reps, rir }), 5); return [x.caida == null ? null : Math.round(x.caida * 10) / 10, x.paso, x.quietos.length]; };
      const uno = regs(pr, 5, { reps: w => 8 + w, kg: (w, e) => e === 'a' && w === 5 ? 20 : 40 });
      const asistido = regs(pr, 5, { reps: () => 10, kg: (w, e) => e === 'a' ? 60 - w * 10 : 40 }); asistido.forEach(l => l.sets.forEach(x => { if (x.exercise_id === 'a') x.exercises = { name: 'Dominada asistida', muscle_group: 'Espalda' }; }));
      const t = leerFase(pr, uno, 5), e = leerFase(pr, asistido, 5);
      const sigue = n => fasesConPaso({ weeks: Array.from({ length: n }, (_, i) => ({ week: i + 1, phase: 'acumulacion' })) }, 5, 'descarga').slice(5);
      window.__sigue = [5, 6, 7, 8, 9].map(sigue);
      return { iguales: f(() => 8), suben: f(w => 7 + w), unoSolo: [t.caida, t.paso], asistido: e.ejercicios.some(x => /asistida/.test(x.name)) };`);
    igual(await p.evaluate(() => __sigue), [[], ['descarga'], ['descarga', 'introduccion'], ['descarga', 'introduccion', 'acumulacion'], ['descarga', 'introduccion', 'acumulacion', 'descarga']], 'qué sigue después de la descarga');
    igual(r, { iguales: [null, null, 6], suben: [null, null, 0], unoSolo: [null, null], asistido: false }, 'lectura de la fase'); // antes: con las mismas repeticiones decía que cayó y pedía descarga
  },

  async 'Inicio: un renglón por cliente, en orden, sin repetirlo abajo; marcar se deshace y no escribe en la base'(abrir) {
    const p = await abrir(), rev = p.locator('[data-revision-inicio]');
    await boton(rev, 'Revisar').first().waitFor();
    const filas = () => rev.locator('[data-revision]').evaluateAll(l => l.map(x => [x.dataset.revision, x.dataset.aviso]));
    igual(await filas(), [['p2', 'fin'], ['p6', 'carga'], ['p1', 'descarga']], 'renglones');
    await rev.getByText('Semana 8 de 8 concluida · Descarga').waitFor(); await rev.getByText('Semana concluida, sin avisos: Luis y Sofía').waitFor();
    const abajo = await p.locator('.cb-card').filter({ hasText: 'Por atender' }).innerText();
    igual([/La carga subió/.test(abajo), /última semana/.test(abajo), /primera semana/.test(abajo), /Check-in de la semana/.test(abajo.replace(/Ana Beltrán\nCheck-in de la semana 3/, ''))], [false, false, false, false], 'nada repetido en Por atender');
    const menu = () => p.locator('aside').getByText(/por revisar/).count(), num = async () => (await p.getByRole('button', { name: /^Inicio/ }).first().innerText()).replace(/\D/g, '');
    igual(await num(), '3', 'número del menú'); await boton(rev, 'Ya lo revisé').first().click(); await rev.getByText('Diego: semana 8 revisada.').waitFor();
    igual([await num(), (await filas()).length], ['2', 2], 'sale de la lista'); await p.getByText('“Hipertrofia 3” está en su última semana').waitFor(); // lo demás no se pierde
    await boton(rev, 'Deshacer').click(); igual((await filas()).length, 3, 'regresa');
    await boton(rev, 'Ya revisé a los 2').click(); await rev.getByText('Ya revisaste a Luis y Sofía').click(); await boton(rev, 'Volver a pendiente').first().click(); await rev.getByText('Semana concluida, sin avisos: Luis').waitFor();
    for (let i = 0; i < 3; i++) await boton(rev, 'Ya lo revisé').first().click();
    await rev.getByText('Ninguna semana concluida trae avisos.').waitFor(); igual(await num(), '', 'sin número');
    igual(await p.evaluate(() => __writes.length), 0, 'sin escribir en la base');
    await p.reload(); await rev.getByText('Ninguna semana concluida trae avisos.').waitFor(); // sigue marcado al volver a entrar
    await boton(rev, 'Ya lo revisé').click(); await rev.getByText(/^Vas al día\. La siguiente en terminar es la de /).waitFor();
  },

  async 'de Inicio a la revisión del cliente, y de ahí directo al siguiente'(abrir) {
    const p = await abrir(enBase(`const VA = 4; ${CAIDA}`)), rev = p.locator('[data-revision-semana]');
    await p.locator('[data-revision=p3]').getByRole('button').first().click(); await rev.getByText('Bajó el rendimiento: revisa si toca descarga').waitFor();
    igual([await rev.getAttribute('data-revision-semana'), await rev.getByText('Levantó 10% menos que en su mejor semana; bajó en 6 de 6 ejercicios.').count(), await rev.getByText(/^De 40 kg × 10 \(semana 1\) a 36 kg × 10\./).count()], ['cayo', 1, 6], 'dice qué pasó y en qué ejercicios');
    await rev.locator('[data-sigue="5"]').getByText('36 series, las mismas').waitFor();
    await boton(rev, 'Ya lo revisé').click(); await boton(p, 'Sigue Diego Ramírez').click(); await rev.getByText('Terminó su programa: toca el siguiente bloque').waitFor();
    igual(await p.getByRole('heading', { level: 1 }).innerText(), 'Diego Ramírez', 'pasó al siguiente');
    // Le falta responder un check-in: eso va antes de crear el bloque, que lo esconde
    igual(await rev.getByRole('button').evaluateAll(l => l.map(x => x.innerText)), ['Responder check-in', 'Ya lo revisé', 'Crear el siguiente bloque'], 'botones');
    await boton(rev, 'Responder check-in').click(); await p.getByText('Feedback general').first().waitFor();
    await p.getByRole('tab', { name: /^Entren/ }).click(); await boton(rev, 'Crear el siguiente bloque').click(); await p.getByText('Nuevo programa').first().waitFor();
    igual(await p.evaluate(() => __writes.filter(w => w[1] !== 'messages').length), 0, 'sin escribir en la base'); // abrir el chat marca sus mensajes como leídos, como siempre
  },

  async 'la descarga propuesta empieza en la semana que sigue, también si ya es lunes, y no se guarda sola'(abrir) {
    for (const [va, hoy] of [[4, '2027-01-02'], [5, '2026-12-28']]) {
      const p = await abrir(enBase(`const VA = ${va}; ${CAIDA}`) , async p => { await p.clock.setFixedTime(new Date(hoy + 'T10:00:00')); }), rev = p.locator('[data-revision-semana]');
      await p.evaluate(() => { location.hash = '#/clientes/p3/entreno'; location.reload(); }); await rev.getByText('Semana 4 de 8 concluida · Acumulación').waitFor();
      await boton(rev, 'Ver cómo quedaría con descarga').click(); await boton(p, 'Aplicar al plan').waitFor();
      igual(await p.evaluate(() => __writes.length), 0, 'abrirla no escribe');
      igual(await p.locator('[data-propuesta] tbody tr').allInnerTexts().then(l => l.slice(0, 2).map(x => x.replace(/\s*\t\s*/g, ' | '))), ['5 | Acumulación, 36 series | Descarga, 18 series', '6 | Mantenimiento, 36 series | Introducción, 18 series'], 'dice qué cambia, hoy ' + hoy);
      await boton(p, 'Aplicar al plan').click(); await boton(p, 'Solo prioridades').waitFor({ state: 'detached' });
      igual(await p.evaluate(() => __T.program_weeks.filter(w => w.program_id === 'zp3').map(w => w.phase)), ['introduccion', 'acumulacion', 'acumulacion', 'acumulacion', 'descarga', 'introduccion', 'acumulacion', 'descarga'], 'fases, hoy ' + hoy);
      const serie = w => p.evaluate(w => __T.day_plan.filter(x => x.program_id === 'zp3' && x.week_number === w).reduce((a, x) => a + x.sets, 0), w);
      igual([await serie(4), await serie(5)], [0, 18], 'la semana que ya hizo no se toca y la 5 baja a la mitad, hoy ' + hoy);
      await p.close();
    }
  },

  async 'los botones llevan a la semana que sigue y el mensaje queda listo para copiar'(abrir) {
    const p = await abrir(enBase(`{ const pr = prog(1, { series: () => 3 }); pon('p3', pr, regs(pr, 1)); } { const pr = prog(3, { series: w => 2 + w, vacias: [4] }); pon('p4', pr, regs(pr, 3)); } { const pr = prog(3, { series: w => 2 + w }); pon('p1', pr, regs(pr, 2)); }`)), rev = p.locator('[data-revision-semana]');
    const ir = async id => { await p.evaluate(id => { location.hash = '#/clientes/' + id + '/entreno'; location.reload(); }, id); await rev.waitFor(); };
    await ir('p3'); await boton(rev, 'Abrir la semana 2 en Dosificación').click(); await p.getByText('Grupo muscular').first().waitFor(); for (const t of ['Programa', 'Dosificación', 'Analítica', 'Dosificación']) await p.getByRole('tab', { name: t, exact: true }).click(); igual(await rev.count(), 1, 'una sola revisión al cambiar de pestaña'); await boton(rev, 'Abrir la semana 2 en Dosificación').click(); await p.getByText('Grupo muscular').first().waitFor(); igual(await boton(p, '2').first().evaluate(x => getComputedStyle(x).color), 'rgb(255, 255, 255)', 'Dosificación abre en la 2');
    await ir('p4'); await rev.getByText('La semana 4 no tiene ejercicios').waitFor(); await boton(rev, 'Abrir la semana 4 en Programa').click(); await p.waitForTimeout(300); igual(await boton(p, '4').first().evaluate(x => getComputedStyle(x).color), 'rgb(255, 255, 255)', 'Programa abre en la 4');
    await ir('p1'); await rev.getByText('Pregúntale antes de ajustar').waitFor(); await rev.getByText('Sin registro no hay con qué comparar.').waitFor(); await boton(rev, 'Escribirle').click();
    igual(await rev.getByLabel('Mensaje para Mariana López').inputValue(), 'Hola, Mariana. No veo sesiones registradas en la semana 3. ¿Pudiste entrenar? Si entrenaste, todavía las puedes anotar en Entreno. Si no, cuéntame qué pasó y lo acomodamos.', 'mensaje');
    await rev.getByLabel('Mensaje para Mariana López').fill('Hola'); await p.evaluate(() => { navigator.clipboard.writeText = async t => { window.__copiado = t; }; }); await boton(rev, 'Copiar mensaje').click(); await rev.getByText('Copiado. Pégalo en WhatsApp.').waitFor(); igual(await p.evaluate(() => [__copiado, __writes.length]), ['Hola', 0], 'copia lo que escribió y no lo manda');
  },

  async 'si algo no se pudo leer lo dice, y nunca lo cuenta como que no entrenó'(abrir) {
    const falla = t => p => p.addInitScript(t => { window.__sin = t; const v = setInterval(() => { if (!window.CB_SUPA || CB_SUPA.__x) return; CB_SUPA.__x = 1; clearInterval(v); const f = CB_SUPA.from; CB_SUPA.from = function (n) { const q = f.call(CB_SUPA, n), s = q.select; q.select = function (c, o) { if (window.__sin === n + (/set_logs/.test(c) ? '+' : '')) q.run = () => ({ data: null, error: { message: 'sin conexión' } }); return s.call(q, c, o); }; return q; }; }, 1); }, t);
    const p = await abrir('', falla('workout_logs+')), rev = p.locator('[data-revision-inicio]');
    await rev.getByText(/^No se pudieron leer las sesiones de /).waitFor(); igual(await rev.getByText(/sin registrar|No registró/).count(), 0, 'no dice que no registró');
    await p.evaluate(() => { window.__sin = ''; }); await boton(rev, 'Reintentar').click(); await rev.getByText('Diego Ramírez').waitFor(); igual(await rev.getByText(/No se pudieron leer/).count(), 0, 'ya se leyó');
    const q = await abrir('', falla('readiness_checks')), otra = q.locator('[data-revision-inicio]');
    await otra.getByText('No se pudo leer la semana de tus clientes. No significa que no hayan entrenado.').waitFor(); await q.evaluate(() => { window.__sin = ''; }); await boton(otra, 'Reintentar').click(); await otra.getByText('Diego Ramírez').waitFor();
  },

  async 'el siguiente bloque armado y sin activar se reconoce; uno viejo o ya usado no'(abrir) {
    const p = await abrir(`;(() => { const a = __T.programs.find(x => x.patient_id === 'p2' && x.status === 'active'), otro = (id, name, created_at) => __T.programs.push({ ...a, id, name, status: 'archived', created_at });
      otro('viejo', 'Bloque viejo', '2020-01-01T10:00:00+00:00'); otro('usado', 'Bloque usado', '2030-01-01T10:00:00+00:00'); otro('nuevo', 'Bloque nuevo', '2029-01-01T10:00:00+00:00'); __T.workout_logs.push({ ...__T.workout_logs[0], id: 'lu', patient_id: 'p2', program_id: 'usado', date: '2020-02-01' }); })();`);
    igual(await p.evaluate(async () => (await CBS.getCoachReview(['p1', 'p2'], '2026-11-01')).data.borradores.map(x => x.id)), ['nuevo'], 'borradores');
    await p.locator('[data-revision=p2]').getByText('Terminó su programa: falta activar el siguiente bloque').waitFor(); await p.locator('[data-revision=p2]').getByRole('button', { name: 'Revisar' }).click();
    const rev = p.locator('[data-revision-semana]'); await rev.getByText(/^“Bloque nuevo” ya está en borrador\./).waitFor();
    igual(await rev.getByRole('button').evaluateAll(l => l.map(x => x.innerText)), ['Ya lo revisé', 'Responder check-in'], 'no ofrece crear otro');
  },

  async 'al guardar un plan sus comidas cambian de id y lo que ya había registrado sigue contando'(abrir) {
    const p = await abrir();
    const r = await p.evaluate(() => {
      const d = { programs: [], workouts: [], plans: [{ id: 'n', patient_id: 'z' }], planMeals: [{ id: 'm1', nutrition_plan_id: 'n', name: 'Desayuno' }, { id: 'm2', nutrition_plan_id: 'n', name: 'Cena' }], weights: [], habits: [], habitLogs: [], readiness: [], checkins: [],
        meals: [-3, -2, -1].flatMap(i => [['viejo1', 'Desayuno'], [i === -1 ? 'm2' : 'viejo2', 'Cena']].map(([plan_meal_id, meal_name]) => ({ patient_id: 'z', date: CB.addDays(CB.TODAY, i), plan_meal_id, meal_name }))) };
      return [cbWeekOf({ id: 'z', services: 'nutricion', start_date: '2020-01-01' }, d, CB.TODAY).food.ok, cbUsoDe({ id: 'z', services: 'nutricion', start_date: '2020-01-01' }, d, null, CB.TODAY, 7).uso.comidas.ok];
    });
    igual(r, [6, 6], 'comidas registradas');
  },

  async 'cabe en el celular'(abrir) {
    const p = await abrir(enBase(`const VA = 4; ${CAIDA}`)); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200);
    const sobra = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    igual(await sobra(), 0, 'Inicio'); await p.locator('[data-revision=p3]').getByRole('button', { name: 'Revisar' }).click(); await p.locator('[data-revision-semana]').waitFor(); igual(await sobra(), 0, 'revisión');
  }
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    if (process.env.CHUNKS) u = u.replace('/bundle/dist/', '/bundle/chunks/');
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch();
  let mal = 0;
  for (const nombre of Object.keys(pruebas).filter(n => n.includes(process.argv[2] || ''))) {
    const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block' }), errores = [], t = Date.now();
    ctx.setDefaultTimeout(8000); await ctx.clock.install({ time: new Date('2027-01-02T10:00:00') });
    const abrir = async (sem = '', antes) => {
      const p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept());
      if (antes) await antes(p);
      await p.route('**/supabase.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, 'base-simulada.js'), 'utf8') + sem }));
      await p.goto('http://localhost:' + srv.address().port + '/'); await p.getByText('Por atender').waitFor(); return p;
    };
    try { await pruebas[nombre](abrir); if (errores.length) throw new Error('error en la página: ' + errores[0]); console.log('✓ ' + nombre + ' (' + (Date.now() - t) + ' ms)'); } catch (e) { mal++; console.log('✗ ' + nombre + '\n   ' + e.message.split('\n').slice(0, 5).join('\n   ')); if (process.env.FOTO) await ctx.pages().slice(-1)[0].screenshot({ path: process.env.FOTO }); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(mal ? mal + ' prueba(s) con falla' : 'Todo bien'); process.exit(mal ? 1 : 0);
})();
