// Carga y preparación: node pruebas/monitoreo.js — base INVENTADA, nunca toca Supabase.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };

const pruebas = {
  async 'la regla de carga: huecos, semana a medias y programa anterior'(abrir) {
    const p = await abrir('?as=p6');
    const r = await p.evaluate(() => {
      const dia = n => CB.addDays(CB.TODAY, n);
      // Programa de 3 sesiones por semana que empezó hace `dias`; cada sesión 7 × 60 = 420.
      const prog = dias => ({ startDate: dia(-dias), daysPerWeek: 3 });
      const ses = (dias, w, d, x) => ({ week_number: w, program_day_id: 'w' + w + 'd' + d, date: dia(-dias + (w - 1) * 7 + d * 2), session_rpe: 7, duration_min: 60, sets: [{ weight_kg: 50, reps: 10 }], ...x });
      const semanas = (dias, n, x) => [].concat(...Array.from({ length: n }, (_, i) => [0, 1, 2].map(d => ses(dias, i + 1, d, x && x(i + 1, d)))));
      const res = (pr, logs, prev) => { const c = cbCargaSemanas(pr, logs, prev), f = a => a && [a.w, a.valor, a.motivo || (a.alMenos ? 'al menos' : '')]; return [f(c.srpeActual), f(c.tonelajeActual)]; };
      const igual4 = semanas(28, 4);
      const previas = [1, 2, 3, 4].flatMap(w => [0, 1, 2].map(d => ({ date: dia(-7 - 28 + (w - 1) * 7 + d * 2), session_rpe: 7, duration_min: 60, set_logs: [{ weight_kg: 50, reps: 10 }] })));
      return {
        constante: res(prog(28), igual4),
        olvido: res(prog(28), semanas(28, 4, w => w === 2 || w === 3 ? { session_rpe: null } : {})),
        aMedias: res(prog(29), igual4.concat(ses(29, 5, 0))),
        pico: res(prog(29), igual4.concat(ses(29, 5, 0, { session_rpe: 10, duration_min: 300 }))),
        abiertaHoy: res(prog(28), igual4.concat(ses(28, 5, 0, { session_rpe: null, date: CB.TODAY }))),
        nuevoSolo: res(prog(7), semanas(7, 1)),
        nuevoConAnterior: res(prog(7), semanas(7, 1), previas),
        atrasado: res(prog(35), semanas(28, 3).concat({ ...ses(28, 4, 0), date: dia(-1) })),
        pocas: res(prog(14), semanas(14, 2)),
      };
    });
    igual(r.constante, [[4, 1, ''], [4, 1, '']], 'entrenar igual');
    igual(r.olvido, [[4, null, 'faltan'], [4, 1, '']], 'dos semanas sin RPE (antes daba 2.00)');
    igual(r.aMedias, [[4, 1, ''], [4, 1, '']], 'semana a medias');
    igual(r.pico[0].slice(0, 1).concat(r.pico[0][2]), [5, 'al menos'], 'un pico se avisa aunque la semana no termine');
    igual(r.abiertaHoy, [[4, 1, ''], [4, 1, '']], 'sesión de hoy sin terminar');
    igual(r.nuevoSolo, [null, null], 'programa nuevo sin historial');
    igual(r.nuevoConAnterior, [[1, 1, ''], [1, 1, '']], 'programa nuevo con historial');
    igual(r.atrasado, [null, null], 'semana atrasada sin terminar');
    igual(r.pocas, [null, null], 'menos de 4 semanas');
  },

  async 'la preparación contestada sin señal no se pierde ni se duplica'(abrir, ctx) {
    const p = await abrir('?as=p6');
    await p.getByText('Hola, Jorge').waitFor();
    await p.evaluate(() => { __T.readiness_checks = (__T.readiness_checks || []).filter(r => r.date !== CB.TODAY); });
    await p.getByRole('button', { name: 'Entreno', exact: true }).click();
    await p.getByRole('button', { name: 'Registrar sesión' }).waitFor();
    await ctx.setOffline(true);
    await p.getByRole('button', { name: 'Registrar sesión' }).click();
    const tres = p.locator('button').filter({ hasText: /^3$/ });
    await tres.nth(4).waitFor();
    for (let i = 0; i < 5; i++) await tres.nth(i).click();
    await p.getByRole('button', { name: 'Continuar', exact: true }).click();
    await p.getByText('Tu cuestionario está guardado en tu teléfono').waitFor();
    igual(await p.evaluate(() => [CBS.pendingReadinessCount(), __T.readiness_checks.filter(r => r.date === CB.TODAY).length]), [1, 0], 'queda en el teléfono');
    igual(await p.evaluate(async () => (await CBS.getTodayReadiness('p6')).total), 15, 'no se vuelve a preguntar');
    // Lo contestado ayer se manda con la fecha de ayer.
    await p.evaluate(() => { const q = JSON.parse(localStorage.cb_pending_readiness); q.push({ ...q[0], id: 'ayer', date: '2020-01-02' }); localStorage.cb_pending_readiness = JSON.stringify(q); });
    await ctx.setOffline(false);
    await p.waitForFunction(() => CBS.pendingReadinessCount() === 0);
    const guardada = await p.evaluate(() => __T.readiness_checks.filter(r => r.date === CB.TODAY || r.date === '2020-01-02').map(r => [r.patient_id, r.date === CB.TODAY, r.total, r.level, r.sleep, r.mood]));
    igual(guardada, [['p6', true, 15, 'normal', 3, 3], ['p6', false, 15, 'normal', 3, 3]], 'llegó a la base');
    // Si ya estaba en la base, no se duplica ni se pisa.
    await p.evaluate(async () => { localStorage.cb_pending_readiness = JSON.stringify([{ id: 'x', patientId: 'p6', coachId: 'c', date: CB.TODAY, total: 5, level: 'muy_bajo', answers: { sleep: 1 } }]); await CBS.syncPendingReadiness(); });
    igual(await p.evaluate(() => [CBS.pendingReadinessCount(), __T.readiness_checks.filter(r => r.date === CB.TODAY).map(r => r.total)]), [0, [15]], 'sin duplicar');
  },

  async 'cronómetro: mide solo, aguanta cerrar la app y no guarda el estimado como real'(abrir, ctx) {
    await ctx.clock.install();
    let p = await abrir('?as=p6');
    const entrar = async () => {
      await p.getByText('Hola, Jorge').waitFor();
      await p.getByRole('button', { name: 'Entreno', exact: true }).click();
      await p.getByRole('button', { name: 'Registrar sesión' }).click();
      const cuatro = p.locator('button').filter({ hasText: /^4$/ });
      await cuatro.nth(4).waitFor();
      for (let i = 0; i < 5; i++) await cuatro.nth(i).click();
      await p.getByRole('button', { name: 'Continuar', exact: true }).click();
      await p.getByRole('timer').waitFor();
    };
    const reps = () => p.getByRole('group', { name: /^Repeticiones de la serie/ }).getByRole('button').nth(3).click(); // dice cuántas hizo
    const min = () => p.getByLabel('Duración en minutos').inputValue();
    await entrar();
    igual(await min(), '', 'el estimado del coach no se pone solo');
    await p.waitForTimeout(200);
    await ctx.clock.fastForward('05:00'); await reps();
    await ctx.clock.fastForward('20:00'); await reps();
    await ctx.clock.fastForward('02:00');
    const log = await p.evaluate(() => { const l = __T.workout_logs.at(-1); return [l.duration_min, l.session_rpe]; });
    igual(log, [null, null], 'el autoguardado no inventa minutos');
    igual(await min(), '27', 'desde el cuestionario');
    // Cierra la app 10 minutos y vuelve: sigue contando por hora de inicio.
    await p.close();
    await ctx.clock.fastForward('10:00');
    p = await abrir('?as=p6');
    await p.getByRole('button', { name: 'Continuar', exact: true }).click();
    await p.getByRole('timer').waitFor();
    igual(await min(), '37', 'sigue contando');
    await p.getByRole('radio', { name: /^RPE 8/ }).click();
    await p.getByRole('button', { name: 'y medio' }).click();
    if (process.env.FOTO) { await p.getByRole('button', { name: /^Terminar/ }).scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.FOTO + '-fin.png' }); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: process.env.FOTO + '-ini.png' }); }
    await p.getByRole('button', { name: 'Terminar y guardar sesión' }).click();
    await p.getByRole('button', { name: 'Terminar así' }).click();
    await p.getByText('¡Sesión completada!').waitFor();
    igual(await p.evaluate(() => { const l = __T.workout_logs.at(-1); return [Number(l.duration_min), l.session_rpe, __T.set_logs.filter(s => s.workout_log_id === l.id).length, Object.keys(localStorage).filter(k => k.startsWith('cb_reloj_')).length]; }), [37, 8.5, 2, 0], 'guardado');
    // Casos difíciles, directo a la regla
    const t = await p.evaluate(() => { const h = (x, y) => (x * 60 + (y || 0)) * 6e4, f = (q, a, b, fin, x) => medirSesion({ q: q && h(...q), a: h(...a), b: h(...b), ...x }, h(...fin)).m;
      return [f([18], [18, 8], [18, 58], [19, 2]), f([14], [18, 10], [19], [19, 5]), f([18], [18, 8], [18, 55], [21, 30]), f(null, [18, 5], [19], [19, 4]), f([18], [19, 1], [19, 3], [19, 4]), f([8], [8, 5], [18], [18, 5], { partido: true })]; });
    igual(t, [62, 55, 55, 59, null, null], 'normal, horas antes, olvidó terminar, sin cuestionario, todo al final, en dos partes');
  },

  async 'sesión sin RPE: se completa al día siguiente sin tocar lo demás'(abrir) {
    const p = await abrir('');
    await p.evaluate(() => {
      const l = __T.workout_logs.filter(x => x.patient_id === 'p6').sort((a, b) => a.date < b.date ? 1 : -1)[0];
      l.session_rpe = null; l.date = CB.addDays(CB.TODAY, -1); window.__l = l; sessionStorage.x = l.id;
    });
    const r = await p.evaluate(async () => {
      const antes = { ...__l }, series = JSON.stringify(__T.set_logs);
      await CBS.completarSesion(__l.id, 7, 50);
      const uno = Object.keys(antes).filter(k => antes[k] !== __l[k]).sort().join();
      await CBS.completarSesion(__l.id, 2, 10); // ya no está vacía: no se pisa
      return [uno.replace('duration_min,', ''), __l.session_rpe, __l.duration_min, series === JSON.stringify(__T.set_logs)];
    });
    igual(r, ['session_rpe', 7, 50, true], 'solo cambia RPE y minutos');
    // En Hoy se pregunta una vez; "No me acuerdo" lo deja como hueco.
    const q = await abrir('?as=p6');
    await q.getByText('Hola, Jorge').waitFor();
    await q.evaluate(() => { const l = __T.workout_logs.filter(x => x.patient_id === 'p6').at(-1); l.session_rpe = null; l.date = CB.addDays(CB.TODAY, -1); window.__l = l; });
    const ir = async n => q.getByRole('button', { name: n, exact: true }).click();
    await ir('Nutrición'); await ir('Hoy');
    await q.getByText('Te faltó cerrar tu sesión').waitFor();
    if (process.env.FOTO) await q.screenshot({ path: process.env.FOTO + '-olvido.png', fullPage: true });
    await q.getByRole('button', { name: 'No me acuerdo' }).click();
    await ir('Nutrición'); await ir('Hoy'); await q.getByText('Check-in semanal').waitFor(); await q.waitForTimeout(300);
    igual([await q.getByText('Te faltó cerrar tu sesión').count(), await q.evaluate(() => __l.session_rpe)], [0, null], 'no insiste ni inventa');
  },

  async 'check-in: sueño, energía y ánimo salen de los cuestionarios y se pueden cambiar'(abrir) {
    const p = await abrir('?as=p6');
    await p.getByText('Hola, Jorge').waitFor();
    await p.evaluate(() => { __T.readiness_checks = [1, 2, 3].map(n => ({ id: 'r' + n, patient_id: 'p6', date: CB.addDays(CB.TODAY, -n), sleep: 4, energy: 2, soreness: 3, nutrition: 3, mood: 5, total: 17, level: 'normal' })); });
    await p.getByText('Check-in semanal').click();
    await p.getByText('Ya lo sabemos por tus cuestionarios').waitFor();
    const enviar = p.getByRole('button', { name: /Enviar/ }).last();
    igual(await enviar.isDisabled(), true, 'no se envía sin contestar nada');
    const cincos = p.locator('.cb-card button').filter({ hasText: /^3$/ });
    igual(await cincos.count() >= 6, true, 'quedan 6 preguntas');
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-check.png' });
    const antes = await p.evaluate(() => __T.checkin_answers.length);
    for (let i = 0; i < 6; i++) await cincos.nth(i).click();
    await enviar.click();
    await p.waitForFunction(n => __T.checkin_answers.length > n, antes);
    const v = await p.evaluate(n => Object.fromEntries(__T.checkin_answers.slice(n).map(a => [a.question_key, a.value])), antes);
    igual([Object.keys(v).length, v.sueno, v.energia, v.animo, v.fatiga], [9, 4, 2, 5, 3], 'llegan las 9 respuestas');
  },

  async 'Analítica: cardio, huecos y sin hablar de lesiones; solo lee'(abrir) {
    const p = await abrir('');
    await p.getByText('Mariana López').first().waitFor();
    await p.evaluate(() => {
      const l = __T.workout_logs.filter(x => x.patient_id === 'p6');
      l.filter(x => x.week_number === 4).forEach(x => { x.session_rpe = null; });
      l.filter(x => x.week_number >= 3).forEach(x => { x.cardio_min = 20; x.cardio_rpe = 5; });
      window.__antes = JSON.stringify([__T.workout_logs, __T.set_logs, __T.readiness_checks, __T.programs]); __writes.length = 0;
    });
    await p.getByRole('button', { name: 'Clientes', exact: true }).first().click();
    await p.getByText('Jorge Medina').first().click();
    await p.getByRole('tab', { name: 'Entrenamiento' }).or(p.getByRole('tab', { name: 'Entreno' })).first().click();
    await p.getByText('Analítica', { exact: true }).first().click();
    await p.getByRole('button', { name: 'Ver todas las gráficas' }).click();
    await p.getByText('Cardio por semana').waitFor();
    const t = await p.locator('body').innerText();
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-an.png', fullPage: true });
    igual(/Faltan datos/.test(t) && /semana 4: \d/.test(t), true, 'avisa del hueco');
    igual(/menor riesgo de lesi|mayor riesgo de lesi|Riesgo alto|Zona óptima/i.test(t), false, 'textos de riesgo');
    igual(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no se desborda');
    igual(await p.evaluate(() => [JSON.stringify([__T.workout_logs, __T.set_logs, __T.readiness_checks, __T.programs]) === __antes, __writes.length]), [true, 0], 'ver Analítica no cambia nada guardado');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
    fs.readFile(u === '/supabase.js' ? path.join(__dirname, 'base-simulada.js') : path.join(RAIZ, u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  for (const [nombre, f] of Object.entries(pruebas)) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(10000);
    try {
      await f(async q => { const p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => { if (!/por marcar/.test(d.message())) errores.push('aviso: ' + d.message()); d.accept(); }); await p.goto('http://localhost:' + srv.address().port + '/' + q); await p.waitForFunction(() => window.CBS && window.CB && window.cbCargaSemanas); return p; }, ctx);
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); const p = ctx.pages()[0]; if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-mal.png' }).catch(() => {}); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
