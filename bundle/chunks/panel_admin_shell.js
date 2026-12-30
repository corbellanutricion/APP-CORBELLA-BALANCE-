/* CORBELLA BALANCE — Panel Admin: shell, dashboard, módulos globales */

function parseAdminHash() {
  const h = (window.location.hash || '').replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  const valid = ['dashboard', 'clientes', 'nutricion', 'entrenamiento', 'habitos', 'progreso', 'seguimiento', 'facturacion', 'configuracion'];
  if (parts[0] === 'clientes' && parts[1]) return {
    mod: 'clientes',
    clientId: parts[1],
    tab: parts[2] || null
  };
  if (valid.includes(parts[0])) return {
    mod: parts[0],
    clientId: null,
    tab: null
  };
  return {
    mod: 'dashboard',
    clientId: null,
    tab: null
  };
}
function AdminApp({
  user,
  onLogout
}) {
  const [, setTick] = React.useState(0);
  const refresh = () => setTick(t => t + 1);
  const [route, setRoute] = React.useState(parseAdminHash);
  const [narrow, setNarrow] = React.useState(window.innerWidth < 900);
  React.useEffect(() => {
    const fn = () => setNarrow(window.innerWidth < 900);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  const [theme, setTheme] = React.useState(() => {
    let t = 'light';
    try {
      t = localStorage.getItem('cb_theme_admin') || 'light';
    } catch (e) {}
    applyCbTheme(t);
    return t;
  });
  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      applyCbTheme(next);
      applyCbStyle(cbStyle, next);
      try {
        localStorage.setItem('cb_theme_admin', next);
      } catch (e) {}
      return next;
    });
  };
  // Mismas identidades opcionales que en la app del paciente (Pulso /
  // Constelación), con su propia preferencia guardada -- el coach puede
  // traer un estilo distinto al de sus pacientes.
  const [cbStyle, setCbStyle] = React.useState(() => {
    let s = '';
    try {
      s = localStorage.getItem('cb_style_admin') || '';
    } catch (e) {}
    applyCbStyle(s, theme);
    return s;
  });
  const cycleStyle = () => {
    setCbStyle(prev => {
      const order = ['', 'pulso', 'constelacion'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      // Igual que en la app del paciente: Pulso/Constelación no se ven en
      // modo claro, así que si el coach elige uno lo pasamos a oscuro de
      // una vez en vez de dejarlo eligiendo algo que no se nota.
      const nextTheme = next ? 'dark' : theme;
      if (nextTheme !== theme) {
        setTheme(nextTheme);
        try {
          localStorage.setItem('cb_theme_admin', nextTheme);
        } catch (e) {}
      }
      applyCbTheme(nextTheme);
      applyCbStyle(next, nextTheme);
      try {
        localStorage.setItem('cb_style_admin', next);
      } catch (e) {}
      return next;
    });
  };
  React.useEffect(() => {
    const h = route.mod === 'clientes' && route.clientId ? '#/clientes/' + route.clientId + (route.tab ? '/' + route.tab : '') : '#/' + route.mod;
    if (window.location.hash !== h) window.history.replaceState(null, '', h);
  }, [route.mod, route.clientId, route.tab]);
  const modIcon = (id, color) => {
    const p = { fill: "none", stroke: color, strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
    if (id === 'clientes') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("circle", { cx: 9, cy: 8, r: 3.2 }), /*#__PURE__*/React.createElement("path", { d: "M3.5 20c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6" }), /*#__PURE__*/React.createElement("path", { d: "M16 8.2a3 3 0 0 1 0 5.8M19 20c0-3-1.7-5.2-4-5.8" }));
    if (id === 'nutricion') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("path", { d: "M12 21c-4-3-7-6.5-7-10.5A5 5 0 0 1 12 6a5 5 0 0 1 7 4.5C19 14.5 16 18 12 21z" }), /*#__PURE__*/React.createElement("path", { d: "M12 6c0-2 1-3.5 2.5-4" }));
    if (id === 'entrenamiento') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("path", { d: "M6.5 6.5 4 4M17.5 6.5 20 4M6.5 17.5 4 20M17.5 17.5 20 20" }), /*#__PURE__*/React.createElement("rect", { x: 6, y: 6, width: 12, height: 12, rx: 3 }));
    if (id === 'habitos') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("path", { d: "m4 12 5 5 11-11" }));
    if (id === 'progreso') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("path", { d: "M4 19V10M11 19V4M18 19v-7" }));
    if (id === 'seguimiento') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("path", { d: "M21 11.5a8.4 8.4 0 0 1-8.9 8.4 8.6 8.6 0 0 1-3.3-.7L3 21l1.8-5.4a8.4 8.4 0 0 1-.8-3.6A8.4 8.4 0 0 1 12.5 3a8.5 8.5 0 0 1 8.5 8.5z" }));
    if (id === 'configuracion') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("circle", { cx: 12, cy: 12, r: 3 }), /*#__PURE__*/React.createElement("path", { d: "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9c.2.6.7 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" }));
    if (id === 'facturacion') return /*#__PURE__*/React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", ...p }, /*#__PURE__*/React.createElement("rect", { x: 2.5, y: 6, width: 19, height: 13, rx: 2.5 }), /*#__PURE__*/React.createElement("path", { d: "M2.5 10.5h19" }), /*#__PURE__*/React.createElement("path", { d: "M6 15h4" }));
    return null;
  };
  const MODS = [{
    id: 'clientes',
    label: 'Clientes',
    icon: '👥'
  }, {
    id: 'nutricion',
    label: 'Nutrición',
    icon: '🥗'
  }, {
    id: 'entrenamiento',
    label: 'Entrenamiento',
    icon: '🏋️'
  }, {
    id: 'habitos',
    label: 'Hábitos',
    icon: '✅'
  }, {
    id: 'progreso',
    label: 'Progreso',
    icon: '📈'
  }, {
    id: 'seguimiento',
    label: 'Seguimiento',
    icon: '💬'
  }, {
    id: 'facturacion',
    label: 'Facturación',
    icon: '💳'
  }, {
    id: 'configuracion',
    label: 'Configuración',
    icon: '⚙️'
  }];
  const go = (mod, clientId = null) => setRoute({
    mod,
    clientId,
    tab: null
  });
  const setClientTab = tab => setRoute(r => ({
    ...r,
    tab
  }));
  const [unread, setUnread] = React.useState(0);
  const [pendingCheckins, setPendingCheckins] = React.useState(0);
  React.useEffect(() => {
    const loadUnread = () => window.CBS.listMessageThreadsByCoach(user.id).then(threads => setUnread(threads.reduce((a, t) => a + (t.unread || 0), 0)));
    const loadCheckins = () => window.CB_SUPA.from('checkins').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', user.id).eq('status', 'submitted').then(({
      count
    }) => setPendingCheckins(count || 0));
    loadUnread();
    loadCheckins();
    const checkinsChannel = window.CB_SUPA.channel('sidebar-checkins-' + user.id).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'checkins',
      filter: 'coach_id=eq.' + user.id
    }, loadCheckins).subscribe();
    const messagesChannel = window.CB_SUPA.channel('sidebar-messages-' + user.id).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'messages',
      filter: 'coach_id=eq.' + user.id
    }, loadUnread).subscribe();
    const interval = setInterval(() => {
      loadUnread();
      loadCheckins();
    }, 30000);
    // En el celular, cuando la pantalla se apaga o cambias de app, el navegador
    // pausa el setInterval de arriba (y a veces también se cae el canal de
    // tiempo real) para ahorrar batería -- al volver, el numerito se queda
    // pegado con el valor de antes hasta que el temporizador retoma, lo cual
    // puede tardar. Por eso también refrescamos de inmediato apenas la app
    // vuelve a estar visible, en vez de esperar al siguiente tick.
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        loadUnread();
        loadCheckins();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.CB_SUPA.removeChannel(checkinsChannel);
      window.CB_SUPA.removeChannel(messagesChannel);
    };
  }, [user.id]);
  const sidebar = /*#__PURE__*/React.createElement("aside", {
    style: narrow ? {
      display: 'flex',
      gap: 4,
      overflowX: 'auto',
      padding: '8px 12px',
      background: cbColors.cardBg,
      borderBottom: '1px solid ' + cbColors.zinc200,
      position: 'sticky',
      top: 0,
      zIndex: 30
    } : {
      width: 224,
      flexShrink: 0,
      background: cbColors.cardBg,
      borderRight: '1px solid ' + cbColors.zinc200,
      padding: '20px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      position: 'sticky',
      top: 0,
      height: '100vh',
      boxSizing: 'border-box'
    }
  }, !narrow ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      padding: '0 10px 18px 10px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 34,
      height: 34,
      borderRadius: 11,
      background: cbColors.emerald500,
      color: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: 16
    }
  }, "C"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 14,
      letterSpacing: '-0.01em'
    }
  }, "Corbella Balance"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10.5,
      color: cbColors.zinc400
    }
  }, "Panel del coach"))) : null, MODS.map(m => {
    const active = route.mod === m.id;
    return /*#__PURE__*/React.createElement("button", {
      key: m.id,
      onClick: () => go(m.id),
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'inherit',
        padding: narrow ? '7px 13px' : '9px 12px',
        borderRadius: narrow ? 9999 : 12,
        fontSize: 13.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
        background: active ? cbColors.emerald50 : 'transparent',
        color: active ? cbColors.emerald700 : cbColors.zinc500
      }
    }, modIcon(m.id, active ? cbColors.emerald700 : cbColors.zinc500), m.label, m.id === 'seguimiento' && unread ? /*#__PURE__*/React.createElement("span", {
      style: {
        background: cbColors.red,
        color: '#fff',
        borderRadius: 9999,
        fontSize: 10,
        fontWeight: 700,
        padding: '1px 7px'
      }
    }, unread) : null, m.id === 'seguimiento' && pendingCheckins ? /*#__PURE__*/React.createElement("span", {
      style: {
        background: cbColors.amber,
        color: '#fff',
        borderRadius: 9999,
        fontSize: 10,
        fontWeight: 700,
        padding: '1px 7px'
      },
      title: "Check-ins pendientes de revisar"
    }, "\uD83D\uDCDD", pendingCheckins) : null);
  }), !narrow ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 'auto',
      padding: '12px 10px 0 10px',
      borderTop: '1px solid ' + cbColors.zinc100,
      display: 'flex',
      alignItems: 'center',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    text: user.avatar,
    size: 32
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      fontWeight: 700,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, user.name), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 8 }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      fontSize: 11.5,
      cursor: 'pointer',
      padding: 0,
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n"), /*#__PURE__*/React.createElement("button", {
    onClick: toggleTheme,
    title: theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: 'none',
      borderRadius: 9999,
      width: 24,
      height: 24,
      padding: 0,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, theme === 'dark' ? /*#__PURE__*/React.createElement("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: cbColors.zinc700, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, /*#__PURE__*/React.createElement("circle", { cx: 12, cy: 12, r: 4.5 }), /*#__PURE__*/React.createElement("path", { d: "M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" })) : /*#__PURE__*/React.createElement("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: cbColors.zinc700, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, /*#__PURE__*/React.createElement("path", { d: "M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" })))), /*#__PURE__*/React.createElement("button", {
    onClick: cycleStyle,
    title: cbStyle === 'pulso' ? 'Estilo: Pulso (toca para Constelaci\u00f3n)' : cbStyle === 'constelacion' ? 'Estilo: Constelaci\u00f3n (toca para cl\u00e1sico)' : 'Elegir estilo visual: Pulso o Constelaci\u00f3n',
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: 'none',
      borderRadius: 9999,
      width: 24,
      height: 24,
      padding: 0,
      cursor: 'pointer',
      fontSize: 11,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, cbStyle === 'pulso' ? '\u2728' : cbStyle === 'constelacion' ? '\ud83d\udef0\ufe0f' : '\ud83c\udfa8'), /*#__PURE__*/React.createElement(PushBell, {
    userId: user.id
  }))) : null);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: narrow ? 'column' : 'row',
      minHeight: '100vh',
      background: cbColors.zinc50,
      color: cbColors.zinc900
    }
  }, sidebar, /*#__PURE__*/React.createElement("main", {
    style: {
      flex: 1,
      padding: narrow ? 16 : '28px 32px',
      minWidth: 0,
      maxWidth: 1240,
      boxSizing: 'border-box'
    }
  }, route.mod === 'dashboard' ? /*#__PURE__*/React.createElement(AdmDashboard, {
    go: go,
    coachId: user.id
  }) : null, route.mod === 'clientes' && !route.clientId ? /*#__PURE__*/React.createElement(AdmClientes, {
    go: go,
    refresh: refresh,
    coachId: user.id
  }) : null, route.mod === 'clientes' && route.clientId ? /*#__PURE__*/React.createElement(ClientDetail, {
    clientId: route.clientId,
    coachId: user.id,
    onBack: () => go('clientes'),
    refresh: refresh,
    initialTab: route.tab,
    onTabChange: setClientTab
  }) : null, route.mod === 'nutricion' ? /*#__PURE__*/React.createElement(AdmCatalogNutricion, {
    refresh: refresh
  }) : null, route.mod === 'entrenamiento' ? /*#__PURE__*/React.createElement(AdmCatalogEjercicios, {
    refresh: refresh
  }) : null, route.mod === 'habitos' ? /*#__PURE__*/React.createElement(AdmCatalogHabitos, {
    refresh: refresh
  }) : null, route.mod === 'progreso' ? /*#__PURE__*/React.createElement(AdmProgresoGlobal, {
    go: go,
    coachId: user.id
  }) : null, route.mod === 'seguimiento' ? /*#__PURE__*/React.createElement(AdmSeguimiento, {
    go: go,
    coachId: user.id
  }) : null, route.mod === 'facturacion' ? /*#__PURE__*/React.createElement(AdmFacturacion, {
    coachId: user.id
  }) : null, route.mod === 'configuracion' ? /*#__PURE__*/React.createElement(AdmConfig, {
    user: user,
    coachId: user.id,
    refresh: refresh,
    onLogout: onLogout
  }) : null));
}
function PageHead({
  title,
  sub,
  right
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 20,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h1", {
    style: {
      margin: 0,
      fontSize: 23,
      fontWeight: 800,
      letterSpacing: '-0.02em'
    }
  }, title), sub ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.zinc500,
      fontSize: 13.5,
      marginTop: 3
    }
  }, sub) : null), right || null);
}

