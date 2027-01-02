// Ritmo de peso estimado: node pruebas/ritmo-peso.js — base INVENTADA, nunca toca Supabase.
// Junto a las calorías del plan el coach ve cuánto bajaría o subiría la persona. Solo informa: no guarda nada, no mueve ningún número
// y cuando no se sabe cuánto gasta no inventa.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const igual = (a, b, que) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${que}: esperaba ${JSON.stringify(b)} y salió ${JSON.stringify(a)}`); };
const cierto = (x, que) => { if (!x) throw new Error(que); };

// Ana Beltrán (p5): mujer, 1992, 163 cm, 68 kg, solo nutrición, sin plan. Sentada y sin entrenar gasta 1,984 kcal.
const hace = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), nacio = n => new Date().getFullYear() - n - 1 + '-06-15';
const ana = (ficha, { clinicos = {}, pesaje } = {}) => `Object.assign(__T.patients.find(x => x.id === 'p5'), ${JSON.stringify({ weight_kg: 68, birth_date: nacio(34), ...ficha })}); __T.nutrition_plans = __T.nutrition_plans.filter(x => x.patient_id !== 'p5');
  __T.body_metrics = __T.body_metrics.filter(x => x.patient_id !== 'p5'); ${pesaje ? `__T.body_metrics.push({ id: 'w1', patient_id: 'p5', type: 'weight', date: '${hace(3)}', value: ${pesaje} });` : ''} __T.clinical_records.push({ patient_id: 'p5', dieteticos: {}, clinicos: ${JSON.stringify(clinicos)} });`;
const toca = (p, n) => p.getByRole('button', { name: n, exact: true }).click();
const nuevo = async (abrir, ...datos) => { const p = await abrir('#/clientes/p5/nutricion', ana(...datos)); await toca(p, '+ Nuevo plan nutricional'); await p.getByText('Armar borrador', { exact: true }).first().waitFor(); return p; };
const ajuste = (p, n) => p.getByLabel('Ajuste déficit/superávit').fill(String(n));
const cuadro = p => p.locator('[data-ritmo]').innerText().then(t => t.replace(/\s+/g, ' '));
const avisos = p => p.locator('[data-ritmo] [role=status]').allInnerTexts();
const calculadora = p => p.locator('#cb-dietocalculo').innerText();
const gasto = p => p.getByText('GET (gasto total)').locator('..').innerText().then(t => Number(t.replace(/\D/g, '')));
const filas = p => p.locator('[data-ritmo] tbody tr').evaluateAll(l => l.map(f => [...f.cells].map(c => Number(c.innerText.replace(/[^\d.]/g, '')))));
const escrito = p => p.evaluate(() => __writes);

