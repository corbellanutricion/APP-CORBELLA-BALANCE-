/* ============================================================
   CORBELLA BALANCE — Datos semilla (demo)
   Derivados de los Excel reales: PLAN NUTRICIONAL, PROGRAMA
   DE ENTRENAMIENTO y MONITOREO DE HÁBITOS.
   ============================================================ */

(function () {
  const D = (s) => s; // marker

  // ── Catálogos COMPLETOS desde los Excel reales (webapp/catalog.js) ──
  //    66 alimentos · 61 menús · 296 ejercicios
  const CAT = window.CB_CATALOG;
  const FOODS = CAT.foods;
  const MENUS = CAT.menus;
  const EX = CAT.exercises;

  // Búsqueda tolerante (sin acentos, por coincidencia de palabras)
  const _norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  function _fuzzy(list, name) {
    const n = _norm(name);
    let exact = list.find(x => _norm(x.name) === n);
    if (exact) return exact;
    const toks = n.split(' ').filter(w => w.length > 2);
    let best = null, bs = 0;
    for (const x of list) {
      const xn = _norm(x.name); let s = 0;
      for (const t of toks) if (xn.includes(t)) s++;
      s -= Math.abs(xn.split(' ').length - toks.length) * 0.1;
      if (s > bs) { bs = s; best = x; }
    }
    return bs > 0 ? best : null;
  }
  const fid = (name) => { const f = _fuzzy(FOODS, name); return f ? f.id : null; };
  const mid = (name) => { const m = _fuzzy(MENUS, name); return m ? m.id : MENUS[0].id; };
  // Ejercicios del programa de Ana: IDs ya resueltos a nombres reales del catálogo
  const eid = (name) => CAT.sessResolved[name] || (_fuzzy(EX, name) || EX[0]).id;

  // ── Hábitos (MONITOREO HABITOS) — se mantienen abajo ──

  // ── Hábitos (MONITOREO HABITOS) ──
  const HABITS = [
    { id: 'h1', name: 'Pasos diarios', icon: '👟', type: 'numeric', target: 8000, unit: 'pasos' },
    { id: 'h2', name: 'Agua', icon: '💧', type: 'numeric', target: 2.5, unit: 'L' },
    { id: 'h3', name: 'Dormir 7-8 h', icon: '😴', type: 'boolean', target: 1, unit: '' },
    { id: 'h4', name: 'Cardio 20 min', icon: '🏃‍♀️', type: 'boolean', target: 1, unit: '' },
    { id: 'h5', name: 'Sin alcohol', icon: '🚫', type: 'boolean', target: 1, unit: '' },
    { id: 'h6', name: 'Comidas en plan', icon: '🍽️', type: 'boolean', target: 1, unit: '' },
  ];

  // ── Fechas ──
  const TODAY = '2026-06-12';
  function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function r2(x) { return Math.round(x * 100) / 100; }

  // ── Usuarios y clientes ──
  const USERS = [
    { id: 'u-coach', role: 'admin', name: 'Coach Corbella', email: 'coach@corbella.mx', pass: 'admin123', avatar: 'CC' },
    { id: 'u-ana', role: 'client', name: 'Ana Laura Murillo', email: 'ana@cliente.mx', pass: 'cliente123', avatar: 'AM' },
    { id: 'u-carlos', role: 'client', name: 'Carlos Mendoza', email: 'carlos@cliente.mx', pass: 'cliente123', avatar: 'CM' },
    { id: 'u-mafer', role: 'client', name: 'María Fernanda Ruiz', email: 'mafer@cliente.mx', pass: 'cliente123', avatar: 'MR' },
  ];

  const CLIENTS = [
    { id: 'c1', userId: 'u-ana', sex: 'Femenino', birthDate: '1985-03-15', age: 41, heightCm: 151, goal: 'Déficit moderado', activity: 'Moderado', startDate: '2026-01-05', status: 'active', notes: 'Molestia ocasional en rodilla derecha — evitar sentadilla profunda con carga alta. Prefiere entrenar por la mañana.' },
    { id: 'c2', userId: 'u-carlos', sex: 'Masculino', birthDate: '1997-08-22', age: 29, heightCm: 178, goal: 'Ganancia muscular', activity: 'Alto', startDate: '2026-03-02', status: 'active', notes: 'Atleta recreativo. Buena técnica en básicos.' },
    { id: 'c3', userId: 'u-mafer', sex: 'Femenino', birthDate: '1993-04-10', age: 33, heightCm: 164, goal: 'Recomposición', activity: 'Ligero', startDate: '2026-04-20', status: 'paused', notes: 'Pausa por viaje de trabajo hasta julio.' },
  ];

  // ── Plan nutricional de Ana (OBJETIVOS_NUTRIONALES + CONSTRUCTOR) ──
  const NUTRITION_PLANS = [
    {
      id: 'np1', clientId: 'c1', name: 'Déficit moderado — Fase 2', status: 'active',
      startDate: '2026-05-04', endDate: '2026-07-26',
      kcal: 1953, protein: 122, carbs: 235, fat: 58, waterMl: 2500, steps: 8000,
      notes: 'Tres opciones por tiempo de comida; respetar porciones. Bebidas sin calorías libres. Sal y especias al gusto.',
      meals: [
        { id: 'pm1', name: 'Desayuno', time: '7:00–8:30', options: [mid('Omelette de Champiñones'), mid('Avena Proteica con Plátano'), mid('Yogurt Griego con Fresa y Almendra')] },
        { id: 'pm2', name: 'Colación 1', time: '11:00', options: [mid('Cottage con Fruta'), mid('Proteína con Fruta')] },
        { id: 'pm3', name: 'Comida', time: '14:00–15:00', options: [mid('Bowl de Frijoles con Arroz y Verduras'), mid('Tilapia con Arroz y Calabacitas'), mid('Tacos de Bistec con Zanahoria')] },
        { id: 'pm4', name: 'Colación 2', time: '17:30', options: [mid('Fruta con Avena'), mid('Cottage con Fruta')] },
        { id: 'pm5', name: 'Cena', time: '20:00–21:00', options: [mid('Wrap Ligero de Pollo'), mid('Sándwich de Pavo y Queso Panela'), mid('Pollo con Verduras Salteadas')] },
      ],
    },
    {
      id: 'np2', clientId: 'c2', name: 'Superávit leve — Volumen', status: 'active',
      startDate: '2026-03-02', endDate: '2026-08-30',
      kcal: 3050, protein: 180, carbs: 380, fat: 85, waterMl: 3000, steps: 10000,
      notes: 'Priorizar carbohidrato alrededor del entrenamiento.',
      meals: [
        { id: 'pm6', name: 'Desayuno', time: '7:00', options: [mid('Huevos con Tortilla y Espinaca'), mid('Avena Proteica con Plátano')] },
        { id: 'pm7', name: 'Comida', time: '14:00', options: [mid('Pollo con Arroz y Brócoli'), mid('Salmón con Arroz y Ejotes')] },
        { id: 'pm8', name: 'Colación', time: '17:00', options: [mid('Fruta con Avena')] },
        { id: 'pm9', name: 'Cena', time: '20:30', options: [mid('Sándwich de Pavo y Queso Panela'), mid('Tilapia con Calabacita')] },
      ],
    },
  ];

  // ── Programa de entrenamiento de Ana (BLOQUE 1, 12 semanas, Upper/Lower) ──
  // Plantilla de sesiones; weightBase = kg de referencia en semana 1
  const SESS = [
    {
      name: 'Superior A', main: [
        ['Press de banca plano', 4, '8–10', 2, 90, 27.5],
        ['Jalón al pecho', 4, '10–12', 2, 90, 38],
        ['Press militar con mancuernas', 3, '10–12', 2, 75, 8],
        ['Remo en polea baja', 3, '10–12', 2, 90, 35],
        ['Elevaciones laterales', 3, '12–15', 1, 60, 6],
        ['Extensión de tríceps en polea', 3, '12–15', 1, 60, 15],
      ]
    },
    {
      name: 'Inferior A', main: [
        ['Sentadilla Smith', 4, '8–10', 2, 120, 40],
        ['Peso muerto rumano', 4, '8–10', 2, 120, 45],
        ['Prensa de piernas', 3, '10–12', 2, 90, 90],
        ['Hip thrust con barra', 3, '10–12', 2, 90, 60],
        ['Curl femoral acostado', 3, '12–15', 1, 60, 25],
      ]
    },
    {
      name: 'Superior B', main: [
        ['Press inclinado con mancuernas', 4, '8–10', 2, 90, 12],
        ['Remo con mancuerna', 4, '10–12', 2, 90, 14],
        ['Pull-over en polea', 3, '12–15', 2, 75, 20],
        ['Aperturas en máquina', 3, '12–15', 1, 60, 25],
        ['Curl con barra', 3, '10–12', 1, 60, 15],
        ['Posteriores en máquina', 3, '12–15', 1, 60, 20],
      ]
    },
    {
      name: 'Inferior B', main: [
        ['Sentadilla Hack', 4, '8–10', 2, 120, 35],
        ['Hip thrust con barra', 4, '8–10', 2, 120, 65],
        ['Extensión de pierna', 3, '12–15', 1, 75, 30],
        ['Curl femoral sentado', 3, '12–15', 1, 75, 27.5],
        ['Abducción en máquina', 3, '15–20', 1, 60, 35],
      ]
    },
  ];

  function buildProgram() {
    const weeks = [];
    for (let w = 1; w <= 12; w++) {
      const days = SESS.map((s, di) => ({
        id: `d-w${w}-${di + 1}`, name: s.name, dayNumber: di + 1,
        warmup: di % 2 === 0
          ? [{ name: 'Círculos con los brazos', sets: 2, reps: '15' }, { name: 'Movilidad escapular', sets: 2, reps: '15' }, { name: 'Plancha alta', sets: 2, reps: '30–60 s' }]
          : [{ name: 'Bisagra de cadera con bastón', sets: 2, reps: '12' }, { name: 'Sentadilla con peso corporal', sets: 2, reps: '12' }, { name: 'Insecto muerto', sets: 2, reps: '10–15' }],
        exercises: s.main.map((m, ei) => {
          // progresión: +1 serie en los 2 primeros ejercicios en sem 5 y 9; carga +2.5% por semana
          const extraSet = (ei < 2 && w >= 5 ? 1 : 0) + (ei < 2 && w >= 9 ? 1 : 0);
          return {
            id: `dx-w${w}-${di + 1}-${ei + 1}`, exerciseId: eid(m[0]),
            sets: m[1] + extraSet, reps: m[2], rir: m[3], restSec: m[4],
            notes: '', weightRef: r2(m[5] * (1 + 0.025 * (w - 1))),
          };
        }),
      }));
      weeks.push({ week: w, days });
    }
    return {
      id: 'tp1', clientId: 'c1', name: 'Bloque 1 · Hipertrofia + Déficit', status: 'active',
      startDate: '2026-05-04', weeksTotal: 12, daysPerWeek: 4, split: 'Superior / Inferior',
      notes: 'Semanas 4, 8 y 12: evaluación de progreso. Si RIR real < objetivo en 2 sesiones seguidas, mantener carga.',
      weeks,
    };
  }
  const PROGRAM = buildProgram();

  // ── Logs de entrenamiento (semanas 1–5 completadas, sem 6 parcial) ──
  function roundHalf(x) { return Math.round(x * 2) / 2; }
  function buildLogs() {
    const logs = []; const setLogs = [];
    let li = 0;
    const start = PROGRAM.startDate; // lunes
    for (let w = 1; w <= 6; w++) {
      const wk = PROGRAM.weeks[w - 1];
      const sessionsDone = w < 6 ? 4 : 2; // semana 6: lleva 2 de 4
      const skip = (w === 3) ? 3 : -1;    // semana 3: faltó a la sesión 4
      for (let di = 0; di < sessionsDone; di++) {
        if (di === skip) continue;
        const day = wk.days[di];
        const date = addDays(start, (w - 1) * 7 + [0, 1, 3, 4][di]);
        const logId = 'wl' + (++li);
        logs.push({ id: logId, clientId: 'c1', dayId: day.id, week: w, dayName: day.name, date, completed: true, durationMin: 58 + ((w * 7 + di * 3) % 14), sessionRpe: Math.min(9, 6 + Math.floor((w - 1) / 2) + (di % 2)), notes: w === 4 && di === 1 ? 'Rodilla molestó en prensa, bajé 10 kg la última serie.' : '' });
        day.exercises.forEach((dx, ei) => {
          for (let s = 1; s <= dx.sets; s++) {
            const fatigue = s === dx.sets ? -1 : 0;
            const reps = Math.max(6, 10 + fatigue - (ei % 2));
            const weight = roundHalf(dx.weightRef * (s === dx.sets ? 0.97 : 1));
            setLogs.push({ id: `sl-${logId}-${ei}-${s}`, workoutLogId: logId, dayExerciseId: dx.id, exerciseId: dx.exerciseId, week: w, date, setNumber: s, weightKg: weight, reps, rir: dx.rir });
          }
        });
      }
    }
    return { logs, setLogs };
  }
  const { logs: WORKOUT_LOGS, setLogs: SET_LOGS } = buildLogs();

  // ── Asignación de hábitos ──
  const HABIT_ASSIGN = [
    { id: 'ha1', clientId: 'c1', habitId: 'h1' }, { id: 'ha2', clientId: 'c1', habitId: 'h2' },
    { id: 'ha3', clientId: 'c1', habitId: 'h3' }, { id: 'ha4', clientId: 'c1', habitId: 'h6' },
    { id: 'ha5', clientId: 'c2', habitId: 'h1' }, { id: 'ha6', clientId: 'c2', habitId: 'h2' },
  ];

  // ── Logs de hábitos (últimos 42 días de Ana) ──
  function buildHabitLogs() {
    const out = [];
    for (let i = 42; i >= 0; i--) {
      const date = addDays(TODAY, -i);
      const dow = new Date(date + 'T12:00:00').getDay();
      const goodDay = !(dow === 6 && i % 2 === 0); // algunos sábados flojos
      out.push({ id: `hl1-${i}`, assignId: 'ha1', date, value: goodDay ? 7200 + ((i * 137) % 3400) : 4100 + ((i * 91) % 1500), done: null });
      out.push({ id: `hl2-${i}`, assignId: 'ha2', date, value: goodDay ? 2.5 : 1.8, done: null });
      if (i > 0) { // hoy aún no registra sueño/comidas
        out.push({ id: `hl3-${i}`, assignId: 'ha3', date, value: null, done: goodDay || i % 3 === 0 });
        out.push({ id: `hl4-${i}`, assignId: 'ha4', date, value: null, done: goodDay });
      }
    }
    return out;
  }
  const HABIT_LOGS = buildHabitLogs();

  // ── Peso y medidas (MONITOREO DIARIO + REVISIÓN SEMANAL) ──
  function buildMetrics() {
    const out = [];
    // peso diario desde inicio (94.0 kg → ~88.4 kg con mesetas)
    let weight = 94.0;
    const start = '2026-01-05';
    let i = 0;
    for (let d = start; d <= TODAY; d = addDays(d, 1), i++) {
      const week = Math.floor(i / 7);
      const trend = week < 8 ? -0.055 : week < 14 ? -0.03 : -0.045; // meseta a mitad
      weight = weight + trend + (((i * 31) % 7) - 3) * 0.045;
      if (i % 1 === 0) out.push({ id: 'bm' + i, clientId: 'c1', date: d, weightKg: r2(weight), type: 'weight' });
    }
    // medidas quincenales
    const tape = [
      ['2026-01-05', 104, 118, 36.5, 62, 33], ['2026-02-02', 101.5, 116, 36, 61, 32.5],
      ['2026-03-02', 99, 114, 35.5, 60, 32], ['2026-03-30', 97.5, 112.5, 35, 59.5, 31.5],
      ['2026-04-27', 96, 111, 34.5, 59, 31], ['2026-05-25', 94.5, 109.5, 34, 58.5, 30.5],
      ['2026-06-08', 93.5, 108.5, 34, 58, 30.5],
    ];
    tape.forEach((t, j) => out.push({ id: 'tm' + j, clientId: 'c1', date: t[0], type: 'tape', waist: t[1], hip: t[2], arm: t[3], thigh: t[4], neck: t[5] }));
    return out;
  }
  const BODY_METRICS = buildMetrics();
  // Peso para Carlos (c2) y María Fernanda (c3) para que el dietocálculo funcione
  BODY_METRICS.push({ id: 'bw-c2', clientId: 'c2', date: '2026-03-02', weightKg: 80.5, type: 'weight' });
  BODY_METRICS.push({ id: 'bw-c2b', clientId: 'c2', date: TODAY, weightKg: 83.2, type: 'weight' });
  BODY_METRICS.push({ id: 'bw-c3', clientId: 'c3', date: '2026-04-20', weightKg: 68.0, type: 'weight' });

  // ── Fotos de progreso (placeholders; el cliente puede subir reales) ──
  const PHOTOS = [
    { id: 'ph1', clientId: 'c1', date: '2026-01-05', angle: 'Frente', dataUrl: null },
    { id: 'ph2', clientId: 'c1', date: '2026-01-05', angle: 'Lado', dataUrl: null },
    { id: 'ph3', clientId: 'c1', date: '2026-03-02', angle: 'Frente', dataUrl: null },
    { id: 'ph4', clientId: 'c1', date: '2026-03-02', angle: 'Lado', dataUrl: null },
    { id: 'ph5', clientId: 'c1', date: '2026-05-25', angle: 'Frente', dataUrl: null },
    { id: 'ph6', clientId: 'c1', date: '2026-05-25', angle: 'Lado', dataUrl: null },
  ];

  // ── Check-ins semanales (REVISIÓN SEMANAL) ──
  const REVIEWS = [
    { id: 'rv1', clientId: 'c1', weekStart: '2026-05-18', weightAvg: 89.6, adherenceNutrition: 92, adherenceTraining: 100, adherenceHabits: 88, sleep: 4, stress: 1, hunger: 2, fatigue: 2, clientNotes: 'Buena semana, algo de hambre por las tardes.', coachFeedback: 'Excelente adherencia. Subimos colación 2 con más volumen (fruta + avena) para el hambre vespertina.' },
    { id: 'rv2', clientId: 'c1', weekStart: '2026-05-25', weightAvg: 89.1, adherenceNutrition: 95, adherenceTraining: 100, adherenceHabits: 90, sleep: 4, stress: 2, hunger: 2, fatigue: 2, clientNotes: 'Me sentí fuerte en piernas.', coachFeedback: 'Cargas subiendo bien en inferior. Mantenemos kcal 2 semanas más.' },
    { id: 'rv3', clientId: 'c1', weekStart: '2026-06-01', weightAvg: 88.7, adherenceNutrition: 90, adherenceTraining: 75, adherenceHabits: 85, sleep: 3, stress: 3, hunger: 3, fatigue: 3, clientNotes: 'Semana pesada de trabajo, dormí poco.', coachFeedback: 'Bajamos volumen 10% esta semana para gestionar fatiga. Prioriza sueño antes que cardio.' },
    { id: 'rv4', clientId: 'c1', weekStart: '2026-06-08', weightAvg: null, adherenceNutrition: null, adherenceTraining: null, adherenceHabits: null, sleep: null, stress: null, hunger: null, fatigue: null, clientNotes: '', coachFeedback: '', pending: true },
  ];

  // ── Mensajes ──
  const MESSAGES = [
    { id: 'ms1', clientId: 'c1', senderId: 'u-ana', body: 'Coach, ¿puedo cambiar la tilapia por atún en la comida de hoy?', at: '2026-06-10T09:14', read: true },
    { id: 'ms2', clientId: 'c1', senderId: 'u-coach', body: 'Sí, 150 g de atún en agua equivalen bien. Ajusta el aceite a 12 g para compensar grasa.', at: '2026-06-10T09:40', read: true },
    { id: 'ms3', clientId: 'c1', senderId: 'u-ana', body: 'Hoy en hip thrust llegué a 75 kg × 10 con RIR 2 💪', at: '2026-06-11T19:02', read: true },
    { id: 'ms4', clientId: 'c1', senderId: 'u-coach', body: '¡Tremendo! Eso es +15% vs. semana 1. La próxima sesión probamos 77.5 kg.', at: '2026-06-11T19:30', read: true },
    { id: 'ms5', clientId: 'c1', senderId: 'u-ana', body: '¿Subo las fotos del check-in hoy o el domingo?', at: '2026-06-12T08:05', read: false },
    { id: 'ms6', clientId: 'c2', senderId: 'u-carlos', body: 'Coach, el press de banca se sintió muy ligero esta semana.', at: '2026-06-11T21:10', read: false },
  ];

  // Programa simple para Carlos (sin logs detallados)
  const PROGRAM2 = {
    id: 'tp2', clientId: 'c2', name: 'Fuerza base — PPL', status: 'active',
    startDate: '2026-03-02', weeksTotal: 16, daysPerWeek: 5, split: 'Push / Pull / Legs',
    notes: '', weeks: [],
  };

  window.CB_SEED = {
    version: 11, today: TODAY,
    users: USERS, clients: CLIENTS,
    foods: FOODS, menus: MENUS, exercises: EX, habits: HABITS,
    nutritionPlans: NUTRITION_PLANS,
    programs: [PROGRAM, PROGRAM2],
    workoutLogs: WORKOUT_LOGS, setLogs: SET_LOGS,
    habitAssignments: HABIT_ASSIGN, habitLogs: HABIT_LOGS,
    bodyMetrics: BODY_METRICS, photos: PHOTOS,
    reviews: REVIEWS, messages: MESSAGES,
  };
})();