/* ── Dashboard ── */
function AdmDashboard({
  go,
  coachId
}) {
  const [patients, setPatients] = React.useState(null);
  const [weekSessions, setWeekSessions] = React.useState(0);
  const [unread, setUnread] = React.useState(0);
  const [expiredPlans, setExpiredPlans] = React.useState([]);
  const [weekSummary, setWeekSummary] = React.useState(null);
  const [firstWeekDone, setFirstWeekDone] = React.useState([]);
  const [endingPrograms, setEndingPrograms] = React.useState([]);
  React.useEffect(() => {
    const fromDate = CB.addDays(CB.TODAY, -6);
    window.CBS.listPatients(coachId).then(ps => {
      setPatients(ps);
      if (ps && ps.length) {
        Promise.all(ps.filter(p => p.status === 'active').map(p => window.CBS.listNutritionPlans(p.id).then(plans => {
          const active = plans.find(pl => pl.status === 'active');
          if (active && active.endDate && active.endDate < CB.TODAY) return {
            patient: p,
            plan: active
          };
          return null;
        }))).then(results => setExpiredPlans(results.filter(Boolean)));
        // Detectar pacientes que completaron su PRIMERA semana recientemente
        Promise.all([window.CB_SUPA.from('programs').select('id, patient_id, days_per_week, start_date, weeks_total, name').eq('coach_id', coachId).eq('status', 'active'), window.CB_SUPA.from('workout_logs').select('patient_id, program_day_id, date').eq('coach_id', coachId).eq('week_number', 1)]).then(([progs, logs]) => {
          const cutoff = CB.addDays(CB.TODAY, -7);
          const done = [];
          const ending = [];
          (progs.data || []).forEach(prog => {
            const pLogs = (logs.data || []).filter(l => l.patient_id === prog.patient_id);
            const uniqueDays = new Set(pLogs.map(l => l.program_day_id)).size;
            const lastDate = pLogs.map(l => l.date).sort().pop();
            const patient = ps.find(x => x.id === prog.patient_id);
            if (uniqueDays >= (prog.days_per_week || 99) && lastDate && lastDate >= cutoff) {
              if (patient) done.push({
                patient,
                lastDate,
                sessions: uniqueDays
              });
            }
            // Programa en su última semana o ya terminado
            if (patient && prog.start_date && prog.weeks_total) {
              const cw = Math.floor((new Date(CB.TODAY) - new Date(prog.start_date)) / 6048e5) + 1;
              const left = prog.weeks_total - cw;
              if (left <= 0) ending.push({
                patient,
                name: prog.name,
                weeksLeft: left
              });
            }
          });
          setFirstWeekDone(done);
          setEndingPrograms(ending);
        });
      }
    });
    window.CBS.countRecentSessions(coachId, fromDate).then(setWeekSessions);
    window.CBS.listMessageThreadsByCoach(coachId).then(msgs => setUnread(msgs.filter(m => m.sender_id !== coachId && !m.read).length));
    window.CBS.weeklyActivitySummary(coachId, fromDate).then(setWeekSummary);
  }, [coachId]);
  if (patients === null) return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Dashboard"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Dashboard"
  }), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026")));
  const active = patients.filter(p => p.status === 'active');
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Dashboard"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Dashboard",
    sub: active.length + ' cliente' + (active.length === 1 ? '' : 's') + ' activo' + (active.length === 1 ? '' : 's')
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
      gap: 12,
      marginBottom: 20
    }
  }, /*#__PURE__*/React.createElement(Stat, {
    icon: "\uD83D\uDC65",
    value: active.length,
    label: "Clientes activos"
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: "\uD83D\uDCC7",
    value: patients.length,
    label: "Clientes totales",
    tone: cbColors.zinc100
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: "\uD83C\uDFCB\uFE0F",
    value: weekSessions,
    label: "Sesiones esta semana",
    tone: cbColors.violet100
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: "\uD83D\uDCAC",
    value: unread,
    label: "Mensajes sin leer",
    tone: cbColors.blue100
  })), firstWeekDone.length > 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.emerald50,
      border: '1px solid #A7F3D0',
      borderRadius: 14,
      padding: '12px 16px',
      marginBottom: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 13.5,
      color: cbColors.emerald700
    }
  }, "\uD83C\uDF89 ", firstWeekDone.length, " paciente", firstWeekDone.length > 1 ? 's' : '', " complet\xF3 su primera semana"), firstWeekDone.map(({
    patient,
    lastDate,
    sessions
  }) => /*#__PURE__*/React.createElement("div", {
    key: patient.id,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: 13,
      color: cbColors.emerald700
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, patient.name), " \u2014 ", sessions, " sesiones \xB7 termin\xF3 el ", CB.fmtDate(lastDate), ". Buen momento para revisar cargas y dar feedback."), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => go('clientes', patient.id),
    style: {
      borderColor: cbColors.emerald300,
      color: cbColors.emerald700,
      background: cbColors.emerald50
    }
  }, "Ver")))) : null, endingPrograms.length > 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.blue100,
      border: '1px solid #BFDBFE',
      borderRadius: 14,
      padding: '12px 16px',
      marginBottom: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 13.5,
      color: cbColors.blue700
    }
  }, "\uD83D\uDCC5 ", endingPrograms.length, " programa", endingPrograms.length > 1 ? 's' : '', " de entrenamiento terminado", endingPrograms.length > 1 ? 's' : ''), endingPrograms.map(({
    patient,
    name
  }) => /*#__PURE__*/React.createElement("div", {
    key: patient.id,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: 13,
      color: cbColors.blue700
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, patient.name), " \u2014 \"", name, "\" ya cumpli\xF3 sus semanas. Toca programar el siguiente bloque."), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => go('clientes', patient.id),
    style: {
      borderColor: cbColors.blue300,
      color: cbColors.blue700,
      background: cbColors.blue100
    }
  }, "Ver")))) : null, expiredPlans.length > 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.amber100,
      border: '1px solid #FDE68A',
      borderRadius: 14,
      padding: '12px 16px',
      marginBottom: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 13.5,
      color: cbColors.amber700
    }
  }, "\u26A0\uFE0F ", expiredPlans.length, " plan", expiredPlans.length > 1 ? 'es' : '', " nutricional", expiredPlans.length > 1 ? 'es' : '', " vencido", expiredPlans.length > 1 ? 's' : ''), expiredPlans.map(({
    patient,
    plan
  }) => /*#__PURE__*/React.createElement("div", {
    key: patient.id,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      fontSize: 13,
      color: cbColors.amber700
    }
  }, /*#__PURE__*/React.createElement("span", null, patient.name, " \u2014 \"", plan.name, "\" venci\xF3 el ", CB.fmtDate(plan.endDate)), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => go('clientes', patient.id),
    style: {
      borderColor: cbColors.amber300,
      color: cbColors.amber700,
      background: cbColors.amber100
    }
  }, "Ver")))) : null, weekSummary && active.length > 0 ? /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "\uD83D\uDCCA Resumen de los \xFAltimos 7 d\xEDas"), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Cliente', '🏋️ Entrenó', '📝 Check-in', '🥗 Nutrición'].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '7px 12px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '2px solid ' + cbColors.zinc100
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, active.map(p => {
    const trained = weekSummary.trainedIds.has(p.id);
    const checkin = weekSummary.checkinIds.has(p.id);
    const nutrition = weekSummary.nutritionIds.has(p.id);
    const allGood = trained && checkin && nutrition;
    return /*#__PURE__*/React.createElement("tr", {
      key: p.id,
      onClick: () => go('clientes', p.id),
      style: {
        cursor: 'pointer',
        background: allGood ? cbColors.emerald50 : 'transparent'
      }
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '9px 12px',
        fontWeight: 600,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, p.name), [trained, checkin, nutrition].map((v, i) => /*#__PURE__*/React.createElement("td", {
      key: i,
      style: {
        padding: '9px 12px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 16
      }
    }, v ? '✅' : '⬜'))));
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 8
    }
  }, "Haz clic en cualquier cliente para ver su ficha completa.")) : null, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: '0 0 12px 2px'
    }
  }, "Tus clientes"), patients.length === 0 ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDC4B",
    title: "A\xFAn no tienes clientes vinculados",
    sub: "Agrega un cliente desde la secci\xF3n Clientes usando el correo con el que cre\xF3 su cuenta."
  })) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
      gap: 14
    }
  }, patients.map(p => /*#__PURE__*/React.createElement(Card, {
    key: p.id,
    onClick: () => go('clientes', p.id)
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    text: p.name ? p.name[0] : '?',
    size: 42,
    tone: p.sex === 'Masculino' ? 'violet' : 'emerald'
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 14.5
    }
  }, p.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, p.goal || p.email)), /*#__PURE__*/React.createElement(Badge, {
    tone: p.status === 'active' ? 'success' : p.status === 'paused' ? 'warning' : 'neutral',
    dot: true
  }, p.status === 'active' ? 'Activa' : p.status === 'paused' ? 'Pausa' : 'Archivo'))))));
}

