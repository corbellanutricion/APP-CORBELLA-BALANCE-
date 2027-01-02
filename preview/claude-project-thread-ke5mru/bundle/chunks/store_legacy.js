/* ============================================================
   CORBELLA BALANCE — Store: "base de datos" simulada
   localStorage + helpers de cálculo (macros, tonelaje, adherencia)
   ============================================================ */

(function () {
  const KEY = 'cb_webapp_db_v9';
  const SESSION_KEY = 'cb_webapp_session_v9';

  let db = null;

  function load() {
    if (db) return db;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { db = JSON.parse(raw); if (db.version === window.CB_SEED.version) return db; }
    } catch (e) { /* corrupt -> reseed */ }
    // window.CB_SEED (datos_semilla.js) ya no se descarga al arrancar. Sin este respaldo,
    // JSON.stringify(undefined) devuelve undefined y JSON.parse(undefined) truena con
    // "\"undefined\" is not valid JSON" -- que es justo lo que le pasaba a quien abría
    // Nutrición con fecha de nacimiento guardada (CB.ageFrom -> load()).
    const seed = window.CB_SEED || { version: 0, today: new Date().toISOString().slice(0, 10), users: [], clients: [], workoutLogs: [] };
    db = JSON.parse(JSON.stringify(seed));
    save();
    return db;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('No se pudo guardar', e); } }
  function reset() { localStorage.removeItem(KEY); db = null; load(); }

  // ── Sesión ──
  function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }
  function login(email, pass) {
    const u = load().users.find(x => x.email.toLowerCase() === email.trim().toLowerCase() && x.pass === pass);
    if (!u) return { error: 'Correo o contraseña incorrectos' };
    const sess = { userId: u.id, role: u.role };
    localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    return { session: sess };
  }
  function logout() { localStorage.removeItem(SESSION_KEY); }

  // ── Utilidades genéricas ──
  const uid = () => 'id' + Math.random().toString(36).slice(2, 9);
  const byId = (arr, id) => arr.find(x => x.id === id);
  function upsert(table, row) {
    const arr = load()[table];
    const i = arr.findIndex(x => x.id === row.id);
    if (i >= 0) arr[i] = { ...arr[i], ...row }; else arr.push({ ...row, id: row.id || uid() });
    save(); return row;
  }
  function remove(table, id) { const arr = load()[table]; const i = arr.findIndex(x => x.id === id); if (i >= 0) arr.splice(i, 1); save(); }

  // ── Cálculos de nutrición ──
  function menuMacros(menu) {
    const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    (menu.items || []).forEach(it => {
      // Usa los macros reales embebidos del Excel si existen; si no, calcula por alimento
      if (it.kcal != null && (it.kcal || it.protein || it.carbs || it.fat)) {
        t.kcal += it.kcal; t.protein += it.protein; t.carbs += it.carbs; t.fat += it.fat;
      } else {
        const f = byId(load().foods, it.foodId); if (!f) return;
        const k = it.qty / 100;
        t.kcal += f.kcal * k; t.protein += f.protein * k; t.carbs += f.carbs * k; t.fat += f.fat * k;
      }
    });
    Object.keys(t).forEach(k => t[k] = Math.round(t[k]));
    return t;
  }
  function planDayMacros(plan, optionIndex = 0) {
    const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    (plan.meals || []).forEach(m => {
      const menu = byId(load().menus, m.options[Math.min(optionIndex, m.options.length - 1)]);
      if (!menu) return;
      const mm = menuMacros(menu);
      t.kcal += mm.kcal; t.protein += mm.protein; t.carbs += mm.carbs; t.fat += mm.fat;
    });
    return t;
  }

  // ── Cálculos de entrenamiento ──
  function tonnageByWeek(clientId) {
    const weeks = {};
    load().setLogs.forEach(sl => {
      const log = byId(load().workoutLogs, sl.workoutLogId);
      if (!log || log.clientId !== clientId) return;
      weeks[sl.week] = weeks[sl.week] || { week: sl.week, tonnage: 0, sets: 0, sessions: new Set() };
      weeks[sl.week].tonnage += sl.weightKg * sl.reps;
      weeks[sl.week].sets += 1;
      weeks[sl.week].sessions.add(sl.workoutLogId);
    });
    return Object.values(weeks).sort((a, b) => a.week - b.week)
      .map(w => ({ week: w.week, tonnage: Math.round(w.tonnage), sets: w.sets, sessions: w.sessions.size }));
  }
  function setsByGroupWeek(clientId) {
    const ex = load().exercises;
    const map = {}; // group -> {week: sets}
    load().setLogs.forEach(sl => {
      const log = byId(load().workoutLogs, sl.workoutLogId);
      if (!log || log.clientId !== clientId) return;
      const e = byId(ex, sl.exerciseId); if (!e || e.group === 'Core') return;
      map[e.group] = map[e.group] || {};
      map[e.group][sl.week] = (map[e.group][sl.week] || 0) + 1;
    });
    return map;
  }
  // series PROGRAMADAS por grupo y semana (del plan, no de logs)
  function plannedSetsByGroupWeek(program) {
    const ex = load().exercises;
    const map = {};
    (program.weeks || []).forEach(wk => {
      wk.days.forEach(d => d.exercises.forEach(dx => {
        const e = byId(ex, dx.exerciseId); if (!e || e.group === 'Core') return;
        map[e.group] = map[e.group] || {};
        map[e.group][wk.week] = (map[e.group][wk.week] || 0) + dx.sets;
      }));
    });
    return map;
  }
  function exerciseProgress(clientId, exerciseId) {
    // mejor serie (peso máx) y volumen por semana
    const weeks = {};
    load().setLogs.forEach(sl => {
      if (sl.exerciseId !== exerciseId) return;
      const log = byId(load().workoutLogs, sl.workoutLogId);
      if (!log || log.clientId !== clientId) return;
      const w = weeks[sl.week] = weeks[sl.week] || { week: sl.week, top: 0, topReps: 0, vol: 0 };
      w.vol += sl.weightKg * sl.reps;
      if (sl.weightKg > w.top || (sl.weightKg === w.top && sl.reps > w.topReps)) { w.top = sl.weightKg; w.topReps = sl.reps; }
    });
    return Object.values(weeks).sort((a, b) => a.week - b.week)
      .map(w => ({ ...w, e1rm: Math.round(w.top * (1 + w.topReps / 30) * 10) / 10, vol: Math.round(w.vol) }));
  }

  // ── Hábitos y adherencia ──
  function habitWeekAdherence(clientId, days = 7) {
    const d = load();
    const assigns = d.habitAssignments.filter(a => a.clientId === clientId);
    if (!assigns.length) return null;
    const cutoff = addDays(d.today, -days);
    let done = 0, total = 0;
    assigns.forEach(a => {
      const h = byId(d.habits, a.habitId);
      d.habitLogs.filter(l => l.assignId === a.id && l.date > cutoff).forEach(l => {
        total += 1;
        if (h.type === 'numeric' ? l.value >= h.target : l.done) done += 1;
      });
    });
    return total ? Math.round(done / total * 100) : null;
  }
  function addDays(iso, n) { const dt = new Date(iso + 'T12:00:00'); dt.setDate(dt.getDate() + n); return dt.toISOString().slice(0, 10); }

  function weightSeries(clientId, sinceDays) {
    const d = load();
    let rows = d.bodyMetrics.filter(m => m.clientId === clientId && m.type === 'weight');
    if (sinceDays) { const cutoff = addDays(d.today, -sinceDays); rows = rows.filter(m => m.date >= cutoff); }
    return rows.sort((a, b) => a.date < b.date ? -1 : 1);
  }
  function weeklyAvgWeight(clientId) {
    const rows = weightSeries(clientId);
    const weeks = {};
    rows.forEach(r => {
      const dt = new Date(r.date + 'T12:00:00');
      const monday = addDays(r.date, -((dt.getDay() + 6) % 7));
      (weeks[monday] = weeks[monday] || []).push(r.weightKg);
    });
    return Object.entries(weeks).map(([weekStart, arr]) => ({ weekStart, avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length * 100) / 100 }))
      .sort((a, b) => a.weekStart < b.weekStart ? -1 : 1);
  }

  // Carga de entrenamiento (sesión RPE × duración) y razón aguda:crónica (ACWR)
  function trainingLoads(clientId) {
    const out = {};
    load().workoutLogs.filter(l => l.clientId === clientId).forEach(l => {
      const ld = (l.sessionRpe || 0) * (l.durationMin || 0);
      if (ld) out[l.date] = (out[l.date] || 0) + ld;
    });
    return out;
  }
  function fatigueACWR(clientId, refDate) {
    const ref = refDate || load().today;
    const refT = new Date(ref + 'T12:00:00');
    const loads = trainingLoads(clientId);
    let acute = 0, c28 = 0;
    const weekLoads = [0, 0, 0, 0];
    Object.entries(loads).forEach(([date, ld]) => {
      const days = Math.round((refT - new Date(date + 'T12:00:00')) / 864e5);
      if (days < 0) return;
      if (days < 7) acute += ld;
      if (days < 28) { c28 += ld; weekLoads[Math.floor(days / 7)] += ld; }
    });
    const chronic = c28 / 4;
    const ratio = chronic > 0 ? Math.round(acute / chronic * 100) / 100 : null;
    return { acute: Math.round(acute), chronic: Math.round(chronic), ratio, weekLoads: weekLoads.reverse() };
  }

  function clientOf(userId) { return load().clients.find(c => c.userId === userId); }
  function userOf(client) { return (client && byId(load().users, client.userId)) || { name: '(usuario no encontrado)', avatar: '?' }; }

  function fmtDate(iso, opts) {
    if (!iso) return '—';
    const d = new Date(iso.slice(0, 10) + 'T12:00:00');
    return d.toLocaleDateString('es-MX', opts || { day: 'numeric', month: 'short' });
  }

  function ageFrom(dob) {
    if (!dob) return null;
    const b = new Date(dob.slice(0, 10) + 'T12:00:00');
    // Fecha REAL de hoy (antes salía de load().today: la fecha fija de los datos demo
    // y, sin esos datos cargados, truena). No se toca el resto de la función.
    const now = new Date();
    const t = new Date(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + 'T12:00:00');
    let a = t.getFullYear() - b.getFullYear();
    const m = t.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--;
    return a >= 0 && a < 120 ? a : null;
  }

  window.CB = {
    get db() { return load(); }, save, reset, uid, byId, upsert, remove,
    getSession, login, logout,
    menuMacros, planDayMacros,
    tonnageByWeek, setsByGroupWeek, plannedSetsByGroupWeek, exerciseProgress,
    habitWeekAdherence, weightSeries, weeklyAvgWeight, addDays,
    trainingLoads, fatigueACWR,
    clientOf, userOf, fmtDate, ageFrom,
    TODAY: (function(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(),
  };
})();