const pruebas = {
  async 'la cuenta da lo que publicaron sus autores, no la regla de 7,700'(abrir) {
    const p = await abrir('#/clientes'); await p.waitForFunction(() => typeof cbRitmo === 'function');
    const r = await p.evaluate(() => ({ refresco: cbCambioPeso(-140, 365 / 7), fuerte: cbCambioPeso(-1200, 180 / 7), sube: cbCambioPeso(1200, 180 / 7), largo: cbCambioPeso(-220, 5000), nulos: [cbRitmo({ get: null, kcal: 1500, kg: 68, edad: 34 }), cbRitmo({ get: 2000, kcal: 0, kg: 68, edad: 34 }), cbRitmo({ get: 2000, kcal: 1500, kg: null, edad: 34 }), cbRitmo({ get: 2000, kcal: 1500, kg: 68, edad: 17 })] }));
    cierto(Math.abs(r.refresco + 3.7) < 0.1, 'un refresco menos al día son 3.7 kg en un año (la regla dice 6.6): ' + r.refresco);
    cierto(Math.abs(r.fuerte + 20) < 1, '1,200 kcal menos son unos 20 kg en 180 días (la regla dice 28): ' + r.fuerte); igual(r.sube, -r.fuerte, 'de subida es igual');
    cierto(Math.abs(r.largo + 10) < 0.01, 'a la larga se detiene: 22 kcal por kilo: ' + r.largo); igual(r.nulos, [null, null, null, null], 'sin un dato, o menor de edad, no da nada');
  },

  async 'perder peso: sale junto a las calorías, dice lo mismo arriba y abajo, y se va frenando'(abrir) {
    const p = await nuevo(abrir), cuadros = () => p.locator('[data-ritmo]').count(); igual(await cuadros(), 0, 'al abrir trae 2,000 kcal que nadie eligió: todavía no dice nada');
    await toca(p, 'Perder peso'); await p.getByText('menos que su gasto').getByText('Baja unos 0.3 kg por semana').waitFor(); igual(await cuadros(), 0, 'antes de armar solo sale en el borrador');
    await toca(p, 'Armar borrador'); await p.getByText('Qué revisar').waitFor();
    const t = await cuadro(p), f = await filas(p), dif = 1590 - await gasto(p), va = s => 68 + dif / 22 * (1 - Math.exp(-22 * 7 * s / 9100));
    cierto(/^Ritmo estimado Baja unos 0\.3 kg por semana 0\.4% de su peso\. Si su gasto real varía 10%, sería de 0\.15 a 0\.45 kg\./.test(t), t); cierto(/báscula puede bajar más, por agua/.test(t), 'avisa del agua: ' + t);
    igual(f.map(x => x[0]), [4, 12, 24], 'semanas'); f.forEach(([s, kg, porSemana]) => { cierto(Math.abs(kg - va(s)) < 0.06, s + ' semanas, ' + kg); cierto(Math.abs(porSemana - (va(s - 4) - va(s)) / 4) < 0.006, s + ' semanas, baja ' + porSemana); });
    cierto(f[0][2] > f[1][2] && f[1][2] > f[2][2], 'se frena: ' + f); igual(await avisos(p), [], 'un plan normal no trae avisos');
    await p.locator('[data-ritmo] summary').click(); cierto(/9,100 kcal de recorte y no 7,700/.test(await cuadro(p)), 'explica la cuenta'); igual(await p.locator('[data-ritmo] a').getAttribute('href'), 'https://doi.org/10.3945/ajcn.111.014399', 'la fuente');
  },

  async 'solo informa: no guarda nada ni cambia los números del plan'(abrir) {
    const p = await nuevo(abrir); await ajuste(p, -394); await cuadro(p); igual(await escrito(p), [], 'al verlo');
    await toca(p, 'Guardar borrador'); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor();
    const [plan] = await p.evaluate(() => __T.nutrition_plans.filter(x => x.patient_id === 'p5')), todo = JSON.stringify(await escrito(p));
    igual([plan.status, plan.kcal, plan.calc.adjustKcal], ['draft', 1590, '-394'], 'lo guardado'); cierto(!/ritmo|semanas|66\.8/i.test(todo), 'el plan baja al celular de la persona y no lleva el ritmo');
  },

  async 'subir, mantener y las kcal que el coach escribe a mano'(abrir) {
    const p = await nuevo(abrir); await ajuste(p, 200); let t = await cuadro(p);
    cierto(/Sube unos 0\.15 kg por semana 0\.2% .* sería de casi nada a 0\.3 kg/.test(t) && /Al subir es menos exacto/.test(t) && !/agua\./.test(t), 'subir: ' + t); const f = await filas(p); cierto(68 < f[0][1] && f[0][1] < f[1][1] && f[1][1] < f[2][1], 'pesa más: ' + f);
    await ajuste(p, -90); t = await cuadro(p); cierto(/Su peso casi no cambia Si su gasto real varía 10%, puede subir o bajar hasta 0\.2 kg por semana\.$/.test(t), 'mantener: ' + t); igual(await filas(p), [], 'sin tabla');
    await p.getByLabel('Calorías (kcal)').fill('1500'); t = await cuadro(p); cierto(/^Ritmo estimado con 1,500 kcal Baja unos 0\.35 kg/.test(t), 'cuenta las del plan, no las de la calculadora: ' + t);
  },

  async 'avisa si va muy rápido, si quedaría con bajo peso, si su ficha trae otro peso y si no aplica'(abrir) {
    let p = await nuevo(abrir); await ajuste(p, -1100); igual(await avisos(p), ['Es más de 1% de su peso por semana: a ese ritmo cuesta más cuidar el músculo.'], 'baja rápido');
    await ajuste(p, 700); igual(await avisos(p), ['Es más de 0.5% de su peso por semana: buena parte sería grasa.'], 'sube rápido');
    p = await nuevo(abrir, { weight_kg: 51 }); await ajuste(p, -350); igual(await avisos(p), ['En la semana 12 quedaría con bajo peso (IMC 18.1).'], 'camino a bajo peso');
    p = await nuevo(abrir, { weight_kg: 47 }); await ajuste(p, -250); igual(await avisos(p), ['Ya tiene bajo peso (IMC 17.7).'], 'bajo peso'); await ajuste(p, 250); igual(await avisos(p), [], 'si va a subir, no lo regaña');
    p = await nuevo(abrir, {}, { clinicos: { antecedentes_patologicos: 'Lactancia, bebé de 5 meses' } }); await ajuste(p, -394); igual(await avisos(p), ['Su expediente habla de embarazo o lactancia. Si es su caso ahora, esta cuenta no aplica.'], 'lactancia');
    p = await nuevo(abrir, {}, { pesaje: 65.2 }); await ajuste(p, -394); cierto(/Parte de los 68 kg de su ficha, y su último peso es 65\.2 kg/.test(await cuadro(p)), 'otro peso'); await p.locator('[data-ritmo]').getByRole('button', { name: 'Abrir su ficha' }).click(); await p.getByText('Editar cliente').waitFor();
    p = await nuevo(abrir, {}, { pesaje: 67.5 }); await ajuste(p, -394); cierto(!/Parte de los/.test(await cuadro(p)), 'medio kilo de diferencia no se avisa');
  },

  async 'si no se sabe cuánto gasta, no inventa'(abrir) {
    const sin = async (p, que) => igual(await p.locator('[data-ritmo]').count(), 0, que);
    let p = await nuevo(abrir); await p.getByLabel('Fórmula (GEB · gasto basal)').selectOption('kcal/día (manual)'); await p.getByLabel('Calorías base (kcal/día)').fill('1500'); await sin(p, 'manual'); cierto(/Con kcal manuales no se sabe cuánto gasta/.test(await calculadora(p)), 'dice por qué');
    p = await nuevo(abrir, { birth_date: nacio(15) }); await ajuste(p, -300); await sin(p, 'menor'); cierto(/solo para adultos/.test(await calculadora(p)), 'dice que es para adultos');
    p = await nuevo(abrir, { weight_kg: null }); await sin(p, 'sin peso'); cierto(/Para calcular falta su peso/.test(await calculadora(p)), 'el aviso de siempre');
    // Un plan de antes, que no guardó su actividad: no se cuenta con la que abre la calculadora hasta que el coach la elige.
    p = await abrir('#/clientes/p1/nutricion', "__T.nutrition_plans.filter(x => x.patient_id === 'p1').forEach(x => { x.calc = null; });"); await p.getByRole('button', { name: '+ Nuevo plan nutricional' }).waitFor(); await p.getByRole('button', { name: 'Editar', exact: true }).nth(1).click(); await p.getByText('Dietocálculo · cálculo energético').waitFor();
    await sin(p, 'sin actividad'); cierto(/Este plan no guardó con qué actividad se calculó/.test(await calculadora(p)), 'dice qué falta'); await p.getByRole('button', { name: /^Ligera/ }).click(); await p.locator('[data-ritmo]').waitFor(); cierto(!/no guardó/.test(await calculadora(p)), 'ya con actividad');
  },

  async 'celular: cabe todo'(abrir) {
    const p = await nuevo(abrir); await ajuste(p, -1100); await p.locator('[data-ritmo] summary').click();
    igual(await p.evaluate(() => { const c = document.querySelector('[data-ritmo]'); return [document.documentElement.scrollWidth <= innerWidth, [...c.querySelectorAll('td, th, a, summary, [role=status]')].every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && x.scrollWidth <= x.clientWidth + 1 || x.tagName === 'A'; })]; }), [true, true], 'ancho');
  },
};