/* ── Clientes (lista + CRUD) ── */
/* ── Clientes (vinculación + ficha, sobre Supabase) ── */
function ClientForm({
  initial,
  coachId,
  onClose,
  onSaved
}) {
  const isNew = !initial.id;
  const [step, setStep] = React.useState(isNew ? 'buscar' : 'ficha'); // 'buscar' | 'ficha' | 'invitado'
  const [email, setEmail] = React.useState('');
  const [profile, setProfile] = React.useState(isNew ? null : {
    id: initial.id,
    full_name: initial.name,
    email: initial.email
  });
  const [err, setErr] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [f, setF] = React.useState(isNew ? {
    name: '',
    sex: 'Femenino',
    birth_date: '',
    height_cm: '',
    weight_kg: '',
    goal: 'Déficit moderado',
    activity_level: 'Moderado',
    status: 'active',
    notes: '',
    start_date: CB.TODAY,
    services: 'ambos',
    modality: 'presencial',
    pedirExpediente: false,
    foodPhotoAiEnabled: false
  } : {
    name: initial.name || '',
    sex: initial.sex || 'Femenino',
    birth_date: initial.birth_date || '',
    height_cm: initial.height_cm || '',
    weight_kg: initial.weight_kg || '',
    goal: initial.goal || 'Déficit moderado',
    activity_level: initial.activity_level || 'Moderado',
    status: initial.status || 'active',
    notes: initial.notes || '',
    start_date: initial.start_date || CB.TODAY,
    services: initial.services || 'ambos',
    modality: initial.modality || 'presencial',
    pedirExpediente: !!initial.clinical_record_requested_at,
    foodPhotoAiEnabled: !!initial.food_photo_ai_enabled
  });
  const set = k => e => setF({
    ...f,
    [k]: e.target.value
  });
  const buscar = async () => {
    setErr('');
    setLoading(true);
    const res = await window.CBS.findPatientProfileByEmail(email);
    setLoading(false);
    if (res.error) {
      // No encontrado — ofrecer invitación
      if (res.error.includes('no encontrad') || res.error.includes('not found') || res.error.toLowerCase().includes('no existe')) {
        setStep('no_encontrado');
      } else {
        setErr(res.error);
      }
      return;
    }
    setProfile(res.profile);
    setStep('ficha');
  };
  const invitar = async () => {
    if (!email.trim()) return;
    setErr('');
    setLoading(true);
    const {
      error
    } = await window.CB_SUPA.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: window.location.href.split('#')[0]
      }
    });
    setLoading(false);
    if (error) {
      setErr('Error al enviar: ' + error.message);
      return;
    }
    setStep('invitado');
  };
  const invitarConExpediente = async () => {
    if (!email.trim()) return;
    setErr('');
    setLoading(true);
    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const {
      error
    } = await window.CB_SUPA.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: baseUrl + '?signup=coached'
      }
    });
    setLoading(false);
    if (error) {
      setErr('Error al enviar: ' + error.message);
      return;
    }
    setStep('invitado_expediente');
  };
  const save = async () => {
    setErr('');
    setLoading(true);
    const ficha = {
      sex: f.sex,
      birth_date: f.birth_date || null,
      height_cm: parseFloat(f.height_cm) || null,
      weight_kg: parseFloat(f.weight_kg) || null,
      goal: f.goal,
      activity_level: f.activity_level,
      status: f.status,
      start_date: f.start_date,
      notes: f.notes,
      services: f.services || 'ambos',
      modality: f.modality || 'presencial',
      clinical_record_requested_at: f.pedirExpediente ? (initial.clinical_record_requested_at || new Date().toISOString()) : null,
      food_photo_ai_enabled: !!f.foodPhotoAiEnabled
    };
    const res = isNew ? await window.CBS.createPatient(profile.id, coachId, ficha) : await window.CBS.updatePatient(initial.id, ficha);
    if (!res.error && f.name && f.name.trim()) await window.CBS.setPatientName(isNew ? profile.id : initial.id, f.name.trim());
    setLoading(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    onSaved();
    onClose();
  };
  if (step === 'invitado') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Invitaci\xF3n enviada \u2705",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(Btn, {
        onClick: onClose
      }, "Cerrar")
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '20px 0'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 12
      }
    }, "\uD83D\uDCE7"), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 16,
        marginBottom: 8
      }
    }, "Correo enviado a ", email), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc500,
        lineHeight: 1.6
      }
    }, "Tu paciente recibir\xE1 un enlace para acceder a la app. En cuanto haga clic y entre, regresa aqu\xED y b\xFAscalo por correo para completar su ficha.")));
  }
  if (step === 'invitado_expediente') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Invitaci\xF3n enviada ✅",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(Btn, {
        onClick: onClose
      }, "Cerrar")
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '20px 0'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 40,
        marginBottom: 12
      }
    }, "📝"), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 16,
        marginBottom: 8
      }
    }, "Correo enviado a ", email), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc500,
        lineHeight: 1.6
      }
    }, "Tu paciente va a llenar su propia ficha y expediente inicial desde su celular. En cuanto termine, lo ver\xE1s en “Cuentas nuevas por aprobar” en tu panel para que lo revises y apruebes.")));
  }
  if (step === 'no_encontrado') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Paciente no encontrado",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: () => setStep('buscar')
      }, "\u2190 Volver"), /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: invitar,
        disabled: loading
      }, loading ? 'Enviando…' : '📧 Yo le lleno los datos'), /*#__PURE__*/React.createElement(Btn, {
        onClick: invitarConExpediente,
        disabled: loading
      }, loading ? 'Enviando…' : '📝 Que llene su expediente'))
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13.5,
        color: cbColors.zinc600,
        lineHeight: 1.6,
        marginBottom: 16
      }
    }, "No encontramos una cuenta con el correo ", /*#__PURE__*/React.createElement("b", null, email), "."), /*#__PURE__*/React.createElement("div", {
      style: {
        background: cbColors.emerald50,
        border: '1px solid ' + cbColors.emerald100,
        borderRadius: 12,
        padding: '14px 16px',
        fontSize: 13.5,
        color: cbColors.emerald900
      }
    }, /*#__PURE__*/React.createElement("b", null, "\xBFQuieres invitar a este paciente?"), /*#__PURE__*/React.createElement("br", null), "Le mandaremos un correo con un enlace para que acceda a la app. Una vez que entre, podr\xE1s buscarla aqu\xED y llenar su ficha."), err ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        background: cbColors.red100,
        color: cbColors.red700,
        fontSize: 13,
        padding: '9px 13px',
        borderRadius: 12
      }
    }, err) : null);
  }
  if (step === 'buscar') {
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Vincular paciente",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: onClose
      }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
        onClick: buscar,
        disabled: loading
      }, loading ? 'Buscando…' : 'Buscar'))
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.zinc500,
        marginBottom: 14
      }
    }, "Escribe el correo del paciente. Si ya tiene cuenta la vinculamos al instante \u2014 si no, podemos enviarle una invitaci\xF3n por correo."), /*#__PURE__*/React.createElement(Field, {
      label: "Correo del paciente"
    }, /*#__PURE__*/React.createElement(TextInput, {
      value: email,
      onChange: e => setEmail(e.target.value),
      placeholder: "paciente@correo.com",
      onKeyDown: e => e.key === 'Enter' && buscar()
    })), err ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        background: cbColors.red100,
        color: cbColors.red700,
        fontSize: 13,
        padding: '9px 13px',
        borderRadius: 12
      }
    }, err) : null);
  }
  return /*#__PURE__*/React.createElement(Modal, {
    title: isNew ? 'Ficha de ' + (profile.full_name || profile.email) : 'Editar cliente',
    onClose: onClose,
    width: 620,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: loading
    }, loading ? 'Guardando…' : isNew ? 'Crear ficha' : 'Guardar cambios'))
  }, isNew ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14,
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, "Cuenta encontrada: ", /*#__PURE__*/React.createElement("b", null, profile.full_name || profile.email), " (", profile.email, ")") : null, /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre completo"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: f.name,
    onChange: set('name'),
    placeholder: "Como quieres que aparezca en su app"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de inicio"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.start_date,
    onChange: set('start_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Sexo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Femenino', 'Masculino'],
    value: f.sex,
    onChange: set('sex')
  })), /*#__PURE__*/React.createElement(Field, {
    label: 'Fecha de nacimiento' + (CB.ageFrom(f.birth_date) != null ? ' · ' + CB.ageFrom(f.birth_date) + ' años' : '')
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.birth_date || '',
    onChange: set('birth_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatura (cm)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: f.height_cm,
    onChange: set('height_cm')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Peso actual (kg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.1",
    value: f.weight_kg,
    onChange: set('weight_kg')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nivel de actividad"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Sedentario', 'Ligero', 'Moderado', 'Alto', 'Muy activo'],
    value: f.activity_level,
    onChange: set('activity_level')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Objetivo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Déficit leve', 'Déficit moderado', 'Déficit agresivo', 'Mantenimiento', 'Recomposición', 'Ganancia muscular'],
    value: f.goal,
    onChange: set('goal')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Servicio contratado"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['ambos', '💪 Nutrición + Entrenamiento'], ['nutricion', '🥗 Solo nutrición'], ['entreno', '🏋️ Solo entrenamiento']],
    value: f.services || 'ambos',
    onChange: set('services')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatus"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['active', 'Activa'], ['paused', 'En pausa'], ['archived', 'Archivada']],
    value: f.status,
    onChange: set('status')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Notas (lesiones, contexto, preferencias)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: f.notes,
    onChange: set('notes')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Modalidad",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10
    }
  }, [['presencial', '🏠 Presencial'], ['online', '💻 Online']].map(([m, lbl]) => /*#__PURE__*/React.createElement("button", {
    key: m,
    type: "button",
    onClick: () => setF({
      ...f,
      modality: m,
      pedirExpediente: m === 'online' ? f.pedirExpediente : false
    }),
    style: {
      flex: 1,
      cursor: 'pointer',
      fontFamily: 'inherit',
      border: '2px solid ' + (f.modality === m ? cbColors.emerald500 : cbColors.zinc200),
      background: f.modality === m ? cbColors.emerald50 : cbColors.cardBg,
      borderRadius: 12,
      padding: '9px 10px',
      fontWeight: 700,
      fontSize: 13,
      color: f.modality === m ? cbColors.emerald700 : cbColors.zinc700
    }
  }, lbl)))), f.modality === 'online' ? /*#__PURE__*/React.createElement(Field, {
    label: "",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      cursor: 'pointer',
      fontSize: 13,
      color: cbColors.zinc700
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: !!f.pedirExpediente,
    onChange: e => setF({
      ...f,
      pedirExpediente: e.target.checked
    })
  }), "📝 Pedir que llene su expediente la próxima vez que abra la app"), initial.clinical_record_submitted_at ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.emerald700,
      marginTop: 6
    }
  }, "✅ Ya lo llenó el ", CB.fmtDate(initial.clinical_record_submitted_at.slice(0, 10))) : f.pedirExpediente ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "Aún no lo ha llenado -- le va a salir la próxima vez que abra la app.") : null) : null), /*#__PURE__*/React.createElement(Field, {
    label: "",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      cursor: 'pointer',
      fontSize: 13,
      color: cbColors.zinc700
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: !!f.foodPhotoAiEnabled,
    onChange: e => setF({
      ...f,
      foodPhotoAiEnabled: e.target.checked
    })
  }), "\uD83D\uDCF7 Puede registrar comida con foto usando IA"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "Apagado por default -- cada foto que analiza cuesta dinero real. Act\xEDvalo solo para pacientes con quien ya validaste que lo van a usar.")), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null);
}
function AdmClientes({
  go,
  refresh,
  coachId
}) {
  const [rows, setRows] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [confirm, setConfirm] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const load = async () => {
    const r = await window.CBS.listPatients(coachId);
    setRows(r);
  };
  React.useEffect(() => {
    load();
  }, [coachId]);
  const saved = () => {
    load();
    refresh();
  };
  const del = async c => {
    setBusy(true);
    await window.CBS.deletePatient(c.id);
    setBusy(false);
    setConfirm(null);
    load();
    refresh();
  };
  const rowsFiltered = (rows || []).filter(c => !search || (c.name || '').toLowerCase().includes(search.toLowerCase()) || (c.email || '').toLowerCase().includes(search.toLowerCase()));
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Clientes"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Clientes",
    sub: "Vincula y administra los expedientes de tus pacientes",
    right: /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setForm({})
    }, "+ Nuevo paciente")
  }), /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, rows === null ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : rows.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "A\xFAn no tienes pacientes vinculados. Usa ", /*#__PURE__*/React.createElement("b", null, "+ Nuevo paciente"), " para empezar.") : /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '10px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: search,
    onChange: e => setSearch(e.target.value),
    placeholder: "\uD83D\uDD0D Buscar paciente por nombre o correo\u2026",
    style: {
      maxWidth: 360
    }
  })), /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Cliente', 'Objetivo', 'Inicio', 'Plan', 'Programa', 'Estatus', ''].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '13px 16px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      borderBottom: '1px solid ' + cbColors.zinc200
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, rowsFiltered.map(c => /*#__PURE__*/React.createElement("tr", {
    key: c.id,
    style: {
      cursor: 'pointer'
    },
    onClick: () => go('clientes', c.id),
    onMouseEnter: e => e.currentTarget.style.background = cbColors.zinc50,
    onMouseLeave: e => e.currentTarget.style.background = 'transparent'
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    text: (c.name || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase(),
    size: 34,
    tone: c.sex === 'Masculino' ? 'violet' : 'emerald'
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700
    }
  }, c.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400
    }
  }, c.email)))), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, c.goal), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: cbColors.zinc500
    }
  }, CB.fmtDate(c.start_date)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, "Pr\xF3ximamente")), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, "Pr\xF3ximamente")), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: c.status === 'active' ? 'success' : c.status === 'paused' ? 'warning' : 'neutral',
    dot: true
  }, c.status === 'active' ? 'Activa' : c.status === 'paused' ? 'Pausa' : 'Archivada')), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: e => {
      e.stopPropagation();
      setForm(c);
    }
  }, "Editar"), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "ghost",
    title: "Eliminar",
    onClick: e => {
      e.stopPropagation();
      setConfirm(c);
    }
  }, "\uD83D\uDDD1"))))))))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10,
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, "Las columnas de Plan y Programa se conectan en los pr\xF3ximos m\xF3dulos."), form ? /*#__PURE__*/React.createElement(ClientForm, {
    initial: form,
    coachId: coachId,
    onClose: () => setForm(null),
    onSaved: saved
  }) : null, confirm ? /*#__PURE__*/React.createElement(Modal, {
    title: "Eliminar cliente",
    onClose: () => setConfirm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setConfirm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      variant: "danger",
      onClick: () => del(confirm),
      disabled: busy
    }, busy ? 'Eliminando…' : 'Eliminar definitivamente'))
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 14,
      color: cbColors.zinc600
    }
  }, "\xBFEliminar a ", /*#__PURE__*/React.createElement("b", null, confirm.name), " y su ficha? Esta acci\xF3n no se puede deshacer. Si solo quieres pausar el seguimiento, usa ", /*#__PURE__*/React.createElement("b", null, "Editar \u2192 Estatus \u2192 Archivada"), ".")) : null);
}

/* ── Constructor de menús (manual, desde alimentos) ── */
function MenuBuilder({
  initial,
  foods,
  onClose,
  onSaved,
  planEq
}) {
  const [ownFoods, setOwnFoods] = React.useState(null);
  const [m, setM] = React.useState(() => initial && initial.id ? {
    id: initial.id,
    name: initial.name,
    slot: initial.slot,
    dishType: initial.dish_type || null,
    imageUrl: initial.image_url || '',
    items: (initial.items || []).map(it => ({
      foodId: it.foodId,
      qty: it.qty
    }))
  } : {
    name: '',
    slot: 'Comida',
    dishType: null,
    imageUrl: '',
    items: []
  });
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [uploadingImg, setUploadingImg] = React.useState(false);
  // Filtro de grupo + búsqueda por renglón de ingrediente (uno independiente por
  // índice, ya que cada renglón elige un alimento distinto) -- mismo patrón que el
  // filtro "Grupo:" del selector de ejercicios, para no mostrar los 204 alimentos
  // de un jalón cada vez.
  const [itemFilters, setItemFilters] = React.useState({});
  const imgFileRef = React.useRef(null);
  React.useEffect(() => {
    if (!foods || !foods.length) window.CBS.listFoods().then(setOwnFoods);
  }, []);
  const uploadImage = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploadingImg(true);
    const menuId = m.id || window.CBS._newId('m'); // si aún no se ha guardado, generamos su id ahora para que la foto quede ligada
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 600 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(async blob => {
        const res = await window.CBS.uploadMenuImage(menuId, blob);
        setUploadingImg(false);
        if (res.error) {
          setErr('Error al subir la foto: ' + res.error);
          return;
        }
        setM(prev => ({
          ...prev,
          id: menuId,
          imageUrl: res.url
        }));
      }, 'image/jpeg', 0.85);
    };
    img.src = URL.createObjectURL(file);
    e.target.value = '';
  };
  const safefoods = (foods && foods.length ? foods : ownFoods) || [];
  if (!safefoods.length) return /*#__PURE__*/React.createElement(Modal, {
    title: "Nuevo men\xFA",
    onClose: onClose,
    footer: /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cerrar")
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando alimentos\u2026"));
  const foodMacro = (foodId, qty) => {
    const f = CB.byId(safefoods, foodId);
    if (!f) return {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    };
    const k = (parseFloat(qty) || 0) / 100;
    return {
      kcal: Math.round(f.kcal * k),
      protein: Math.round(f.protein * k * 10) / 10,
      carbs: Math.round(f.carbs * k * 10) / 10,
      fat: Math.round(f.fat * k * 10) / 10
    };
  };
  const tot = m.items.reduce((a, it) => {
    const mm = foodMacro(it.foodId, it.qty);
    a.kcal += mm.kcal;
    a.protein += mm.protein;
    a.carbs += mm.carbs;
    a.fat += mm.fat;
    return a;
  }, {
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });

  // ── Porciones por grupo de los alimentos del menú (exacto: qty / portion_g) ──
  const EQ_LABELS = {
    carbohidrato: ['Carbohidrato', cbColors.amber700],
    proteina: ['Proteína', '#2563EB'],
    lacteo: ['Lácteo', cbColors.violet600],
    grasa: ['Grasa', cbColors.emerald600],
    verdura: ['Verdura', '#16A34A'],
    fruta: ['Fruta', '#EA580C'],
    azucar: ['Azúcar', '#DB2777']
  };
  const round5 = v => Math.round(v * 2) / 2;
  const groupPortions = {};
  m.items.forEach(it => {
    const f = CB.byId(safefoods, it.foodId);
    if (f && f.portion_g && f.category && EQ_LABELS[f.category]) {
      groupPortions[f.category] = (groupPortions[f.category] || 0) + (parseFloat(it.qty) || 0) / f.portion_g;
    }
  });
  const targetEq = planEq ? planEq[m.slot] || null : null;
  const eqKeys = Object.keys(EQ_LABELS).filter(k => (groupPortions[k] || 0) > 0 || targetEq && parseFloat(targetEq[k]) > 0);
  const missing = [];
  if (targetEq) eqKeys.forEach(k => {
    const goal = parseFloat(targetEq[k]) || 0;
    const got = round5(groupPortions[k] || 0);
    if (goal - got >= 0.5) missing.push(`${round5(goal - got)} de ${EQ_LABELS[k][0]}`);
  });
  const addItem = () => setM({
    ...m,
    items: [...m.items, {
      foodId: safefoods[0].id,
      qty: 100
    }]
  });
  const setItem = (i, patch) => setM({
    ...m,
    items: m.items.map((x, j) => j === i ? {
      ...x,
      ...patch
    } : x)
  });
  const delItem = i => {
    setM({
      ...m,
      items: m.items.filter((_, j) => j !== i)
    });
    // itemFilters está indexado por posición -- al borrar un renglón, los de más
    // adelante recorren un lugar, así que hay que recorrer sus filtros también o
    // quedarían mostrando el filtro del renglón equivocado.
    setItemFilters(prev => {
      const next = {};
      Object.keys(prev).forEach(k => {
        const idx = parseInt(k, 10);
        if (idx < i) next[idx] = prev[k];
        else if (idx > i) next[idx - 1] = prev[k];
      });
      return next;
    });
  };
  const save = async () => {
    if (!m.name.trim()) return setErr('Ponle nombre al menú');
    if (!m.items.length) return setErr('Agrega al menos un alimento');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveMenu({
      id: m.id,
      name: m.name.trim(),
      slot: m.slot,
      dishType: m.dishType,
      imageUrl: m.imageUrl ? m.imageUrl.trim() : '',
      items: m.items
    });
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    onSaved && onSaved();
    onClose();
  };
  const FOOD_GROUP_LABELS = { carbohidrato: 'Carbohidratos', proteina: 'Proteínas', grasa: 'Grasas', verdura: 'Verduras', fruta: 'Frutas', lacteo: 'Lácteos', azucar: 'Azúcares', otro: 'Otros' };
  const foodGroups = [...new Set(safefoods.map(f => f.category))].filter(Boolean).sort();
  const filterFor = i => itemFilters[i] || { category: '', q: '' };
  const setFilterFor = (i, patch) => setItemFilters(prev => ({ ...prev, [i]: { ...filterFor(i), ...patch } }));
  const toOpt = f => [f.id, f.name + ' (' + f.kcal + ' kcal/100' + f.base_unit + ')'];
  // 2026-10-11: el catálogo real pasó de ~204 a más de 8,000 alimentos
  // (importación USDA, 2026-09-13: usda_fdc_id NOT NULL; los 212 de siempre,
  // capturados a mano, tienen usda_fdc_id NULL). El primer arreglo solo topaba
  // a 200 ordenando alfabético -- en grupos grandes (proteína: 3,046) eso
  // cortaba la lista antes de llegar a varios alimentos de siempre, según
  // dónde cayeran alfabéticamente. Ahora: sin buscar, el filtro de grupo solo
  // muestra los de siempre (≤212 en total, nunca hace falta topar); los
  // 8,000+ de USDA (duplicados casi idénticos entre sí, pensados para datos de
  // micronutrientes) solo entran si escribes algo, y ahí sí con tope y con lo
  // que coincide exacto o empieza igual que lo escrito primero.
  const FOOD_OPTIONS_CAP = 200;
  const foodOptsFor = i => {
    const { category, q } = filterFor(i);
    const ql = q.trim().toLowerCase();
    const rank = name => {
      const n = name.toLowerCase();
      if (n === ql) return 0;
      if (n.startsWith(ql)) return 1;
      return 2;
    };
    const byGroup = safefoods.filter(f => !category || f.category === category);
    const matches = ql
      ? byGroup
          .filter(f => f.name.toLowerCase().includes(ql))
          .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name, 'es'))
          .slice(0, FOOD_OPTIONS_CAP)
      : byGroup
          .filter(f => f.usda_fdc_id == null)
          .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const currentId = m.items[i] && m.items[i].foodId;
    if (currentId && !matches.some(f => f.id === currentId)) {
      // El alimento ya elegido en este renglón no siempre cae dentro del filtro
      // activo -- lo dejamos primero para que el <select> nunca quede "en blanco".
      const current = CB.byId(safefoods, currentId);
      if (current) return [current, ...matches].map(toOpt);
    }
    return matches.map(toOpt);
  };
  return /*#__PURE__*/React.createElement(Modal, {
    title: m.id ? 'Editar menú' : 'Nuevo menú (manual)',
    width: 680,
    onClose: onClose,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar menú'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '2fr 1fr',
      gap: 12,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre del men\xFA"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: m.name,
    onChange: e => setM({
      ...m,
      name: e.target.value
    }),
    placeholder: "Ej. Bowl de pollo y arroz"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Tiempo de comida"
  }, /*#__PURE__*/React.createElement(Select, {
    value: m.slot,
    onChange: e => setM({
      ...m,
      slot: e.target.value
    }),
    options: ['Desayuno', 'Comida', 'Colación', 'Cena']
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "Foto real del platillo",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "secondary",
    onClick: () => imgFileRef.current.click(),
    disabled: uploadingImg,
    type: "button"
  }, uploadingImg ? '⏳ Subiendo…' : '📷 Subir foto'), /*#__PURE__*/React.createElement("input", {
    ref: imgFileRef,
    type: "file",
    accept: "image/*",
    onChange: uploadImage,
    style: {
      display: 'none'
    }
  }), m.imageUrl ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: m.imageUrl,
    alt: "",
    style: {
      width: 56,
      height: 56,
      borderRadius: 10,
      objectFit: 'cover',
      border: '1px solid ' + cbColors.zinc200,
      flexShrink: 0
    },
    onError: e => {
      e.target.style.display = 'none';
    },
    onLoad: e => {
      e.target.style.display = 'block';
    }
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setM({
      ...m,
      imageUrl: ''
    }),
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      cursor: 'pointer',
      fontSize: 12
    }
  }, "\u2715 Quitar")) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: m.imageUrl || '',
    onChange: e => setM({
      ...m,
      imageUrl: e.target.value
    }),
    placeholder: "\u2026o pega el link de una foto que ya tengas en internet"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "La foto se guarda en tu propio almacenamiento \u2014 nunca se rompe. Si la dejas vac\xEDa, se usa un \xEDcono gen\xE9rico.")), /*#__PURE__*/React.createElement(Field, {
    label: "Ilustraci\xF3n de respaldo (si no hay foto)",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 8
    }
  }, DISH_TYPES.map(dt => /*#__PURE__*/React.createElement("button", {
    key: dt.key,
    type: "button",
    onClick: () => setM({
      ...m,
      dishType: m.dishType === dt.key ? null : dt.key
    }),
    title: dt.label,
    style: {
      border: '2px solid ' + (m.dishType === dt.key ? cbColors.emerald500 : cbColors.zinc200),
      background: m.dishType === dt.key ? cbColors.emerald50 : cbColors.cardBg,
      borderRadius: 10,
      padding: '6px 10px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      fontFamily: 'inherit'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 18
    }
  }, dt.emoji), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11.5,
      fontWeight: 600,
      color: m.dishType === dt.key ? cbColors.emerald700 : cbColors.zinc500
    }
  }, dt.label)))), !m.dishType ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, "Sin elegir, se asigna una autom\xE1ticamente seg\xFAn el nombre del men\xFA.") : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, m.items.map((it, i) => {
    const mm = foodMacro(it.foodId, it.qty);
    const f = CB.byId(safefoods, it.foodId);
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 92px auto',
        gap: 8,
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: filterFor(i).category,
      onChange: e => setFilterFor(i, { category: e.target.value }),
      options: [['', 'Todos los grupos'], ...foodGroups.map(g => [g, FOOD_GROUP_LABELS[g] || g])],
      style: { flex: 1, fontSize: 12 }
    }), /*#__PURE__*/React.createElement(TextInput, {
      value: filterFor(i).q,
      onChange: e => setFilterFor(i, { q: e.target.value }),
      placeholder: 'Buscar…',
      style: { flex: 1, fontSize: 12 }
    })), /*#__PURE__*/React.createElement(Select, {
      value: it.foodId,
      onChange: e => setItem(i, {
        foodId: e.target.value
      }),
      options: foodOptsFor(i)
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement(NumInput, {
      value: it.qty,
      onChange: e => setItem(i, {
        qty: e.target.value
      }),
      style: {
        textAlign: 'right'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, f ? f.base_unit : 'g')), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        whiteSpace: 'nowrap',
        width: 130,
        textAlign: 'right'
      }
    }, mm.kcal, " kcal \xB7 P", mm.protein, " C", mm.carbs, " G", mm.fat), /*#__PURE__*/React.createElement("button", {
      onClick: () => delItem(i),
      style: {
        border: 'none',
        background: cbColors.zinc100,
        borderRadius: 9999,
        width: 26,
        height: 26,
        cursor: 'pointer',
        color: cbColors.zinc500
      }
    }, "\u2715")));
  })), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "secondary",
    onClick: addItem,
    style: {
      marginTop: 10
    }
  }, "+ A\xF1adir alimento"), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.emerald50,
      borderRadius: 12,
      padding: '12px 16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      color: cbColors.emerald700
    }
  }, "Total del men\xFA"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 13.5,
      fontWeight: 700
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.kcal
    }
  }, tot.kcal, " kcal"), " \xB7 ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.protein
    }
  }, "P ", Math.round(tot.protein)), " \xB7 ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.carbs
    }
  }, "C ", Math.round(tot.carbs)), " \xB7 ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: MACRO_COLORS.fat
    }
  }, "G ", Math.round(tot.fat)))), eqKeys.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: 6
    }
  }, "\u2696\uFE0F Porciones del men\xFA", targetEq ? ' vs objetivo de ' + m.slot : ''), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 6
    }
  }, eqKeys.map(k => {
    const got = round5(groupPortions[k] || 0);
    const goal = targetEq ? parseFloat(targetEq[k]) || 0 : null;
    const state = goal === null ? 'info' : got >= goal - 0.24 && got <= goal + 0.5 ? 'ok' : got < goal ? 'low' : 'over';
    const bg = state === 'ok' ? '#DCFCE7' : state === 'low' ? cbColors.amber100 : state === 'over' ? cbColors.red100 : cbColors.zinc100;
    const fg = state === 'ok' ? '#166534' : state === 'low' ? cbColors.amber700 : state === 'over' ? cbColors.red700 : cbColors.zinc600;
    return /*#__PURE__*/React.createElement("span", {
      key: k,
      style: {
        fontSize: 12,
        fontWeight: 700,
        background: bg,
        color: fg,
        borderRadius: 8,
        padding: '4px 10px'
      }
    }, EQ_LABELS[k][0], " ", got, goal !== null ? '/' + goal : '');
  })), missing.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.amber700,
      marginTop: 7,
      fontWeight: 600
    }
  }, "Porciones faltantes para cuadrar ", m.slot, ": ", missing.join(', '), ".") : targetEq ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: '#166534',
      marginTop: 7,
      fontWeight: 600
    }
  }, "\u2713 El men\xFA cuadra con las porciones de ", m.slot, ".") : null) : null, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null);
}

// "Generar varias recetas con IA" -- amplía el catálogo de menús de un jalón
// (sin ningún paciente de por medio): el coach escribe una lista de
// platillos y define los grupos/porciones que debe tener cada uno (ej. "1
// fruta + 2 carbohidrato + 1 proteína + 1 grasa"), y se le manda esa
// estructura a la IA -- no solo un total libre -- para que no improvise
// ingredientes fuera de esos grupos (mismo motor y mismo arreglo que
// "Componer con IA" dentro del plan de un paciente). Cada platillo que
// resulte se guarda directo como un menú nuevo del catálogo, editable
// después como cualquier otro.
function BulkMenuGenerator({
  onClose,
  onDone
}) {
  const EQ_GROUPS = [{
    key: 'carbohidrato',
    label: 'Carbohidrato'
  }, {
    key: 'proteina',
    label: 'Proteína'
  }, {
    key: 'lacteo',
    label: 'Lácteo'
  }, {
    key: 'grasa',
    label: 'Grasa'
  }, {
    key: 'verdura',
    label: 'Verdura'
  }, {
    key: 'fruta',
    label: 'Fruta'
  }, {
    key: 'azucar',
    label: 'Azúcar'
  }];
  const EQ_MACROS = {
    carbohidrato: { kcal: 70, p: 2, c: 15, f: 0 },
    proteina: { kcal: 55, p: 7, c: 0, f: 3 },
    lacteo: { kcal: 95, p: 9, c: 12, f: 2 },
    grasa: { kcal: 45, p: 0, c: 0, f: 5 },
    verdura: { kcal: 25, p: 2, c: 4, f: 0 },
    fruta: { kcal: 60, p: 0, c: 15, f: 0 },
    azucar: { kcal: 40, p: 0, c: 10, f: 0 }
  };
  const [slot, setSlot] = React.useState('Desayuno');
  const [descText, setDescText] = React.useState('');
  const [portions, setPortions] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [results, setResults] = React.useState(null); // null = aún no corrió
  const setPortion = key => e => setPortions(prev => ({ ...prev, [key]: e.target.value }));
  const run = async () => {
    setErr('');
    const lines = [...new Set(descText.split('\n').map(l => l.trim()).filter(Boolean))];
    if (!lines.length) return setErr('Escribe al menos un platillo, uno por línea.');
    if (lines.length > 20) return setErr('Máximo 20 platillos por tanda (tienes ' + lines.length + ') -- genera el resto en una segunda tanda.');
    const activeGroups = EQ_GROUPS.filter(g => parseFloat(portions[g.key]) > 0);
    if (!activeGroups.length) return setErr('Define al menos un grupo con porciones -- así la IA sabe qué estructura seguir, en vez de improvisar libremente.');
    const target = activeGroups.reduce((t, g) => {
      const n = parseFloat(portions[g.key]) || 0;
      const gm = EQ_MACROS[g.key];
      return { kcal: t.kcal + n * gm.kcal, protein: t.protein + n * gm.p, carbs: t.carbs + n * gm.c, fat: t.fat + n * gm.f };
    }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    const groups = activeGroups.map(g => ({ label: g.label, portions: parseFloat(portions[g.key]) || 0 }));
    setBusy(true);
    const res = await window.CBS.generateMenusBatch(lines, target, groups);
    if (res.error) {
      setBusy(false);
      setErr(res.error);
      return;
    }
    const saved = [];
    for (const r of res.results || []) {
      if (r.error) {
        saved.push({ description: r.description, ok: false, error: r.error });
        continue;
      }
      const items = (r.matched || []).map(x => ({ foodId: x.foodId, qty: x.qty_g }));
      for (const u of r.unmatched || []) {
        const per100 = {
          kcal: Math.round(u.kcal / u.qty_g * 100),
          protein: Math.round(u.protein / u.qty_g * 100 * 10) / 10,
          carbs: Math.round(u.carbs / u.qty_g * 100 * 10) / 10,
          fat: Math.round(u.fat / u.qty_g * 100 * 10) / 10
        };
        const newId = window.CBS._newId('f');
        const { error: foodErr } = await window.CB_SUPA.from('foods').insert({ id: newId, name: u.name, category: 'otro', kcal: per100.kcal, protein: per100.protein, carbs: per100.carbs, fat: per100.fat, base_unit: 'g' });
        if (!foodErr) items.push({ foodId: newId, qty: u.qty_g });
      }
      if (!items.length) {
        saved.push({ description: r.description, ok: false, error: 'Ningún ingrediente utilizable.' });
        continue;
      }
      const saveRes = await window.CBS.saveMenu({ name: r.description, slot, items });
      saved.push({ description: r.description, ok: !saveRes.error, error: saveRes.error || null, count: items.length });
    }
    setBusy(false);
    setResults(saved);
    onDone();
  };
  if (results) {
    const okCount = results.filter(r => r.ok).length;
    return /*#__PURE__*/React.createElement(Modal, {
      title: "Recetas generadas",
      onClose: onClose,
      width: 520,
      footer: /*#__PURE__*/React.createElement(Btn, {
        onClick: onClose
      }, "Cerrar")
    }, /*#__PURE__*/React.createElement("p", {
      style: { fontSize: 13.5, color: cbColors.zinc600, marginTop: 0 }
    }, "Se crearon ", /*#__PURE__*/React.createElement("b", null, okCount), " de ", results.length, " recetas en el cat\xE1logo (", slot, ")."), /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', flexDirection: 'column', gap: 6 }
    }, results.map((r, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        fontSize: 12.5,
        padding: '7px 10px',
        borderRadius: 8,
        background: r.ok ? cbColors.emerald50 : cbColors.red100,
        color: r.ok ? cbColors.emerald900 : cbColors.red700,
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", null, (r.ok ? '✓ ' : '✗ ') + r.description), !r.ok ? /*#__PURE__*/React.createElement("span", null, r.error) : null))));
  }
  return /*#__PURE__*/React.createElement(Modal, {
    title: "Generar varias recetas con IA",
    onClose: onClose,
    width: 560,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose,
      disabled: busy
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: run,
      disabled: busy
    }, busy ? 'Generando…' : '✨ Generar'))
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Tiempo de comida"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['Desayuno', 'Desayuno'], ['Comida', 'Comida'], ['Cena', 'Cena'], ['Colación', 'Colación']],
    value: slot,
    onChange: e => setSlot(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Platillos a generar (uno por l\xEDnea, hasta 20)",
    style: { marginTop: 12 }
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: descText,
    rows: 6,
    placeholder: "Huevos con jam\xF3n\nAvena con pl\xE1tano y nuez\nPollo a la plancha con arroz y brocoli",
    onChange: e => setDescText(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Grupos de alimentos que debe tener CADA platillo de esta tanda",
    style: { marginTop: 12 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }
  }, EQ_GROUPS.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.key,
    style: { display: 'flex', alignItems: 'center', gap: 6 }
  }, /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 12.5, color: cbColors.zinc600, flex: 1 }
  }, g.label), /*#__PURE__*/React.createElement(NumInput, {
    value: portions[g.key] || '',
    onChange: setPortion(g.key),
    style: { width: 60 }
  }))))), /*#__PURE__*/React.createElement("p", {
    style: { fontSize: 12, color: cbColors.zinc400, marginTop: 10, marginBottom: 0 }
  }, "Esta misma estructura de grupos se usa para todos los platillos de esta tanda -- si necesitas otra combinaci\xF3n, corre otra tanda despu\xE9s."), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null);
}