(async () => {
  const srv = http.createServer((q, res) => {
    let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; if (u === '/supabase.js') u = '/pruebas/base-simulada.js';
    fs.readFile(path.join(RAIZ, process.env.FUENTE ? u.replace('bundle/dist', 'bundle/chunks') : u), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': TIPOS[path.extname(u)] || 'application/octet-stream' }); res.end(e ? '' : u === '/pruebas/base-simulada.js' ? d + '\n;try { (0, eval)(sessionStorage.semilla || ""); } catch (e) { console.error(e); }' : d); });
  });
  await new Promise(r => srv.listen(0, r));
  const nav = await chromium.launch(); let malas = 0;
  await Promise.all(Object.entries(pruebas).filter(([n]) => !process.argv[2] || n.includes(process.argv[2])).map(async ([nombre, f]) => {
    const ctx = await nav.newContext({ viewport: /^celular/.test(nombre) ? { width: 390, height: 844 } : { width: 1366, height: 860 }, serviceWorkers: 'block' }), errores = [];
    ctx.setDefaultTimeout(8000); let p;
    try {
      await f(async (q, extra) => {
        if (p) await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errores.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));
        if (extra) await p.addInitScript(x => { sessionStorage.semilla = x; }, extra);
        await p.goto('http://localhost:' + srv.address().port + '/' + q); return p;
      });
      if (errores.length) throw new Error('error en la página: ' + errores[0]);
      console.log('BIEN  ' + nombre);
    } catch (e) { malas++; console.log('MAL   ' + nombre + '\n      ' + e.message.split('\n').slice(0, 5).join('\n      ')); if (p && process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-' + nombre.slice(0, 24).replace(/\W/g, '_') + '.png' }).catch(() => {}); }
    await ctx.close();
  }));
  await nav.close(); srv.closeAllConnections(); srv.close();
  console.log(malas ? `\n${malas} pruebas fallaron: NO publicar.` : '\nTodo bien.');
  process.exit(malas ? 1 : 0);
})();