/* ── Catálogo: Nutrición (Supabase) ── */
function AdmCatalogNutricion({
  refresh
}) {
  const [tab, setTab] = React.useState('menus');
  const [foods, setFoods] = React.useState(null);
  const [menus, setMenus] = React.useState(null);
  const [foodForm, setFoodForm] = React.useState(null);
  const [menuForm, setMenuForm] = React.useState(null);
  const [bulkGen, setBulkGen] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [foodSearch, setFoodSearch] = React.useState('');
  const [foodCat, setFoodCat] = React.useState('todas');
  const [menuSearch, setMenuSearch] = React.useState('');
  const [menuSlot, setMenuSlot] = React.useState('todos');
  const foodsFiltered = (foods || []).filter(f => {
    const matchSearch = !foodSearch || f.name.toLowerCase().includes(foodSearch.toLowerCase());
    const matchCat = foodCat === 'todas' || f.category === foodCat;
    return matchSearch && matchCat;
  });
  const menusFiltered = (menus || []).filter(m => {
    const matchSearch = !menuSearch || m.name.toLowerCase().includes(menuSearch.toLowerCase());
    const matchSlot = menuSlot === 'todos' || m.slot === menuSlot;
    return matchSearch && matchSlot;
  });
  const loadFoods = async () => setFoods(await window.CBS.listFoods());
  const loadMenus = async () => setMenus(await window.CBS.listMenus());
  React.useEffect(() => {
    loadFoods();
    loadMenus();
  }, []);
  // Renombrar un menú sin abrir el editor completo -- reenvía TODOS sus campos
  // actuales (slot, imagen, alimentos) y solo cambia el nombre, porque
  // saveMenu reemplaza los alimentos del menú con lo que le mandes: si aquí
  // solo mandáramos {id, name} se borrarían los alimentos del menú sin querer.
  const renameMenu = async m => {
    const newName = window.prompt('Nuevo nombre para este menú:', m.name);
    if (newName === null) return; // canceló
    const trimmed = newName.trim();
    if (!trimmed || trimmed === m.name) return;
    const res = await window.CBS.saveMenu({
      id: m.id,
      name: trimmed,
      slot: m.slot,
      dishType: m.dish_type || null,
      imageUrl: m.image_url || '',
      items: (m.items || []).map(it => ({ foodId: it.foodId, qty: it.qty }))
    });
    if (res.error) return alert('No se pudo renombrar: ' + res.error);
    loadMenus();
  };
  const saveFood = async () => {
    if (!foodForm.name || !foodForm.name.trim()) return setErr('Falta el nombre');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveFood(foodForm);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setFoodForm(null);
    loadFoods();
    refresh();
  };
  const menuSaved = () => {
    loadMenus();
    refresh();
  };
  const loading = foods === null || menus === null;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Nutrici\xF3n (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Nutrici\xF3n",
    sub: "Cat\xE1logo de alimentos y men\xFAs estandarizados \u2014 la base para armar planes",
    right: tab === 'alimentos' ? /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setFoodForm({})
    }, "+ Nuevo alimento") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setBulkGen(true)
    }, "✨ Generar varias con IA"), /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setMenuForm({})
    }, "+ Nuevo men\xFA"))
  }), /*#__PURE__*/React.createElement(Tabs, {
    tabs: [{
      id: 'menus',
      label: 'Menús (' + (menus ? menus.length : '…') + ')'
    }, {
      id: 'alimentos',
      label: 'Alimentos (' + (foods ? foods.length : '…') + ')'
    }],
    active: tab,
    onChange: setTab,
    style: {
      marginBottom: 16,
      alignSelf: 'flex-start',
      display: 'inline-flex'
    }
  }), loading ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : tab === 'menus' ? /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 14,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: menuSearch,
    onChange: e => setMenuSearch(e.target.value),
    placeholder: "\uD83D\uDD0D Buscar men\xFA\u2026",
    style: {
      flex: 1,
      minWidth: 180
    }
  }), /*#__PURE__*/React.createElement(Select, {
    options: [['todos', 'Todos los slots'], ['Desayuno', 'Desayuno'], ['Comida', 'Comida'], ['Cena', 'Cena'], ['Colación', 'Colación']],
    value: menuSlot,
    onChange: e => setMenuSlot(e.target.value),
    style: {
      width: 160
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, menusFiltered.length, " men\xFAs")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: 14
    }
  }, menusFiltered.map(m => {
    const mm = m.items.reduce((a, it) => {
      const f = it.food;
      if (!f) return a;
      const k = (it.qty || 0) / 100;
      a.kcal += Math.round(f.kcal * k);
      a.protein += f.protein * k;
      a.carbs += f.carbs * k;
      a.fat += f.fat * k;
      return a;
    }, {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    });
    return /*#__PURE__*/React.createElement(Card, {
      key: m.id,
      pad: 16,
      onClick: () => setMenuForm(m)
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement(MenuThumb, {
      menu: m,
      size: 40
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap'
      }
    }, m.name)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: e => {
        e.stopPropagation();
        renameMenu(m);
      },
      title: "Renombrar este men\xFA",
      style: {
        border: '1px solid ' + cbColors.zinc200,
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc500,
        fontSize: 12.5,
        borderRadius: 7,
        padding: '2px 6px',
        fontFamily: 'inherit',
        lineHeight: 1.4
      }
    }, "✎"), /*#__PURE__*/React.createElement(Badge, {
      tone: "neutral"
    }, m.slot))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc500,
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("b", {
      style: {
        color: MACRO_COLORS.kcal
      }
    }, Math.round(mm.kcal), " kcal"), " \xB7 P ", Math.round(mm.protein), " \xB7 C ", Math.round(mm.carbs), " \xB7 G ", Math.round(mm.fat)), m.items.map((it, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        fontSize: 12.5,
        color: cbColors.zinc600,
        display: 'flex',
        justifyContent: 'space-between',
        padding: '2.5px 0'
      }
    }, /*#__PURE__*/React.createElement("span", null, it.food ? it.food.name : '—'), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600
      }
    }, it.qty, " ", it.food ? it.food.base_unit : ''))));
  }), !menusFiltered.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin resultados para \"", menuSearch, "\"") : null)) : /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '12px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      display: 'flex',
      gap: 10,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: foodSearch,
    onChange: e => setFoodSearch(e.target.value),
    placeholder: "\uD83D\uDD0D Buscar alimento\u2026",
    style: {
      flex: 1,
      minWidth: 180
    }
  }), /*#__PURE__*/React.createElement(Select, {
    options: [['todas', 'Todas las categorías'], ['proteina', 'Proteína'], ['carbohidrato', 'Carbohidrato'], ['grasa', 'Grasa'], ['verdura', 'Verdura'], ['fruta', 'Fruta'], ['otro', 'Otro']],
    value: foodCat,
    onChange: e => setFoodCat(e.target.value),
    style: {
      width: 190
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, foodsFiltered.length, " alimentos")), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Alimento', 'Medida casera', 'Categoría', 'kcal/100', 'Prot', 'Carbs', 'Grasa', 'Micros', ''].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '11px 16px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '1px solid ' + cbColors.zinc200
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, foodsFiltered.map(f => /*#__PURE__*/React.createElement("tr", {
    key: f.id
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      fontWeight: 600,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, f.name), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: cbColors.zinc500,
      fontSize: 12
    }
  }, f.household_measure || /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc300
    }
  }, "\u2014")), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, f.category)), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, f.kcal), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: MACRO_COLORS.protein,
      fontWeight: 600
    }
  }, f.protein), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: MACRO_COLORS.carbs,
      fontWeight: 600
    }
  }, f.carbs), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      color: MACRO_COLORS.fat,
      fontWeight: 600
    }
  }, f.fat), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100,
      fontSize: 12
    }
  }, f.micros && Object.keys(f.micros).length ? /*#__PURE__*/React.createElement(Badge, {
    tone: "success"
  }, "✓ ", Object.keys(f.micros).length) : /*#__PURE__*/React.createElement("span", {
    style: { color: cbColors.zinc300 }
  }, "—")), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 16px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "ghost",
    onClick: () => setFoodForm(f)
  }, "Editar")))), !foodsFiltered.length ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: 9,
    style: {
      padding: '24px 16px',
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin resultados para \"", foodSearch, "\"")) : null)))), foodForm ? /*#__PURE__*/React.createElement(Modal, {
    title: foodForm.id ? 'Editar alimento' : 'Nuevo alimento',
    onClose: () => setFoodForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setFoodForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveFood,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: foodForm.name || '',
    onChange: e => setFoodForm({
      ...foodForm,
      name: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Categor\xEDa"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['proteina', 'carbohidrato', 'lacteo', 'grasa', 'verdura', 'fruta', 'azucar', 'otro'],
    value: foodForm.category || 'otro',
    onChange: e => setFoodForm({
      ...foodForm,
      category: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Unidad base"
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['g', 'ml', 'pieza'],
    value: foodForm.base_unit || 'g',
    onChange: e => setFoodForm({
      ...foodForm,
      base_unit: e.target.value
    })
  })), [['kcal', 'kcal / 100'], ['protein', 'Proteína (g)'], ['carbs', 'Carbs (g)'], ['fat', 'Grasa (g)']].map(p => /*#__PURE__*/React.createElement(Field, {
    key: p[0],
    label: p[1]
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: foodForm[p[0]] ?? '',
    onChange: e => setFoodForm({
      ...foodForm,
      [p[0]]: e.target.value
    })
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "Medida casera",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: foodForm.household_measure || '',
    onChange: e => setFoodForm({
      ...foodForm,
      household_measure: e.target.value
    }),
    placeholder: "ej. 1 pieza, \xBD taza, 3 cucharadas\u2026"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Porci\xF3n est\xE1ndar (g)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: foodForm.portion_g ?? '',
    onChange: e => setFoodForm({
      ...foodForm,
      portion_g: e.target.value
    }),
    style: {
      width: 100
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, "gramos que equivalen a 1 porci\xF3n del grupo (para intercambios)")))), /*#__PURE__*/React.createElement(MicroPanel, {
    micros: foodForm.micros,
    title: "Micronutrientes (por 100 g)"
  }), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null, menuForm ? /*#__PURE__*/React.createElement(MenuBuilder, {
    initial: menuForm,
    foods: foods,
    onClose: () => setMenuForm(null),
    onSaved: menuSaved
  }) : null, bulkGen ? /*#__PURE__*/React.createElement(BulkMenuGenerator, {
    onClose: () => setBulkGen(false),
    onDone: menuSaved
  }) : null);
}

/* ── Catálogo: Ejercicios (Supabase) ── */
function AdmCatalogEjercicios({
  refresh
}) {
  const [exercises, setExercises] = React.useState(null);
  const [muscleGroups, setMuscleGroups] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const load = async () => {
    setExercises(await window.CBS.listExercises());
    setMuscleGroups(await window.CBS.listMuscleGroups());
  };
  React.useEffect(() => {
    load();
  }, []);
  const save = async () => {
    if (!form.name || !form.name.trim()) return setErr('Falta el nombre');
    if (!form.muscle_group) return setErr('Elige un grupo muscular');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveExercise(form);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setForm(null);
    load();
    refresh();
  };
  const [exSearch, setExSearch] = React.useState('');
  const [exGroup, setExGroup] = React.useState('');
  const [exPillar, setExPillar] = React.useState('');
  const loading = exercises === null || muscleGroups === null;
  const groups = loading ? [] : [...new Set(exercises.map(e => e.muscle_group))].sort();
  const groupOpts = loading ? [] : muscleGroups.map(g => g.name);
  const exFiltered = loading ? [] : exercises.filter(e => {
    const matchSearch = !exSearch || e.name.toLowerCase().includes(exSearch.toLowerCase());
    const matchGroup = !exGroup || e.muscle_group === exGroup;
    const matchPillar = !exPillar || pillarOf(e) === exPillar;
    return matchSearch && matchGroup && matchPillar;
  });
  const groupsFiltered = groups.filter(g => exFiltered.some(e => e.muscle_group === g));
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Entrenamiento (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Entrenamiento",
    sub: "Base de ejercicios por grupo muscular \u2014 se usa al armar programas",
    right: /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setForm({
        load: 'moderada',
        muscle_group: groupOpts[0],
        pillar: 'hipertrofia'
      })
    }, "+ Nuevo ejercicio")
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 16,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: exSearch,
    onChange: e => setExSearch(e.target.value),
    placeholder: "\uD83D\uDD0D Buscar ejercicio\u2026",
    style: {
      flex: 1,
      minWidth: 200
    }
  }), /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Todos los grupos'], ...groups.map(g => [g, g])],
    value: exGroup,
    onChange: e => setExGroup(e.target.value),
    style: {
      width: 200
    }
  }), /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Todos los pilares'], ...PILLAR_ORDER.filter(p => exercises && exercises.some(e => pillarOf(e) === p)).map(p => [p, PILLAR_LABEL[p]])],
    value: exPillar,
    onChange: e => setExPillar(e.target.value),
    style: {
      width: 180
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, exFiltered.length, " ejercicios")), loading ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: 14
    }
  }, groupsFiltered.map(g => /*#__PURE__*/React.createElement(Card, {
    key: g,
    pad: 16
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 13,
      textTransform: 'uppercase',
      letterSpacing: '0.06em',
      color: cbColors.emerald700,
      marginBottom: 8
    }
  }, g), exFiltered.filter(e => e.muscle_group === g).map(e => /*#__PURE__*/React.createElement("div", {
    key: e.id,
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '5px 0',
      borderBottom: '1px solid ' + cbColors.zinc100,
      fontSize: 13.5
    }
  }, /*#__PURE__*/React.createElement("span", null, e.name), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, PILLAR_LABEL[pillarOf(e)] || pillarOf(e)), /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, LOAD_LABEL[e.load] || e.load), e.movement_category ? /*#__PURE__*/React.createElement(Badge, {
    tone: "neutral"
  }, e.region + ' · ' + e.movement_category) : null, e.video_url ? /*#__PURE__*/React.createElement("a", {
    href: e.video_url,
    target: "_blank",
    rel: "noopener",
    style: {
      fontSize: 11.5,
      color: cbColors.blue,
      textDecoration: 'none',
      fontWeight: 600
    }
  }, "\u25B6 ver") : null, /*#__PURE__*/React.createElement("button", {
    onClick: () => setForm(e),
    style: {
      border: 'none',
      background: 'none',
      cursor: 'pointer',
      color: cbColors.zinc400,
      fontSize: 12
    }
  }, "\u270E")))))), !groupsFiltered.length && exSearch ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Sin ejercicios para \"", exSearch, "\"") : null), form ? /*#__PURE__*/React.createElement(Modal, {
    title: form.id ? 'Editar ejercicio' : 'Nuevo ejercicio',
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.name || '',
    onChange: e => setForm({
      ...form,
      name: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Grupo muscular"
  }, /*#__PURE__*/React.createElement(Select, {
    options: groupOpts,
    value: form.muscle_group || groupOpts[0],
    onChange: e => setForm({
      ...form,
      muscle_group: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Pilar (alto rendimiento)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: PILLAR_ORDER.map(p => [p, PILLAR_LABEL[p]]),
    value: form.pillar || 'hipertrofia',
    onChange: e => setForm({
      ...form,
      pillar: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Rol sugerido (opcional, solo fuerza/potencia/accesorios)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Sin rol sugerido'], ...ROLE_ORDER.map(r => [r, ROLE_LABEL[r]])],
    value: form.default_role || '',
    onChange: e => setForm({
      ...form,
      default_role: e.target.value || null
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Región de movimiento (opcional, escalera Alto rendimiento)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Sin región'], ['Completo', 'Completo'], ['Inferior', 'Inferior'], ['Superior', 'Superior']],
    value: form.region || '',
    onChange: e => setForm({
      ...form,
      region: e.target.value || null,
      movement_category: e.target.value ? form.movement_category : null
    })
  })), form.region ? /*#__PURE__*/React.createElement(Field, {
    label: "Categoría de movimiento"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Sin categoría'], ...(MOVEMENT_CATEGORIES[form.region] || []).map(c => [c.categoria, c.categoria])],
    value: form.movement_category || '',
    onChange: e => setForm({
      ...form,
      movement_category: e.target.value || null
    })
  })) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Carga"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['pesada', 'Pesada · 5–10 reps'], ['moderada', 'Moderada · 10–15 reps'], ['ligera', 'Ligera · 15–20 reps']],
    value: form.load || 'moderada',
    onChange: e => setForm({
      ...form,
      load: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Link de video (t\xE9cnica)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.video_url || '',
    onChange: e => setForm({
      ...form,
      video_url: e.target.value
    }),
    placeholder: "https://youtube.com/\u2026"
  }))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null);
}

/* ── Catálogo: Hábitos (Supabase) ── */
function AdmCatalogHabitos({
  refresh
}) {
  const [habits, setHabits] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const load = async () => setHabits(await window.CBS.listHabits());
  React.useEffect(() => {
    load();
  }, []);
  const save = async () => {
    if (!form.name || !form.name.trim()) return setErr('Falta el nombre');
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveHabit(form);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setForm(null);
    load();
    refresh();
  };
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 H\xE1bitos (cat\xE1logo)"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "H\xE1bitos",
    sub: "Cat\xE1logo de h\xE1bitos asignables a cualquier cliente",
    right: /*#__PURE__*/React.createElement(Btn, {
      onClick: () => setForm({
        type: 'boolean'
      })
    }, "+ Nuevo h\xE1bito")
  }), habits === null ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "Cargando\u2026") : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
      gap: 14
    }
  }, habits.map(h => /*#__PURE__*/React.createElement(Card, {
    key: h.id,
    pad: 16,
    onClick: () => setForm(h)
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 26
    }
  }, h.icon), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 14
    }
  }, h.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, h.type === 'numeric' ? `Meta: ${Number(h.target).toLocaleString()} ${h.unit}` : 'Sí / No diario')))))), form ? /*#__PURE__*/React.createElement(Modal, {
    title: form.id ? 'Editar hábito' : 'Nuevo hábito',
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Nombre",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.name || '',
    onChange: e => setForm({
      ...form,
      name: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "\xCDcono (emoji)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.icon || '',
    onChange: e => setForm({
      ...form,
      icon: e.target.value
    }),
    placeholder: "\uD83D\uDCA7"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Tipo"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['boolean', 'Sí / No'], ['numeric', 'Numérico (meta)']],
    value: form.type || 'boolean',
    onChange: e => setForm({
      ...form,
      type: e.target.value
    })
  })), form.type === 'numeric' ? /*#__PURE__*/React.createElement(Field, {
    label: "Meta diaria"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: form.target ?? '',
    onChange: e => setForm({
      ...form,
      target: e.target.value
    })
  })) : null, form.type === 'numeric' ? /*#__PURE__*/React.createElement(Field, {
    label: "Unidad"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: form.unit || '',
    onChange: e => setForm({
      ...form,
      unit: e.target.value
    }),
    placeholder: "pasos, L, min"
  })) : null), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null);
}

/* ── Progreso global ── */
function AdmProgresoGlobal({
  go,
  coachId
}) {
  const [patients, setPatients] = React.useState(null);
  const [sessions, setSessions] = React.useState([]);
  React.useEffect(() => {
    window.CBS.listPatients(coachId).then(setPatients);
    window.CBS.listAllSessionsByCoach(coachId).then(setSessions);
  }, [coachId]);
  if (patients === null) return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Progreso global"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Progreso"
  }), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026")));
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Progreso global"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Progreso",
    sub: "Comparativo de entrenamiento de todos tus clientes"
  }), patients.length === 0 ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDCC8",
    title: "A\xFAn no tienes clientes vinculados",
    sub: "En cuanto agregues clientes y registren sesiones, su avance aparecer\xE1 aqu\xED."
  })) : /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Cliente', 'Sesiones registradas', 'Última sesión', ''].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '13px 16px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      borderBottom: '1px solid ' + cbColors.zinc200
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, patients.map(p => {
    const mine = sessions.filter(s => s.patient_id === p.id);
    const last = mine.length ? mine.reduce((a, b) => a.date > b.date ? a : b) : null;
    return /*#__PURE__*/React.createElement("tr", {
      key: p.id,
      style: {
        cursor: 'pointer'
      },
      onClick: () => go('clientes', p.id),
      onMouseEnter: e => e.currentTarget.style.background = cbColors.zinc50,
      onMouseLeave: e => e.currentTarget.style.background = 'transparent'
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '12px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement(Avatar, {
      text: p.name ? p.name[0] : '?',
      size: 32,
      tone: p.sex === 'Masculino' ? 'violet' : 'emerald'
    }), /*#__PURE__*/React.createElement("b", null, p.name))), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '12px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 700
      }
    }, mine.length), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '12px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        color: cbColors.zinc500
      }
    }, last ? CB.fmtDate(last.date) : '—'), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '12px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline"
    }, "Abrir \u2192")));
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 10,
      padding: '0 4px'
    }
  }, "Peso y adherencia de h\xE1bitos aparecer\xE1n aqu\xED cuando esos m\xF3dulos se conecten a Supabase."));
}

/* ── Seguimiento (bandeja) ── */
function AdmSeguimiento({
  go,
  coachId
}) {
  const [patients, setPatients] = React.useState(null);
  const [msgs, setMsgs] = React.useState([]);
  const [pendingCheckinsList, setPendingCheckinsList] = React.useState(null);
  const [pendingSignups, setPendingSignups] = React.useState(null);
  const [signupBusy, setSignupBusy] = React.useState(null);
  const [viewingExpediente, setViewingExpediente] = React.useState(null); // {id, name, ...ficha} o null
  const [adherence, setAdherence] = React.useState({}); // {patientId: {plan, days, pct}}
  const [coachAlerts, setCoachAlerts] = React.useState([]);
  const [openAdh, setOpenAdh] = React.useState(null); // patientId del detalle abierto
  const ADH_DAYS = 30;
  const [broadcastOpen, setBroadcastOpen] = React.useState(false);
  const [broadcastTitle, setBroadcastTitle] = React.useState('');
  const [broadcastBody, setBroadcastBody] = React.useState('');
  const [broadcastBusy, setBroadcastBusy] = React.useState(false);
  const [broadcastResult, setBroadcastResult] = React.useState('');
  const sendBroadcast = async () => {
    if (!broadcastTitle.trim()) return;
    setBroadcastBusy(true);
    setBroadcastResult('');
    const res = await window.CBS.sendBroadcastAnnouncement(coachId, broadcastTitle.trim(), broadcastBody.trim());
    setBroadcastBusy(false);
    if (res.error) {
      setBroadcastResult('Error: ' + res.error);
      return;
    }
    setBroadcastResult(`✓ Enviado a ${res.sent} paciente${res.sent === 1 ? '' : 's'}.`);
    setBroadcastTitle('');
    setBroadcastBody('');
  };
  const loadPendingSignups = () => window.CBS.listPendingSelfManaged(coachId).then(setPendingSignups);
  const approveSignup = async id => {
    setSignupBusy(id);
    await window.CBS.approveSelfManaged(id);
    setSignupBusy(null);
    loadPendingSignups();
  };
  const rejectSignup = async id => {
    if (!window.confirm('¿Rechazar y borrar este registro? No se puede deshacer.')) return;
    setSignupBusy(id);
    await window.CBS.rejectSelfManaged(id);
    setSignupBusy(null);
    loadPendingSignups();
  };
  React.useEffect(() => {
    window.CBS.listPatients(coachId).then(setPatients);
    window.CBS.listMessageThreadsByCoach(coachId).then(setMsgs);
    window.CBS.listPendingCheckinsByCoach(coachId).then(setPendingCheckinsList);
    loadPendingSignups();
  }, [coachId]);
  React.useEffect(() => {
    if (!coachId) return;
    const reloadPending = () => window.CBS.listPendingCheckinsByCoach(coachId).then(setPendingCheckinsList);
    const channel = window.CB_SUPA.channel('seguimiento-checkins-' + coachId).on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'checkins',
      filter: 'coach_id=eq.' + coachId
    }, reloadPending).subscribe();
    return () => window.CB_SUPA.removeChannel(channel);
  }, [coachId]);
  React.useEffect(() => {
    if (!patients || !patients.length) return;
    let cancelled = false;
    Promise.all(patients.filter(p => p.status === 'active').map(async p => {
      const program = await window.CBS.getActiveProgram(p.id);
      if (!program || !program.weeks || !program.weeks.length) return null;
      const logs = await window.CBS.listWorkoutLogs(program.id);
      if (!logs.length) return null;
      const byWeek = {};
      logs.forEach(l => {
        const w = l.week_number;
        if (w == null) return;
        byWeek[w] = byWeek[w] || { tonnage: 0, rpeSum: 0, rpeCount: 0, load: 0 };
        if (l.session_rpe != null) {
          byWeek[w].rpeSum += l.session_rpe;
          byWeek[w].rpeCount += 1;
        }
        if (l.session_rpe != null && l.duration_min != null) byWeek[w].load += l.session_rpe * l.duration_min;
        (l.sets || []).forEach(s => {
          if (s.weight_kg != null && s.reps != null) byWeek[w].tonnage += s.weight_kg * s.reps;
        });
      });
      const weeks = Object.keys(byWeek).map(Number).sort((a, b) => a - b);
      const patientAlerts = [];
      // ACWR (misma fórmula que en Analítica): aguda = semana actual, crónica = promedio últimas 4
      const maxWeek = weeks[weeks.length - 1];
      if (maxWeek >= 4) {
        let sum = 0;
        for (let k = maxWeek - 3; k <= maxWeek; k++) sum += (byWeek[k] && byWeek[k].load) || 0;
        const chronic = sum / 4;
        const acute = (byWeek[maxWeek] && byWeek[maxWeek].load) || 0;
        if (chronic > 0) {
          const acwr = acute / chronic;
          if (acwr > 1.5) patientAlerts.push({
            type: 'acwr',
            severity: 'high',
            text: `ACWR en zona de riesgo alto (${acwr.toFixed(2)}) — considera bajar volumen esta semana.`
          });
        }
      }
      // RPE subiendo 3 semanas seguidas con tonelaje relativamente estable
      const rpeWeeks = weeks.filter(w => byWeek[w].rpeCount > 0);
      if (rpeWeeks.length >= 3) {
        const last3 = rpeWeeks.slice(-3);
        const rpeVals = last3.map(w => byWeek[w].rpeSum / byWeek[w].rpeCount);
        const tonVals = last3.map(w => byWeek[w].tonnage);
        const rising = rpeVals[1] > rpeVals[0] && rpeVals[2] > rpeVals[1];
        const tonStable = tonVals[0] > 0 && Math.abs(tonVals[2] - tonVals[0]) / tonVals[0] <= 0.15;
        if (rising && tonStable) patientAlerts.push({
          type: 'rpe',
          severity: 'medium',
          text: `RPE de sesión sube 3 semanas seguidas (${rpeVals.map(v => v.toFixed(1)).join(' → ')}) sin cambio real de volumen — posible fatiga acumulada.`
        });
      }
      if (!patientAlerts.length) return null;
      return { patientId: p.id, patientName: p.name, alerts: patientAlerts };
    })).then(results => {
      if (cancelled) return;
      setCoachAlerts(results.filter(Boolean));
    });
    return () => {
      cancelled = true;
    };
  }, [patients]);
  React.useEffect(() => {
    if (!patients || !patients.length) return;
    const today = new Date(CB.TODAY);
    const start = new Date(today);
    start.setDate(start.getDate() - (ADH_DAYS - 1));
    const startStr = start.toISOString().slice(0, 10);
    Promise.all(patients.map(p => Promise.all([window.CBS.getActiveNutritionPlan(p.id), window.CBS.getNutritionLogsRange(p.id, startStr, CB.TODAY)]).then(([plan, logs]) => [p.id, plan, logs]))).then(results => {
      const next = {};
      results.forEach(([patientId, plan, logs]) => {
        if (!plan || !plan.meals || !plan.meals.length) {
          next[patientId] = {
            plan: null
          };
          return;
        }
        const planStart = plan.startDate && plan.startDate > startStr ? plan.startDate : startStr;
        const days = [];
        for (let d = new Date(planStart); d <= today; d.setDate(d.getDate() + 1)) {
          days.push(new Date(d).toISOString().slice(0, 10));
        }
        const logsByDate = {};
        logs.forEach(l => {
          (logsByDate[l.date] = logsByDate[l.date] || []).push(l);
        });
        let totalExpected = 0;
        let totalLogged = 0;
        const dayDetail = days.map(date => {
          const dayLogs = logsByDate[date] || [];
          const loggedIds = new Set(dayLogs.map(l => l.plan_meal_id).filter(Boolean));
          const loggedNames = new Set(dayLogs.filter(l => !l.plan_meal_id).map(l => l.meal_name));
          const mealsStatus = plan.meals.map(m => ({
            name: m.name,
            done: loggedIds.has(m.id) || loggedNames.has(m.name)
          }));
          const doneCount = mealsStatus.filter(x => x.done).length;
          totalExpected += mealsStatus.length;
          totalLogged += doneCount;
          return {
            date,
            mealsStatus,
            doneCount,
            total: mealsStatus.length
          };
        });
        next[patientId] = {
          plan,
          days: dayDetail,
          pct: totalExpected ? Math.round(totalLogged / totalExpected * 100) : 0
        };
      });
      setAdherence(next);
    });
  }, [patients]);
  if (patients === null) {
    return React.createElement("div", {
      "data-screen-label": "Admin · Seguimiento"
    }, React.createElement(PageHead, {
      title: "Seguimiento"
    }), React.createElement(Card, null, React.createElement("div", {
      style: {
        padding: 28,
        textAlign: 'center',
        color: cbColors.zinc400
      }
    }, "Cargando…")));
  }
  const byPatient = {};
  msgs.forEach(m => (byPatient[m.patient_id] = byPatient[m.patient_id] || []).push(m));
  const threads = patients.map(p => {
    const mine = byPatient[p.id] || [];
    const last = mine.length ? mine[mine.length - 1] : null;
    const unread = mine.filter(m => m.sender_id !== coachId && !m.read).length;
    return {
      patient: p,
      last,
      unread
    };
  }).filter(t => t.last).sort((a, b) => a.last.created_at < b.last.created_at ? 1 : -1);

  const renderMealStatus = (ms, i) => React.createElement("span", {
    key: i,
    style: {
      color: ms.done ? cbColors.emerald600 : cbColors.zinc400
    }
  }, ms.done ? '✓' : '—', " ", ms.name, ms.done ? '' : ' (sin llenar)');

  const renderAdhDay = d => {
    const headerRow = React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4
      }
    }, React.createElement("span", {
      style: {
        fontSize: 12.5,
        fontWeight: 700
      }
    }, CB.fmtDate(d.date)), React.createElement(Badge, {
      tone: d.doneCount === d.total ? 'success' : d.doneCount === 0 ? 'error' : 'warning'
    }, d.doneCount, "/", d.total));
    const mealsRow = React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        display: 'flex',
        flexWrap: 'wrap',
        gap: '2px 10px'
      }
    }, d.mealsStatus.map(renderMealStatus));
    return React.createElement("div", {
      key: d.date,
      style: {
        border: '1px solid ' + cbColors.zinc100,
        borderRadius: 10,
        padding: '8px 12px'
      }
    }, headerRow, mealsRow);
  };

  const renderPatientAdhCard = p => {
    const a = adherence[p.id];
    const avatar = React.createElement(Avatar, {
      text: p.name ? p.name[0] : '?',
      size: 32,
      tone: p.sex === 'Masculino' ? 'violet' : 'emerald'
    });
    const nameBlock = React.createElement("div", {
      style: {
        flex: 1,
        minWidth: 0
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 13.5,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, p.name), React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, a && a.plan ? 'Toca para ver el detalle' : 'Sin plan de nutrición activo'));
    const pctBadge = a && a.plan ? React.createElement("div", {
      style: {
        fontSize: 16,
        fontWeight: 800,
        color: a.pct >= 80 ? cbColors.emerald600 : a.pct >= 50 ? cbColors.amber700 : cbColors.red700
      }
    }, a.pct, "%") : null;
    const row = React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, avatar, nameBlock, pctBadge);
    return React.createElement(Card, {
      key: p.id,
      pad: 14,
      onClick: () => a && a.plan ? setOpenAdh(p.id) : null,
      style: {
        cursor: a && a.plan ? 'pointer' : 'default',
        opacity: a && a.plan ? 1 : 0.55
      }
    }, row);
  };

  const renderCheckinCard = c => {
    const patientName = (c.patients && c.patients.name) || 'Paciente';
    const head = React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, patientName, " · Semana ", c.week_number), React.createElement(Badge, {
      tone: "warning",
      dot: true
    }, "Pendiente"));
    const meta = React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc400,
        marginBottom: 6
      }
    }, CB.fmtDate(c.week_date), c.weight ? ' · ' + c.weight + ' kg' : '');
    const comment = c.patient_comment ? React.createElement("div", {
      style: {
        fontSize: 12.5,
        color: cbColors.zinc600,
        background: cbColors.zinc50,
        borderRadius: 10,
        padding: '8px 10px',
        marginBottom: 8
      }
    }, "\"", c.patient_comment.slice(0, 120), c.patient_comment.length > 120 ? '…' : '', "\"") : null;
    const btn = React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => go('clientes', c.patient_id)
    }, "Ver y responder →");
    return React.createElement(Card, {
      key: c.id,
      pad: 14,
      style: {
        border: '1.5px solid ' + cbColors.amber
      }
    }, head, meta, comment, btn);
  };

  const messagesSection = !threads.length ? React.createElement(Card, null, React.createElement(Empty, {
    icon: "💬",
    title: "Sin mensajes todavía",
    sub: "En cuanto tú o un cliente envíen el primer mensaje, esa conversación aparecerá aquí."
  })) : React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
      gap: 14
    }
  }, threads.map(t => {
    const head = React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10
      }
    }, React.createElement(Avatar, {
      text: t.patient.name ? t.patient.name[0] : '?',
      size: 36,
      tone: t.patient.sex === 'Masculino' ? 'violet' : 'emerald'
    }), React.createElement("div", {
      style: {
        flex: 1
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, t.patient.name), React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc400
      }
    }, CB.fmtDate(t.last.created_at.slice(0, 10)), " · ", t.last.created_at.slice(11, 16))), t.unread ? React.createElement(Badge, {
      tone: "error"
    }, t.unread, " nuevo", t.unread > 1 ? 's' : '') : React.createElement(Badge, {
      tone: "neutral"
    }, "Al día"));
    const preview = React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.zinc600,
        background: cbColors.zinc50,
        borderRadius: 12,
        padding: '9px 12px'
      }
    }, t.last.sender_id === coachId ? 'Tú: ' : '', t.last.body.slice(0, 90), t.last.body.length > 90 ? '…' : '');
    return React.createElement(Card, {
      key: t.patient.id,
      onClick: () => go('clientes', t.patient.id)
    }, head, preview);
  }));

  const alertsSection = !coachAlerts.length ? null : React.createElement("div", {
    style: {
      marginTop: 28
    }
  }, React.createElement(SectionTitle, null, "\u26A0\uFE0F Pacientes que necesitan atenci\xF3n (" + coachAlerts.length + ")"), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: 12
    }
  }, coachAlerts.map(pa => React.createElement(Card, {
    key: pa.patientId,
    onClick: () => go('clientes', pa.patientId),
    style: {
      cursor: 'pointer',
      borderLeft: '4px solid ' + (pa.alerts.some(a => a.severity === 'high') ? cbColors.red : cbColors.amber)
    }
  }, React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 14.5,
      marginBottom: 6
    }
  }, pa.patientName), pa.alerts.map((a, i) => React.createElement("div", {
    key: i,
    style: {
      fontSize: 12.5,
      color: cbColors.zinc600,
      marginBottom: 4,
      display: 'flex',
      gap: 6,
      alignItems: 'flex-start'
    }
  }, React.createElement("span", null, a.severity === 'high' ? '🔴' : '🟡'), React.createElement("span", null, a.text)))))));

  const checkinsSection = pendingCheckinsList === null ? null : React.createElement("div", {
    style: {
      marginTop: 28
    }
  }, React.createElement(SectionTitle, null, "📝 Check-ins pendientes de revisar", pendingCheckinsList.length ? ' (' + pendingCheckinsList.length + ')' : ''), !pendingCheckinsList.length ? React.createElement(Card, null, React.createElement(Empty, {
    icon: "📝",
    title: "Ninguno pendiente",
    sub: "Cuando un cliente envíe un check-in nuevo, aparecerá aquí."
  })) : React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: 12
    }
  }, pendingCheckinsList.map(renderCheckinCard)));

  const adherenceGrid = !patients || !patients.length ? null : React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
      gap: 12,
      marginTop: 10
    }
  }, patients.map(renderPatientAdhCard));

  const adherenceModal = openAdh && adherence[openAdh] && adherence[openAdh].plan ? React.createElement(Modal, {
    title: '📋 ' + ((patients.find(p => p.id === openAdh) || {}).name || 'Adherencia'),
    onClose: () => setOpenAdh(null),
    width: 520
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      marginBottom: 12
    }
  }, "✓ = comida registrada · Sin llenar = no hay registro ese día"), React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      maxHeight: '55vh',
      overflowY: 'auto'
    }
  }, adherence[openAdh].days.slice().reverse().map(renderAdhDay))) : null;

  const renderPendingSignupCard = s => {
    const head = React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, s.name), React.createElement(Badge, {
      tone: s.account_mode === 'coached' ? 'accent' : 'neutral'
    }, s.account_mode === 'coached' ? '🙋 Quiere coaching' : '🧑‍💻 Autogestionado'));
    const meta = React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc500,
        marginBottom: 10
      }
    }, s.email, " · ", CB.fmtDate(s.start_date));
    const busy = signupBusy === s.id;
    const btns = React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, React.createElement(Btn, {
      size: "sm",
      onClick: () => approveSignup(s.id),
      disabled: busy
    }, busy ? '…' : '✓ Aprobar'), React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setViewingExpediente(s),
      disabled: busy
    }, "📋 Ver expediente"), React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => rejectSignup(s.id),
      disabled: busy
    }, "Rechazar"));
    return React.createElement(Card, {
      key: s.id,
      pad: 14,
      style: {
        border: '1.5px solid ' + cbColors.amber
      }
    }, head, meta, btns);
  };

  const pendingSignupsSection = !pendingSignups || !pendingSignups.length ? null : React.createElement("div", {
    style: {
      marginBottom: 28
    }
  }, React.createElement(SectionTitle, null, "🆕 Cuentas nuevas por aprobar (", pendingSignups.length, ")"), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
      gap: 12
    }
  }, pendingSignups.map(renderPendingSignupCard)));

  const adherenceSection = React.createElement("div", {
    style: {
      marginTop: 28
    }
  }, React.createElement(SectionTitle, null, "📋 Adherencia nutricional (últimos 30 días)"), adherenceGrid, adherenceModal);

  const broadcastModal = broadcastOpen ? React.createElement(Modal, {
    title: "📢 Mandar aviso a todos tus pacientes",
    onClose: () => setBroadcastOpen(false),
    footer: React.createElement(Btn, {
      onClick: sendBroadcast,
      disabled: broadcastBusy || !broadcastTitle.trim()
    }, broadcastBusy ? 'Enviando…' : 'Enviar a todos')
  }, React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "Les llega como notificación push a todos tus pacientes ACTIVOS que ya tengan las notificaciones activadas en su teléfono."), React.createElement(Field, {
    label: "Título"
  }, React.createElement(TextInput, {
    value: broadcastTitle,
    onChange: e => setBroadcastTitle(e.target.value),
    placeholder: "Ej. No olvides tu check-in de esta semana"
  })), React.createElement("div", {
    style: {
      height: 10
    }
  }), React.createElement(Field, {
    label: "Mensaje (opcional)"
  }, React.createElement(TextArea, {
    value: broadcastBody,
    rows: 3,
    onChange: e => setBroadcastBody(e.target.value),
    placeholder: "Detalles adicionales…"
  })), broadcastResult ? React.createElement("div", {
    style: {
      marginTop: 12,
      fontSize: 12.5,
      color: broadcastResult.startsWith('Error') ? cbColors.red700 : cbColors.emerald600
    }
  }, broadcastResult) : null) : null;

  const expedienteModal = viewingExpediente ? React.createElement(Modal, {
    title: "Expediente de " + viewingExpediente.name,
    onClose: () => setViewingExpediente(null),
    width: 760,
    footer: React.createElement(Btn, {
      onClick: () => setViewingExpediente(null)
    }, "Cerrar")
  }, React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14,
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 6
    }
  }, viewingExpediente.sex ? React.createElement("div", null, React.createElement("b", null, "Sexo: "), viewingExpediente.sex) : null, viewingExpediente.birth_date ? React.createElement("div", null, React.createElement("b", null, "Nacimiento: "), CB.fmtDate(viewingExpediente.birth_date)) : null, viewingExpediente.height_cm ? React.createElement("div", null, React.createElement("b", null, "Estatura: "), viewingExpediente.height_cm, " cm") : null, viewingExpediente.weight_kg ? React.createElement("div", null, React.createElement("b", null, "Peso: "), viewingExpediente.weight_kg, " kg") : null, viewingExpediente.goal ? React.createElement("div", null, React.createElement("b", null, "Objetivo: "), viewingExpediente.goal) : null, viewingExpediente.activity_level ? React.createElement("div", null, React.createElement("b", null, "Actividad: "), viewingExpediente.activity_level) : null), React.createElement(DTExpediente, {
    client: viewingExpediente,
    coachId: coachId
  })) : null;

  return React.createElement("div", {
    "data-screen-label": "Admin · Seguimiento"
  }, React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
      flexWrap: 'wrap'
    }
  }, React.createElement(PageHead, {
    title: "Seguimiento",
    sub: "Mensajes de todos los clientes"
  }), React.createElement(Btn, {
    variant: "outline",
    onClick: () => setBroadcastOpen(true)
  }, "📢 Mandar aviso a todos")), broadcastModal, expedienteModal, alertsSection, pendingSignupsSection, messagesSection, checkinsSection, adherenceSection);
}
/* ── Errores de la app (los reportan los celulares; solo el coach los ve) ── */
function AppErrorsCard() {
  // items: undefined = cargando · null = no se pudo leer · [] = no hay errores · [...] = lista
  const [items, setItems] = React.useState(undefined);
  const [openId, setOpenId] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const load = React.useCallback(() => {
    setBusy(true);
    window.CBS.listAppErrors(40).then(r => {
      setItems(r);
      setBusy(false);
    }, () => {
      setItems(null);
      setBusy(false);
    });
  }, []);
  React.useEffect(() => {
    load();
  }, [load]);
  const clearAll = () => {
    if (!window.confirm('¿Borrar todos los errores registrados? Ya no se podrán consultar.')) return;
    setBusy(true);
    window.CBS.clearAppErrors().then(() => load(), () => setBusy(false));
  };
  const fmt = iso => {
    try {
      return new Date(iso).toLocaleString('es-MX', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  };
  const weekAgo = Date.now() - 7 * 86400000;
  const recent = Array.isArray(items) ? items.filter(r => new Date(r.created_at).getTime() >= weekAgo).length : 0;
  const btn = {
    border: '1px solid ' + cbColors.zinc200,
    background: cbColors.cardBg,
    color: cbColors.zinc700,
    borderRadius: 10,
    padding: '7px 14px',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit'
  };
  let status;
  if (items === undefined) status = ['Cargando…', cbColors.zinc500];else if (items === null) status = ['No se pudo leer el registro. Si es la primera vez, falta correr el SQL de “app_errors” en Supabase.', '#b45309'];else if (items.length === 0) status = ['✓ Sin errores registrados', cbColors.emerald600];else status = [recent + (recent === 1 ? ' error' : ' errores') + ' en los últimos 7 días · ' + items.length + ' guardados', recent > 0 ? '#b45309' : cbColors.zinc500];
  return /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Errores de la app"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      lineHeight: 1.45,
      marginBottom: 10
    }
  }, "Lo que truena en los celulares de tus pacientes y en el tuyo. No incluye problemas de señal."), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      fontWeight: 700,
      color: status[1],
      marginBottom: Array.isArray(items) && items.length ? 10 : 0
    }
  }, status[0]), Array.isArray(items) && items.length > 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      maxHeight: 420,
      overflowY: 'auto'
    }
  }, items.map(r => {
    const open = openId === r.id;
    return /*#__PURE__*/React.createElement("div", {
      key: r.id,
      onClick: () => setOpenId(open ? null : r.id),
      style: {
        background: cbColors.zinc50,
        border: '1px solid ' + cbColors.zinc200,
        borderRadius: 12,
        padding: '10px 12px',
        cursor: 'pointer'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        gap: 8,
        fontSize: 11.5,
        color: cbColors.zinc500,
        marginBottom: 3
      }
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.who || (r.role === 'coach' ? 'Tú (coach)' : 'Sin nombre')), r.role ? ' · ' + r.role : ''), /*#__PURE__*/React.createElement("span", null, fmt(r.created_at))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        color: cbColors.zinc700,
        wordBreak: 'break-word',
        lineHeight: 1.4
      }
    }, r.message), r.where_at ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400,
        marginTop: 2,
        wordBreak: 'break-all'
      }
    }, r.where_at) : null, open ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 8,
        paddingTop: 8,
        borderTop: '1px solid ' + cbColors.zinc200,
        fontSize: 11,
        color: cbColors.zinc500,
        lineHeight: 1.5,
        wordBreak: 'break-word'
      }
    }, /*#__PURE__*/React.createElement("div", null, "Tipo: ", r.kind, " · App instalada: ", r.standalone ? 'sí' : 'no', " · Versión: ", r.app_build || '—'), /*#__PURE__*/React.createElement("div", null, "Pantalla: ", r.route || '—'), /*#__PURE__*/React.createElement("div", null, "Teléfono: ", r.user_agent || '—'), r.stack ? /*#__PURE__*/React.createElement("pre", {
      style: {
        margin: '6px 0 0',
        whiteSpace: 'pre-wrap',
        fontSize: 10.5,
        fontFamily: 'ui-monospace, monospace'
      }
    }, r.stack) : null) : null);
  })) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: load,
    disabled: busy,
    style: btn
  }, busy ? 'Actualizando…' : 'Actualizar'), Array.isArray(items) && items.length > 0 ? /*#__PURE__*/React.createElement("button", {
    onClick: clearAll,
    disabled: busy,
    style: btn
  }, "Borrar todos") : null));
}
function AdmConfig({
  user,
  coachId,
  refresh,
  onLogout
}) {
  const [stats, setStats] = React.useState(null);
  React.useEffect(() => {
    Promise.all([window.CBS.listPatients(coachId), window.CB_SUPA.from('workout_logs').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', coachId), window.CB_SUPA.from('programs').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', coachId), window.CB_SUPA.from('nutrition_plans').select('id', {
      count: 'exact',
      head: true
    }).eq('coach_id', coachId)]).then(([patients, sessions, programs, plans]) => {
      setStats({
        active: (patients || []).filter(p => p.status === 'active').length,
        total: (patients || []).length,
        sessions: sessions.count || 0,
        programs: programs.count || 0,
        plans: plans.count || 0
      });
    });
  }, [coachId]);
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Configuraci\xF3n",
    style: {
      maxWidth: 640
    }
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Configuraci\xF3n"
  }), /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Perfil del coach"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      marginBottom: stats ? 16 : 0
    }
  }, /*#__PURE__*/React.createElement(Avatar, {
    text: user.avatar,
    size: 52
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 15
    }
  }, user.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, user.email))), stats ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
      gap: 10,
      marginTop: 14,
      paddingTop: 14,
      borderTop: '1px solid ' + cbColors.zinc100
    }
  }, [['👥', stats.active, 'Pacientes activos'], ['📋', stats.total, 'Pacientes totales'], ['🏋️', stats.sessions, 'Sesiones registradas'], ['📅', stats.programs, 'Programas creados'], ['🥗', stats.plans, 'Planes nutricionales']].map(([icon, val, label]) => /*#__PURE__*/React.createElement("div", {
    key: label,
    style: {
      textAlign: 'center',
      background: cbColors.zinc50,
      borderRadius: 12,
      padding: '12px 8px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20
    }
  }, icon), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 22,
      fontWeight: 800,
      color: cbColors.emerald600,
      margin: '4px 0'
    }
  }, val), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10.5,
      color: cbColors.zinc400,
      lineHeight: 1.3
    }
  }, label)))) : null), /*#__PURE__*/React.createElement(AppErrorsCard, null), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Sesi\xF3n"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: cbColors.cardBg,
      color: cbColors.zinc700,
      borderRadius: 12,
      padding: '10px 18px',
      fontSize: 13.5,
      fontWeight: 600,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "\u23FB Cerrar sesi\xF3n"))));
}
/* ── Facturación (seguimiento manual de pagos, sin cobro dentro de la app) ── */
const BILLING_FREQ_LABEL = {
  mensual: 'Mensual',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  anual: 'Anual'
};
function billingStatusOf(r) {
  if (r.manual_freeze) return { tone: 'error', label: 'Congelada (manual)' };
  if (!r.next_due_date) return { tone: 'neutral', label: 'Sin configurar' };
  if (r.next_due_date < CB.TODAY) return { tone: 'error', label: 'Congelada' };
  if (r.next_due_date <= CB.addDays(CB.TODAY, 7)) return { tone: 'warning', label: 'Vence pronto' };
  return { tone: 'success', label: 'Al corriente' };
}
function fmtMoney(n) {
  if (n === null || n === undefined || n === '') return '—';
  return '$' + Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 });
}
const BILLING_EVENT_LABEL = {
  freeze: '❄️ Congelada manualmente',
  unfreeze: '✅ Descongelada',
  payment: '💵 Pago registrado',
  plan_updated: '⚙️ Plan de facturación actualizado'
};
const BILLING_EVENT_COLOR = {
  freeze: cbColors.red700,
  unfreeze: cbColors.emerald600,
  payment: cbColors.amber600,
  plan_updated: cbColors.zinc400
};
function fmtEventDateTime(iso) {
  const d = new Date(iso);
  return CB.fmtDate(iso.slice(0, 10)) + ' · ' + d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}
function AdmFacturacion({
  coachId
}) {
  const [rows, setRows] = React.useState(null);
  const [planForm, setPlanForm] = React.useState(null);
  const [payForm, setPayForm] = React.useState(null);
  const [historyFor, setHistoryFor] = React.useState(null);
  const [historyEvents, setHistoryEvents] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [q, setQ] = React.useState('');
  const load = () => window.CBS.listBilling(coachId).then(setRows);
  // Historial de congelar/descongelar/pagos -- antes, si el coach creía haber
  // hecho un cambio y no se guardó, no había forma de saberlo desde la app
  // (caso Edith, 2026-12-29: hubo que revisar directo en la base de datos).
  const openHistory = async r => {
    setHistoryFor(r);
    setHistoryEvents(null);
    setHistoryEvents(await window.CBS.listBillingEvents(r.id));
  };
  React.useEffect(() => {
    load();
  }, [coachId]);
  const savePlan = async () => {
    setErr('');
    setBusy(true);
    const res = await window.CBS.setBillingPlan(planForm.id, planForm.frequency, planForm.amount === '' ? null : Number(planForm.amount));
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setPlanForm(null);
    load();
  };
  const savePayment = async () => {
    if (!payForm.paid_at) {
      setErr('Falta la fecha de pago');
      return;
    }
    setErr('');
    setBusy(true);
    const res = await window.CBS.registerPayment(payForm.id, payForm.paid_at, payForm.amount === '' ? null : Number(payForm.amount), payForm.method || null, payForm.note || null);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setPayForm(null);
    load();
  };
  if (rows === null) return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Facturaci\xF3n"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Facturaci\xF3n"
  }), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…")));
  const toggleFreeze = async r => {
    setErr('');
    setBusy(true);
    const res = await window.CBS.setManualFreeze(r.id, !r.manual_freeze);
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    load();
  };
  const filtered = rows.filter(r => !q || r.name.toLowerCase().includes(q.toLowerCase()));
  const frozenCount = rows.filter(r => r.manual_freeze || (r.next_due_date && r.next_due_date < CB.TODAY)).length;
  const soonCount = rows.filter(r => !r.manual_freeze && r.next_due_date && r.next_due_date >= CB.TODAY && r.next_due_date <= CB.addDays(CB.TODAY, 7)).length;
  const okCount = rows.filter(r => !r.manual_freeze && r.next_due_date && r.next_due_date > CB.addDays(CB.TODAY, 7)).length;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Facturaci\xF3n"
  }, /*#__PURE__*/React.createElement(PageHead, {
    title: "Facturaci\xF3n",
    sub: "Seguimiento de pagos por paciente — aqu\xED no se cobra, solo se registra"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
      gap: 12,
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(Stat, {
    icon: "❄️",
    value: frozenCount,
    label: "Congeladas",
    tone: cbColors.red100
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: "⏳",
    value: soonCount,
    label: "Vencen pronto",
    tone: cbColors.amber100
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: "✅",
    value: okCount,
    label: "Al corriente",
    tone: cbColors.emerald50
  })), /*#__PURE__*/React.createElement(TextInput, {
    value: q,
    onChange: e => setQ(e.target.value),
    placeholder: "🔍 Buscar paciente…",
    style: {
      marginBottom: 14,
      maxWidth: 320
    }
  }), rows.length === 0 ? /*#__PURE__*/React.createElement(Empty, {
    icon: "💳",
    title: "Todav\xEDa no tienes pacientes",
    sub: "En cuanto agregues clientes vas a poder configurar su facturaci\xF3n aqu\xED."
  }) : filtered.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13.5
    }
  }, "No se encontr\xF3 ning\xFAn paciente con ese nombre.") : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, filtered.map(r => {
    const st = billingStatusOf(r);
    return /*#__PURE__*/React.createElement(Card, {
      key: r.id,
      pad: 16
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 12,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14.5
      }
    }, r.name), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc400
      }
    }, r.email)), /*#__PURE__*/React.createElement(Badge, {
      tone: st.tone
    }, st.label)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 18,
        flexWrap: 'wrap',
        marginTop: 12,
        fontSize: 12.5,
        color: cbColors.zinc500
      }
    }, /*#__PURE__*/React.createElement("span", null, "Frecuencia: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.frequency ? BILLING_FREQ_LABEL[r.frequency] : '—')), /*#__PURE__*/React.createElement("span", null, "Monto: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, fmtMoney(r.amount))), /*#__PURE__*/React.createElement("span", null, "\xDAltimo pago: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.last_payment_date ? CB.fmtDate(r.last_payment_date) : '—')), /*#__PURE__*/React.createElement("span", null, "Vence: ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc700
      }
    }, r.next_due_date ? CB.fmtDate(r.next_due_date) : '—'))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        marginTop: 14
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setPlanForm({
        id: r.id,
        name: r.name,
        frequency: r.frequency || 'mensual',
        amount: r.amount === null || r.amount === undefined ? '' : r.amount
      })
    }, "Configurar"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: () => setPayForm({
        id: r.id,
        name: r.name,
        paid_at: CB.TODAY,
        amount: r.amount === null || r.amount === undefined ? '' : r.amount,
        method: '',
        note: ''
      })
    }, "Registrar pago"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: r.manual_freeze ? "outline" : "danger",
      disabled: busy,
      title: r.manual_freeze ? "Quitar el bloqueo manual -- vuelve a depender de su fecha de vencimiento" : "Bloquear su acceso de inmediato, sin importar su fecha de vencimiento",
      onClick: () => toggleFreeze(r)
    }, r.manual_freeze ? "Descongelar" : "Congelar ahora"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "ghost",
      title: "Ver cu\xE1ndo se congel\xF3/descongel\xF3 o se registr\xF3 un pago",
      onClick: () => openHistory(r)
    }, "📋 Historial")));
  })), planForm ? /*#__PURE__*/React.createElement(Modal, {
    title: "Configurar facturaci\xF3n — " + planForm.name,
    onClose: () => {
      setPlanForm(null);
      setErr('');
    },
    width: 420,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => {
        setPlanForm(null);
        setErr('');
      }
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: savePlan,
      disabled: busy
    }, busy ? "Guardando…" : "Guardar"))
  }, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.red,
      fontSize: 13,
      marginBottom: 10
    }
  }, err) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Frecuencia",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']],
    value: planForm.frequency,
    onChange: e => setPlanForm(f => ({
      ...f,
      frequency: e.target.value
    }))
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Monto"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: planForm.amount,
    onChange: e => setPlanForm(f => ({
      ...f,
      amount: e.target.value
    })),
    placeholder: "Opcional"
  }))) : null, payForm ? /*#__PURE__*/React.createElement(Modal, {
    title: "Registrar pago — " + payForm.name,
    onClose: () => {
      setPayForm(null);
      setErr('');
    },
    width: 420,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => {
        setPayForm(null);
        setErr('');
      }
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: savePayment,
      disabled: busy
    }, busy ? "Guardando…" : "Guardar"))
  }, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      color: cbColors.red,
      fontSize: 13,
      marginBottom: 10
    }
  }, err) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de pago",
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: payForm.paid_at,
    onChange: e => setPayForm(f => ({
      ...f,
      paid_at: e.target.value
    }))
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Monto",
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: payForm.amount,
    onChange: e => setPayForm(f => ({
      ...f,
      amount: e.target.value
    })),
    placeholder: "Opcional"
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "M\xE9todo (opcional)",
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: payForm.method,
    onChange: e => setPayForm(f => ({
      ...f,
      method: e.target.value
    })),
    placeholder: "Transferencia, efectivo, tarjeta…"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nota (opcional)"
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: payForm.note,
    onChange: e => setPayForm(f => ({
      ...f,
      note: e.target.value
    })),
    placeholder: "Referencia, comprobante, observaci\xF3n…"
  }))) : null, historyFor ? /*#__PURE__*/React.createElement(Modal, {
    title: "Historial de facturaci\xF3n — " + historyFor.name,
    onClose: () => setHistoryFor(null),
    width: 420,
    footer: /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: () => setHistoryFor(null)
    }, "Cerrar")
  }, historyEvents === null ? /*#__PURE__*/React.createElement("div", {
    style: { padding: 16, textAlign: 'center', color: cbColors.zinc400 }
  }, "Cargando…") : historyEvents.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: { padding: 16, textAlign: 'center', color: cbColors.zinc400, fontSize: 13.5 }
  }, "Todav\xEDa no hay movimientos registrados.") : /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 360, overflowY: 'auto' }
  }, historyEvents.map(ev => /*#__PURE__*/React.createElement("div", {
    key: ev.id,
    style: { borderLeft: '3px solid ' + (BILLING_EVENT_COLOR[ev.event_type] || cbColors.zinc400), paddingLeft: 10 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 13, fontWeight: 600 }
  }, BILLING_EVENT_LABEL[ev.event_type] || ev.event_type), ev.detail ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 12.5, color: cbColors.zinc500 }
  }, ev.detail) : null, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11.5, color: cbColors.zinc400, marginTop: 2 }
  }, fmtEventDateTime(ev.created_at)))))) : null);
}
Object.assign(window, {
  AdminApp,
  PageHead,
  MenuBuilder
});