/* CORBELLA BALANCE — Panel Admin: expediente de cliente
   (programación de nutrición/entreno, analítica de volumen, progreso, seguimiento) */

function ClientDetail({
  clientId,
  coachId,
  onBack,
  refresh,
  initialTab,
  onTabChange
}) {
  const [client, setClient] = React.useState(undefined); // undefined = cargando
  const [tab, setTabState] = React.useState(initialTab || 'resumen');
  const setTab = t => {
    setTabState(t);
    if (onTabChange) onTabChange(t);
  };
  const [edit, setEdit] = React.useState(false);
  const narrow = useCoachNarrow();
  const load = async () => setClient(await window.CBS.getPatient(clientId));
  React.useEffect(() => {
    load();
  }, [clientId]);
  const onSaved = () => {
    load();
    refresh();
  };
  // Mismo filtro que ya usa la app del paciente: "solo entrenamiento" no ve
  // Nutrición, "solo nutrición" no ve Entrenamiento (también del lado coach).
  const svc = client && client.services || 'ambos';
  React.useEffect(() => {
    if (svc === 'nutricion' && tab === 'entreno') setTab('resumen');
    if (svc === 'entreno' && tab === 'nutricion') setTab('resumen');
  }, [svc, tab]);
  if (client === undefined) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  if (!client) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: 'persona',
    title: "No encontramos este cliente",
    sub: "Puede que ya no est\xE9 vinculado.",
    action: /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onBack
    }, "\u2190 Clientes")
  }));
  const user = client;
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": 'Admin · Cliente ' + user.name
  }, cbE("div", {
    style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }
  }, cbE(CoachIconBtn, { icon: 'volver', title: 'Volver a Clientes', size: 40, onClick: onBack }), cbE(Avatar, {
    text: user.avatar, size: 46, tone: client.sex === 'Masculino' ? 'violet' : 'emerald'
  }), cbE("div", { style: { flex: 1, minWidth: 0 } }, cbE("div", { style: { display: 'flex', alignItems: 'center', gap: '4px 10px', flexWrap: 'wrap' } }, cbE("h1", { style: { margin: 0, fontSize: 20, fontWeight: 800 } }, user.name), cbE(Badge, { tone: cbStatusTone(client.status), dot: true }, cbStatusLabel(client.status))), cbE("div", {
    style: { fontSize: 13, color: cbColors.zinc500, marginTop: 2, lineHeight: 1.4 }
  }, [client.goal, CB.ageFrom(client.birthDate) != null ? CB.ageFrom(client.birthDate) + ' años' : null, client.heightCm ? client.heightCm + ' cm' : null, 'desde ' + CB.fmtDate(client.startDate, { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(' · '))), cbE(Btn, {
    variant: "outline", size: "sm", onClick: () => setEdit(true)
  }, "Editar")), cbE(CoachTabs, {
    big: true, style: { marginBottom: 20 }, active: tab, onChange: setTab,
    tabs: [['resumen', 'Resumen', 'hoy'], ['seguimiento', 'Seguimiento', 'mensaje'], ['progreso', 'Progreso', 'progreso'], ['nutricion', 'Nutrición', 'nutricion'], ['entreno', narrow ? 'Entreno' : 'Entrenamiento', 'entreno'], ['habitos', 'Hábitos', 'habitos'], ['expediente', 'Expediente', 'expediente']].map(([id, label, icon]) => ({ id, label, icon })).filter(t => !(svc === 'nutricion' && t.id === 'entreno') && !(svc === 'entreno' && t.id === 'nutricion'))
  }), tab === 'resumen' ? /*#__PURE__*/React.createElement(DTResumen, {
    client: client,
    user: user
  }) : null, tab === 'expediente' ? /*#__PURE__*/React.createElement(DTExpediente, {
    client: client,
    coachId: coachId
  }) : null, tab === 'nutricion' ? /*#__PURE__*/React.createElement(DTNutricion, {
    client: client,
    coachId: coachId,
    refresh: refresh,
    onEditarFicha: () => setEdit(true)
  }) : null, tab === 'entreno' ? /*#__PURE__*/React.createElement(DTEntreno, {
    client: client,
    coachId: coachId,
    refresh: refresh
  }) : null, tab === 'habitos' ? /*#__PURE__*/React.createElement(DTHabitos, {
    client: client,
    coachId: coachId,
    refresh: refresh
  }) : null, tab === 'progreso' ? /*#__PURE__*/React.createElement(DTProgreso, {
    client: client,
    coachId: coachId
  }) : null, tab === 'seguimiento' ? /*#__PURE__*/React.createElement(DTSeguimiento, {
    client: client,
    coachId: coachId,
    refresh: refresh
  }) : null, edit ? /*#__PURE__*/React.createElement(ClientForm, {
    initial: client,
    coachId: coachId,
    onClose: () => setEdit(false),
    onSaved: onSaved
  }) : null);
}

/* ── Resumen ── */
function DTResumen({
  client,
  user
}) {
  const [program, setProgram] = React.useState(undefined);
  const [logs, setLogs] = React.useState([]);
  const [notes, setNotes] = React.useState(client.coachNotes || '');
  const [saving, setSaving] = React.useState(false);
  const [lastWeight, setLastWeight] = React.useState(null);
  const notesTimer = React.useRef(null);
  React.useEffect(() => {
    window.CBS.getActiveProgram(client.id).then(p => {
      setProgram(p);
      if (p) window.CBS.listWorkoutLogs(p.id).then(setLogs);else setLogs([]);
    });
    window.CBS.listWeights(client.id, 30).then(ws => {
      if (ws.length) setLastWeight(ws[ws.length - 1]);
    });
  }, [client.id]);
  const onNotesChange = val => {
    setNotes(val);
    if (notesTimer.current) clearTimeout(notesTimer.current);
    notesTimer.current = setTimeout(async () => {
      setSaving(true);
      await window.CBS.saveCoachNotes(client.id, val);
      setSaving(false);
    }, 1200);
  };
  const byWeek = {};
  logs.forEach(l => {
    const w = l.week_number;
    byWeek[w] = byWeek[w] || {
      tonnage: 0
    };
    (l.sets || []).forEach(s => {
      if (s.weight_kg != null && s.reps != null) byWeek[w].tonnage += s.weight_kg * s.reps;
    });
  });
  const weeks = Object.keys(byWeek).map(Number).sort((a, b) => a - b);
  const lastW = weeks[weeks.length - 1];
  const lastTon = lastW != null ? byWeek[lastW].tonnage : null;
  // La semana a medias no se compara con una completa.
  const [cmpW, cmpPrevW] = cbSemanasComparables(program, logs, weeks);
  const cmpTon = cmpW != null ? byWeek[cmpW].tonnage : null;
  const prevTon = cmpPrevW != null ? byWeek[cmpPrevW].tonnage : null;
  const cambioTon = cmpTon != null && prevTon ? Math.round((cmpTon - prevTon) / prevTon * 100) : null;
  const tonnageData = weeks.map(w => ({
    x: 'S' + w,
    y: Math.round(byWeek[w].tonnage)
  }));
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
      gap: 12,
      marginBottom: 16
    }
  }, /*#__PURE__*/React.createElement(Stat, {
    icon: 'entreno',
    value: program === undefined ? '…' : program ? program.name : 'Sin programa',
    label: (() => {
      if (!program || !program.startDate || !program.weeksTotal) return 'Programa activo';
      const cw = Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal);
      const left = program.weeksTotal - cw;
      return `Semana ${cw} de ${program.weeksTotal}` + (left <= 1 ? ' · por terminar' : ` · quedan ${left}`);
    })()
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'ok',
    value: logs.length,
    label: "Sesiones registradas"
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'peso',
    value: lastTon != null ? (lastTon / 1000).toFixed(1) + ' t' : '—',
    label: "Tonelaje \xFAltima semana",
    delta: cmpW === lastW && cambioTon != null ? (cambioTon >= 0 ? '+' : '') + cambioTon + '%' : null,
    deltaColor: cbColorTonelaje(program, [cmpW, cmpPrevW], cambioTon)
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'persona',
    value: lastWeight ? lastWeight.weightKg + ' kg' : client.weightKg ? client.weightKg + ' kg' : '—',
    label: lastWeight ? 'Peso · ' + CB.fmtDate(lastWeight.date) : 'Peso'
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Tonelaje por semana"), tonnageData.length >= 2 ? /*#__PURE__*/React.createElement(BarChart, {
    data: tonnageData,
    yFmt: v => (v / 1000).toFixed(1) + 't',
    height: 170
  }) : /*#__PURE__*/React.createElement(Empty, {
    icon: 'progreso',
    title: "Todav\xEDa no hay suficientes semanas registradas",
    sub: "Aparece en cuanto el paciente registre sesiones en al menos 2 semanas distintas."
  })), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Expediente"), /*#__PURE__*/React.createElement("table", {
    style: {
      fontSize: 13.5,
      borderCollapse: 'collapse',
      width: '100%'
    }
  }, /*#__PURE__*/React.createElement("tbody", null, [['Correo', user.email], ['Sexo', client.sex], ['Actividad', client.activity], ['Programa activo', program ? program.name : '—']].map(r => /*#__PURE__*/React.createElement("tr", {
    key: r[0]
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '6px 0',
      color: cbColors.zinc400,
      width: 130
    }
  }, r[0]), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '6px 0',
      fontWeight: 600
    }
  }, r[1]))))), client.notes ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10,
      background: cbColors.amber100,
      borderRadius: 12,
      padding: '10px 14px',
      fontSize: 13,
      color: cbColors.amber700
    }
  }, client.notes) : null), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, saving ? 'Guardando…' : 'Solo tú puedes ver esto')
  }, "Notas privadas del coach"), /*#__PURE__*/React.createElement(TextArea, {
    rows: 5,
    value: notes,
    onChange: e => onNotesChange(e.target.value),
    placeholder: "Observaciones cl\xEDnicas, contexto personal, recordatorios\u2026",
    style: {
      width: '100%',
      fontSize: 13
    }
  }))));
}

/* ── Nutrición (programación) ── */
function DTNutricion({
  client,
  coachId,
  refresh,
  onEditarFicha
}) {
  const [plans, setPlans] = React.useState(null);
  const [editing, setEditing] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [registros, setRegistros] = React.useState([]); // comidas registradas en los últimos 30 días
  const load = async () => {
    const ps = await window.CBS.listNutritionPlans(client.id);
    const menus = await window.CBS.listMenus();
    for (const p of ps) {
      p.meals = await window.CBS.getNutritionPlanWithMeals(p.id, menus);
    }
    setPlans(ps);
    window.CBS.getNutritionLogsRange(client.id, cbAdherenciaDesde(), CB.TODAY).then(setRegistros);
  };
  React.useEffect(() => {
    load();
  }, [client.id]);
  const newPlan = () => setEditing({
    id: null,
    name: 'Nuevo plan',
    status: 'draft',
    startDate: CB.TODAY,
    endDate: CB.addDays(CB.TODAY, 56),
    kcal: 2000,
    protein: 120,
    carbs: 220,
    fat: 60,
    waterMl: 2500,
    steps: null,
    notes: '',
    meals: [{
      id: CB.uid(),
      name: 'Desayuno',
      time: '8:00',
      options: []
    }, {
      id: CB.uid(),
      name: 'Comida',
      time: '14:00',
      options: []
    }, {
      id: CB.uid(),
      name: 'Cena',
      time: '20:00',
      options: []
    }]
  });
  const activate = async p => {
    setBusy(true);
    await window.CBS.activateNutritionPlan(p.id, client.id, coachId);
    setBusy(false);
    load();
  };
  const del = async p => {
    if (!window.confirm('¿Eliminar este plan nutricional?')) return;
    setBusy(true);
    await window.CBS.deleteNutritionPlan(p.id);
    setBusy(false);
    load();
  };
  if (editing) return /*#__PURE__*/React.createElement(PlanEditor, {
    plan: editing,
    client: client,
    coachId: coachId,
    anterior: plans && plans[0] || null,
    onEditarFicha: onEditarFicha,
    onClose: () => {
      setEditing(null);
      load();
    }
  });
  if (plans === null) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  const adh = cbAdherenciaPlan(plans.find(p => p.status === 'active'), registros);
  const porDia = {};
  registros.forEach(l => { porDia[l.date] = (porDia[l.date] || 0) + 1; });
  const diasConRegistro = Object.keys(porDia).length;
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'flex-end',
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    onClick: newPlan
  }, "+ Nuevo plan nutricional")), registros.length > 0 || adh.plan ? /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Adherencia nutricional \xB7 \xFAltimos 30 d\xEDas"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 20,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 36,
      fontWeight: 800,
      color: cbAdherenciaColor(adh.plan ? adh.pct : null)
    }
  }, cbAdherenciaTexto(adh.plan ? adh.pct : null)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, adh.plan ? adh.hechas + ' de ' + adh.tocaban + ' comidas del plan' : 'Sin plan activo')), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      display: 'flex',
      gap: 3,
      flexWrap: 'wrap'
    }
  }, Array.from({
    length: 30
  }).map((_, i) => {
    const date = CB.addDays(CB.TODAY, -(29 - i));
    const comidas = porDia[date];
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      title: date,
      style: {
        width: 18,
        height: 18,
        borderRadius: 4,
        background: comidas ? comidas >= 3 ? cbColors.ok500 : cbColors.ok200 : cbColors.zinc100
      }
    });
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 10,
      height: 10,
      borderRadius: 3,
      background: cbColors.ok500,
      marginRight: 4
    }
  }), "3+ comidas registradas", /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 10,
      height: 10,
      borderRadius: 3,
      background: cbColors.ok200,
      marginLeft: 12,
      marginRight: 4
    }
  }), "1\u20132 comidas", /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 10,
      height: 10,
      borderRadius: 3,
      background: cbColors.zinc100,
      marginLeft: 12,
      marginRight: 4
    }
  }), "Sin registro", /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 4 }
  }, 'Registró algo ' + diasConRegistro + ' de 30 días.'))) : null, !plans.length ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: 'nutricion',
    title: "Sin planes",
    sub: "Crea el primer plan nutricional para este cliente.",
    action: /*#__PURE__*/React.createElement(Btn, {
      onClick: newPlan
    }, "+ Crear plan")
  })) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, plans.map(p => {
    const tot = {
      kcal: p.kcal || 0,
      protein: p.protein || 0,
      carbs: p.carbs || 0,
      fat: p.fat || 0
    };
    return /*#__PURE__*/React.createElement(Card, {
      key: p.id
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 10,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 15
      }
    }, p.name), /*#__PURE__*/React.createElement(Badge, {
      tone: p.status === 'active' ? 'success' : p.status === 'draft' ? 'warning' : 'neutral',
      dot: true
    }, p.status === 'active' ? 'Activo' : p.status === 'draft' ? 'Borrador' : 'Archivado')), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12.5,
        color: cbColors.zinc500,
        marginTop: 3
      }
    }, CB.fmtDate(p.startDate), " \u2013 ", CB.fmtDate(p.endDate), " \xB7 ", (p.meals || []).length, " comidas/d\xEDa")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, p.status !== 'active' ? /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: () => activate(p),
      disabled: busy
    }, "Activar") : null, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setEditing(JSON.parse(JSON.stringify(p)))
    }, "Editar"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "ghost",
      onClick: () => del(p),
      disabled: busy
    }, cbE(CbIcon, { name: 'borrar', size: 16 })))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 18,
        marginTop: 12,
        flexWrap: 'wrap',
        fontSize: 13
      }
    }, [['Objetivo', (p.kcal || 0) + ' kcal', cbColors.zinc900], ['Proteína', (p.protein || 0) + ' g', MACRO_COLORS.protein], ['Carbs', (p.carbs || 0) + ' g', MACRO_COLORS.carbs], ['Grasa', (p.fat || 0) + ' g', MACRO_COLORS.fat]].map(x => /*#__PURE__*/React.createElement("div", {
      key: x[0]
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, x[0]), /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 800,
        color: x[2]
      }
    }, x[1])))));
  })));
}

/* ── Dietocálculo: fórmulas de GEB y factores de actividad ── */
const ACT_FACTORS = [{
  id: 'Sedentaria',
  desc: 'No realiza actividad física',
  F: 1.2,
  M: 1.2
}, {
  id: 'Ligera',
  desc: '3 h/semana de actividad',
  F: 1.56,
  M: 1.55
}, {
  id: 'Moderada',
  desc: '6 h/semana de actividad',
  F: 1.64,
  M: 1.78
}, {
  id: 'Intensa',
  desc: '4–5 h/día de actividad',
  F: 1.82,
  M: 2.1
}];
function bmrFAO(w, age, male) {
  if (male) {
    if (age < 3) return 60.9 * w - 54;
    if (age < 10) return 22.7 * w + 495;
    if (age < 18) return 17.5 * w + 651;
    if (age < 30) return 15.3 * w + 679;
    if (age < 60) return 11.6 * w + 879;
    return 13.5 * w + 487;
  }
  if (age < 3) return 61 * w - 51;
  if (age < 10) return 22.5 * w + 499;
  if (age < 18) return 12.2 * w + 746;
  if (age < 30) return 14.7 * w + 496;
  if (age < 60) return 8.7 * w + 829;
  return 10.5 * w + 596;
}
function bmrSchofield(w, age, male) {
  if (male) {
    if (age < 3) return 59.512 * w - 30.4;
    if (age < 10) return 22.706 * w + 504.3;
    if (age < 18) return 17.686 * w + 658.2;
    if (age < 30) return 15.057 * w + 692.2;
    if (age < 60) return 11.472 * w + 873.1;
    return 11.711 * w + 587.7;
  }
  if (age < 3) return 58.317 * w - 31.1;
  if (age < 10) return 20.315 * w + 485.9;
  if (age < 18) return 13.384 * w + 692.6;
  if (age < 30) return 14.818 * w + 486.6;
  if (age < 60) return 8.126 * w + 845.6;
  return 9.082 * w + 658.5;
}
/* ── Cálculo por partes: vida diaria + actividades ──
   Alternativa a los niveles generales (ACT_FACTORS), que se conservan. Solo se usa cuando
   calc.metodo === 'partes'; los planes guardados sin ese campo se calculan igual que siempre.
   gasto = reposo × factor de vida diaria + (MET − factor) × kg × horas activas ÷ 7
   Los factores de vida diaria, el % activo de las clases y qué valor es suave/media/fuerte son
   una propuesta por validar: por eso el factor y el % se editan en cada plan. Cada plan guarda
   sus propios números (met, act, diaF), así que cambiar esta lista no mueve planes ya hechos.
   MET: Compendium of Physical Activities 2024 (pacompendium.com), sin modificar. */
const CB_VIDA_DIARIA = [
  { id: 'sentado', no: 'Sentado', f: 1.45, d: 'Oficina, estudia, maneja' },
  { id: 'mixto', no: 'Mixto', f: 1.55, d: 'Oficina, pero camina bastante' },
  { id: 'pie', no: 'De pie', f: 1.65, d: 'Ventas, docencia, cocina' },
  { id: 'fisico', no: 'Trabajo físico', f: 1.8, d: 'Obra, campo, carga' }
];
const CB_INTENSIDAD = ['Suave', 'Media', 'Fuerte'];
const CB_INTENSIDAD_PISTA = ['Puede platicar sin problema.', 'Habla en frases cortas.', 'Casi no puede hablar.'];
const CB_CLASE_ACTIVO = [50, 60, 70];
const CB_ACT_COMUNES = ['pesas', 'cardio', 'correr', 'bici', 'box', 'muay'];
// [id, nombre, grupo, MET suave/media/fuerte (null = sin valor publicado), opciones]
// c: clase con pausas · n: nombres propios de intensidad · h: pistas · b: palabras para buscar · e: aviso
const CB_ACTIVIDADES = [
['pesas','Pesas','Fuerza',[3.5,5,6],{n:['Normal','Pesado','Muy intenso'],h:['8 a 15 repeticiones con descansos. Lo más común.','Sentadilla, peso muerto y básicos pesados casi toda la sesión.','Pesas vigorosas, casi sin descanso.'],b:'gym gimnasio musculacion hipertrofia'}],
['cardio','Cardio de gimnasio','Cardio',[3.8,5,9],{h:['Caminadora a paso normal. Puede platicar.','Elíptica o similar; habla en frases cortas.','Elíptica fuerte; casi no puede hablar.'],b:'caminadora eliptica'}],
['correr','Correr','Cardio',[7.5,9.3,11],{h:['Trote cómodo; puede platicar.','Cerca de 10 km/h (6 min por km).','Cerca de 11 km/h o más (5:20 min por km).'],b:'running trote carrera'}],
['bici','Bicicleta','Cardio',[6.8,8,10],{h:['16 a 19 km/h, paseo.','19 a 22 km/h.','22 a 26 km/h, rápido.'],b:'ruta ciclismo'}],
['box','Box, clase','Combate',[5.8,7.8,9.3],{c:1,h:['Costal y técnica.','Costal con sparring ligero.','Rounds simulados, ritmo de pelea.'],b:'boxeo'}],
['muay','Muay Thai o kickboxing, clase','Combate',[5.3,7.3,10.3],{c:1,h:['Técnica lenta o principiante.','Clase normal de kickboxing.','Ritmo sostenido de golpeo.'],b:'mma artes marciales'}],
['circ','Circuito de pesas o superseries','Fuerza',[null,5.8],{b:'crossfit funcional'}],
['cali','Calistenia','Fuerza',[2.8,3.8,7.5],{b:'peso corporal lagartijas dominadas'}],
['kett','Pesa rusa (kettlebell)','Fuerza',[null,7.5,9.8],{h:['','Circuito.','Swings continuos.']}],
['hiit','Intervalos (HIIT)','Cardio',[null,7,11],{b:'crossfit tabata funcional'}],
['elip','Elíptica','Cardio',[null,5,9],{}],['fija','Bicicleta fija','Cardio',[5,6.8,8],{b:'estatica'}],['spin','Spinning, clase','Cardio',[null,null,9],{b:'indoor cycling'}],
['mtb','Bicicleta de montaña','Cardio',[null,8.5,14],{b:'mtb'}],['escal','Escaladora','Cardio',[null,null,9.3],{b:'stairmaster escaleras'}],['remo','Remo en máquina','Cardio',[5,7.5,11],{}],['cuerda','Saltar la cuerda','Cardio',[8.3,11.8,12.3],{b:'soga reata'}],
['caminata','Caminata como ejercicio','Cardio',[3.8,4.8,5.5],{h:['Paso normal.','Paso rápido.','Muy rápido, casi trote.'],b:'caminar'}],['mix','Trotar y caminar','Cardio',[6],{b:'correr running principiante'}],['send','Senderismo','Cardio',[5.3,6,7.8],{b:'hiking cerro montaña'}],['esc','Subir escaleras','Cardio',[4.5,6.8,9.3],{}],['pista','Atletismo, entrenamiento de pista','Cardio',[null,null,10],{b:'correr velocidad'}],
['nat','Natación','Agua',[5.8,8,9.8],{b:'nadar alberca'}],['aqua','Aquaeróbics','Agua',[null,5.5,7.5],{b:'alberca'}],['polo','Waterpolo','Agua',[null,null,10],{}],['kay','Kayak','Agua',[null,5],{}],['sup','Paddle surf','Agua',[null,6.5],{b:'tabla sup'}],
['spar','Sparring o combate','Combate',[null,7.8,12.3],{c:1,h:['','Sparring de práctica.','Pelea en el ring.'],b:'box muay thai pelea mma'}],['tkd','Karate o taekwondo, clase','Combate',[5.3,null,10.3],{c:1,b:'artes marciales tkd'}],['judo','Judo, clase','Combate',[null,null,11.3],{c:1}],['lucha','Lucha','Combate',[null,6],{c:1,b:'olimpica'}],['bjj','Jiu-jitsu, clase','Combate',[null,6],{c:1,b:'bjj mma grappling',e:'El Compendio no trae jiu-jitsu. Uso el valor de lucha; puede quedarse corto.'}],['esg','Esgrima','Combate',[null,6,9.8],{c:1}],
['fut','Futbol','Deportes',[null,7,9.5],{h:['','Cascarita.','Partido en serio.'],b:'soccer'}],['bas','Basquetbol','Deportes',[6,7.5,8],{b:'basket'}],['vol','Voleibol','Deportes',[3,4,6],{}],['vplaya','Voleibol de playa','Deportes',[null,8],{}],['ten','Tenis','Deportes',[5,6.8,8],{}],['pad','Pádel','Deportes',[null,4.5,6],{e:'El Compendio no trae pádel. Uso el valor de tenis en dobles.'}],['squ','Squash','Deportes',[null,7.3,12],{}],['raq','Ráquetbol','Deportes',[null,7,10],{}],['bad','Bádminton','Deportes',[5.5,7,9],{}],['beis','Beisbol o softbol','Deportes',[4,5],{}],['hand','Handball','Deportes',[null,8],{b:'balonmano'}],['ame','Futbol americano o tocho','Deportes',[4,8],{b:'flag'}],['rug','Rugby','Deportes',[null,6.3,8.3],{}],['escl','Escalada','Deportes',[5.8,8,8.8],{b:'boulder'}],['pat','Patinaje en línea','Deportes',[null,7.5,9.8],{b:'patines'}],['golf','Golf','Deportes',[3.5,4.5],{h:['En carrito.','Caminando.']}],['ping','Ping pong','Deportes',[4],{b:'tenis de mesa'}],['gim','Gimnasia','Deportes',[null,3.8],{}],
['aer','Aeróbics o zumba','Baile y movilidad',[4.8,7.3,8],{b:'baile step',h:['Bajo impacto.','Clase normal.','Alto impacto.']}],['sal','Salsa','Baile y movilidad',[null,4.8,6.3],{b:'baile bachata'}],['bal','Ballet','Baile y movilidad',[null,5,6.8],{b:'danza'}],['jazz','Jazz o danza moderna','Baile y movilidad',[null,5],{b:'baile'}],['folk','Danza folclórica','Baile y movilidad',[null,5,9.8],{b:'baile'}],['yoga','Yoga','Baile y movilidad',[2.3,2.7,4],{h:['Clase general.','Vinyasa.','Power yoga.']}],['pil','Pilates','Baile y movilidad',[1.8,2.8],{}]
].map(([id, no, g, m, o]) => ({ id, no, g, m, ...o }));
const cbNum = (v, min, max) => Math.min(max, Math.max(min, parseFloat(v) || 0));
function cbFactorDia(c) {
  const f = parseFloat(c.diaF);
  if (f >= 1 && f <= 3) return f;
  return (CB_VIDA_DIARIA.find(d => d.id === c.dia) || CB_VIDA_DIARIA[0]).f;
}
// kcal que agrega cada actividad por encima de lo que ya gastaría en ese rato.
function cbEntrenoKcal(c, kg) {
  const f = cbFactorDia(c);
  const filas = (c.acts || []).map(x => {
    const horas = cbNum(x.s, 0, 21) * cbNum(x.m, 0, 480) / 60;
    const activas = x.act == null ? horas : horas * cbNum(x.act, 0, 100) / 100;
    const semana = Math.max(0, (parseFloat(x.met) || 0) - f) * (kg || 0) * activas;
    return { horas, activas, sesion: cbNum(x.s, 0, 21) ? semana / cbNum(x.s, 0, 21) : 0, dia: semana / 7 };
  });
  return { filas, horas: filas.reduce((a, r) => a + r.horas, 0), dia: filas.reduce((a, r) => a + r.dia, 0) };
}
function cbNuevaActividad(id, l, s, m) {
  const a = CB_ACTIVIDADES.find(x => x.id === id);
  if (l == null) l = id === 'pesas' ? 0 : a.m[1] != null ? 1 : a.m.findIndex(v => v != null);
  return { a: id, no: a.no, l, met: a.m[l], s: s || 3, m: m || (a.c || id === 'pesas' ? 60 : 30), ...(a.c ? { act: CB_CLASE_ACTIVO[l] } : {}) };
}
// Suma una diferencia de kcal a la calculadora, para que recalcular no la borre.
const cbCalcConKcal = (c, dif) => c.formula === 'kcal/día (manual)' ? { ...c, manualKcal: (parseInt(c.manualKcal) || 0) + dif } : { ...c, adjustKcal: (parseInt(c.adjustKcal) || 0) + dif };
function CalcPorPartes({ calc, setCalc, kg, edad }) {
  const h = React.createElement;
  const [abierto, setAbierto] = React.useState(false);
  const [q, setQ] = React.useState('');
  const [quitada, setQuitada] = React.useState(null);
  const acts = calc.acts || [];
  const ent = cbEntrenoKcal(calc, kg);
  const chico = { fontSize: 12, color: cbColors.zinc500, lineHeight: 1.4 };
  const titulo = { fontSize: 12, fontWeight: 600, color: cbColors.zinc500, marginBottom: 6 };
  const opcion = on => ({ textAlign: 'left', border: '1px solid ' + (on ? cbColors.emerald500 : cbColors.zinc200), background: on ? cbColors.emerald50 : cbColors.cardBg, color: on ? cbColors.emerald700 : cbColors.zinc700, borderRadius: 12, padding: '8px 11px', minHeight: 44, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 });
  const cambiar = (i, patch) => setCalc({ acts: acts.map((x, j) => j === i ? { ...x, ...patch } : x) });
  const agregar = nuevas => { setCalc({ acts: [...acts, ...nuevas] }); setAbierto(false); setQ(''); setQuitada(null); };
  const quitar = i => { setQuitada({ i, x: acts[i] }); setCalc({ acts: acts.filter((_, j) => j !== i) }); };
  const busca = cbTextoPlano(q).trim();
  const lista = CB_ACTIVIDADES.filter(a => busca ? cbTextoPlano(a.no + ' ' + (a.b || '')).includes(busca) : !CB_ACT_COMUNES.includes(a.id));
  const avisos = [];
  if (edad != null && edad < 18) avisos.push('El cálculo por partes es para adultos. En menores de 18 usa el nivel general o kcal manual.');
  if (calc.dia && calc.dia !== 'sentado' && acts.some(x => x.a === 'caminata')) avisos.push('Cuenta la caminata una sola vez: aquí va solo la que hace como ejercicio. La del trabajo ya está en su vida diaria.');
  if (ent.horas > 20) avisos.push('Son más de 20 horas de entrenamiento por semana. Revisa sesiones y minutos.');
  return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
    h('div', null, h('div', { style: titulo }, '¿Cómo es su día, sin contar el ejercicio?'),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 } }, CB_VIDA_DIARIA.map(d => {
        const on = (calc.dia || 'sentado') === d.id;
        return h('button', { key: d.id, type: 'button', 'aria-pressed': on, onClick: () => setCalc({ dia: d.id, diaF: d.f }), style: opcion(on) },
          d.no + ' ×' + (on ? cbFactorDia(calc) : d.f), h('div', { style: { fontSize: 11, fontWeight: 400, color: cbColors.zinc500 } }, d.d));
      }))),
    h(Field, { label: 'Factor de vida diaria (editable)' }, h(NumInput, { value: calc.diaF ?? '', step: '0.05', min: 1, max: 3, onChange: e => setCalc({ diaF: e.target.value }), style: { maxWidth: 120 } })),
    h('div', null, h('div', { style: titulo }, '¿Qué entrena?'),
      h('div', { style: chico }, 'Sesiones por semana y minutos por sesión. Si entrena dos veces al día, son más sesiones.'),
      acts.length ? null : h('div', { style: { ...chico, marginTop: 8, fontWeight: 600 } }, 'Sin entrenamiento agregado.'),
      acts.map((x, i) => {
        const a = CB_ACTIVIDADES.find(y => y.id === x.a);
        const r = ent.filas[i];
        const niveles = a ? a.m.map((v, l) => v == null ? null : l).filter(l => l != null) : [];
        return h('div', { key: i, 'data-actividad': x.a, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 14, padding: 12, marginTop: 8 } },
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 } }, h('b', { style: { fontSize: 14 } }, x.no),
            h('button', { type: 'button', 'aria-label': 'Quitar ' + x.no, onClick: () => quitar(i), style: { border: 0, background: 'none', color: cbColors.zinc500, textDecoration: 'underline', fontFamily: 'inherit', fontSize: 12.5, minHeight: 44, minWidth: 44, cursor: 'pointer' } }, 'Quitar')),
          niveles.length > 1 ? h('div', { role: 'group', 'aria-label': 'Intensidad de ' + x.no, style: { display: 'flex', gap: 6 } }, niveles.map(l => h('button', { key: l, type: 'button', 'aria-pressed': x.l === l,
            onClick: () => cambiar(i, { l, met: a.m[l], ...(a.c ? { act: CB_CLASE_ACTIVO[l] } : {}) }), style: { ...opcion(x.l === l), flex: 1, textAlign: 'center', padding: '6px 4px' } }, (a.n || CB_INTENSIDAD)[l]))) : null,
          niveles.length > 1 ? h('div', { style: { ...chico, marginTop: 4 } }, a.h && a.h[x.l] || CB_INTENSIDAD_PISTA[x.l]) : null,
          a && a.e ? h('div', { style: { ...chico, marginTop: 4 } }, a.e) : null,
          h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 8, margin: '8px 0', alignItems: 'end' } },
            h(Field, { label: 'Sesiones/sem' }, h(NumInput, { value: x.s, min: 0, max: 21, 'aria-label': 'Sesiones por semana de ' + x.no, onChange: e => cambiar(i, { s: e.target.value }) })),
            h(Field, { label: a && a.c ? 'Min. de clase' : 'Min. por sesión' }, h(NumInput, { value: x.m, min: 0, max: 480, step: 5, 'aria-label': 'Minutos de ' + x.no, onChange: e => cambiar(i, { m: e.target.value }) })),
            x.act != null ? h(Field, { label: '% activo' }, h(NumInput, { value: x.act, min: 0, max: 100, step: 5, 'aria-label': 'Porcentaje activo de ' + x.no, onChange: e => cambiar(i, { act: e.target.value }) })) : null),
          kg ? h('div', { style: { fontSize: 13.5, color: cbColors.emerald700, fontWeight: 700 } }, '+' + Math.round(r.sesion).toLocaleString() + ' kcal por sesión',
            h('span', { style: { ...chico, display: 'block', fontWeight: 400 } }, 'Repartido en 7 días: +' + Math.round(r.dia) + ' kcal diarias')) : null);
      }),
      quitada ? h('div', { role: 'status', style: { ...chico, marginTop: 8 } }, 'Quitaste ' + quitada.x.no + '. ', h('button', { type: 'button', onClick: () => { const n = [...acts]; n.splice(quitada.i, 0, quitada.x); setCalc({ acts: n }); setQuitada(null); }, style: { border: 0, background: 'none', color: cbColors.emerald700, fontWeight: 700, textDecoration: 'underline', fontFamily: 'inherit', fontSize: 12.5, minHeight: 44, cursor: 'pointer' } }, 'Deshacer')) : null,
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 } },
        h(Btn, { onClick: () => setAbierto(!abierto) }, abierto ? 'Cerrar lista' : 'Agregar actividad'),
        h(Btn, { variant: 'secondary', onClick: () => agregar([cbNuevaActividad('pesas', 0, 4, 60), cbNuevaActividad('cardio', 1, 4, 30)]) }, 'Pesas + 30 min de cardio')),
      abierto ? h('div', { style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 14, padding: 12, marginTop: 8 } },
        h('div', { style: titulo }, 'Las más comunes'),
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 } }, CB_ACT_COMUNES.map(id => h('button', { key: id, type: 'button', onClick: () => agregar([cbNuevaActividad(id)]), style: opcion(false) }, CB_ACTIVIDADES.find(a => a.id === id).no))),
        h(Field, { label: 'Buscar otra' }, h(TextInput, { value: q, onChange: e => setQ(e.target.value), placeholder: 'Ej. futbol, natación, yoga' })),
        h('div', { style: { maxHeight: 260, overflowY: 'auto', marginTop: 6 } }, lista.length ? lista.map((a, i) => h(React.Fragment, { key: a.id },
          i === 0 || lista[i - 1].g !== a.g ? h('div', { style: { ...titulo, margin: '10px 0 2px' } }, a.g) : null,
          h('button', { type: 'button', onClick: () => agregar([cbNuevaActividad(a.id)]), style: { display: 'block', width: '100%', textAlign: 'left', minHeight: 44, border: 0, borderBottom: '1px solid ' + cbColors.zinc100, background: 'none', color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 13.5, cursor: 'pointer' } }, a.no))) : h('div', { style: { ...chico, padding: '10px 0' } }, 'No está en la lista. Elige la que más se parezca en esfuerzo.'))) : null),
    avisos.map(t => h('div', { key: t, style: { background: cbColors.amber100, color: cbColors.amber700, borderRadius: 12, padding: '9px 12px', fontSize: 12.5 } }, t)));
}
const FORMULAS = {
  'Mifflin-St Jeor': (w, h, age, male) => 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161),
  'Harris-Benedict': (w, h, age, male) => male ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * age : 447.593 + 9.247 * w + 3.098 * h - 4.33 * age,
  'FAO/OMS/ONU': (w, h, age, male) => bmrFAO(w, age, male),
  'Schofield (pediátrica)': (w, h, age, male) => bmrSchofield(w, age, male),
  // Ten Haaf y Weijs 2014 (doi 10.1371/journal.pone.0108460): atletas de 18 a 35 años.
  'Ten Haaf (atletas)': (w, h, age, male) => 11.936 * w + 5.877 * h - 8.13 * age + (male ? 191 : 0) + 29.3,
  'kcal/día (manual)': null
};
/* ── Lectura de los ajustes del check-in ──
   Antes se tomaba el primer número del texto: "bajar 200" sumaba 200 kcal y "10,000"
   pasos se leía como 10. Ahora, si el texto no es claro, no se aplica nada y se avisa. */
const cbTextoPlano = s => (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function cbNumerosDe(txt) {
  const t = cbTextoPlano(txt).replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\d{1,3}(?:[.,]\d{3})+(?![\d.,]*\d)/g, m => m.replace(/[.,]/g, ''))
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:mil|k)\b/g, (m, n) => String(Math.round(parseFloat(n.replace(',', '.')) * 1000)));
  const nums = [];
  const re = /\d+(?:[.,]\d+)?/g;
  let m;
  while (m = re.exec(t)) nums.push({ n: parseFloat(m[0].replace(',', '.')), antes: t.slice(0, m.index), despues: t.slice(m.index + m[0].length) });
  return nums;
}
// Regresa { delta } (0 si no hay ningún número) o { error } si no queda claro cuánto subir o bajar.
function cbLeerAjusteKcal(txt) {
  const error = { error: 'No me queda claro el ajuste de calorías. Escribe cuánto subir o bajar, por ejemplo: -200 o +150 kcal.' };
  const todos = cbNumerosDe(txt);
  if (!todos.length) return { delta: 0 };
  const conUnidad = todos.filter(x => /^\s*(?:k?cals?\b|(?:kilo)?calorias?\b)/.test(x.despues));
  const usar = conUnidad.length ? conUnidad : todos;
  if (usar.length !== 1) return error;
  const x = usar[0];
  const resto = x.despues.replace(/^\s*(?:k?cals?\b|(?:kilo)?calorias?\b)/, '');
  // Sin "kcal" solo se acepta el número solo o con "más"/"menos": "30 g de proteína" no son calorías.
  if (!conUnidad.length && !/^\s*(?:mas|menos)?\s*(?:$|[.;])/.test(resto)) return error;
  // "bajar a 1800" es una meta, no un cambio.
  if (/\b(?:a|en|hasta|de|entre)\s*$/.test(x.antes) || !Number.isInteger(x.n)) return error;
  const signo = (x.antes.match(/([+-])\s*$/) || [])[1];
  const frase = x.antes.split(/[,.;\n]/).pop() + ' ' + (resto.match(/^\s*(?:mas|menos)\b/) || [''])[0];
  const baja = signo === '-' || /\b(?:baj|reduc|reduz|quit|rest|disminu|recort|menos)/.test(frase);
  const sube = signo === '+' || /\b(?:sub|aument|agreg|sum|anad|increment|mas\b)/.test(frase);
  if (baja && sube) return error;
  return { delta: baja ? -x.n : x.n };
}
// Los pasos son el total del día, no un cambio. Regresa { pasos } (null si no hay número) o { error }.
function cbLeerPasos(txt) {
  const error = { error: 'No me quedan claros los pasos. Escribe solo el total por día, por ejemplo: 10000.' };
  const nums = cbNumerosDe(txt);
  if (!nums.length) return { pasos: null };
  if (nums.length !== 1) return error;
  const x = nums[0];
  if (!Number.isInteger(x.n) || x.n <= 0) return error;
  if (!/^\s*(?:pasos?\b)?\s*(?:(?:al|por|x|\/)\s*dia\b|diarios?\b)?\s*[.;]?\s*$/.test(x.despues)) return error;
  if (/[+-]\s*$/.test(x.antes)) return error;
  if (!/\b(?:a|en)\s*$/.test(x.antes) && /\b(?:baj|reduc|reduz|quit|rest|menos|sub|aument|agreg|sum|anad|increment|mas\b)/.test(x.antes)) return error;
  return { pasos: x.n };
}
/* ── Lo que no puede o no le gusta comer ──
   Compara por NOMBRE lo escrito en el expediente con los alimentos de cada opción. Solo avisa y ordena: no quita ni cambia
   menús. Puede faltar alguna coincidencia, por eso siempre se muestra también el texto del expediente tal cual. */
// `todos`: las palabras que nombran a la familia completa. A quien no le gusta "el queso" sí le puede gustar el yogurt; a
// quien escribe "lácteos", ninguno. En las alergias basta cualquiera de `si`.
const CB_ALERGIA_FAMILIAS = [
  { si: 'lacteo lactosa leche caseina queso', todos: 'lacteo lactosa', alimentos: 'leche queso yogur yogurt yoghurt crema mantequilla requeson panela jocoque nata cottage kefir helado whey suero caseina parmesano mozzarella manchego ricotta quesadilla' },
  { si: 'gluten trigo celiaco celiaca celiaquia', todos: 'gluten celiaco celiaca celiaquia', alimentos: 'trigo pan pasta espagueti spaghetti harina galleta avena cebada centeno seitan bolillo telera hotcake cereal sandwich torta cuscus salvado granola baguette bagel pita fideo macarron pizza crouton' },
  { si: 'huevo clara yema', alimentos: 'huevo clara yema mayonesa omelette omelet hotcake' },
  { si: 'marisco crustaceo molusco camaron', todos: 'marisco crustaceo molusco', alimentos: 'marisco camaron pulpo calamar jaiba cangrejo langosta langostino ostion almeja mejillon callo surimi' },
  { si: 'pescado', todos: 'pescado', alimentos: 'pescado atun salmon tilapia sardina mojarra bacalao trucha robalo huachinango basa merluza surimi ceviche' },
  { si: 'nuez nueces almendra oleaginosa', todos: 'oleaginosa', frase: /frutos? secos?/, alimentos: 'nuez nueces almendra pistache pistacho avellana maranon anacardo macadamia pinon granola' },
  { si: 'cacahuate cacahuete mani', alimentos: 'cacahuate cacahuete mani mazapan' },
  { si: 'soya soja', alimentos: 'soya soja tofu edamame tempeh' }
];
const CB_ALERGIA_IGNORAR = new Set('alergia alergico alergica intolerancia intolerante ninguna ninguno niega nada conocida leve severa grave alimento alimentaria comida desayuno cena colacion producto derivado fruto seco con sin por del los las una uno que para muy poco poca mucho mucha cuando come comer tomar the'.split(' '));
const cbPalabras = s => cbTextoPlano(s).split(/[^a-z]+/).filter(w => w.length >= 3)
  .map(w => w.length > 4 && /[lnr]es$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, ''));
function cbTerminosAlergia(txt) {
  const palabras = cbPalabras(txt);
  const terminos = new Set(palabras.filter(w => !CB_ALERGIA_IGNORAR.has(w)));
  CB_ALERGIA_FAMILIAS.forEach(f => {
    if (cbPalabras(f.si).some(w => palabras.includes(w)) || f.frase && f.frase.test(cbTextoPlano(txt))) cbPalabras(f.alimentos).forEach(w => terminos.add(w));
  });
  return terminos;
}
// Con los gustos una palabra en común no basta: "pan integral" no es cualquier pan ni cualquier cosa integral. Cada cosa que
// escribió tiene que venir completa en el nombre del alimento. Cómo está cocinado no cuenta: la app no lo sabe.
const CB_GUSTO_FAMILIAS = [
  ...CB_ALERGIA_FAMILIAS.filter(f => f.todos).map(f => ({ si: f.todos, frase: f.frase, alimentos: f.alimentos })),
  { si: 'cerdo', alimentos: 'tocino carnitas chorizo cochinita longaniza chicharron' },
  { si: 'res', alimentos: 'arrachera sirloin bistec molida barbacoa birria suadero cecina' },
  { si: 'carne', alimentos: 'res cerdo arrachera sirloin bistec molida barbacoa birria suadero cecina cordero carnitas chorizo tocino cochinita' },
  { si: 'embutido', alimentos: 'jamon salchicha tocino chorizo salami mortadela longaniza peperoni' },
  { si: 'viscera', alimentos: 'higado panza menudo tripa molleja corazon lengua' },
  { si: 'leguminosa', alimentos: 'frijol lenteja garbanzo haba alubia soya' },
  { si: 'picante picoso enchilado', alimentos: 'chile chipotle jalapeno serrano habanero' },
  { si: 'aguacate', alimentos: 'guacamole' },
  { si: 'calabaza', alimentos: 'calabacita' },
  { si: 'vegetariano vegetariana vegano vegana', alimentos: 'carne res cerdo pollo pavo cordero arrachera sirloin bistec tocino jamon salchicha chorizo carnitas barbacoa birria cochinita tinga pescado atun salmon tilapia sardina bacalao trucha merluza camaron pulpo calamar mejillon surimi' },
  { si: 'vegano vegana', alimentos: 'huevo clara leche queso yogurt crema mantequilla requeson whey caseina miel' }
];
const CB_MISMA_COSA = { tomate: 'jitomate', puerco: 'cerdo', soja: 'soya', yogur: 'yogurt', yoghurt: 'yogurt', repollo: 'col', morron: 'pimiento', remolacha: 'betabel', guisante: 'chicharo', banana: 'platano', cacahuete: 'cacahuate', mani: 'cacahuate', champinon: 'hongo', seta: 'hongo', zucchini: 'calabacita', nuece: 'nuez' };
const cbPalabrasGusto = s => cbPalabras(cbTextoPlano(s).replace(/tomates? verdes?/g, 'tomatillo').replace(/\bcarnes? rojas?\b/g, 'res').replace(/\bcarnes? frias?\b/g, 'embutido')
  .replace(/\bcarnes? de (?=res|cerdo|puerco|pollo|pavo|cordero)/g, '').replace(/\bchiles? (?=morron)/g, '').replace(/\bsin .*/, '')).map(w => CB_MISMA_COSA[w] || w);
// Solas no nombran ningún alimento: "nada verde" no es el ejote que su catálogo llama "judía verde".
const CB_ADJETIVOS = new Set(cbPalabras('verde verdes rojo roja blanco blanca negro morado morada integral entero entera dulce frito frita light bajo baja grasa agua piel polvo seco seca'));
const CB_GUSTO_IGNORAR = new Set(cbPalabras(`soy gusta gustan gusto agrada agradan encanta consumo consume consumir come comer tolero tolera soporto evito evita odio detesto quiero
  casi mucho mucha muy nada ningun ninguno ninguna todo toda tipo cualquier algun alguno alguna los las del que con por para una uno tampoco tanto sabor olor textura asco cae caen mal
  pesado hace hacen dano inflama molesta repite estomago general sobre comida alimento producto cosa verdura vegetal fruta
  crudo cruda cocido cocida hervido hervida asado asada horneado horneada natural fresco fresca enlatado enlatada`));
// "Jitomate, cebolla cruda y mariscos (camarón sí)" -> { no: [jitomate, cebolla, mariscos], si: [camarón] }
function cbGustos(txt) {
  const no = [], si = [];
  const sumar = (lista, frase) => frase.split(/\b(?:y|e|ni|o|u|como)\b/).forEach(cosa => {
    const suelta = cosa.split(/\b(?:si|cuando|porque)\b/)[0], palabras = cbPalabrasGusto(suelta).filter(w => !CB_GUSTO_IGNORAR.has(w)), familia = CB_GUSTO_FAMILIAS.filter(f =>
      palabras.length === 1 && cbPalabrasGusto(f.si).includes(palabras[0]) || f.frase && f.frase.test(suelta));
    if (palabras.some(w => !CB_ADJETIVOS.has(w))) lista.push({ palabras, otras: familia.flatMap(f => cbPalabrasGusto(f.alimentos)) });
  });
  // "De todo menos hígado" dice lo que no le gusta; "mariscos menos camarón", lo que sí come.
  cbTextoPlano(txt).replace(/\btod[oa]s?\b[^,;.\n]*?\b(?:menos|excepto|salvo)\b/g, ',').split(/[,;.:\n()\/+•]|\b(?:pero|aunque)\b/).forEach(frase => {
    if (/^\s*si\b|\bsi(?:\s+(?:me|le|lo|la|los|las)\b.*)?\s*$/.test(frase)) return sumar(si, frase.replace(/\bsi\b/g, ' '));
    const [antes, ...despues] = frase.split(/\b(?:excepto|salvo|menos|solo|solamente|unicamente)\b/);
    sumar(no, antes);
    sumar(si, despues.join(' y '));
  });
  return { no, si };
}
function cbNoLeGusta({ no, si }, nombre) {
  const n = cbTextoPlano(nombre), suyas = new Set(cbPalabrasGusto(n));
  // El aceite de aguacate no es aguacate, y la leche de almendra no es leche.
  const otraCosa = (n.match(/^(aceite|semilla|galleta)s? de /) || [])[1], vegetal = (n.match(/^(leche|crema|mantequilla)s? de /) || [])[1];
  const es = t => (!otraCosa || t.palabras.includes(otraCosa)) && (t.palabras.every(w => suyas.has(w)) && t.palabras.some(w => w !== vegetal) || t.otras.some(w => w !== vegetal && suyas.has(w)));
  return no.some(es) && !si.some(es);
}
// Junta las dos cosas. alimento(nombre) -> null | 'alergia' | 'gusto'. menu(menú del catálogo) y opcion(opción del plan, su menú, sus
// filas) -> null | { tipo, que: [alimentos] }; `que` vacío = solo lo dice el nombre del platillo.
function cbEvitar(alergias, noLeGustan) {
  const terminos = cbTerminosAlergia(alergias), gustos = cbGustos(noLeGustan), vistos = new Map();
  const alimento = nombre => {
    if (!vistos.has(nombre)) vistos.set(nombre, cbPalabras(nombre).some(w => terminos.has(w)) ? 'alergia' : cbNoLeGusta(gustos, nombre) ? 'gusto' : null);
    return vistos.get(nombre);
  };
  const revisar = (filas, nombre, tipos) => tipos.map(tipo => {
    const que = [...new Set(filas.map(x => x.food && x.food.name).filter(n => n && alimento(n) === tipo))];
    return que.length || alimento(nombre) === tipo ? { tipo, que } : null;
  }).find(Boolean) || null;
  // El nombre también cuenta: puede traer algo que no se capturó como ingrediente. En los gustos, solo mientras el coach no lo haya ajustado.
  const menu = m => revisar(m.items || [], m.name, ['alergia', 'gusto']);
  const opcion = (o, m, filas) => !(o.customItems || []).length ? menu(m) : revisar(filas, o.customName || m.name, ['alergia']) || revisar(filas, '', ['gusto']);
  // "Ninguno" o "como de todo" no es nada que avisar; "las verduras en general" sí, aunque no haya con qué compararlo.
  const hayGustos = /[a-z]{3}/.test(cbTextoPlano(noLeGustan).replace(/\b(ningun[oa]?|nada|todo|como|come|gustan?|tiene|hay)\b/g, ''));
  return { alimento, menu, opcion, hayGustos };
}
/* ── Cambiar un alimento del plan por otro ── */
// Para leer de un vistazo: "Jitomate (tomate Rojo)" -> "Jitomate"; "Pechuga de Pollo sin Piel Cocida" -> "Pechuga de Pollo"
const cbNombreCorto = f => f.name.replace(/\s*\([^)]*\)/g, '').replace(/\s+sin\s+\S+/gi, '').replace(/\s+baj[oa]s? en\s+\S+/gi, '').replace(/\s+(crud|cocid|hornead|sec)[oa]s?$/i, '').split(',').slice(0, 2).join(',').trim() || f.name;
const cbGramosTexto = (f, g) => (g < 20 ? Math.round(g * 10) / 10 : Math.round(g)) + ' ' + (f.base_unit || 'g');
// Lo que lleva una opción del plan: [{ foodId, food, qty }]. Si el coach ya la ajustó, lo suyo; si no, la receta por su escala.
function cbFilasDeOpcion(o, menu, porId) {
  const receta = menu && menu.items || [], propios = o.customItems || [], filas = new Map();
  (propios.length ? propios : receta).forEach(it => {
    const ya = filas.get(it.foodId), qty = (parseFloat(it.qty) || 0) * (propios.length ? 1 : o.scale ?? 1);
    filas.set(it.foodId, { foodId: it.foodId, food: it.food || (receta.find(r => r.foodId === it.foodId) || {}).food || porId.get(it.foodId), qty: ya ? ya.qty + qty : qty });
  });
  return [...filas.values()];
}
// Todas las opciones de un plan con lo que llevan. `clave` = "comida-opción".
function cbPlatillos(meals, menus, porId) {
  const porMenu = new Map(menus.map(m => [m.id, m]));
  return (meals || []).flatMap((m, mi) => (m.options || []).flatMap((o, oi) => {
    const menu = o && porMenu.get(o.id || o);
    return menu ? [{ clave: mi + '-' + oi, o, menu, donde: m.name + ' · Opción ' + (oi + 1), nombre: o.customName || menu.name, filas: cbFilasDeOpcion(o, menu, porId) }] : [];
  }));
}
// Cuánto poner del nuevo: las mismas porciones de su grupo, también en verdura (media de jitomate por media de zanahoria). Si es de
// otro grupo o no se sabe cuánto es una porción, las mismas kcal, sin pasar del doble ni bajar de la mitad de los gramos que había.
function cbGramosDeCambio(de, g, por) {
  const a = cbGramosParaPorciones(de, 1), b = cbGramosParaPorciones(por, 1), grupo = cbSinAcentos(por.category);
  const n = cbSinAcentos(de.category) === grupo && a && b ? g / a * b : por.kcal > 0 ? Math.min(g * 2, Math.max(g / 2, g * (de.kcal || 0) / por.kcal)) : g;
  return Math.max(1, grupo === 'verdura' && n >= 10 ? Math.round(n / 5) * 5 : cbRedondearG(n)); // 18 g de zanahoria son 20
}
// La medida casera de lo que se va a poner: "½ taza", o "¼ a ½ taza" si cambia de un platillo a otro. null = solo hay gramos.
function cbMedidaDeCambio(food, min, max) {
  const a = foodMeasureText(food, min), b = foodMeasureText(food, max);
  return a && b ? a === b ? a : (/^[\d¼½¾⅓⅔⅛⅜⅝⅞]/.test(a) ? a.split(' ')[0] : a) + ' a ' + b : null;
}
// Alimentos que se cocinan o se sirven igual. Dentro de un grupo, primero van los de la misma línea: pescado por pescado, tortilla por tostada.
const CB_PARECIDOS = [
  /pescado|atun|salmon|tilapia|bacalao|merluza|trucha|sardina|mojarra|robalo|huachinango|basa\b/, /camaron|pulpo|calamar|mejillon|surimi|jaiba|ostion/, /huevo|\bclaras?\b/,
  /jamon|salchicha|tocino|chorizo|longaniza/, /pollo|pavo|\bres\b|carne|arrachera|bistec|cerdo|cordero|tinga|carnitas|birria|barbacoa/, /queso|requeson/, /leche|yogur|kefir/, /whey|proteina|caseina/, /tofu|tempeh|seitan|edamame|soya/,
  /tortilla|tostada|sope|totopo/, /\bpan\b|bagel|bolillo|telera|galleta|rice cake/, /arroz|pasta|quinoa|cuscus|bulgur|papa\b|camote|yuca|elote/, /frijol|lenteja|garbanzo|haba|chicharo/, /avena|granola|cereal|hojuela/,
  /aceite|mantequilla|mayonesa|crema\b(?! de)/, /aguacate|guacamole|aceituna|hummus/, /almendra|nuez|pistache|cacahuate|avellana|mani\b|semilla|ajonjoli|tahini/,
  /^(ajo|cebolla|chile|cilantro|epazote)/, /lechuga|pepino|jitomate|tomate|espinaca|arugula|zanahoria|jicama|rabano|apio|betabel/
];
const cbLinea = f => { const n = cbSinAcentos(f.name), i = CB_PARECIDOS.findIndex(r => r.test(n)); return i < 0 ? 'otra' : i; };
// En cuántos menús del coach sale cada alimento: { id: veces }
function cbUsosEnMenus(menus) {
  const usos = {};
  menus.forEach(m => (m.items || []).forEach(it => { usos[it.foodId] = (usos[it.foodId] || 0) + 1; }));
  return usos;
}
// kcal que le mueve a un platillo el cambio. 0 = queda igual: a ±10% de lo que tenía, o a 25 kcal si es chico (la misma regla
// con la que el paciente cambia un alimento).
function cbKcalDeCambio(filas, de, por) {
  const total = filas.reduce((s, x) => s + (x.food ? x.food.kcal * x.qty / 100 : 0), 0), g = filas.find(x => x.foodId === de.id).qty;
  const d = (por.kcal * cbGramosDeCambio(de, g, por) - de.kcal * g) / 100;
  return Math.abs(d) <= Math.max(total * 0.1, 25) ? 0 : Math.round(d / 10) * 10;
}
// En varios platillos, el que más se mueve.
const cbKcalDeCambioEn = (platillos, de, por) => platillos.map(filas => cbKcalDeCambio(filas, de, por)).reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0);
// Con qué cambiar un alimento en unos platillos [filas], del más al menos parecido: { food, kcal }. Suma que sea de la misma línea,
// que el coach ya lo use y que lo use en platillos como estos; resta que mueva las kcal, que el platillo ya lo lleve o que sea lo
// mismo con otro nombre. Solo de su grupo, y nunca algo que no le gusta a la persona o le da alergia.
function cbSustitutos(de, platillos, foods, menus, usos, evitar) {
  const compas = {}, juntos = {}, linea = cbLinea(de), grupo = cbSinAcentos(de.category);
  platillos.forEach(filas => filas.forEach(x => { if (x.foodId !== de.id) compas[x.foodId] = (compas[x.foodId] || 0) + 1; }));
  menus.forEach(m => {
    const n = (m.items || []).reduce((s, it) => s + (compas[it.foodId] || 0), 0);
    (m.items || []).forEach(it => { juntos[it.foodId] = (juntos[it.foodId] || 0) + n; });
  });
  const suyos = foods.filter(f => f.id !== de.id && cbSinAcentos(f.category) === grupo && (f.usda_fdc_id == null || usos[f.id]) && !evitar.alimento(f.name));
  const tope = o => Math.max(1, ...suyos.map(f => o[f.id] || 0)), topeJuntos = tope(juntos), topeUsos = tope(usos);
  const suPalabras = cbPalabrasGusto(de.name), mismo = f => { const w = cbPalabrasGusto(f.name); return w.every(x => suPalabras.includes(x)) || suPalabras.every(x => w.includes(x)); };
  return suyos.map(food => {
    const kcal = cbKcalDeCambioEn(platillos, de, food);
    return { food, kcal, puntos: (cbLinea(food) === linea ? grupo === 'verdura' ? 0.5 : 1.25 : 0) + (juntos[food.id] || 0) / topeJuntos
      + (usos[food.id] ? 0.5 + usos[food.id] / topeUsos / 2 : 0) - (kcal ? 0.75 : 0) - 1.5 * (compas[food.id] || 0) / platillos.length - (mismo(food) ? 3 : 0) };
  }).sort((a, b) => b.puntos - a.puntos || CB_ORDEN_ES.compare(a.food.name, b.food.name));
}
// "Pasta con Pavo, Pollo y Jitomate" -> "Pasta con Pavo, Pollo y Calabacita". Solo si el alimento es una parte completa del nombre (entre
// "con", "y", "de" o comas) y nada más del platillo la explica; si no, el nombre se queda como está.
function cbRenombrarPlatillo(nombre, de, por, filas) {
  const partes = nombre.split(/(\s+(?:con|y|e|de|en|al?|a la)\s+|\s*,\s*)/i); // parte, separador, parte…
  const es = (texto, food) => {
    const w = cbPalabrasGusto(texto).filter(x => !CB_GUSTO_IGNORAR.has(x)), suyas = new Set(cbPalabrasGusto(food.name));
    return w.every(x => suyas.has(x)) && w.some(x => !CB_ADJETIVOS.has(x));
  };
  const i = partes.findIndex((t, j) => j % 2 === 0 && es(t, de));
  if (i < 0) return nombre;
  let fin = i + 1;
  while (/^\s+de\s+$/i.test(partes[fin] || '') && es(partes[fin + 1], de)) fin += 2;
  const dicho = partes.slice(i, fin).join('');
  const nuevo = cbNombreCorto(por).replace(/^(?:(?:pechuga|filete|muslo|chuleta|costilla|lomo) de )+/i, '').replace(/\s+en (agua|aceite)$/i, '').replace(/\s+[\d/%]+$/, '');
  const yaLoDice = partes.some((t, j) => j % 2 === 0 && (j < i || j >= fin) && cbPalabrasGusto(nuevo).every(w => cbPalabrasGusto(t).includes(w)));
  if (yaLoDice || filas.some(x => x.foodId !== de.id && x.food && es(dicho, x.food))) return nombre;
  return [...partes.slice(0, i), nuevo[0].toUpperCase() + nuevo.slice(1), ...partes.slice(fin)].join('');
}
// Una opción del plan con un alimento cambiado por otro (`por` null = solo quitarlo). Lo demás del platillo queda igual.
function cbCambiarEnOpcion(o, menu, filas, de, por) {
  const escalada = !(o.customItems || []).length && (o.scale ?? 1) !== 1, ya = por && filas.some(x => x.foodId === por.id);
  const g = por && cbGramosDeCambio(de, filas.find(x => x.foodId === de.id).qty, por);
  const customItems = filas.filter(x => x.foodId !== de.id || por && !ya).map(x => x.foodId === de.id ? { foodId: por.id, qty: g }
    : { foodId: x.foodId, qty: (escalada ? Math.max(1, cbRedondearG(x.qty)) : x.qty) + (ya && x.foodId === por.id ? g : 0) });
  const { customName, ...resto } = typeof o === 'string' ? { id: o } : o, antes = customName || menu.name, nombre = por && !ya ? cbRenombrarPlatillo(antes, de, por, filas) : antes;
  return { ...resto, scale: 1, customItems, ...(nombre !== menu.name ? { customName: nombre } : {}) };
}
// Al elegir menús, lo que le da alergia va hasta el final. Luego cuentan los grupos que le faltan a la receta y después los gustos: un
// platillo completo con jitomate, que se cambia con un toque, es mejor que uno incompleto sin jitomate.
const cbAlFinal = ({ choque, missingGroupsCount }) => (choque && choque.tipo === 'alergia' ? 1000 : 0) + missingGroupsCount * 2 + (choque ? 1 : 0);
// Lo que vale una porción de cada grupo en la tabla de porciones del plan.
const CB_PORCIONES = [
  { key: 'carbohidrato', label: 'Carbohidrato', kcal: 70, p: 2, c: 15, f: 0 },
  { key: 'proteina', label: 'Proteína', kcal: 55, p: 7, c: 0, f: 3 },
  { key: 'lacteo', label: 'Lácteo', kcal: 95, p: 9, c: 12, f: 2 },
  { key: 'grasa', label: 'Grasa', kcal: 45, p: 0, c: 0, f: 5 },
  { key: 'verdura', label: 'Verdura', kcal: 25, p: 2, c: 4, f: 0 },
  { key: 'fruta', label: 'Fruta', kcal: 60, p: 0, c: 15, f: 0 },
  { key: 'azucar', label: 'Azúcar', kcal: 40, p: 0, c: 10, f: 0 }
];
/* ── Mismos platillos, otros gramos ──
   Al cambiar la meta, los platillos se quedaban con los gramos de antes. Aquí se calcula cuánto poner de lo que ya llevan, sin quitar ni
   agregar nada: no se mueven la proteína, los lácteos ni la verdura; se mueven el cereal, la grasa y el azúcar, y la fruta solo si con
   eso no alcanza. PROPUESTA por validar por el coach: qué se mueve y hasta dónde. Nada se guarda sin que él vea el antes y el después. */
const CB_SE_MUEVE = ['carbohidrato', 'grasa', 'azucar'];
// Hasta dónde se mueve cada cosa, de menos a más: [grupos, lo menos, lo más]. Se pasa al siguiente solo si no alcanzó.
const CB_CUANTO_SE_MUEVE = [[CB_SE_MUEVE, 0.7, 1.4], [[...CB_SE_MUEVE, 'fruta'], 0.7, 1.4], [[...CB_SE_MUEVE, 'fruta'], 0.5, 1.75]];
const cbSumar = (xs, de) => xs.reduce((s, x, i) => s + de(x, i), 0);
const cbMiles = n => Math.round(n).toLocaleString('es-MX');
// De a cuánto se mueve un alimento: por pieza entera en tortilla o rebanada, por media en lo grande (papa, plátano) y lo demás como se
// pesa en casa: de 5 en 5 gramos, o de 1 en 1 si es poco.
function cbPasoDeAjuste(f, g) {
  const base = cbMedidaBase(f), leida = base && cbLeerMedida(base.medida), una = leida && CB_SE_CUENTA.test(cbSinAcentos(leida[1])) ? base.g / leida[0] : 0;
  return una >= 3 ? una > 60 || g < una ? una / 2 : una : g < 20 ? 1 : 5;
}
/* Mueve las cosas de un platillo hasta dar `meta` kcal. `cosas` = [{ grupo, qty, paso, kcal, protein }], con lo que aporta hoy cada una.
   `proteina` = cuántas veces la de hoy (1 = no se toca). Regresa cuánto va de cada cosa, en el mismo orden. */
function cbMoverHasta(cosas, meta, proteina) {
  const van = cosas.map(x => ({ ...x, va: x.qty })), kcal = x => x.kcal * x.va / x.qty;
  const poner = (x, veces, sube, min = 0.5, max = 1.75) => {
    // Los topes se cuentan en pasos completos: de 2 tortillas y media se baja a 2, no a 1. Y si baja, ninguna cosa sube.
    const pasos = Math.max(1, Math.ceil(x.qty * min / x.paso - 0.01), Math.min(Math.floor(x.qty * max / x.paso + 0.01), Math.round(x.qty * veces / x.paso)));
    x.va = (sube ? Math.max : Math.min)(x.qty, Math.round(pasos * x.paso * 10) / 10);
  };
  const carnes = van.filter(x => x.grupo === 'proteina'), suya = cbSumar(carnes, x => x.protein);
  if (proteina !== 1 && suya > 0) carnes.forEach(x => poner(x, 1 + cbSumar(van, y => y.protein) * (proteina - 1) / suya, proteina > 1));
  // Primero lo que va por pieza, que se mueve a saltos; lo que se pesa cierra la cuenta.
  const cerrar = (grupos, min, max) => {
    const mueven = van.filter(x => x.kcal > 0 && grupos.includes(x.grupo));
    mueven.forEach(x => { x.va = x.qty; });
    const sube = meta > cbSumar(van, kcal);
    let falta = meta - cbSumar(van.filter(x => !mueven.includes(x)), kcal), queda = cbSumar(mueven, x => x.kcal);
    mueven.sort((a, b) => b.kcal * b.paso / b.qty - a.kcal * a.paso / a.qty).forEach(x => {
      poner(x, falta / queda, sube, min, max);
      falta -= kcal(x);
      queda -= x.kcal;
    });
    return Math.abs(meta - cbSumar(van, kcal)) <= Math.max(15, meta * 0.04);
  };
  CB_CUANTO_SE_MUEVE.some(x => cerrar(...x));
  return van.map(x => x.va);
}
/* Todo el día: el mismo cambio para todos, en proporción a su tamaño, hasta que el promedio del día dé la meta. `platillos` =
   [{ comida, cosas }]; un día es la suma del promedio de las opciones de cada comida, porque la persona va rotando. `proteina` = los gramos
   que debe sumar el día, o null para no tocarla. Regresa { va: [cantidades por platillo], kcal: [por platillo] }. */
function cbAjustarDia(platillos, meta, proteina) {
  const cuantas = {};
  platillos.forEach(x => { cuantas[x.comida] = (cuantas[x.comida] || 0) + 1; });
  const delDia = v => cbSumar(platillos, (x, i) => v[i] / cuantas[x.comida]), de = (k, va) => platillos.map((x, i) => cbSumar(x.cosas, (c, j) => c[k] * (va ? va[i][j] / c.qty : 1)));
  const hoy = de('kcal'), parejo = meta / delDia(hoy);
  const ajustar = veces => {
    const probar = f => {
      const va = platillos.map((x, i) => cbMoverHasta(x.cosas, hoy[i] * f, veces)), kcal = de('kcal', va);
      return { va, kcal, lejos: Math.abs(delDia(kcal) - meta) };
    };
    // Las piezas enteras y los platillos que no pueden moverse dejan un resto: se reparte entre los demás sin alejarse de lo parejo.
    let mejor = probar(parejo);
    for (let d = 1; d <= 20 && mejor.lejos > 5; d++) [-d, d].forEach(n => { const r = probar(parejo + n / 200); if (r.lejos < mejor.lejos - 3) mejor = r; });
    return mejor;
  };
  let veces = proteina / delDia(de('protein'));
  if (!(veces > 0 && veces < Infinity)) return ajustar(1);
  let r = ajustar(veces);
  for (let i = 0; i < 2; i++) { veces *= proteina / delDia(de('protein', r.va)); r = ajustar(veces); } // el cereal también trae proteína
  return r;
}
// Las metas con otras calorías: la proteína es la que se pide, y lo que queda se reparte entre carbohidratos y grasa como estaba.
function cbRepartirMacros(antes, kcal, protein) {
  const c = (+antes.carbs || 0) * 4, f = (+antes.fat || 0) * 9, queda = kcal - protein * 4, parte = c + f ? c / (c + f) : 0.6;
  return { kcal, protein, carbs: Math.round(Math.max(0, queda) * parte / 4), fat: Math.round(Math.max(0, queda) * (1 - parte) / 9), alcanza: queda > 0 };
}
// La calculadora del plan con los porcentajes de esas metas: al moverla después no regresa la proteína de antes.
function cbConPorcentajes(calc, { protein, carbs, fat }) {
  const t = protein * 4 + carbs * 4 + fat * 9, pctP = Math.round(protein * 400 / t), pctF = Math.round(fat * 900 / t);
  return t ? { ...calc, pctP, pctC: 100 - pctP - pctF, pctF } : calc;
}
/* ── Ventana para ajustar los platillos a otra meta ──
   Enseña el antes y el después de cada platillo; solo se aplica con su botón. `meta` = la del plan { kcal, protein, carbs, fat };
   `kcal` = las calorías nuevas; `porciones` = [por comida, { grupo: porciones } o null].
   `aLaMeta` lleva los platillos a la meta; sin él se mueven lo mismo que ella, sin pasarse. `soloMeta` = deja cambiar
   la meta sin tocar los platillos.
   onAplicar({ meta, meals, porciones, n }): `meals` y `porciones` son null cuando solo cambia la meta. */
function AjustarPlatillos({ meta, kcal: kcalInicial, minimo, aLaMeta, peso, extra, meals, menus, porId, porciones, cargando, soloMeta, nota, onAplicar, onClose }) {
  const [kcalTxt, setKcal] = React.useState(String(kcalInicial)), [protTxt, setProt] = React.useState(String(meta.protein || ''));
  const [otroTanto, setOtroTanto] = React.useState(false), [conProteina, setConProteina] = React.useState(false), [guardando, setGuardando] = React.useState(false), [error, setError] = React.useState('');
  const angosta = useCoachNarrow();
  React.useEffect(() => {
    const esc = e => e.key === 'Escape' && !guardando && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [guardando]);
  const kcal = Math.max(minimo || 1, Math.round(+kcalTxt || 0)), prot = Math.round(+protTxt || 0), otra = prot !== (meta.protein || 0), moverProt = otra || conProteina;
  const cuadra = Math.abs((+meta.protein || 0) * 4 + (+meta.carbs || 0) * 4 + (+meta.fat || 0) * 9 - kcal) <= kcal * 0.03;
  const nueva = !otra && cuadra ? { ...meta, kcal, alcanza: true } : cbRepartirMacros(meta, kcal, prot); // si ya suman lo nuevo, se respetan los que él puso
  const falta = !prot && meta.protein > 0 ? 'Escribe cuánta proteína quieres cuidar.' : !nueva.alcanza ? 'Con esa proteína no queda lugar para carbohidratos ni grasa.' : '', sirve = !falta && kcal > 0;
  const platillos = React.useMemo(() => cbPlatillos(meals, menus, porId).map(x => ({
    ...x, comida: x.clave.split('-')[0], completo: x.filas.length > 0 && x.filas.every(f => f.food),
    cosas: x.filas.every(f => f.food) ? x.filas.filter(f => f.qty > 0).map(f => ({
      fila: f, grupo: cbSinAcentos(f.food.category), qty: f.qty, paso: cbPasoDeAjuste(f.food, f.qty), kcal: (f.food.kcal || 0) * f.qty / 100, protein: (f.food.protein || 0) * f.qty / 100
    })) : []
  })), [meals, menus, porId]);
  const r = React.useMemo(() => {
    const van = platillos.filter(x => x.cosas.length), veces = {};
    van.forEach(x => { veces[x.comida] = (veces[x.comida] || 0) + 1; });
    const dia = (k, va) => cbSumar(van, (x, i) => cbSumar(x.cosas, (c, j) => c[k] * (va ? va[i][j] / c.qty : 1)) / veces[x.comida]), extremo = (fn, v) => cbSumar(Object.keys(veces), c => fn(...van.map((x, i) => x.comida === c ? v[i] : null).filter(n => n != null)));
    const hoy = dia('kcal'), protHoy = dia('protein'), pedido = kcal - (meta.kcal || 0);
    // Lo que se les mueve: lo mismo que a la meta, pero sin pasarse de ella si ya andaban más cerca (bajar 150 a unos platillos que ya
    // estaban 137 abajo sería de más). La otra opción queda a un toque.
    const propuesto = suma => {
      const n = pedido < 0 ? Math.max(pedido, Math.min(0, kcal - suma)) : Math.min(pedido, Math.max(0, kcal - suma));
      return aLaMeta ? kcal - suma : Math.abs(n) < 25 ? 0 : n; // por menos de 25 kcal no vale la pena mover 5 g de arroz
    };
    const suyo = propuesto(hoy), otro = suyo === pedido ? kcal - hoy : pedido, pide = hoy + (otroTanto ? otro : suyo);
    const tabla = (porciones || []).map(eq => eq && Object.values(eq).some(n => +n > 0) ? eq : null);
    const eqs = tabla.flatMap((eq, comida) => eq ? [{ comida, cosas: CB_PORCIONES.filter(g => +eq[g.key] > 0).map(g => ({ grupo: g.key, label: g.label, qty: +eq[g.key], paso: 0.5, kcal: eq[g.key] * g.kcal, protein: eq[g.key] * g.p })) }] : []);
    const a = van.length && sirve && pide > 0 ? cbAjustarDia(van, pide, moverProt ? prot : null) : null;
    // La tabla de porciones se mueve en la misma proporción que los platillos: muchas no suman lo mismo que la meta, y llevarla de golpe cambiaría de más.
    const sumaTabla = k => cbSumar(eqs, x => cbSumar(x.cosas, c => c[k])), enTabla = sumaTabla('kcal');
    const b = eqs.length && sirve ? cbAjustarDia(eqs, van.length ? enTabla * pide / hoy : enTabla + propuesto(enTabla), moverProt ? sumaTabla('protein') * prot / (van.length ? protHoy : meta.protein) : null) : null;
    return {
      van, hoy, suyo, otro, pedido, protHoy, a, kcalDe: van.map(x => cbSumar(x.cosas, c => c.kcal)),
      queda: a && dia('kcal', a.va), protQueda: a && dia('protein', a.va), pide, desde: a && extremo(Math.min, a.kcal), hasta: a && extremo(Math.max, a.kcal),
      porciones: b && eqs.map((x, i) => ({ comida: x.comida, eq: { ...tabla[x.comida], ...Object.fromEntries(x.cosas.map((c, j) => [c.grupo, b.va[i][j]])) }, cambios: x.cosas.flatMap((c, j) => b.va[i][j] !== c.qty ? [c.label + ' ' + c.qty + ' → ' + b.va[i][j]] : []) }))
    };
  }, [platillos, porciones, kcal, prot, moverProt, otroTanto, sirve]);
  const cambiados = r.a ? r.van.flatMap((x, i) => x.cosas.some((c, j) => r.a.va[i][j] !== c.qty) ? [i] : []) : [], n = cambiados.length;
  const hayTabla = !!r.porciones && r.porciones.some(x => x.cambios.length);
  const aplicar = async conPlatillos => {
    const nuevas = new Map(cambiados.map(i => {
      const { o, filas, cosas, clave } = r.van[i], suya = typeof o === 'string' ? { id: o } : o, receta = !(suya.customItems || []).length && (suya.scale ?? 1) !== 1;
      const va = new Map(cosas.map((c, j) => [c.fila.foodId, r.a.va[i][j] !== c.qty ? r.a.va[i][j] : receta ? Math.max(1, cbRedondearG(c.qty)) : c.qty]));
      return [clave, { ...suya, scale: 1, customItems: filas.map(f => ({ foodId: f.foodId, qty: va.has(f.foodId) ? va.get(f.foodId) : f.qty })) }];
    }));
    const { alcanza, ...metaNueva } = nueva;
    setGuardando(true);
    setError('');
    const res = await onAplicar({
      meta: metaNueva, n: conPlatillos ? n : 0,
      meals: conPlatillos && n ? meals.map((m, mi) => ({ ...m, options: (m.options || []).map((o, oi) => nuevas.get(mi + '-' + oi) || o) })) : null,
      porciones: conPlatillos && hayTabla ? (porciones || []).map((eq, mi) => (r.porciones.find(x => x.comida === mi) || {}).eq || eq) : null
    });
    if (res && res.error) { setError(res.error); setGuardando(false); }
  };
  const gris = { fontSize: 12.5, lineHeight: 1.45, color: cbColors.zinc500 }, aviso = (texto, hijo) => cbE("div", { role: 'status', style: { ...cbTonoMotivo('gusto'), display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', borderRadius: 12, padding: '9px 13px', fontSize: 13, lineHeight: 1.45, marginTop: 10 } }, cbE("span", { style: { flex: '1 1 260px' } }, texto), hijo || null);
  const gramos = (f, de, a) => {
    const g = x => cbGramosTexto(f, x).replace(/ \S+$/, ''), m1 = foodMeasureText(f, de), m2 = foodMeasureText(f, a);
    return g(de) + ' → ' + cbGramosTexto(f, a) + (m1 && m2 && m1 !== m2 ? ' (' + m1.split(' ')[0] + ' → ' + m2 + ')' : '');
  };
  const renglon = (x, i) => {
    const va = r.a ? r.a.va[i] : x.cosas.map(c => c.qty), mueve = x.cosas.flatMap((c, j) => va[j] !== c.qty ? [{ c, a: va[j] }] : []);
    return cbE("div", { key: x.clave, style: { padding: '9px 0', borderTop: '1px solid ' + cbColors.zinc100 } },
      cbE("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13.5 } }, cbE("span", { style: { minWidth: 0, fontWeight: 600, overflowWrap: 'anywhere' } }, x.nombre),
        cbE("span", { style: { flexShrink: 0, color: cbColors.zinc500 } }, cbMiles(r.kcalDe[i]), mueve.length ? cbE(React.Fragment, null, ' → ', cbE("b", { style: { color: cbColors.zinc900 } }, cbMiles(r.a.kcal[i]))) : null, ' kcal')),
      cbE("div", { style: { ...gris, marginTop: 3 } }, mueve.length ? mueve.map(({ c, a }) => cbNombreCorto(c.fila.food) + ' ' + gramos(c.fila.food, c.qty, a)).join(' · ')
        : x.cosas.some(c => CB_SE_MUEVE.includes(c.grupo)) ? 'Se queda igual.' : 'Se queda igual: no lleva cereal ni grasa que mover.'));
  };
  const comidas = (meals || []).flatMap((m, mi) => {
    const suyos = r.van.flatMap((x, i) => x.comida === String(mi) ? [renglon(x, i)] : []), tabla = r.porciones && r.porciones.find(x => x.comida === mi && x.cambios.length);
    return suyos.length || tabla ? [cbE("div", { key: mi, style: { marginTop: 16 } }, cbE("div", { style: { fontSize: 12, fontWeight: 700, color: cbColors.zinc500, marginBottom: 6 } }, m.name),
      suyos, tabla ? cbE("div", { style: { ...gris, padding: '9px 0', borderTop: '1px solid ' + cbColors.zinc100 } }, cbE("b", { style: { color: cbColors.zinc700 } }, 'Porciones: '), tabla.cambios.join(' · ')) : null)] : [];
  });
  const sinAlimento = platillos.filter(x => x.filas.length && !x.completo).length, desfase = r.hoy - (meta.kcal || 0), lejos = !aLaMeta && r.van.length && r.pedido && Math.abs(desfase) > meta.kcal * 0.05 && Math.abs(r.suyo - r.otro) > 20;
  const mover = n => (n < 0 ? 'Bajarles ' : 'Subirles ') + cbMiles(Math.abs(n)) + ' kcal', boton = (texto, alTocar) => cbE(Btn, { size: 'sm', variant: 'outline', onClick: alTocar }, texto);
  const resto = r.a ? Math.round(r.queda - r.pide) : 0, ya = meta.protein ? Math.round((r.protHoy / meta.protein - 1) * 100) : 0;
  const campo = (label, valor, cambiar, abajo) => cbE(Field, { label, style: { flex: '1 1 130px', maxWidth: angosta ? 'none' : 190 } }, cbE(NumInput, { value: valor, min: 0, step: 5, onChange: e => cambiar(e.target.value), 'aria-label': label }), cbE("div", { style: { ...gris, fontSize: 12, marginTop: 5, fontWeight: 400 } }, abajo));
  return cbE(Modal, {
    title: 'Mismos platillos, otros gramos', width: 720, onClose: guardando ? () => {} : onClose,
    footer: cbE(React.Fragment, null, soloMeta && r.van.length ? cbE(Btn, { variant: 'outline', disabled: guardando || !sirve, onClick: () => aplicar(false) }, 'Solo cambiar la meta') : null,
      cbE(Btn, { disabled: guardando || cargando || !sirve || !soloMeta && !n && !hayTabla, onClick: () => aplicar(true) }, guardando ? 'Guardando…' : n ? 'Ajustar ' + n + (n === 1 ? ' platillo' : ' platillos') : hayTabla ? 'Ajustar porciones' : 'Cambiar la meta'))
  }, cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start' } },
    campo('Calorías al día', kcalTxt, setKcal, minimo && +kcalTxt < minimo ? 'La app no baja de ' + cbMiles(minimo) + '.' : meta.kcal && meta.kcal !== kcal ? 'Hoy son ' + cbMiles(meta.kcal) + '.' : 'Es la meta del plan.'),
    campo('Proteína a cuidar (g)', protTxt, setProt, (peso && prot ? Math.round(prot / peso * 10) / 10 + ' g por kilo. ' : '') + (otra ? 'El plan tenía ' + (meta.protein || 0) + ' g.' : 'Propuesta, por validar: la que ya tiene su plan.')),
    cbE("div", { style: { flex: angosta ? '1 1 100%' : '2 1 220px', fontSize: 13.5, lineHeight: 1.5, paddingTop: angosta ? 0 : 20 } }, falta ? cbE("span", { role: 'alert', style: { color: cbColors.red700 } }, falta) : cbE(React.Fragment, null, 'Quedan ', cbE("b", null, nueva.carbs + ' g de carbohidratos'), ' y ', cbE("b", null, nueva.fat + ' g de grasa'), '.'), extra ? cbE("div", null, extra) : null)),
  cargando ? cbE("div", { role: 'status', style: { ...gris, marginTop: 16 } }, 'Cargando sus alimentos…') : null,
  r.a ? cbE("div", { style: { marginTop: 14, padding: '11px 14px', borderRadius: 12, background: cbColors.zinc50, fontSize: 13.5, lineHeight: 1.5 } },
    cbE("div", null, 'Un día con sus platillos: ', cbMiles(r.hoy), ' → ', cbE("b", null, cbMiles(r.queda) + ' kcal'), ' y ', Math.round(r.protHoy) === Math.round(r.protQueda) ? null : Math.round(r.protHoy) + ' → ', cbE("b", null, Math.round(r.protQueda) + ' g de proteína'), '.'),
    cbE("div", { style: gris }, (Math.round(r.hasta - r.desde) > 20 ? 'Es el promedio: según lo que elija, de ' + cbMiles(r.desde) + ' a ' + cbMiles(r.hasta) + ' kcal. ' : '') + (moverProt ? 'No se mueven los lácteos ni la verdura.' : 'No se mueven la proteína, los lácteos ni la verdura.'))) : null,
  lejos ? aviso('Sus platillos ya sumaban ' + cbMiles(Math.abs(desfase)) + ' kcal ' + (desfase > 0 ? 'más' : 'menos') + ' que la meta. ' + (otroTanto ? '' : r.suyo === r.pedido ? 'Se mueven lo mismo que ella, así que esa diferencia sigue.'
    : Math.round(r.suyo) ? 'Con ' + mover(r.suyo).toLowerCase() + ' quedan en la nueva.' : 'Con la nueva ya no hace falta moverlos.'), boton(otroTanto ? 'Regresar a lo propuesto' : mover(r.otro) + (r.otro === r.pedido ? '' : ' y llevarlos a la meta'), () => setOtroTanto(v => !v))) : null,
  r.a && r.queda < 1000 && r.hoy >= 1000 ? aviso('Con esto, un día con sus platillos baja de 1,000 kcal.') : null,
  Math.abs(resto) > Math.max(40, r.pide * 0.03) ? aviso('No alcanza: el día queda ' + cbMiles(Math.abs(resto)) + ' kcal ' + (resto > 0 ? 'arriba' : 'abajo') + ' de lo que pediste. Para más, hay que cambiar platillos.') : null,
  r.a && !otra && (conProteina || Math.abs(ya) >= 10) ? aviso(conProteina ? 'La proteína de sus platillos va a ' + prot + ' g, la de la meta.' : 'Sus platillos traen ' + Math.round(r.protHoy) + ' g de proteína, ' + Math.abs(ya) + '% ' + (ya > 0 ? 'más' : 'menos') + ' que la meta, y eso no se mueve.',
    boton(conProteina ? 'Dejar la proteína como estaba' : (ya > 0 ? 'Bajarla' : 'Subirla') + ' a ' + prot + ' g', () => setConProteina(v => !v))) : null,
  sinAlimento && !cargando ? aviso(sinAlimento === 1 ? 'Un platillo lleva un alimento que no está en tu catálogo: se queda igual.' : sinAlimento + ' platillos llevan alimentos que no están en tu catálogo: se quedan igual.') : null,
  error ? cbE("div", { role: 'alert', style: { ...cbTonoMotivo('alergia'), borderRadius: 12, padding: '9px 13px', fontSize: 13, lineHeight: 1.45, marginTop: 10 } }, error) : null, comidas, cbE("div", { style: { ...gris, marginTop: 14 } }, nota));
}
// La barra de abajo con lo que se acaba de cambiar y su "Deshacer". `children` = otros botones.
function BarraDeshacer({ texto, ocupada, onDeshacer, onCerrar, children }) {
  const angosta = useCoachNarrow();
  return cbE("div", {
    role: 'status',
    style: { position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: angosta ? 'calc(74px + env(safe-area-inset-bottom))' : 20, zIndex: 80, width: 'max-content', maxWidth: 'min(640px, calc(100vw - 24px))', boxSizing: 'border-box', background: cbColors.modalBg, color: cbColors.zinc900, border: '1px solid ' + cbColors.zinc300, borderRadius: 16, padding: '12px 16px', fontSize: 13.5, lineHeight: 1.45, boxShadow: '0 12px 36px rgba(0,0,0,0.22)' }
  }, cbE("div", { style: { display: 'flex', alignItems: 'flex-start', gap: 12 } }, cbE("div", { style: { flex: 1 } }, texto), cbE("button", {
    type: 'button', 'aria-label': 'Cerrar', onClick: onCerrar, style: { border: 'none', background: 'none', cursor: 'pointer', color: cbColors.zinc500, padding: 2, lineHeight: 0 }
  }, cbE(CbIcon, { name: 'cerrar', size: 16 }))), cbE("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 } },
    cbE(Btn, { size: 'sm', variant: 'outline', disabled: ocupada, onClick: onDeshacer }, cbE(CbIcon, { name: 'deshacer', size: 15 }), ocupada ? 'Deshaciendo…' : 'Deshacer'), children));
}
/* ── Ventana para cambiar un alimento ──
   Enseña primero los más parecidos, con su cantidad ya calculada, y un buscador para cualquier otro. `platillos` son los que lo
   llevan y `clave` el que se tocó. Sin clave, o si el alimento no va con la persona, el cambio es en todos. */
const CB_GRUPO_NOMBRE = { carbohidrato: 'Carbohidrato', proteina: 'Proteína', lacteo: 'Lácteo', grasa: 'Grasa', verdura: 'Verdura', fruta: 'Fruta', azucar: 'Azúcar', otro: 'Otro' };
const CB_MOTIVO = { alergia: 'Alergia', gusto: 'No le gusta' };
const cbTonoMotivo = tipo => tipo === 'alergia' ? { background: cbColors.red100, color: cbColors.red700 } : { background: cbColors.amber100, color: cbColors.amber700 };
const CB_PRIMEROS_SUSTITUTOS = 10, CB_TOPE_BUSCAR = 40;
function CambiarAlimento({ de, clave, platillos, foods, menus, catalogo, evitar, onElegir, onClose }) {
  const motivo = evitar.alimento(de.name), corto = cbNombreCorto(de), angosta = useCoachNarrow();
  const [todos, setTodos] = React.useState(!clave || !!motivo);
  const [busca, setBusca] = React.useState('');
  const [mas, setMas] = React.useState(false);
  React.useEffect(() => {
    const esc = e => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);
  const van = todos ? platillos : platillos.filter(x => x.clave === clave), filas = van.map(x => x.filas), lleva = x => x.find(f => f.foodId === de.id).qty;
  const usos = React.useMemo(() => cbUsosEnMenus(menus), [menus]);
  const parecidos = React.useMemo(() => cbSustitutos(de, filas, foods || [], menus, usos, evitar), [todos, foods, menus, evitar]);
  const indice = React.useMemo(() => (foods || []).map(f => [f, ' ' + cbSinAcentos(f.name).replace(/[^a-z0-9]+/g, ' ')]), [foods]);
  // Se busca por el inicio de cada palabra, en todo el catálogo: primero los del coach, los de su mismo grupo y los que más usa.
  const palabras = cbSinAcentos(busca).split(/[^a-z0-9]+/).filter(Boolean), grupo = cbSinAcentos(de.category);
  const orden = f => (evitar.alimento(f.name) ? 4 : 0) + (f.usda_fdc_id == null ? 0 : 2) + (cbSinAcentos(f.category) === grupo ? 0 : 1);
  const hallados = palabras.length ? indice.filter(([f, n]) => f.id !== de.id && palabras.every(w => n.includes(' ' + w))).map(([f]) => f)
    .sort((a, b) => orden(a) - orden(b) || (usos[b.id] || 0) - (usos[a.id] || 0) || a.name.length - b.name.length || CB_ORDEN_ES.compare(a.name, b.name)) : null;
  const lista = hallados ? hallados.slice(0, CB_TOPE_BUSCAR).map(food => ({ food, kcal: cbKcalDeCambioEn(filas, de, food) })) : mas ? parecidos : parecidos.slice(0, CB_PRIMEROS_SUSTITUTOS);
  const claves = van.map(x => x.clave), sePuedeQuitar = van.filter(x => x.filas.length > 1).map(x => x.clave);
  const renglon = ({ food, kcal }) => {
    const g = filas.map(x => cbGramosDeCambio(de, lleva(x), food)), min = Math.min(...g), max = Math.max(...g);
    const no = evitar.alimento(food.name), ya = filas.filter(x => x.some(f => f.foodId === food.id)).length;
    const gramos = (min === max ? '' : min + ' a ') + max + ' ' + (food.base_unit || 'g'), medida = cbMedidaDeCambio(food, min, max);
    const nota = [cbSinAcentos(food.category) !== grupo && (CB_GRUPO_NOMBRE[food.category] || food.category),
      kcal && (filas.length > 1 ? 'hasta ' : '') + (kcal > 0 ? '+' : '−') + Math.abs(kcal) + ' kcal', ya && (filas.length > 1 ? ya + (ya === 1 ? ' ya lo lleva' : ' ya lo llevan') : 'ya lo lleva, se suma')].filter(Boolean).join(' · ');
    return cbE("button", {
      key: food.id, type: 'button', className: 'cb-btn', onClick: () => onElegir(food, claves),
      style: { display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', minHeight: 50, padding: '7px 12px', borderRadius: 12, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc900, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13.5 }
    }, cbE("span", { style: { flex: 1, minWidth: 0 } }, cbE("span", { style: { display: 'block', fontWeight: 600, overflowWrap: 'anywhere' } }, food.name),
      no || nota ? cbE("span", { style: { display: 'block', fontSize: 12, color: cbColors.zinc500 } }, no ? cbE("b", { style: { color: cbTonoMotivo(no).color } }, CB_MOTIVO[no] + (nota ? ' · ' : '')) : null, nota) : null),
    cbE("span", { style: { flexShrink: 0, maxWidth: '50%', textAlign: 'right', fontWeight: 700 } }, medida || gramos, medida ? cbE("span", { style: { display: 'block', fontSize: 12, fontWeight: 400, color: cbColors.zinc500 } }, gramos) : null));
  };
  const pastilla = (valor, texto) => cbE("button", {
    type: 'button', className: 'cb-btn', 'aria-pressed': todos === valor, onClick: () => setTodos(valor),
    style: { border: '1px solid ' + (todos === valor ? cbColors.sel : cbColors.zinc300), background: todos === valor ? cbColors.sel : cbColors.cardBg, color: todos === valor ? '#fff' : cbColors.zinc700, borderRadius: 9999, padding: '7px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }
  }, texto);
  return cbE(Modal, {
    title: 'Cambiar ' + corto, width: 620, onClose,
    footer: sePuedeQuitar.length ? cbE(Btn, { variant: 'outline', onClick: () => onElegir(null, sePuedeQuitar) }, 'Solo quitarlo') : null
  }, motivo ? cbE("div", { style: { ...cbTonoMotivo(motivo), display: 'inline-block', borderRadius: 9999, padding: '4px 12px', fontSize: 12.5, fontWeight: 700, marginBottom: 10 } }, motivo === 'alergia' ? 'Su expediente dice que le da alergia' : 'Su expediente dice que no le gusta') : null,
  clave && platillos.length > 1 ? cbE("div", { role: 'group', 'aria-label': 'Dónde cambiarlo', style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 } }, pastilla(false, 'Solo en este platillo'), pastilla(true, 'En los ' + platillos.length + ' que lo llevan')) : null,
  cbE("div", { style: { fontSize: 13, lineHeight: 1.45, color: cbColors.zinc500, marginBottom: 12, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } },
    van.length > 1 ? 'En ' + van.length + ' platillos: ' + van.map(x => x.nombre).join(', ') + '.' : van[0].nombre + ', lleva ' + [foodMeasureText(de, lleva(filas[0])), cbGramosTexto(de, lleva(filas[0]))].filter(Boolean).join(', ') + '.'),
  cbE(TextInput, {
    value: busca, autoFocus: !angosta, placeholder: 'Buscar cualquier otro alimento…', 'aria-label': 'Buscar otro alimento',
    onChange: e => setBusca(e.target.value), onKeyDown: e => { if (e.key === 'Enter' && hallados && lista.length) onElegir(lista[0].food, claves); },
    style: { width: '100%', boxSizing: 'border-box', marginBottom: 12 }
  }), cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 8 } }, lista.map(renglon)),
  !lista.length && catalogo.suyos ? cbE("div", { style: { fontSize: 13, color: cbColors.zinc500 } }, hallados ? 'No encontré "' + busca.trim() + '" en tu catálogo.' : 'No tienes otro de su grupo que le vaya bien. Búscalo por su nombre.') : null,
  hallados && hallados.length > CB_TOPE_BUSCAR ? cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 10 } }, 'Hay ' + (hallados.length - CB_TOPE_BUSCAR) + ' más. Escribe otra palabra para encontrarlo.') : null,
  !hallados && !mas && parecidos.length > CB_PRIMEROS_SUSTITUTOS ? cbE(Btn, { variant: 'ghost', size: 'sm', style: { marginTop: 10 }, onClick: () => setMas(true) }, 'Ver más (' + (parecidos.length - CB_PRIMEROS_SUSTITUTOS) + ')') : null,
  cbE(AvisoCatalogo, { catalogo, style: { marginTop: 12 } }));
}
/* ── Borrador del plan ──
   El coach elige el objetivo y la app llena la calculadora, las porciones y los menús. Solo llena el editor: nada se guarda ni le
   llega a la persona hasta que él guarda el plan, y cada número se puede cambiar antes y después. */
// Con qué se empieza según el objetivo: % de kcal contra su gasto, gramos de proteína por kilo y % de grasa. El carbohidrato es lo que
// queda. Son la base que el coach aceptó (2 ene 2027). Lo demás que dice la tarjeta son sugerencias: no cambian nada sin un toque suyo.
const CB_BORRADOR = [
  { id: 'perder_peso', no: 'Perder peso', kcal: -20, gkg: 1.6, grasa: 30 },
  { id: 'perder_grasa', no: 'Perder grasa y cuidar músculo', kcal: -15, gkg: 2, grasa: 25 },
  { id: 'recomposicion', no: 'Recomposición', kcal: -10, gkg: 2, grasa: 25 },
  { id: 'ganar_musculo', no: 'Ganar músculo', kcal: 10, gkg: 1.8, grasa: 25 },
  { id: 'mantener', no: 'Mantener', kcal: 0, gkg: 1.6, grasa: 30 }
];
// Lo que en el expediente pide que el coach ponga los números él mismo.
const CB_CUIDADO = [
  ['enfermedad del riñón', /\b(renal(es)?|rinon(es)?|nefr\w+|dialisis)\b/], ['diabetes', /\b(diabet\w+|insulina)\b/], ['embarazo o lactancia', /\b(embaraz\w+|gestacion|lactan\w+|amamant\w+)\b/],
  ['un trastorno alimentario', /\b(anorexi\w+|bulimi\w+|atracon\w*|tca|trastornos? (de la conducta )?alimentari\w+)\b/], ['enfermedad del hígado', /\b(cirrosis|hepatitis|insuficiencia hepatica)\b/],
  ['cáncer', /\b(cancer|quimioterapia|oncolog\w+)\b/], ['cirugía bariátrica', /\b(bariatric\w+|manga gastrica|bypass gastrico)\b/]
];
const cbCuidados = texto => { const t = cbTextoPlano(texto).replace(/resistencia a (la )?insulina/g, ''); return CB_CUIDADO.filter(x => x[1].test(t)).map(x => x[0]); };
const CB_MACROS = ['kcal', 'protein', 'carbs', 'fat'];
const cbTiempoDe = nombre => { const n = (nombre || '').toLowerCase(); return n.includes('desayun') ? 'Desayuno' : n.includes('comid') ? 'Comida' : n.includes('cena') ? 'Cena' : 'Colación'; };
// Qué parte del día se lleva cada comida, antes de repartir entre las que haya.
const cbParteDelDia = nombre => ({ Desayuno: 0.25, Comida: 0.35, Cena: 0.25 })[cbTiempoDe(nombre)] || 0.15;
// De a cuánto se mueve un alimento: por pieza entera en huevo, tortilla o rebanada; por media en lo grande (papa, plátano, aguacate);
// lo demás, de 5 en 5 gramos.
function cbPasoGramos(f) {
  const base = cbMedidaBase(f), leida = base && cbLeerMedida(base.medida);
  if (!leida || !/^(pieza|rebanada|tortilla)/.test(cbSinAcentos(leida[1]))) return 5;
  const una = base.g / leida[0];
  return una < 10 ? 5 : una <= 60 ? una : una / 2;
}
// Lo más que se pone de un alimento en un platillo. Con más, las cuentas salen pero deja de ser una ración normal.
const CB_TOPES = [[/^(leche|bebida|yogur)/, 500], [/^(aceite|mantequilla|mayonesa)/, 15], [/almendra|nuez|cacahuate|\bmani\b|pistache|avellana|semilla|chia|linaza/, 40], [/aguacate|guacamole/, 100], [/whey|caseina|^proteina/, 40],
  [/avena|granola|cereal|hojuela/, 100], [/tortilla/, 240], [/\bpan\b|bagel|bolillo|telera/, 180], [/tostada|totopo|rice cake/, 120]];
const cbTopeGramos = f => { const n = cbSinAcentos(f.name), x = CB_TOPES.find(t => t[0].test(n)); return x ? x[1] : cbSinAcentos(f.category) === 'proteina' ? 300 : 400; };
/* Cuánto poner de cada alimento para que un platillo dé las kcal, la proteína, los carbohidratos y la grasa que le tocan a esa comida.
   Escalar cada grupo solo por calorías deja de 10 a 38% más proteína de la pedida: 55 kcal de pollo traen 10 g y no 7.
   `filas` = [{ foodId, food, qty }]; `meta` = { kcal, protein, carbs, fat }; `porciones` = las de verdura y fruta, que mandan sobre las
   cuentas. Mueve juntos los alimentos de un grupo y no agrega ninguno. Regresa { items, total, dif, error } o null si no hay con qué. */
function cbCuadrarReceta(filas, meta, porciones = {}) {
  const van = filas.filter(x => x.food && x.qty > 0).map((x, i) => ({ ...x, i })), suma = xs => CB_MACROS.reduce((o, k) => ({ ...o, [k]: xs.reduce((s, x) => s + (+x.food[k] || 0) * x.qty / 100, 0) }), {});
  const base = suma(van), pesa = { kcal: 4, protein: 3, carbs: 1, fat: 1 };
  if (!(base.kcal > 0) || !(meta.kcal > 0)) return null;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v)), parejo = limitar(meta.kcal / base.kcal, 0.4, 3);
  const grupos = ['grasa', 'verdura', 'fruta', 'azucar', 'lacteo', 'otro', 'proteina', 'carbohidrato'].map(g => {
    const items = van.filter(x => (CB_EQ[cbSinAcentos(x.food.category)] ? cbSinAcentos(x.food.category) : 'otro') === g);
    if (!items.length) return null;
    const aporta = suma(items), vegetal = g === 'verdura' || g === 'fruta', n = +porciones[g] || 0, aceite = items.every(x => /^aceite/.test(cbSinAcentos(x.food.name)));
    // Cuánto quisiera crecer el grupo, y qué tanto insiste en eso contra cuadrar los números
    const ideal = g === 'otro' ? 1 : !vegetal ? parejo : n && aporta.kcal > 0 ? limitar(n * CB_EQ[g][2] / aporta.kcal, 0.5, 2.5) : limitar(parejo, 0.5, 1.25);
    const insiste = g === 'otro' ? 1e6 : vegetal ? 0.6 : g === 'azucar' ? 0.3 : 0.02;
    const min = aceite ? 0 : 0.35 * Math.min(1, parejo), max = Math.max(min, Math.min(vegetal ? 2.5 : 3.2, ...items.map(x => cbTopeGramos(x.food) / x.qty)));
    return { g, items, aporta, ideal, insiste, aceite, min, max, veces: limitar(ideal, min, max), listo: null };
  }).filter(Boolean);
  const total = () => CB_MACROS.reduce((o, k) => ({ ...o, [k]: grupos.reduce((s, x) => s + (x.listo ? x.listo.aporta[k] : x.aporta[k] * x.veces), 0) }), {});
  // Mínimos cuadrados con límites: se acomoda un grupo a la vez hasta que ya ninguno se mueve.
  const acomodar = () => {
    for (let vuelta = 0, mueve = 1; vuelta < 80 && mueve > 1e-3; vuelta++) {
      mueve = 0;
      grupos.forEach(x => {
        if (x.listo) return;
        const t = total();
        let arriba = x.insiste / x.ideal, abajo = x.insiste / (x.ideal * x.ideal);
        CB_MACROS.forEach(k => {
          if (!(meta[k] > 0)) return;
          const w = pesa[k] * x.aporta[k] / (meta[k] * meta[k]);
          arriba += w * (meta[k] - t[k] + x.aporta[k] * x.veces);
          abajo += w * x.aporta[k];
        });
        const nuevo = limitar(arriba / abajo, x.min, x.max);
        mueve = Math.max(mueve, Math.abs(nuevo - x.veces));
        x.veces = nuevo;
      });
    }
  };
  acomodar();
  // Se redondea un grupo y los que faltan se vuelven a acomodar. El carbohidrato va al final porque con él se cierran las kcal.
  grupos.forEach(x => {
    const items = x.items.map(it => {
      const paso = cbPasoGramos(it.food), n = Math.round(it.qty * x.veces / paso);
      return { ...it, qty: x.g === 'otro' ? it.qty : Math.round((n || (x.aceite ? 0 : 1)) * paso) };
    }).filter(it => it.qty > 0);
    x.listo = { items, aporta: suma(items) };
    acomodar();
  });
  const t = total(), dif = CB_MACROS.reduce((o, k) => ({ ...o, [k]: meta[k] > 0 ? t[k] / meta[k] - 1 : 0 }), {});
  const torcido = grupos.reduce((s, x) => s + (x.g === 'grasa' || x.g === 'otro' ? 0 : Math.abs(Math.log(Math.max(0.1, x.veces) / x.ideal))), 0) / grupos.length;
  return {
    items: grupos.flatMap(g => g.listo.items).sort((a, b) => a.i - b.i).map(({ foodId, food, qty }) => ({ foodId, food, qty })), total: t, dif,
    error: 3 * Math.abs(dif.kcal) + 2 * Math.abs(dif.protein) + Math.abs(dif.carbs) + 0.7 * Math.abs(dif.fat) + 0.3 * torcido
  };
}
// Lo que le toca a una comida de las metas del día.
function cbMetaDeComida(comidas, m, macros) {
  const parte = cbParteDelDia(m.name) / (comidas.reduce((s, x) => s + cbParteDelDia(x.name), 0) || 1);
  return CB_MACROS.reduce((o, k) => ({ ...o, [k]: (macros[k] || 0) * parte }), {});
}
const cbComoOpcion = (id, r) => ({ id, scale: 1, customItems: r.items.map(({ foodId, qty }) => ({ foodId, qty })) });
// ¿Quedó lejos de lo que le toca a la comida? Más de 10% de las kcal o 20% de la proteína, sin contar diferencias chicas.
const cbLejos = (r, meta) => Math.abs(r.dif.kcal) * meta.kcal > Math.max(50, meta.kcal * 0.1) || Math.abs(r.dif.protein) * meta.protein > Math.max(8, meta.protein * 0.2);
// Los menús ya cuadrados a una comida, del mejor al peor: [{ id, r, lejos, nivel }]. Fuera lo que le da alergia y los menús con un
// alimento que ya no está en el catálogo; después de los que cuadran van los ya usados y los que llevan algo que no le gusta. Entre
// parecidos gana el que trae la verdura o la fruta que esa comida pide.
function cbMenusQueCuadran(menus, meta, porciones, evitar, usados) {
  const sinVerde = r => ['verdura', 'fruta'].filter(g => porciones && porciones[g] > 0 && !r.items.some(x => cbSinAcentos(x.food.category) === g)).length;
  return menus.filter(m => (m.items || []).every(it => it.food)).map(m => {
    const choque = evitar.menu(m), r = choque && choque.tipo === 'alergia' ? null : cbCuadrarReceta(m.items || [], meta, porciones), lejos = r && cbLejos(r, meta);
    return r && { id: m.id, r, lejos, nivel: (lejos ? 4 : 0) + (usados && usados.has(m.id) ? 2 : 0) + (choque ? 1 : 0), error: r.error + 0.25 * sinVerde(r) };
  }).filter(Boolean).sort((a, b) => a.nivel - b.nivel || a.error - b.error);
}
// Hasta 5 opciones para cada comida, de los menús del coach. Si hay 3 que cuadran no se rellena con las que no. La primera de cada comida
// busca otra proteína que la de las anteriores.
function cbArmarComidas(comidas, macros, porciones, menus, evitar) {
  const porId = new Map(menus.map(m => [m.id, m])), usados = new Set(), primeras = [], tiempos = new Set(comidas.map(m => cbTiempoDe(m.name)));
  const armadas = comidas.map(m => {
    const tiempo = cbTiempoDe(m.name), meta = cbMetaDeComida(comidas, m, macros), lista = cbMenusQueCuadran(menus.filter(x => x.slot === tiempo), meta, porciones[m.id], evitar, usados);
    const cuadran = lista.filter(x => !x.lejos), van = cbVariar(cuadran.length >= 3 ? cuadran : lista.slice(0, 3), 5, x => porId.get(x.id), x => x.nivel, tiempo);
    const otra = van.findIndex(x => x.nivel === van[0].nivel && !primeras.includes(cbProteinaMenu(porId.get(x.id))));
    if (otra > 0) van.unshift(...van.splice(otra, 1));
    if (van[0]) primeras.push(cbProteinaMenu(porId.get(van[0].id)));
    van.forEach(x => usados.add(x.id));
    return { meta, van, comida: { ...m, options: van.map(x => cbComoOpcion(x.id, x.r)) } };
  });
  return { meals: armadas.map(x => x.comida), armadas, alergia: menus.filter(x => tiempos.has(x.slot) && (evitar.menu(x) || {}).tipo === 'alergia').length };
}
// Las comidas cuando el coach cambia cuántas son: las principales se quedan y las colaciones se acomodan entre ellas.
function cbComidasDelDia(comidas, n) {
  if (comidas.length === n) return comidas;
  const nueva = (name, time) => ({ id: CB.uid(), name, time, options: [] });
  const [desayuno, comida, cena] = [['Desayuno', '8:00'], ['Comida', '14:00'], ['Cena', '20:00']].map(([t, h]) => comidas.find(m => cbTiempoDe(m.name) === t) || nueva(t, h));
  return n === 3 ? [desayuno, comida, cena] : n === 4 ? [desayuno, comida, nueva('Colación', '17:30'), cena] : [desayuno, nueva('Colación 1', '11:00'), comida, nueva('Colación 2', '17:30'), cena];
}
// Lo que hace falta saber de la persona y no está en su ficha. Si el expediente no se pudo leer no se arma nada: no se sabría de sus alergias.
async function cbDatosBorrador(client, anterior) {
  const de = (tabla, sel) => window.CB_SUPA.from(tabla).select(sel);
  const programa = async () => { // los días de pesas de la primera semana de su programa activo
    const { data: prog } = await de('programs', 'id').eq('patient_id', client.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle();
    const { data: semana } = prog ? await de('program_weeks', 'id').eq('program_id', prog.id).order('week_number').limit(1).maybeSingle() : {};
    const { data: dias } = semana ? await de('program_days', 'session_type, est_duration_min').eq('program_week_id', semana.id) : {};
    const pesas = (dias || []).filter(d => !/deporte|recuperacion/.test(d.session_type || '')), min = pesas.map(d => +d.est_duration_min).filter(Boolean);
    return { pesas: pesas.length, min: min.length ? Math.round(min.reduce((a, b) => a + b, 0) / min.length / 5) * 5 : 60, deporte: (dias || []).filter(d => d.session_type === 'deporte').length };
  };
  const [exp, pesos, prog] = await Promise.all([de('clinical_records', 'clinicos, dieteticos').eq('patient_id', client.id).maybeSingle(), window.CBS.listWeights(client.id, 60), anterior && anterior.calc ? null : programa()]);
  if (exp.error) return { error: true };
  const { clinicos, dieteticos } = exp.data || {}, dice = t => { const s = (t || '').trim(); return /[a-z]{3}/.test(cbTextoPlano(s).replace(/\b(ningun[oa]s?|nada|niega|negad[oa]s?|sin|no|tiene|tengo|alergias?|intolerancias?|antecedentes)\b/g, '')) ? s : ''; };
  return { alergias: dice(dieteticos && dieteticos.alergias_alimentarias), contesto: (dieteticos && dieteticos.alergias_alimentarias || '').trim(), antecedentes: dice(clinicos && clinicos.antecedentes_patologicos),
    cuidado: cbCuidados([clinicos && clinicos.antecedentes_patologicos, clinicos && clinicos.medicamentos_actuales].map(dice).join('. ')), peso: pesos[pesos.length - 1] || null, programa: prog };
}
/* La tarjeta. `calc` y `calcular` son los de la calculadora del editor; `anterior`, su último plan. `onEmpezar` pone en la calculadora lo
   que ya se sabe de su actividad y `onArmar(calc, comidas, alergias)` llena el plan y regresa lo que quedó. */
function BorradorPlan({ client, calc, calcular, faltanDatos, kg, talla, edad, sexo, plan, platillos, menus, evitar, anterior, onEmpezar, onArmar, onEditarFicha }) {
  const [datos, setDatos] = React.useState(null), [cual, setCual] = React.useState(''), [num, setNum] = React.useState({});
  const [n, setN] = React.useState(0), [visto, setVisto] = React.useState(false), [listo, setListo] = React.useState(null);
  const resultado = React.useRef(null);
  React.useEffect(() => { if (listo && resultado.current) resultado.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [listo]);
  const leer = () => { setDatos(null); cbDatosBorrador(client, anterior).then(setDatos, () => setDatos({ error: true })); };
  React.useEffect(leer, [client.id]);
  const miles = x => Math.round(x).toLocaleString('es-MX'), objetivo = CB_BORRADOR.find(x => x.id === cual), cuantas = n || plan.meals.length;
  const gasto = faltanDatos.length ? null : calcular(calc).get, v = { kcal: parseFloat(num.kcal), gkg: parseFloat(num.gkg), grasa: parseFloat(num.grasa) };
  const imc = kg && talla ? kg / (talla / 100) ** 2 : null;
  // Lo que suma un día con sus platillos: el promedio de las opciones de cada comida, porque la persona va rotando entre ellas.
  const dia = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  plan.meals.forEach((m, i) => { const suyos = platillos.filter(x => x.clave.startsWith(i + '-')); suyos.forEach(x => x.filas.forEach(f => f.food && CB_MACROS.forEach(k => { dia[k] += (+f.food[k] || 0) * f.qty / 100 / suyos.length; }))); });
  // Cuándo no propone números: los pone el coach, o dice que no es su caso (leyó mal el expediente) y quiere los de la tabla.
  const cuidados = x => visto || !x ? [] : [...datos.cuidado.map(c => 'su expediente habla de ' + c), ...(edad < 18 ? ['tiene ' + edad + ' años y la tabla es para adultos'] : []), ...(imc && imc < 18.5 && x.kcal < 0 ? ['su IMC es ' + imc.toFixed(1) + ', bajo peso'] : [])];
  const conCifras = x => ({ kcal: x.kcal, gkg: x.gkg, grasa: x.grasa });
  // Las tres cifras como las usa la calculadora: un ajuste en kcal y porcentajes enteros que suman 100.
  const hacerCalc = c => {
    if (!gasto || ![c.kcal, c.gkg, c.grasa].every(Number.isFinite) || c.kcal < -60 || c.kcal > 60 || !(c.gkg > 0) || !(c.grasa > 0)) return null;
    const meta = Math.round(gasto * (1 + c.kcal / 100) / 10) * 10, pctP = Math.round(c.gkg * kg * 400 / meta), pctF = Math.round(c.grasa);
    return { ...calc, adjustKcal: meta - gasto, pctP, pctF, pctC: 100 - pctP - pctF };
  };
  const nuevo = hacerCalc(v), r = nuevo && calcular(nuevo), sinLugar = !!nuevo && nuevo.pctC < 5, suyos = listo && listo.macros;
  const mismos = listo && r && r.planKcal === suyos.kcal && r.gP === suyos.protein && r.gF === suyos.fat && cuantas === plan.meals.length, mismasMetas = listo && ['kcal', 'protein', 'carbs', 'fat'].every(k => plan[k] === suyos[k]);
  const aMano = listo && plan.meals !== listo.meals; // ya movió algún platillo o comida
  const elegir = x => {
    if (!cual) {
      const antes = anterior && anterior.calc, { pesas, min } = datos.programa || {};
      const { adjustKcal, manualKcal, pctP, pctC, pctF, ...actividad } = antes || {};
      onEmpezar({ calc: antes && antes.formula !== 'kcal/día (manual)' ? actividad : pesas ? { acts: [cbNuevaActividad('pesas', 0, pesas, min)] } : {}, comidas: anterior && anterior.meals && anterior.meals.length >= 3 ? anterior.meals : null });
    }
    setCual(x.id);
    setNum(cuidados(x).length ? {} : conCifras(x));
  };
  const armar = cifras => {
    const c = cifras ? hacerCalc(cifras) : nuevo, conMenus = plan.meals.some(m => (m.options || []).length);
    if (conMenus && (!listo || aMano) && !window.confirm('Esto cambia los menús que ya tiene este plan. ¿Armar el borrador de todos modos?')) return;
    if (cifras) setNum(conCifras(cifras));
    setListo({ ...onArmar(c, cbComidasDelDia(plan.meals, cuantas), datos.alergias), cifras: cifras || v, gasto });
    setN(0); // ya quedaron en el plan
  };
  const ir = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const chico = { fontSize: 12.5, lineHeight: 1.45, color: cbColors.zinc500 }, titulo = { fontSize: 12, fontWeight: 600, color: cbColors.zinc500, marginBottom: 6 };
  const ficha = on => ({ border: '1px solid ' + (on ? cbColors.sel : cbColors.zinc300), background: on ? cbColors.sel : cbColors.cardBg, color: on ? '#fff' : cbColors.zinc700, borderRadius: 9999, padding: '9px 16px', minHeight: 44, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' });
  const aviso = (texto, ...botones) => cbE("div", { role: 'status', style: { ...cbTonoMotivo('gusto'), borderRadius: 12, padding: '10px 14px', fontSize: 13, lineHeight: 1.5, marginTop: 12 } }, texto, botones.length ? cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } }, ...botones) : null);
  const boton = (texto, onClick) => cbE(Btn, { key: texto, size: 'sm', variant: 'outline', onClick, style: { flexShrink: 0 } }, texto);
  const lista = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1] : xs[0] || '';
  const acts = calc.metodo === 'partes' ? calc.acts || [] : [], vida = CB_VIDA_DIARIA.find(d => d.id === (calc.dia || 'sentado'));
  const actividad = calc.metodo !== 'partes' ? 'nivel general ' + (calc.actLevel || '').toLowerCase() : 'vida diaria «' + vida.no + '»' + (acts.length ? ', ' + lista(acts.map(a => a.no.split(',')[0].toLowerCase() + ' (' + a.s + (+a.s === 1 ? ' día' : ' días') + ' de ' + a.m + ' min)')) : ', sin entrenamiento');
  const origen = !datos ? '' : anterior && anterior.calc ? ' Es la de su plan anterior.' : datos.programa && datos.programa.pesas ? ' Las pesas salen de su programa.' : '';
  // ── Lo que conviene revisar de lo que quedó armado. Cada cosa sale solo si aplica: [importa, texto, botón]
  const revisar = () => {
    const { meals, armadas, alergia, macros, cifras } = listo, nombre = id => { const m = menus.find(x => x.id === id); return m ? m.name : ''; }, cosas = [];
    cosas.push(datos.alergias ? [1, 'Alergias en su expediente: «' + datos.alergias + '». ' + (alergia ? 'Dejé fuera ' + alergia + (alergia === 1 ? ' menú' : ' menús') + ' por eso.' : 'Ningún menú tuyo choca por nombre.') + ' La app solo compara nombres: revisa los ingredientes.']
      : datos.contesto ? [0, 'Alergias en su expediente: «' + datos.contesto + '».'] : [1, 'Su expediente no dice si tiene alergias. Pregúntale antes de activar el plan.']);
    if (datos.antecedentes) cosas.push([1, 'Antecedentes en su expediente: «' + datos.antecedentes.slice(0, 160) + (datos.antecedentes.length > 160 ? '…' : '') + '». Tómalos en cuenta.']);
    if (datos.peso && Math.abs(datos.peso.weightKg - kg) >= 1) cosas.push([1, 'Su último peso es ' + datos.peso.weightKg + ' kg (' + CB.fmtDate(datos.peso.date) + ') y el cálculo usa los ' + kg + ' de su ficha.', boton('Abrir su ficha', onEditarFicha)]);
    const minimo = sexo === 'F' ? 1200 : 1500, sube = Math.round((minimo / listo.gasto - 1) * 1000) / 10;
    if (macros.kcal < minimo) cosas.push([1, 'Son ' + miles(macros.kcal) + ' kcal. Por debajo de ' + miles(minimo) + ' es difícil que cubra sus nutrientes.', boton('Subir a ' + miles(minimo), () => armar({ ...cifras, kcal: sube }))]);
    if (imc >= 30) {
      const ref = Math.round(cifras.gkg * 30 * (talla / 100) ** 2), otro = Math.round(ref / kg * 100) / 100;
      if (macros.protein - ref >= 8 && objetivo && cifras.gkg === objetivo.gkg) cosas.push([1, 'Su IMC es ' + Math.round(imc) + '. Hay guías que en ese caso cuentan la proteína con menos peso: serían ' + ref + ' g y no ' + macros.protein + '.', boton('Usar ' + ref + ' g', () => armar({ ...cifras, gkg: otro }))]);
    }
    if (calc.metodo === 'partes' && !acts.length) cosas.push([1, 'No hay entrenamiento en la cuenta. Si entrena, agrégalo y vuelve a armar.', boton('Agregar entrenamiento', () => ir('cb-dietocalculo'))]);
    if (datos.programa && datos.programa.deporte && !acts.some(a => a.a !== 'pesas')) cosas.push([1, 'Su programa tiene ' + datos.programa.deporte + (datos.programa.deporte === 1 ? ' día' : ' días') + ' de deporte que no están en la cuenta.', boton('Agregarlos', () => ir('cb-dietocalculo'))]);
    if (!aMano) armadas.forEach(({ van }, i) => {
      const lejos = van.filter(x => x.lejos), m = meals[i].name;
      if (!van.length) cosas.push([1, m + ' se quedó sin opciones: ningún menú tuyo de ese tiempo le sirve.']);
      else if (lejos.length) cosas.push([1, m + ': ' + lista(lejos.map(x => '«' + nombre(x.id) + '»')) + (lejos.length === 1 ? ' no llega' : ' no llegan') + ' bien a la meta. Ajusta las cantidades o cámbialo.']);
    });
    const grande = Math.max(...armadas.map(x => x.meta.kcal));
    if (grande > 1000 && cuantas < 5) cosas.push([0, 'La comida más grande lleva ' + miles(grande) + ' kcal. Con más comidas al día, las raciones quedan más normales.']);
    const conGusto = armadas.flatMap(x => x.van).filter(x => (evitar.menu(menus.find(m => m.id === x.id)) || {}).tipo === 'gusto').length;
    if (conGusto && !aMano) cosas.push([0, (conGusto === 1 ? '1 platillo lleva' : conGusto + ' platillos llevan') + ' algo que no le gusta. Abajo se cambia con un toque.']);
    const verde = armadas.reduce((t, { van }) => t + (van.length ? van.reduce((s, x) => s + x.r.items.filter(it => /^(verdura|fruta)$/.test(cbSinAcentos(it.food.category))).reduce((q, it) => q + it.qty, 0), 0) / van.length : 0), 0);
    if (!aMano) cosas.push([verde < 400 ? 1 : 0, 'Verdura y fruta: unos ' + Math.round(verde / 10) * 10 + ' g al día' + (verde < 400 ? ', y la OMS pide al menos 400.' : '. La OMS pide al menos 400.')]);
    return cosas.sort((a, b) => b[0] - a[0]);
  };
  const casilla = (t, k, unidad, grande, abajo) => cbE("div", { style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 14, padding: '12px 14px' } }, cbE("div", { style: titulo }, t),
    k ? cbE("label", { style: { display: 'flex', alignItems: 'center', gap: 8, minHeight: 40, fontSize: 13, color: cbColors.zinc600 } }, cbE(NumInput, { value: num[k] ?? '', step: k === 'gkg' ? 0.1 : 1, 'aria-label': t + ', ' + unidad, onChange: e => setNum({ ...num, [k]: e.target.value }), style: { width: 72, flexShrink: 0 } }), unidad)
      : cbE("div", { style: { fontSize: 13, color: cbColors.zinc600, minHeight: 40, display: 'flex', alignItems: 'center' } }, unidad),
    cbE("div", { style: { fontSize: 22, fontWeight: 800, color: cbColors.zinc900, marginTop: 8, fontVariantNumeric: 'tabular-nums' } }, grande), cbE("div", { style: { ...chico, fontSize: 12 } }, abajo));
  // Las cuatro en fila, o de dos en dos si no caben
  const pares = (...c) => cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 10, marginTop: 14 } }, [0, 2].map(i => cbE("div", { key: i, style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 } }, ...c.slice(i, i + 2))));
  const porKilo = g => kg ? (Math.round(g / kg * 10) / 10).toFixed(1) + ' g por kilo' : '', cambio = r ? r.planKcal - gasto : 0;
  return cbE(Card, { style: { marginBottom: 14, border: '1.5px solid ' + cbColors.sel } },
    cbE(SectionTitle, { right: client.goal ? cbE("span", { style: chico }, 'En su ficha: ' + client.goal) : null }, "Armar borrador"),
    cbE("div", { style: { ...chico, fontSize: 13.5, marginBottom: 12 } }, "Elige el objetivo y se llenan calorías, macros, porciones y menús. Cambias lo que quieras y nada le llega hasta que toques «Guardar y activar»."),
    faltanDatos.length ? cbE("div", { role: 'status', style: { fontSize: 13.5, color: cbColors.zinc700 } }, faltanDatos.length > 1 ? 'Para armarlo faltan ' : 'Para armarlo falta ', cbE("b", null, lista(faltanDatos)), '.') // el botón a la ficha está justo abajo
      : !datos ? cbE("div", { role: 'status', style: chico }, 'Leyendo su expediente…')
      : datos.error ? aviso('No pude leer su expediente, así que no sé si tiene alergias. Sin eso no armo menús.', boton('Reintentar', leer))
      : cbE(React.Fragment, null,
        cbE("div", { role: 'group', 'aria-label': 'Objetivo', style: { display: 'flex', flexWrap: 'wrap', gap: 8 } }, CB_BORRADOR.map(x => cbE("button", { key: x.id, type: 'button', 'aria-pressed': cual === x.id, onClick: () => elegir(x), style: ficha(cual === x.id) }, x.no))),
        cuidados(objetivo).length ? aviso(cbE(React.Fragment, null, 'Aquí no te propongo números: ', cbE("b", null, lista(cuidados(objetivo))), '. Ponlos tú y con ellos armo porciones y menús.'), boton('No es su caso, usar los de la tabla', () => { setVisto(true); setNum(conCifras(objetivo)); })) : null,
        objetivo ? cbE(React.Fragment, null,
          pares(
            casilla('Calorías', 'kcal', '% contra su gasto', r ? miles(r.planKcal) + ' kcal' : '—', gasto == null ? 'Elige abajo una fórmula' : !r ? 'Gasta unas ' + miles(gasto) : cambio ? miles(Math.abs(cambio)) + (cambio < 0 ? ' menos' : ' más') + ' que su gasto (' + miles(gasto) + ')' : 'Lo mismo que gasta'),
            casilla('Proteína', 'gkg', 'g por kilo', r ? r.gP + ' g' : '—', r ? nuevo.pctP + '% de las calorías' : ''),
            casilla('Grasa', 'grasa', '% de las calorías', r ? r.gF + ' g' : '—', r ? porKilo(r.gF) : ''),
            casilla('Carbohidratos', null, 'Lo que queda', r && !sinLugar ? r.gC + ' g' : '—', r && !sinLugar ? porKilo(r.gC) : '')),
          cbE("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 18px', marginTop: 12 } },
            cbE("div", { role: 'group', 'aria-label': 'Comidas al día', style: { display: 'flex', alignItems: 'center', gap: 6 } }, cbE("span", { style: { ...titulo, margin: 0 } }, 'Comidas al día'), [...new Set([3, 4, 5, plan.meals.length])].sort().map(x => cbE("button", { key: x, type: 'button', 'aria-pressed': cuantas === x, onClick: () => setN(x), style: { ...ficha(cuantas === x), padding: 0, width: 44 } }, x))),
            cbE("div", { style: { ...chico, flex: '1 1 280px' } }, 'Su actividad: ' + actividad + '.' + origen + ' ', cbE("button", { type: 'button', onClick: () => ir('cb-dietocalculo'), style: { border: 0, background: 'none', padding: '4px 0', color: cbColors.zinc900, fontWeight: 700, textDecoration: 'underline', fontFamily: 'inherit', fontSize: 12.5, cursor: 'pointer' } }, 'Cambiar'))),
          cbE("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', marginTop: 14 } },
            mismos && mismasMetas && !aMano ? null : cbE(Btn, { onClick: () => armar(), variant: mismos ? 'outline' : 'primary', disabled: !r || sinLugar || !menus.length, style: { minHeight: 44, ...(mismos ? {} : { background: cbColors.marca }) } }, listo ? 'Volver a armar' : 'Armar borrador'),
            cbE("span", { style: { ...chico, flex: '1 1 260px' } }, !menus.length ? 'Cargando tus menús…' : sinLugar ? 'Con esa proteína y esa grasa no queda lugar para carbohidratos.' : gasto == null ? 'Elige abajo una fórmula para saber cuánto gasta.' : !r ? 'Escribe las tres cifras para armarlo. Las calorías van de -60 a 60%.' : listo && !mismos ? 'Cambiaste los números: los menús siguen como estaban hasta que lo vuelvas a armar.' : listo && !mismasMetas ? 'Las metas del plan ya no son las de este borrador. Si lo vuelves a armar, regresan a ' + miles(suyos.kcal) + ' kcal.' : 'No uses estos números tal cual en embarazo, lactancia, menores de 18, enfermedad del riñón, diabetes con insulina ni trastornos alimentarios.'))) : null,
        listo ? cbE("div", { ref: resultado, role: 'status', style: { scrollMargin: '80px 0', borderTop: '1px solid ' + cbColors.zinc200, marginTop: 16, paddingTop: 14 } },
          cbE("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
            cbE("div", { style: { fontSize: 14, color: cbColors.zinc800, lineHeight: 1.5 } }, cbE("b", null, 'Listo. '), 'Un día con sus platillos da en promedio ', cbE("b", null, miles(dia.kcal) + ' kcal'), ' · P ' + Math.round(dia.protein) + ' · C ' + Math.round(dia.carbs) + ' · G ' + Math.round(dia.fat) + '. Falta guardarlo.'),
            boton('Ver los menús', () => ir('cb-comidas'))),
          cbE("div", { style: { ...titulo, marginTop: 14 } }, 'Qué revisar'),
          cbE("ul", { style: { listStyle: 'none', margin: 0, padding: 0 } }, revisar().map(([importa, texto, b]) => cbE("li", { key: texto, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid ' + cbColors.zinc100, fontSize: 13.5, lineHeight: 1.45, color: cbColors.zinc700 } },
            cbE("span", { style: { color: importa ? cbColors.amber700 : cbColors.ok600, lineHeight: 0, flexShrink: 0 } }, cbE(CbIcon, { name: importa ? 'alerta' : 'ok', size: 17 })), cbE("span", { style: { flex: 1, minWidth: 0 } }, texto), b || null)))) : null));
}
function PlanEditor({
  plan,
  client,
  coachId,
  anterior,
  onEditarFicha,
  onClose
}) {
  const [p, setP] = React.useState(plan);
  const [menus, setMenus] = React.useState([]);
  const [exclusions, setExclusions] = React.useState([]);
  const conBorrador = React.useRef(false); // este plan se armó con "Armar borrador"
  const recentlyShown = React.useRef({}); // { 'mealId_optIdx': [menuId, menuId, ...] } — evita repetir al regenerar
  const [busy, setBusy] = React.useState(false);
  const [genBusy, setGenBusy] = React.useState(false);
  const [composingMeal, setComposingMeal] = React.useState(null); // id (o índice) del tiempo de comida que está componiendo IA ahora mismo
  const [err, setErr] = React.useState('');
  const [menuBuilder, setMenuBuilder] = React.useState(false);
  const [addingTo, setAddingTo] = React.useState(null);
  const [adjustOpt, setAdjustOpt] = React.useState(null); // { mealIdx, optIdx, menu, customItems }
  const [showExclusions, setShowExclusions] = React.useState(false);
  // Lo que ya llegó del catálogo: primero los alimentos de siempre y los de este plan, luego todos.
  const catalogo = useCatalogoAlimentos((plan.meals || []).flatMap(m => (m.options || []).flatMap(o => (o && o.customItems || []).map(ci => ci.foodId))));
  const allFoods = catalogo.foods;
  const [comboMeal, setComboMeal] = React.useState(null); // tiempo de comida que espera el catálogo para "Nueva combinación"
  // Filtro por grupo + búsqueda para "agregar cualquier alimento de tu catálogo" en
  // el panel de Ajustar -- mismo patrón que el selector de ejercicios y el de
  // MenuBuilder, para no mostrar los 204 alimentos de un jalón.
  const [catalogFilter, setCatalogFilter] = React.useState({ category: '', q: '' });
  const [alergiasTxt, setAlergiasTxt] = React.useState(null); // null = cargando
  const [gustosTxt, setGustosTxt] = React.useState(''); // lo que no le gusta, como está en el expediente
  const evitar = React.useMemo(() => cbEvitar(alergiasTxt, gustosTxt), [alergiasTxt, gustosTxt]);
  const porId = React.useMemo(() => new Map((allFoods || []).map(f => [f.id, f])), [allFoods]);
  const angosto = useCoachNarrow();
  const [cambio, setCambio] = React.useState(null); // el alimento que se está cambiando: { de, clave } o { de, ajuste: true }
  const [hecho, setHecho] = React.useState(null); // el último cambio, para poder deshacerlo
  const [ajustando, setAjustando] = React.useState(false); // la ventana para llevar los platillos a la meta
  const [ajustado, setAjustado] = React.useState(null); // lo que había antes del ajuste, para poder deshacerlo

  // Normaliza una opción que puede ser string (legacy) u objeto {id, scale}
  const optId = o => typeof o === 'string' ? o : o.id;
  const optScale = o => typeof o === 'string' ? 1 : o.scale ?? 1;
  React.useEffect(() => {
    window.CBS.listMenus().then(setMenus);
    window.CBS.listMenuExclusions(client.id).then(setExclusions);
    window.CBS.getClinicalRecord(client.id).then(rec => {
      const d = rec && rec.dieteticos || {};
      setGustosTxt((d.alimentos_no_le_gustan || '').trim());
      setAlergiasTxt((d.alergias_alimentarias || '').trim());
    }).catch(() => setAlergiasTxt(''));
    if (plan.id && plan.meals && plan.meals.length) {
      plan.meals.forEach(m => {
        if (m.id) {
          window.CBS.getMealEquivalences(m.id).then(eqs => {
            if (eqs.length) {
              const eq = {};
              eqs.forEach(e => {
                eq[e.group_name] = e.portions;
              });
              setMealEq(prev => ({
                ...prev,
                [m.id]: eq
              }));
              setMealMode(prev => ({
                ...prev,
                [m.id]: 'equivalentes'
              }));
            }
          });
        }
      });
    }
  }, [client.id]);
  const cw = client.weightKg || null;
  const ch = client.heightCm;
  const cage = CB.ageFrom(client.birthDate) ?? client.age;
  const sexo = { Femenino: 'F', Masculino: 'M' }[client.sex]; // sin sexo no se calcula: antes contaba como mujer sin avisar
  const faltanDatos = [['su sexo', sexo], ['su peso', cw], ['su estatura', ch], ['su fecha de nacimiento', cage]].filter(x => !x[1]).map(x => x[0]);
  const esNuevo = React.useRef(!plan.id).current;
  const calc = p.calc || {
    // Los planes nuevos abren con el cálculo por partes; los guardados se quedan como estaban.
    ...(esNuevo ? { metodo: 'partes', dia: 'sentado', diaF: CB_VIDA_DIARIA[0].f, acts: [] } : {}),
    formula: 'Mifflin-St Jeor',
    actLevel: 'Moderada',
    factorOverride: '',
    adjustKcal: 0,
    manualKcal: '',
    pctP: 30,
    pctC: 40,
    pctF: 30
  };
  function computeCalc(c) {
    const fn = FORMULAS[c.formula];
    const geb = fn && !faltanDatos.length ? Math.round(fn(cw, ch, cage, sexo === 'M')) : null;
    const ad = ACT_FACTORS.find(a => a.id === c.actLevel) || ACT_FACTORS[2];
    const ov = parseFloat(c.factorOverride);
    const partes = c.metodo === 'partes';
    const entreno = partes ? cbEntrenoKcal(c, cw) : null;
    const factor = partes ? cbFactorDia(c) : c.factorOverride !== '' && c.factorOverride != null && !isNaN(ov) ? ov : ad[sexo];
    const get = geb != null ? Math.round(geb * factor + (partes ? entreno.dia : 0)) : null;
    const planKcal = c.formula === 'kcal/día (manual)' ? parseInt(c.manualKcal) || 0 : get != null ? get + (parseInt(c.adjustKcal) || 0) : 0;
    const gP = Math.round(planKcal * (c.pctP || 0) / 100 / 4);
    const gC = Math.round(planKcal * (c.pctC || 0) / 100 / 4);
    const gF = Math.round(planKcal * (c.pctF || 0) / 100 / 9);
    return {
      geb,
      factor,
      entreno,
      get,
      planKcal,
      gP,
      gC,
      gF
    };
  }
  const sinResultado = c => !!faltanDatos.length && c.formula !== 'kcal/día (manual)';
  const cc = computeCalc(calc);
  const kcalPlan = parseInt(p.kcal) || 0;
  const setCalc = patch => {
    const nc = {
      ...calc,
      ...patch
    };
    const r = computeCalc(nc);
    setP({
      ...p,
      calc: nc,
      // Si a la persona le falta un dato no hay resultado: un plan ya hecho conserva sus números en vez de irse a cero.
      ...(sinResultado(nc) && !esNuevo ? {} : {
        kcal: r.planKcal,
        protein: r.gP,
        carbs: r.gC,
        fat: r.gF
      })
    });
  };
  const pctSum = (calc.pctP || 0) + (calc.pctC || 0) + (calc.pctF || 0);
  const menuById = id => menus.find(m => m.id === id);
  // Alimentos agregados con "Ajustar" que todavía no llegan: sin ellos esas opciones salen con menos
  // kcal, y no se pueden comparar con sus alergias.
  const alimentosSinCargar = catalogo.estado === 'completo' ? 0 : (() => {
    const faltan = new Set();
    (p.meals || []).forEach(m => (m.options || []).forEach(o => {
      const deReceta = o && (menuById(optId(o)) || {}).items || [];
      (o && o.customItems || []).forEach(ci => {
        if (!deReceta.some(it => it.foodId === ci.foodId)) faltan.add(ci.foodId);
      });
    }));
    if (faltan.size) (allFoods || []).forEach(f => faltan.delete(f.id));
    return faltan.size;
  })();
  const platillos = cbPlatillos(p.meals, menus, porId);
  const losQueLlevan = id => platillos.filter(x => x.filas.some(f => f.foodId === id));
  const conAlergia = lista => lista.map(x => ({ ...x, choque: evitar.opcion(x.o, x.menu, x.filas) })).filter(x => x.choque && x.choque.tipo === 'alergia')
    .map(x => x.donde + ' "' + x.nombre + '": ' + (x.choque.que.join(', ') || 'lo dice su nombre'));
  const choquesAlergia = alergiasTxt ? conAlergia(platillos) : [];
  // Los alimentos de este plan que no van con la persona, con cuántos platillos los llevan
  const evitados = tipo => [...new Map(platillos.flatMap(x => x.filas).filter(f => f.food && evitar.alimento(f.food.name) === tipo).map(f => [f.foodId, f.food])).values()]
    .map(food => ({ food, n: losQueLlevan(food.id).length })).sort((a, b) => b.n - a.n);
  const cambiarAlimento = (de, por, claves, seguido) => {
    const nuevas = new Map(platillos.filter(x => claves.includes(x.clave)).map(x => [x.clave, cbCambiarEnOpcion(x.o, x.menu, x.filas, de, por)]));
    const meals = p.meals.map((m, mi) => ({ ...m, options: (m.options || []).map((o, oi) => nuevas.get(mi + '-' + oi) || o) }));
    setP({ ...p, meals });
    setHecho({ de, por, claves: [...(seguido ? hecho.claves : []), ...claves], antes: seguido ? hecho.antes : p.meals, despues: meals });
    setCambio(null);
  };
  const reciente = hecho && hecho.despues === p.meals ? hecho : null; // si ya movió otra cosa, no hay nada que deshacer
  // Se lee el expediente justo antes de escribir: así no se borra lo que el paciente haya llenado mientras tanto.
  const anotarGusto = async food => {
    const { data, error } = await window.CB_SUPA.from('clinical_records').select('dieteticos').eq('patient_id', client.id).maybeSingle();
    const dieteticos = data && data.dieteticos || {}, antes = (dieteticos.alimentos_no_le_gustan || '').trim();
    const yaEsta = !!cbEvitar('', antes).alimento(food.name), texto = yaEsta ? antes : (antes ? antes.replace(/[\s,.;]+$/, '') + ', ' : '') + cbNombreCorto(food);
    const res = error || yaEsta ? { error } : await window.CBS.saveClinicalRecord(client.id, coachId, { dieteticos: { ...dieteticos, alimentos_no_le_gustan: texto } });
    if (res.error) return alert('No se pudo anotar en su expediente. Revisa tu conexión e intenta de nuevo.');
    setGustosTxt(texto);
    setHecho(h => h && { ...h, anotado: true });
  };
  const menuMacros = (menu, scale, customItems) => {
    const t = {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    };
    if (customItems && customItems.length && menu.items) {
      const byId = {};
      // Un alimento agregado con "Ajustar" puede venir del catálogo completo, no solo de la receta
      // original — sin esto, esos alimentos se descontaban en silencio del total mostrado afuera.
      customItems.forEach(ci => {
        byId[ci.foodId] = porId.get(ci.foodId);
      });
      menu.items.forEach(it => {
        if (it.foodId) byId[it.foodId] = it.food;
      });
      customItems.forEach(ci => {
        const f = byId[ci.foodId];
        if (!f) return;
        const k = (ci.qty || 0) / 100;
        t.kcal += (f.kcal || 0) * k;
        t.protein += (f.protein || 0) * k;
        t.carbs += (f.carbs || 0) * k;
        t.fat += (f.fat || 0) * k;
      });
      Object.keys(t).forEach(k => t[k] = Math.round(t[k]));
      return t;
    }
    const s = scale ?? 1;
    (menu.items || []).forEach(it => {
      if (it.kcal != null && (it.kcal || it.protein || it.carbs || it.fat)) {
        t.kcal += it.kcal;
        t.protein += it.protein;
        t.carbs += it.carbs;
        t.fat += it.fat;
      } else if (it.food) {
        const k = it.qty / 100;
        t.kcal += (it.food.kcal || 0) * k;
        t.protein += (it.food.protein || 0) * k;
        t.carbs += (it.food.carbs || 0) * k;
        t.fat += (it.food.fat || 0) * k;
      }
    });
    Object.keys(t).forEach(k => t[k] = Math.round(t[k] * s));
    return t;
  };
  // Lo que suma un día con sus platillos: el promedio de las opciones de cada comida, porque la persona va rotando entre ellas.
  const tot = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  (p.meals || []).forEach((m, mi) => {
    const suyos = platillos.filter(x => x.clave.startsWith(mi + '-'));
    suyos.forEach(x => x.filas.forEach(f => f.food && Object.keys(tot).forEach(k => { tot[k] += (f.food[k] || 0) * f.qty / 100 / suyos.length; })));
  });
  // Micronutrientes: también con el promedio de las opciones de cada comida.
  const totMicros = cbJuntarMicros((p.meals || []).map(m => {
    const opciones = (m.options || []).filter(o => o && menuById(optId(o))).map(o => cbMicros(cbFilasDeOpcion(o, menuById(optId(o)), porId)));
    return cbJuntarMicros(opciones, opciones.length);
  }));
  const pct = p.kcal ? Math.round(tot.kcal / p.kcal * 100) : 0;
  const slotOf = cbTiempoDe;
  // Las kcal que le tocan a una comida: las de sus porciones o, si no tiene, su parte del día.
  const kcalDeComida = m => {
    const eq = mealEq[m.id] || mealEq[m.name] || {}, peso = x => slotOf(x.name) === 'Colación' ? 0.4 : 1;
    return EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.kcal, 0) || (p.kcal || 0) * peso(m) / (p.meals.reduce((t, x) => t + peso(x), 0) || 1);
  };
  // Adivina el "estilo" de un alimento por palabras clave en su nombre — para que la
  // combinación no mezcle cosas raras juntas (ej. salmón con coco fresco). No es perfecto
  // (se basa en el nombre, no en una etiqueta real), pero evita las combinaciones más obvias.
  const FOOD_STYLES = {
    mexicano: ['tortilla', 'frijol', 'nopal', 'jitomate', 'chile', 'salsa', 'jicama', 'elote', 'pozole', 'mole', 'chilaquil', 'taco', 'quesadilla', 'enchilada', 'tamal', 'jamaica', 'tamarindo', 'papaya', 'guayaba', 'mango', 'aguacate', 'requeson', 'requesón', 'panela'],
    desayuno_dulce: ['avena', 'granola', 'miel', 'yogurt', 'hot cake', 'hotcake', 'pan dulce', 'mermelada', 'cereal', 'fresa', 'platano', 'plátano', 'chia', 'chía', 'crema de cacahuate', 'crema de mani', 'crema de maní'],
    mediterraneo: ['aceite de oliva', 'aceituna', 'hummus', 'pepino', 'pita', 'feta', 'atun', 'atún', 'garbanzo', 'lenteja', 'espinaca'],
    asiatico: ['tofu', 'soya', 'edamame', 'teriyaki', 'miso', 'jengibre']
  };
  const guessStyle = name => {
    const n = (name || '').toLowerCase();
    for (const [style, words] of Object.entries(FOOD_STYLES)) {
      if (words.some(w => n.includes(w))) return style;
    }
    return null; // neutral — encaja en cualquier combinación (pollo, huevo, arroz, verduras comunes, etc.)
  };
  const createComboMenu = async mealIdx => {
    const mm = p.meals[mealIdx];
    const norm = s => (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const eq = mealEq[mm.id] || mealEq[mm.name] || {};
    const requiredGroups = EQ_GROUPS.filter(g => parseFloat(eq[g.key]) > 0);
    if (!requiredGroups.length) return alert('Primero asígnale porciones a esta comida en "Equivalentes".');
    // Esta sí elige entre TODOS los alimentos: si faltan, se esperan (con límite) o se avisa.
    let foodsCatalog = allFoods;
    if (catalogo.estado !== 'completo') {
      setComboMeal(mm.id || mealIdx);
      const res = await catalogo.recargar();
      setComboMeal(null);
      if (res.error) return alert('No se pudo cargar todo tu catálogo y para armar una combinación nueva hace falta completo. Revisa tu conexión e intenta de nuevo.');
      foodsCatalog = res.data;
    }

    // Misma lógica de "el mejor de los 3 más cercanos" que ya usa el generador automático —
    // pero aquí no partimos de ninguna receta existente, se arma 100% desde cero. Además,
    // en cuanto se define un estilo (ej. mexicano), se prefieren alimentos de ese mismo
    // estilo en los siguientes grupos, para que la combinación tenga más sentido junta.
    const items = [];
    const chosenNames = [];
    let comboStyle = null;
    requiredGroups.forEach(g => {
      const portionsN = parseFloat(eq[g.key]) || 0;
      const targetGroupKcal = portionsN * g.kcal;
      const delGrupo = (foodsCatalog || []).filter(f => norm(f.category) === norm(g.key) && f.portion_g > 0);
      const leVan = delGrupo.filter(f => !evitar.alimento(f.name));
      const candidates = leVan.length ? leVan : delGrupo;
      if (!candidates.length) return;
      const scored = candidates.map(f => {
        const qtyTry = Math.max(5, Math.round(f.portion_g * portionsN / 5) * 5);
        const kcalTry = (f.kcal || 0) * qtyTry / 100;
        return {
          f,
          diff: Math.abs(kcalTry - targetGroupKcal)
        };
      }).sort((a, b) => a.diff - b.diff);
      const top = scored.slice(0, Math.min(6, scored.length)); // muestreamos un poco más para tener de dónde filtrar por estilo
      let pool = top;
      if (comboStyle) {
        const sameStyle = top.filter(x => guessStyle(x.f.name) === comboStyle);
        if (sameStyle.length) pool = sameStyle; // preferir el mismo estilo si hay opciones
      }
      const bestFew = pool.slice(0, Math.min(3, pool.length));
      const chosen = bestFew[Math.floor(Math.random() * bestFew.length)].f;
      if (!comboStyle) {
        const s = guessStyle(chosen.name);
        if (s) comboStyle = s;
      }
      const qty = Math.max(5, Math.round(chosen.portion_g * portionsN / 5) * 5);
      items.push({
        foodId: chosen.id,
        qty
      });
      chosenNames.push(chosen.name);
    });
    if (!items.length) return alert('No encontré alimentos con "porción estándar" definida para armar esta combinación.');

    // Nombre sugerido: los primeros 2-3 alimentos, unidos de forma natural.
    const suggested = chosenNames.length <= 2 ? chosenNames.join(' con ') : chosenNames.slice(0, -1).join(', ') + ' y ' + chosenNames[chosenNames.length - 1];
    const name = window.prompt('Nombre para esta combinación nueva (la puedes editar cuando quieras desde el catálogo):', suggested);
    if (name === null) return; // canceló

    const res = await window.CBS.saveMenu({
      name: name.trim() || suggested,
      slot: slotOf(mm.name),
      items
    });
    if (res.error) return alert('Error al guardar: ' + res.error);
    const freshMenus = await window.CBS.listMenus();
    setMenus(freshMenus);
    const newMenu = freshMenus.find(x => x.name === (name.trim() || suggested) && x.slot === slotOf(mm.name));
    if (newMenu) {
      setP(prev => {
        const meals = [...prev.meals];
        const curMeal = meals[mealIdx];
        meals[mealIdx] = {
          ...curMeal,
          options: [...(curMeal.options || []), {
            id: newMenu.id,
            scale: 1
          }]
        };
        return {
          ...prev,
          meals
        };
      });
    }
  };
  // "Componer platillo con IA" -- el coach describe el platillo en texto libre (ej.
  // "chilaquiles con crema") y la IA elige alimentos del catálogo (y, si hace falta,
  // propone uno nuevo con macros estimados) en las cantidades que cuadran con el
  // objetivo de ESTE tiempo de comida -- el mismo objetivo (peso por tipo de comida,
  // o equivalentes si el tiempo ya los usa) que calcula regenerateOption más abajo.
  // Al terminar, guarda el resultado como un menú nuevo del catálogo (igual que
  // "🎲 Nueva combinación") para que quede editable/reutilizable como cualquier otro.
  const composeMealWithAI = async mealIdx => {
    const mm = p.meals[mealIdx];
    const description = window.prompt('Describe el platillo (ej. "chilaquiles con crema"):', '');
    if (!description || !description.trim()) return;
    if (!p.kcal) return alert('Primero calcula las calorías del plan en el dietocálculo.');
    const slot = slotOf(mm.name);
    setComposingMeal(mm.id || mealIdx);
    try {
      const weightOf = s => s === 'Colación' ? 0.4 : 1;
      const sumW = p.meals.reduce((a, m2) => a + weightOf(slotOf(m2.name)), 0) || 1;
      const eq = mealEq[mm.id] || mealEq[mm.name] || {};
      const hasEq = EQ_GROUPS.some(g => parseFloat(eq[g.key]) > 0);
      const target = hasEq ? EQ_GROUPS.reduce((t, g) => {
        const n = parseFloat(eq[g.key]) || 0;
        return {
          kcal: t.kcal + n * g.kcal,
          protein: t.protein + n * g.p,
          carbs: t.carbs + n * g.c,
          fat: t.fat + n * g.f
        };
      }, { kcal: 0, protein: 0, carbs: 0, fat: 0 }) : {
        kcal: (p.kcal || 0) * weightOf(slot) / sumW,
        protein: (p.protein || 0) * weightOf(slot) / sumW,
        carbs: (p.carbs || 0) * weightOf(slot) / sumW,
        fat: (p.fat || 0) * weightOf(slot) / sumW
      };
      // Si este tiempo de comida ya usa grupos/equivalentes, se le manda esa
      // estructura a la IA (no solo los 4 números del target) -- si no, la IA
      // improvisa libremente con hasta 6 ingredientes para cuadrar el total,
      // sin respetar los mismos grupos que ya respeta el generador manual.
      const groups = hasEq ? EQ_GROUPS.filter(g => parseFloat(eq[g.key]) > 0).map(g => ({
        label: g.label,
        portions: parseFloat(eq[g.key]) || 0
      })) : null;
      const res = await window.CBS.composeMealFromDescription(client.id, description.trim(), target, groups);
      if (res.error) return alert(res.error);
      const items = (res.matched || []).map(x => ({ foodId: x.foodId, qty: x.qty_g }));
      for (const u of res.unmatched || []) {
        const per100 = {
          kcal: Math.round(u.kcal / u.qty_g * 100),
          protein: Math.round(u.protein / u.qty_g * 100 * 10) / 10,
          carbs: Math.round(u.carbs / u.qty_g * 100 * 10) / 10,
          fat: Math.round(u.fat / u.qty_g * 100 * 10) / 10
        };
        const addIt = window.confirm('"' + u.name + '" no está en tu catálogo. La IA estimó ' + per100.kcal + ' kcal / ' + per100.protein + 'g prot / ' + per100.carbs + 'g carb / ' + per100.fat + 'g grasa por 100g.\n\n¿Agregarlo al catálogo de alimentos para usarlo en este platillo?');
        if (!addIt) continue;
        const nuevo = { id: window.CBS._newId('f'), name: u.name, category: 'otro', kcal: per100.kcal, protein: per100.protein, carbs: per100.carbs, fat: per100.fat, base_unit: 'g' };
        const { error } = await window.CB_SUPA.from('foods').insert(nuevo);
        if (error) { alert('No se pudo agregar "' + u.name + '" al catálogo: ' + error.message); continue; }
        items.push({ foodId: nuevo.id, qty: u.qty_g });
        // Antes aquí se vaciaba el catálogo y nada lo volvía a pedir: "Cargando catálogo…" para siempre.
        window.CBS.forgetFoods();
        catalogo.sumar([nuevo]);
      }
      if (!items.length) return alert('No se pudo componer ningún ingrediente utilizable.');
      const saveRes = await window.CBS.saveMenu({ name: description.trim(), slot, items });
      if (saveRes.error) return alert('Error al guardar: ' + saveRes.error);
      const freshMenus = await window.CBS.listMenus();
      setMenus(freshMenus);
      const newMenu = freshMenus.find(x => x.name === description.trim() && x.slot === slot);
      if (newMenu) {
        setP(prev => {
          const meals = [...prev.meals];
          const curMeal = meals[mealIdx];
          meals[mealIdx] = {
            ...curMeal,
            options: [...(curMeal.options || []), { id: newMenu.id, scale: 1 }]
          };
          return { ...prev, meals };
        });
      }
      if (res.notes) alert('Nota de la IA: ' + res.notes);
    } finally {
      setComposingMeal(null);
    }
  };
  const regenerateOption = async (mealIdx, optIdx) => {
    if (!p.kcal) return;
    const mm = p.meals[mealIdx];
    const slot = slotOf(mm.name);
    const round5 = v => Math.round(v / 5) * 5;
    const eq = mealEq[mm.id] || mealEq[mm.name] || {};
    const hasEq = EQ_GROUPS.some(g => parseFloat(eq[g.key]) > 0);
    const requiredGroups = hasEq ? EQ_GROUPS.filter(g => parseFloat(eq[g.key]) > 0) : [];
    const weightOf = s => s === 'Colación' ? 0.4 : 1;
    const sumW = p.meals.reduce((a, m) => a + weightOf(slotOf(m.name)), 0) || 1;
    const target = hasEq ? EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.kcal, 0) : p.kcal * weightOf(slot) / sumW;
    const availableMenus = menus.filter(m => !exclusions.includes(m.id));
    const currentIds = (mm.options || []).map(o => optId(o));
    const cands = availableMenus.filter(x => x.slot === slot);
    const allForSlot = (cands.length ? cands : availableMenus).filter(x => x.baseKcalOK !== false);

    // No repetir: excluir lo que ya está visible en el resto de opciones + lo mostrado antes en ESTA opción
    const trackKey = mm.id + '_' + optIdx;
    const seen = recentlyShown.current[trackKey] || [];
    let pool = allForSlot.filter(x => !currentIds.includes(x.id) && !seen.includes(x.id));
    if (!pool.length) {
      // Se agotaron las opciones nuevas: reiniciamos el historial de ESTA opción (pero seguimos evitando las visibles)
      recentlyShown.current[trackKey] = [];
      pool = allForSlot.filter(x => !currentIds.includes(x.id));
    }
    if (!pool.length) pool = allForSlot; // último recurso: catálogo muy chico para ese slot
    const poner = opcion => setP(prev => ({ ...prev, meals: prev.meals.map((m, i) => i !== mealIdx ? m : { ...m, options: (m.options || []).map((o, j) => j === optIdx ? opcion : o) }) }));
    if (conBorrador.current) { // un plan armado con el borrador: la opción nueva se elige y se cuadra con la misma regla que las demás
      const lista = cbMenusQueCuadran(pool, cbMetaDeComida(p.meals, mm, p), eq, evitar), cerca = lista.slice(0, 3).filter(x => x.nivel === lista[0].nivel), otra = cerca[Math.floor(Math.random() * cerca.length)];
      if (!otra) return;
      recentlyShown.current[trackKey] = [...(recentlyShown.current[trackKey] || []), otra.id].slice(-20);
      return poner(cbComoOpcion(otra.id, otra.r));
    }

    const norm = s => (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const scored = pool.map(x => ({
      id: x.id,
      baseKcal: menuMacros(x, 1).kcal,
      // Igual que en "Generar menús": cuántos grupos requeridos le faltan a esta receta de
      // por sí — priorizamos 0 huecos para que cuadre solo al escalar, sin rellenar.
      missingGroupsCount: requiredGroups.filter(g => !(x.items || []).some(it => it.food && norm(it.food.category) === norm(g.key))).length,
      choque: evitar.menu(x)
    })).filter(x => x.baseKcal > 0).sort((a, b) => cbAlFinal(a) - cbAlFinal(b) || Math.abs(a.baseKcal - target) - Math.abs(b.baseKcal - target));
    if (!scored.length) return;
    // Elegimos al azar entre los 3 más cercanos al objetivo (no siempre el #1) — así "regenerar"
    // de verdad da variedad, en vez de converger siempre al mismo resultado cuando el catálogo
    // para esta comida tiene pocas opciones.
    const bestFewOpts = scored.slice(0, 3).filter(x => scored[0].choque || !x.choque);
    const best = bestFewOpts[Math.floor(Math.random() * bestFewOpts.length)];
    recentlyShown.current[trackKey] = [...seen, best.id].slice(-20);

    // Con porciones asignadas: construir directo de esos números (igual que "Generar menús"),
    // siempre del catálogo — sin intentar reusar de la receta original (esa rama era la
    // que fallaba de forma inconsistente).
    let newOpt = {
      id: best.id,
      scale: Math.round(target / best.baseKcal * 100) / 100
    };
    if (requiredGroups.length) {
      const menu = menuById(best.id);
      const missingHere = [];
      const customItemsMap = {};
      requiredGroups.forEach(g => {
        const portionsN = parseFloat(eq[g.key]) || 0;
        const targetGroupKcal = portionsN * g.kcal;

        // Igual que en generateMenus: si el grupo ya tiene alimento(s) en la receta, se
        // escalan proporcionalmente (respetando la proporción original), no se reemplazan
        // por uno solo. Solo se autocompleta del catálogo si el grupo está ausente.
        const existingInGroup = menu ? (menu.items || []).filter(it => it && it.food && it.food.portion_g > 0 && norm(it.food.category) === norm(g.key)) : [];
        if (existingInGroup.length) {
          const baseGroupKcal = existingInGroup.reduce((s, it) => s + (it.food.kcal || 0) * (it.qty || 0) / 100, 0);
          const factor = baseGroupKcal > 0 ? targetGroupKcal / baseGroupKcal : 0;
          const scaledItems = existingInGroup.map(it => ({
            foodId: it.foodId,
            qty: round5(it.qty * factor)
          })).filter(it => it.qty >= 5);
          if (scaledItems.length) {
            scaledItems.forEach(it => {
              customItemsMap[it.foodId] = (customItemsMap[it.foodId] || 0) + it.qty;
            });
          } else {
            missingHere.push(g.label);
          }
          return;
        }
        // Si el grupo no existe en la receta, YA NO se agrega un alimento ajeno del catálogo
        // (podía salir algo sin relación con la receta) — se reporta como faltante y el coach
        // decide manualmente qué agregar, si quiere, desde "Ajustar".
        missingHere.push(g.label);
      });
      if (menu) {
        (menu.items || []).forEach(it => {
          if (!it || !it.food) return;
          const belongsToRequired = requiredGroups.some(g => norm(it.food.category) === norm(g.key));
          if (!belongsToRequired && !(it.foodId in customItemsMap)) {
            customItemsMap[it.foodId] = it.qty;
          }
        });
      }
      if (missingHere.length) alert('Esta receta se dejó incompleta en: ' + missingHere.join(', ') + ' — no había ningún alimento de ese grupo ya en la receta (y ya no se agrega uno del catálogo automáticamente, para no meter algo que no pega). Agrégalo tú manualmente desde "Ajustar" si quieres completarlo.');
      const customItems = Object.keys(customItemsMap).map(foodId => ({
        foodId,
        qty: customItemsMap[foodId]
      }));
      if (customItems.length) newOpt = {
        id: best.id,
        scale: 1,
        customItems
      };
    }
    poner(newOpt);
  };
  const generateMenus = async () => {
    if (!p.kcal) return alert('Primero calcula las calorías del plan en el dietocálculo.');
    if (genBusy) return; // evita que un doble clic dispare dos generaciones a la vez
    setGenBusy(true);
    // Los menús se arman solo con los alimentos que cada receta ya trae: no hay que esperar al
    // catálogo (antes se esperaba, y si no llegaba el botón se quedaba en "Generando" sin fin).
    // Compara categorías sin importar mayúsculas/acentos — evita que una diferencia de
    // captura (ej. "Proteína" vs "proteina") rompa el emparejamiento en silencio.
    const norm = s => (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const missingWarnings = []; // { mealName, groupLabel } — grupos que no se pudieron completar y por qué
    const diagnosticTraces = []; // TEMPORAL: rastro detallado por comida para diagnosticar el problema reportado

    // Todo el cálculo se hace aquí, de forma normal (no dentro del actualizador de setP,
    // que React puede ejecutar en otro momento) — así el aviso de abajo sí ve los datos reales.
    const availableMenus = menus.filter(m => !exclusions.includes(m.id));
    const weightOf = slot => slot === 'Colación' ? 0.4 : 1;
    const sumW = p.meals.reduce((a, mm) => a + weightOf(slotOf(mm.name)), 0) || 1;
    const newMeals = p.meals.map(mm => {
      const slot = slotOf(mm.name);
      const eq = mealEq[mm.id] || mealEq[mm.name] || {};
      const hasEq = EQ_GROUPS.some(g => parseFloat(eq[g.key]) > 0);
      const targetKcal = hasEq ? EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.kcal, 0) : p.kcal * weightOf(slot) / sumW;
      const targetP = hasEq ? EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.p, 0) : null;
      const targetC = hasEq ? EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.c, 0) : null;
      const targetF = hasEq ? EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.f, 0) : null;
      const cands = availableMenus.filter(x => x.slot === slot);
      const requiredGroupsEarly = hasEq ? EQ_GROUPS.filter(g => parseFloat(eq[g.key]) > 0) : [];
      const pool = cbVariar((cands.length ? cands : availableMenus).map(x => {
        const base = menuMacros(x, 1);
        if (!base.kcal) return null;
        const scale = Math.round(targetKcal / base.kcal * 100) / 100;
        const scaled = {
          p: base.protein * scale,
          c: base.carbs * scale,
          f: base.fat * scale
        };
        const score = hasEq && targetP !== null ? Math.abs(scaled.p - targetP) * 3 + Math.abs(scaled.c - targetC) + Math.abs(scaled.f - targetF) : Math.abs(base.kcal - targetKcal);
        // Cuántos de los grupos requeridos NO tiene esta receta de por sí (ej. le falta
        // "fruta"). Priorizamos recetas con 0 huecos — así, al escalar, cuadra solo, sin
        // tener que rellenar con nada del catálogo ni avisar que algo quedó incompleto.
        const missingGroupsCount = requiredGroupsEarly.filter(g => !(x.items || []).some(it => it.food && norm(it.food.category) === norm(g.key))).length;
        return {
          id: x.id,
          scale,
          score,
          missingGroupsCount,
          choque: evitar.menu(x)
        };
      }).filter(Boolean).sort((a, b) => cbAlFinal(a) - cbAlFinal(b) || a.score - b.score), 5, x => menuById(x.id), cbAlFinal, slot);
      const requiredGroups = requiredGroupsEarly;

      const options = pool.map((x, xi) => {
        if (!requiredGroups.length) return {
          id: x.id,
          scale: x.scale
        };
        const menu = menuById(x.id);
        if (!menu) return {
          id: x.id,
          scale: x.scale
        };
        const trace = [];
        const customItemsMap = {}; // foodId -> qty acumulada (defensivo por si dos grupos tocaran el mismo id)
        requiredGroups.forEach(g => {
          const portionsN = parseFloat(eq[g.key]) || 0;
          const targetGroupKcal = portionsN * g.kcal;

          // Alimentos que YA están en la receta y pertenecen a este grupo — pueden ser uno
          // o varios (ej. tortilla + papa, ambos "carbohidrato"). Se escalan TODOS de forma
          // proporcional a como ya venían en la receta original (respetando esa proporción,
          // sin que el sistema decida el reparto), redondeando cada uno a múltiplos de 5g.
          // Si un alimento cae por debajo de 5g al escalar hacia abajo, se elimina.
          const existingInGroup = (menu.items || []).filter(it => it && it.food && it.food.portion_g > 0 && norm(it.food.category) === norm(g.key));
          if (existingInGroup.length) {
            const baseGroupKcal = existingInGroup.reduce((s, it) => s + (it.food.kcal || 0) * (it.qty || 0) / 100, 0);
            const factor = baseGroupKcal > 0 ? targetGroupKcal / baseGroupKcal : 0;
            const scaledItems = existingInGroup.map(it => ({
              foodId: it.foodId,
              name: it.food.name,
              qty: Math.round(it.qty * factor / 5) * 5
            })).filter(it => it.qty >= 5);
            if (scaledItems.length) {
              scaledItems.forEach(it => {
                customItemsMap[it.foodId] = (customItemsMap[it.foodId] || 0) + it.qty;
              });
              trace.push(`  ${g.label} (necesita ${eq[g.key]} porc. / ${targetGroupKcal}kcal): escala \xD7${factor.toFixed(3)} sobre ${existingInGroup.length} alimento(s) ya en receta \u2192 ` + scaledItems.map(it => `${it.name} ${it.qty}g`).join(' + '));
            } else {
              if (!missingWarnings.some(w => w.mealName === mm.name && w.groupLabel === g.label)) {
                missingWarnings.push({
                  mealName: mm.name,
                  groupLabel: g.label
                });
              }
              trace.push(`  ${g.label}: los alimentos ya en receta escalaron a <5g (objetivo muy bajo) \u2192 grupo quedó vacío`);
            }
            return;
          }

          // El grupo no tiene NINGÚN alimento en la receta original. Antes aquí se autocompletaba
          // con uno del catálogo, pero eso podía meter alimentos sin relación con la receta —
          // ahora se reporta como faltante y el coach decide manualmente qué agregar (si quiere)
          // desde "Ajustar", sin que el generador invente algo por su cuenta.
          if (trace) trace.push(`  ${g.label} (necesita ${eq[g.key]} porc.): ausente en receta \u2192 NO se autocompleta, queda como faltante`);
          if (!missingWarnings.some(w => w.mealName === mm.name && w.groupLabel === g.label)) {
            missingWarnings.push({
              mealName: mm.name,
              groupLabel: g.label
            });
          }
          return;
        });

        // Alimentos de la receta que no pertenecen a ningún grupo con equivalentes asignados
        // (ej. sal, especias, "libres") se conservan tal cual — antes desaparecían del menú
        // generado porque customItems solo incluía los grupos requeridos.
        (menu.items || []).forEach(it => {
          if (!it || !it.food) return;
          const belongsToRequired = requiredGroups.some(g => norm(it.food.category) === norm(g.key));
          if (!belongsToRequired && !(it.foodId in customItemsMap)) {
            customItemsMap[it.foodId] = it.qty;
          }
        });

        const customItems = Object.keys(customItemsMap).map(foodId => ({
          foodId,
          qty: customItemsMap[foodId]
        }));
        diagnosticTraces.push(`${mm.name} · Op.${xi + 1} "${menu.name}":\n` + trace.join('\n'));
        return customItems.length ? {
          id: x.id,
          scale: 1,
          customItems
        } : {
          id: x.id,
          scale: x.scale
        };
      });
      return {
        ...mm,
        options
      };
    });
    setP(prev => ({
      ...prev,
      meals: newMeals
    }));
    setGenBusy(false);
    // Los avisos se retrasan un instante para que el navegador termine de pintar los
    // menús generados ANTES de congelarse con la ventana emergente — si el alert()
    // corre inmediato, puede interferir con el momento en que React guarda/muestra los datos.
    const choquesNuevos = alergiasTxt ? conAlergia(cbPlatillos(newMeals, menus, porId)) : [];
    setTimeout(() => {
      if (choquesNuevos.length) alert('Revisa antes de activar: el expediente dice "' + alergiasTxt + '" y estas opciones podrían chocar:\n\n' + choquesNuevos.map(c => '• ' + c).join('\n') + '\n\nNo se quitó ninguna; tú decides.');
      if (missingWarnings.length) {
        const lines = [...new Set(missingWarnings.map(w => `• ${w.groupLabel} en ${w.mealName}`))].join('\n');
        alert('Generé los menús, pero para estos grupos ninguna receta de tu catálogo (para ese tiempo de comida) trae ese tipo de alimento, así que se quedaron incompletos en vez de agregarles algo que no venía en la receta:\n\n' + lines + '\n\nSi quieres que cuadren, puedes: (a) agregar una receta a tu catálogo que sí incluya ese grupo para esa comida, o (b) completarlo tú manualmente en cada opción con el botón "Ajustar".');
      }
      if (diagnosticTraces.length) {
        // Diagnóstico disponible en consola del navegador si algún día hace falta depurar
        // (F12 → Console) — ya no se muestra como popup, el bug que motivó esto quedó resuelto.
        console.log('DIAGNÓSTICO:\n\n' + diagnosticTraces.join('\n\n'));
      }
    }, 300);
  };
  const exportPDF = () => {
    if (alimentosSinCargar && !window.confirm('Todavía no carga' + (alimentosSinCargar === 1 ? ' 1 alimento' : 'n ' + alimentosSinCargar + ' alimentos') + ' de este plan: el PDF saldría sin su nombre ni sus calorías.\n\n¿Exportarlo así de todos modos?')) return;
    const menuMacrosForExport = (menu, customItems) => {
      const t = {
        kcal: 0,
        protein: 0,
        carbs: 0,
        fat: 0
      };
      if (customItems && customItems.length && menu.items) {
        const byId = {};
        menu.items.forEach(it => {
          if (it.foodId) byId[it.foodId] = it.food;
        });
        (allFoods || []).forEach(f => {
          if (!byId[f.id]) byId[f.id] = f;
        }); // alimentos agregados desde el catálogo en "Ajustar"
        customItems.forEach(ci => {
          const f = byId[ci.foodId];
          if (!f) return;
          const k = (ci.qty || 0) / 100;
          t.kcal += (f.kcal || 0) * k;
          t.protein += (f.protein || 0) * k;
          t.carbs += (f.carbs || 0) * k;
          t.fat += (f.fat || 0) * k;
        });
        Object.keys(t).forEach(k => t[k] = Math.round(t[k]));
        return t;
      }
      (menu.items || []).forEach(it => {
        if (it.kcal != null) {
          t.kcal += it.kcal;
          t.protein += it.protein;
          t.carbs += it.carbs;
          t.fat += it.fat;
        } else if (it.food) {
          const k = it.qty / 100;
          t.kcal += (it.food.kcal || 0) * k;
          t.protein += (it.food.protein || 0) * k;
          t.carbs += (it.food.carbs || 0) * k;
          t.fat += (it.food.fat || 0) * k;
        }
      });
      Object.keys(t).forEach(k => t[k] = Math.round(t[k]));
      return t;
    };
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Plan Nutricional · ${p.name}</title>
    <style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:780px;margin:0 auto;padding:32px;color:#111}
    h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:20px 0 8px;color:#065F46;border-bottom:2px solid #D1FAE5;padding-bottom:4px}
    .meta{font-size:13px;color:#6B7280;margin-bottom:20px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
    .stat{background:#F0FDF4;border-radius:10px;padding:12px;text-align:center}.stat-val{font-size:22px;font-weight:800;color:#065F46}
    .stat-lbl{font-size:11px;color:#6B7280}.meal{margin-bottom:16px;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden}
    .meal-hdr{background:#F9FAFB;padding:10px 14px;font-weight:700;font-size:14px;display:flex;justify-content:space-between}
    .opt{padding:10px 14px;border-top:1px solid #F3F4F6}.opt-name{font-weight:600;font-size:13px;color:#059669}
    .items{margin-top:6px;font-size:12px;color:#4B5563}.item-row{display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px dashed #F3F4F6}
    .macros{font-size:11px;color:#9CA3AF;margin-top:4px}
    @media print{body{padding:16px}}</style></head><body>
    <h1>${p.name}</h1>
    <div class="meta">${client.name} · ${CB.fmtDate(p.startDate)} – ${CB.fmtDate(p.endDate)}${p.notes ? ' · ' + p.notes : ''}</div>
    <div class="grid">
      <div class="stat"><div class="stat-val">${p.kcal}</div><div class="stat-lbl">kcal/día</div></div>
      <div class="stat"><div class="stat-val">${p.protein}g</div><div class="stat-lbl">Proteína</div></div>
      <div class="stat"><div class="stat-val">${p.carbs}g</div><div class="stat-lbl">Carbohidratos</div></div>
      <div class="stat"><div class="stat-val">${p.fat}g</div><div class="stat-lbl">Grasas</div></div>
    </div>
    ${(p.meals || []).map(m => `<h2>${m.name}${m.time ? ' · ' + m.time : ''}</h2>
    <div class="meal">${(m.options || []).map((opt, oi) => {
      const mId = optId(opt);
      const scale = optScale(opt);
      const menu = menuById(mId);
      const customItems = typeof opt === 'object' && opt.customItems || null;
      const mm = menu ? menuMacrosForExport(menu, customItems) : null;
      const byId = {};
      (menu && menu.items || []).forEach(it => {
        if (it.foodId) byId[it.foodId] = it.food;
      });
      (allFoods || []).forEach(f => {
        if (!byId[f.id]) byId[f.id] = f;
      });
      const rowItems = customItems && customItems.length ? customItems.map(ci => ({
        qty: ci.qty,
        food: byId[ci.foodId]
      })) : (menu && menu.items || []).map(it => ({
        qty: Math.round(it.qty * scale / 5) * 5,
        food: it.food
      }));
      return `<div class="opt"><div class="opt-name">Opción ${oi + 1}: ${(typeof opt === 'object' && opt.customName) || (menu ? menu.name : '—')}${customItems ? ' (personalizado)' : scale !== 1 ? ' (×' + scale + ')' : ''}</div>
      ${mm ? `<div class="macros">${mm.kcal} kcal · P ${mm.protein}g · C ${mm.carbs}g · G ${mm.fat}g</div>` : ''}
      <div class="items">${rowItems.map(it => {
        const qty = customItems ? cbRedondearG(it.qty) : it.qty;
        const name = it.food ? it.food.name : '—';
        const unit = it.food ? it.food.base_unit : 'g';
        const measure = it.food ? foodMeasureText(it.food, qty) : null;
        return `<div class="item-row"><span>${name}</span><span>${measure ? measure + ' <span style="color:#9CA3AF;font-size:10px">(' + qty + ' ' + unit + ')</span>' : qty + ' ' + unit}</span></div>`;
      }).join('')}</div></div>`;
    }).join('')}</div>`).join('')}
    <p style="font-size:11px;color:#9CA3AF;margin-top:32px;text-align:center">Corbella Balance · Plan generado el ${CB.fmtDate(CB.TODAY)}</p>
    </body></html>`;
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };
  const [mealMode, setMealMode] = React.useState({}); // {mealId: 'menus'|'equivalentes'}
  const [mealEq, setMealEq] = React.useState({}); // {mealId: {carbohidrato:2, proteina:1,...}}
  const EQ_GROUPS = CB_PORCIONES.map((g, i) => ({ ...g, color: [cbColors.amber, cbColors.blue, cbColors.violet600, cbColors.ok600, '#16A34A', '#EA580C', '#DB2777'][i] }));
  const getEqTotals = eq => EQ_GROUPS.reduce((t, g) => {
    const n = parseFloat(eq[g.key]) || 0;
    return {
      kcal: t.kcal + n * g.kcal,
      p: t.p + n * g.p,
      c: t.c + n * g.c,
      f: t.f + n * g.f
    };
  }, {
    kcal: 0,
    p: 0,
    c: 0,
    f: 0
  });
  const saveEq = async (mealId, patientId) => {
    if (!mealId || !p.id) return;
    const planMeal = p.meals.find(m => m.id === mealId);
    if (!planMeal) return;
    const eq = mealEq[mealId] || {};
    const equivalences = EQ_GROUPS.map(g => ({
      group_name: g.key,
      portions: parseFloat(eq[g.key]) || 0
    }));
    await window.CBS.saveMealEquivalences(mealId, client.id, coachId, equivalences);
  };
  const save = async activate => {
    setErr('');
    setBusy(true);
    const planToSave = {
      ...p
    };
    if (activate) planToSave.status = 'active';
    // Guardar equivalencias ANTES de guardar el plan (mientras los IDs aún son válidos).
    // Importante: van alineadas por POSICIÓN (mismo orden que p.meals), no por nombre —
    // si hay dos comidas llamadas "Colación", el nombre no alcanza para distinguirlas.
    const eqToSaveByIndex = p.meals.map(m => {
      const eq = mealEq[m.id] || mealEq[m.name];
      return (eq && Object.values(eq).some(v => parseFloat(v) > 0)) ? eq : null;
    });
    const res = await window.CBS.saveNutritionPlan(client.id, coachId, planToSave);
    if (!res.error && activate) await window.CBS.activateNutritionPlan(res.planId, client.id, coachId);
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      // Si el plan nuevo alcanzó a crearse, el siguiente intento lo actualiza en vez de duplicarlo.
      if (res.planId && !p.id) setP(prev => ({
        ...prev,
        id: res.planId
      }));
      return;
    }
    // Tras guardar, las comidas se recrearon con IDs nuevos (saveNutritionPlan borra y
    // vuelve a insertar plan_meals). Las traemos ordenadas por "sort" — que es exactamente
    // el mismo orden en que se mandaron a guardar — para emparejar cada equivalente con la
    // comida correcta, sin importar si dos comidas comparten el mismo nombre.
    if (res.planId && eqToSaveByIndex.some(Boolean)) {
      const {
        data: newMeals
      } = await window.CB_SUPA.from('plan_meals').select('id, sort').eq('nutrition_plan_id', res.planId).order('sort');
      if (newMeals) {
        for (let i = 0; i < newMeals.length; i++) {
          const eq = eqToSaveByIndex[i];
          if (eq) {
            const equivalences = EQ_GROUPS.map(g => ({
              group_name: g.key,
              portions: parseFloat(eq[g.key]) || 0
            }));
            await window.CBS.saveMealEquivalences(newMeals[i].id, client.id, coachId, equivalences);
          }
        }
      }
    }
    onClose();
  };
  // Las porciones de cada comida a partir de los macros del día: { id y nombre de la comida: { carbohidrato, proteina, … } }
  const porcionesDe = (meals, macros) => {
    const totalW = meals.reduce((a, m) => a + cbParteDelDia(m.name), 0) || 1;
    const gP = EQ_GROUPS.find(g => g.key === 'proteina');
    const gC = EQ_GROUPS.find(g => g.key === 'carbohidrato');
    const gF = EQ_GROUPS.find(g => g.key === 'grasa');
    const gV = EQ_GROUPS.find(g => g.key === 'verdura');
    const gFr = EQ_GROUPS.find(g => g.key === 'fruta');
    const r5 = v => Math.round(v * 2) / 2; // redondea a medias porciones (más preciso que enteros)
    const newEq = {};
    meals.forEach(m => {
      const frac = cbParteDelDia(m.name) / totalW;
      // Objetivo real de ESTA comida en gramos — los 3 macros, no solo calorías
      const mP = (macros.protein || 0) * frac;
      const mC = (macros.carbs || 0) * frac;
      const mF = (macros.fat || 0) * frac;
      const slot = slotOf(m.name);
      const verd = slot === 'Comida' || slot === 'Cena' ? 2 : 0;
      const frut = slot === 'Desayuno' || slot === 'Colación' ? 1 : 0;
      // Cada macro se calcula en cascada, restando lo que los grupos anteriores YA aportan
      // (antes carbohidrato salía de "lo que sobraba" de calorías, y grasa ignoraba la grasa
      // que ya trae la proteína — por eso casi nunca cuadraban los 3 macros a la vez)
      const carbFromExtras = verd * gV.c + frut * gFr.c;
      const carb = Math.max(0.5, r5((mC - carbFromExtras) / gC.c));
      const protFromExtras = carb * gC.p + verd * gV.p;
      const prot = Math.max(0.5, r5((mP - protFromExtras) / gP.p));
      const fatFromExtras = prot * gP.f;
      const fat = Math.max(0, r5((mF - fatFromExtras) / gF.f));
      newEq[m.id] = {
        carbohidrato: carb,
        proteina: prot,
        grasa: fat,
        verdura: verd,
        fruta: frut
      };
      newEq[m.name] = newEq[m.id]; // también por nombre para sobrevivir re-guardado
    });
    return newEq;
  };
  const generateEquivalences = () => {
    if (!p.kcal) return alert('Primero calcula las calorías del plan en el dietocálculo.');
    setMealEq(porcionesDe(p.meals, p));
    setMealMode(Object.fromEntries(p.meals.map(m => [m.id, 'equivalentes'])));
  };
  // El borrador llena de una vez la calculadora, las porciones y los menús. No guarda nada.
  const armarBorrador = (c, comidas, alergias) => {
    const r = computeCalc(c), macros = { kcal: r.planKcal, protein: r.gP, carbs: r.gC, fat: r.gF }, eq = porcionesDe(comidas, macros);
    const quedo = cbArmarComidas(comidas, macros, eq, menus.filter(m => !exclusions.includes(m.id)), cbEvitar(alergias, gustosTxt));
    conBorrador.current = true;
    setMealEq(eq);
    setHecho(null);
    setP({ ...p, calc: c, ...macros, meals: quedo.meals });
    return { ...quedo, macros };
  };
  const empezarBorrador = ({ calc: actividad, comidas }) => setP(prev => ({
    ...prev,
    calc: prev.calc || { ...calc, ...actividad },
    meals: comidas && !prev.meals.some(m => m.options.length) ? comidas.map(m => ({ id: CB.uid(), name: m.name, time: m.time, options: [] })) : prev.meals
  }));
  // A diferencia de "Calcular automático" (que reconstruye todo desde una fórmula genérica),
  // esto SOLO escala proporcionalmente lo que el coach ya armó comida por comida — respeta
  // sus decisiones (ej. por qué una colación tiene menos que otra), solo ajusta el tamaño.
  const scaleEquivalencesToTarget = () => {
    if (!p.kcal) return alert('Primero define las calorías objetivo del plan (arriba, en "Objetivos diarios").');
    let currentTotalKcal = 0;
    p.meals.forEach(m => {
      const eq = mealEq[m.id] || mealEq[m.name] || {};
      EQ_GROUPS.forEach(g => {
        currentTotalKcal += (parseFloat(eq[g.key]) || 0) * g.kcal;
      });
    });
    if (!currentTotalKcal) return alert('Todavía no hay ninguna distribución de porciones capturada — usa "Calcular automático" primero para tener algo que escalar.');
    const factor = p.kcal / currentTotalKcal;
    if (!window.confirm(`Esto va a ${factor > 1 ? 'aumentar' : 'reducir'} todas las porciones ya armadas en ${Math.round(Math.abs(factor - 1) * 100)}% para llegar a ${p.kcal} kcal, manteniendo las proporciones que ya tienes entre comidas. ¿Continuar?`)) return;
    const newEq = {};
    p.meals.forEach(m => {
      const eq = mealEq[m.id] || mealEq[m.name] || {};
      const scaled = {};
      EQ_GROUPS.forEach(g => {
        const v = parseFloat(eq[g.key]) || 0;
        scaled[g.key] = v > 0 ? Math.max(0.5, Math.round(v * factor * 2) / 2) : 0;
      });
      newEq[m.id] = scaled;
      newEq[m.name] = scaled;
    });
    setMealEq(newEq);
  };
  const set = k => e => setP({
    ...p,
    [k]: e.target.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value
  });
  /* ── Cambiar un alimento: los ingredientes de cada opción, los avisos, la ventana y la barra para deshacer ── */
  const contarPlatillos = n => n + (n === 1 ? ' platillo' : ' platillos');
  const ingredientes = clave => {
    const x = platillos.find(y => y.clave === clave);
    return x && x.filas.length ? cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 } }, x.filas.map(f => {
      const base = { borderRadius: 9999, padding: angosto ? '7px 11px' : '4px 10px', fontSize: 12, lineHeight: 1.3, fontFamily: 'inherit', textAlign: 'left' };
      if (!f.food) return cbE("span", { key: f.foodId, style: { ...base, color: cbColors.zinc500 } }, (catalogo.estado === 'cargando' ? 'Cargando… ' : catalogo.estado === 'error' ? 'Sin cargar ' : 'Ya no está en tu catálogo ') + Math.round(f.qty) + ' g');
      const no = evitar.alimento(f.food.name), nuevo = reciente && reciente.por && reciente.por.id === f.foodId && reciente.claves.includes(clave);
      return cbE("button", {
        key: f.foodId, type: 'button', className: 'cb-btn', title: (no ? CB_MOTIVO[no] + '. ' : '') + 'Cambiar ' + f.food.name, onClick: () => setCambio({ de: f.food, clave }),
        style: { ...base, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontWeight: no || nuevo ? 700 : 500, border: '1px solid ' + (nuevo ? cbColors.sel : no ? 'transparent' : cbColors.zinc200), ...(no ? cbTonoMotivo(no) : { background: cbColors.cardBg, color: cbColors.zinc700 }) }
      }, no ? cbE(CbIcon, { name: 'alerta', size: 13 }) : null, cbNombreCorto(f.food) + ' ' + cbGramosTexto(f.food, f.qty));
    })) : null;
  };
  const cambiables = tipo => {
    const lista = evitados(tipo);
    return lista.length ? cbE("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } }, lista.map(({ food, n }) => cbE(Btn, {
      key: food.id, size: 'sm', variant: 'outline', onClick: () => setCambio({ de: food })
    }, cbE(CbIcon, { name: 'cambiar', size: 15 }), 'Cambiar ' + cbNombreCorto(food) + ' en ' + contarPlatillos(n)))) : null;
  };
  const conGusto = cambiables('gusto');
  const avisoGustos = !evitar.hayGustos ? null : cbE("div", {
    role: 'status',
    style: { fontSize: 13, lineHeight: 1.45, borderRadius: 10, padding: '10px 12px', marginBottom: 12, overflowWrap: 'anywhere', ...(conGusto ? cbTonoMotivo('gusto') : { background: cbColors.zinc50, color: cbColors.zinc600 }) }
  }, cbE("b", null, "No le gusta, según su expediente: "), gustosTxt, conGusto || cbE("div", { style: { marginTop: 4, fontSize: 12 } },
    alimentosSinCargar ? 'Faltan alimentos de este plan por cargar: todavía no los comparo todos.' : 'Ningún platillo de este plan lo lleva. La app compara nombres y puede faltar alguno.'));
  // Desde "Ajustar", el cambio se queda en esa ventana hasta darle Aplicar.
  const cambiarEnAjuste = por => {
    const { menu, customItems, customName } = adjustOpt, o = { id: menu.id, customItems, customName };
    const r = cbCambiarEnOpcion(o, menu, cbFilasDeOpcion(o, menu, porId), cambio.de, por);
    setAdjustOpt({ ...adjustOpt, customItems: r.customItems, customName: r.customName || '' });
    setCambio(null);
  };
  const ventanaCambio = !cambio ? null : cbE(CambiarAlimento, {
    de: cambio.de, clave: cambio.ajuste ? 'ajuste' : cambio.clave, foods: allFoods, menus, catalogo, evitar, onClose: () => setCambio(null),
    platillos: cambio.ajuste ? [{ clave: 'ajuste', nombre: adjustOpt.customName || adjustOpt.menu.name, filas: cbFilasDeOpcion(adjustOpt, adjustOpt.menu, porId) }] : losQueLlevan(cambio.de.id),
    onElegir: cambio.ajuste ? cambiarEnAjuste : (por, claves) => cambiarAlimento(cambio.de, por, claves)
  });
  const otros = reciente ? losQueLlevan(reciente.de.id).filter(x => reciente.por || x.filas.length > 1) : [];
  const barraCambio = reciente ? cbE(BarraDeshacer, {
    texto: cbE(React.Fragment, null, cbE("b", null, reciente.por ? 'Cambié ' + cbNombreCorto(reciente.de) + ' por ' + cbNombreCorto(reciente.por) : 'Quité ' + cbNombreCorto(reciente.de)), (reciente.por ? ' en ' : ' de ') + contarPlatillos(reciente.claves.length) + '. Falta guardar el plan.'),
    onCerrar: () => setHecho(null), onDeshacer: () => { setP({ ...p, meals: reciente.antes }); setHecho(null); }
  }, otros.length ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => cambiarAlimento(reciente.de, reciente.por, otros.map(x => x.clave), true) }, (reciente.por ? 'Cambiarlo' : 'Quitarlo') + ' también en ' + (otros.length === 1 ? 'el otro' : 'los otros ' + otros.length)) : null,
  reciente.anotado ? cbE("span", { style: { fontWeight: 600, color: cbColors.ok600 } }, 'Anotado en su expediente.') : evitar.alimento(reciente.de.name) ? null : cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => anotarGusto(reciente.de) }, 'Anotar que no le gusta'))
    : ajustado && ajustado.despues === p.meals ? cbE(BarraDeshacer, {
      texto: cbE(React.Fragment, null, cbE("b", null, ajustado.n ? 'Ajusté los gramos de ' + contarPlatillos(ajustado.n) : 'Ajusté las porciones'), ' a ' + cbMiles(p.kcal) + ' kcal. Falta guardar el plan.'),
      onCerrar: () => setAjustado(null), onDeshacer: () => { setP({ ...p, ...ajustado.antes }); setMealEq(ajustado.eq); setAjustado(null); }
    }) : null;
  /* ── Cuando los platillos ya no suman lo que pide la meta ── */
  // Solo con el plan completo. Si él acaba de mover la meta, se ofrece de inmediato; en un plan que no ha tocado, desde 5% de diferencia.
  const deMas = tot.kcal - p.kcal, recienMovida = plan.id && p.kcal !== plan.kcal, completo = p.meals.length && p.meals.every((m, mi) => platillos.some(x => x.clave.startsWith(mi + '-')));
  const fueraDeMeta = !alimentosSinCargar && completo && p.kcal > 0 && Math.abs(deMas) > (recienMovida ? 25 : p.kcal * 0.05) && tot.kcal > p.kcal * 0.6 && tot.kcal < p.kcal * 1.7;
  const avisoMeta = !fueraDeMeta ? null : cbE("div", { role: 'status', style: { ...cbTonoMotivo('gusto'), borderRadius: 12, padding: '10px 13px', fontSize: 13, lineHeight: 1.45, marginTop: 10 } },
    'Sus platillos suman ' + cbMiles(Math.abs(deMas)) + ' kcal ' + (deMas > 0 ? 'más' : 'menos') + ' que la meta.',
    cbE("div", { style: { marginTop: 8 } }, cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => setAjustando(true) }, 'Ajustar sus gramos')));
  // Al bajar las calorías, la proteína que se propone cuidar es la que ya tenía el plan guardado, no la que dejó la calculadora.
  const protAntes = plan.id && p.kcal < plan.kcal ? Math.max(plan.protein || 0, p.protein || 0) : p.protein || 0;
  const ventanaAjuste = !ajustando ? null : cbE(AjustarPlatillos, {
    meta: { kcal: p.kcal, protein: protAntes, carbs: p.carbs, fat: p.fat }, kcal: p.kcal, aLaMeta: true, peso: cw, meals: p.meals, menus, porId,
    porciones: p.meals.map(m => mealEq[m.id] || mealEq[m.name] || null), cargando: !!alimentosSinCargar, nota: 'Nada se guarda hasta que guardes el plan.', onClose: () => setAjustando(false),
    onAplicar: ({ meta, meals, porciones, n }) => {
      const despues = meals || p.meals, { kcal, protein, carbs, fat } = p;
      setAjustado({ n, antes: { kcal, protein, carbs, fat, calc: p.calc, meals: p.meals }, eq: mealEq, despues });
      setP({ ...p, ...meta, calc: p.calc && cc.planKcal === meta.kcal ? cbConPorcentajes(p.calc, meta) : p.calc, meals: despues });
      if (porciones) setMealEq(prev => p.meals.reduce((o, m, i) => porciones[i] ? { ...o, [m.id]: porciones[i], [m.name]: porciones[i] } : o, prev));
      setAjustando(false);
    }
  });
  return /*#__PURE__*/React.createElement("div", {
    "data-screen-label": "Admin \xB7 Editor de plan"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
      gap: 10,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    size: "sm",
    onClick: onClose
  }, "\u2190 Volver"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: 0,
      fontSize: 18,
      fontWeight: 800
    }
  }, p.id ? 'Editar plan' : 'Nuevo plan nutricional')), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    size: "sm",
    onClick: () => exportPDF(),
    title: "Descargar plan como PDF"
  }, "PDF"), /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    onClick: () => save(false),
    disabled: busy
  }, busy ? 'Guardando…' : 'Guardar borrador'), /*#__PURE__*/React.createElement(Btn, {
    onClick: () => save(true),
    disabled: busy
  }, busy ? 'Guardando…' : 'Guardar y activar'))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null, esNuevo ? cbE(BorradorPlan, {
    client, calc, calcular: computeCalc, faltanDatos, kg: cw, talla: ch, edad: cage, sexo, plan: p, platillos, menus, evitar, anterior, onEmpezar: empezarBorrador, onArmar: armarBorrador, onEditarFicha
  }) : null, /*#__PURE__*/React.createElement(Card, {
    id: 'cb-dietocalculo',
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement(Badge, {
      tone: sexo ? 'accent' : 'warning'
    }, { F: 'Mujer', M: 'Hombre' }[sexo] || 'Falta su sexo', " \xB7 ", cage ?? '—', " a \xB7 ", ch ?? '—', " cm \xB7 ", cw ?? '—', " kg")
  }, "Dietoc\xE1lculo \xB7 c\xE1lculo energ\xE9tico"), sinResultado(calc) ? /*#__PURE__*/React.createElement("div", {
    role: 'status',
    style: {
      background: cbColors.amber100,
      color: cbColors.amber700,
      borderRadius: 12,
      padding: '10px 14px',
      fontSize: 12.5,
      marginBottom: 12
    }
  }, faltanDatos.length > 1 ? "Para calcular faltan " : "Para calcular falta ", /*#__PURE__*/React.createElement("b", null, faltanDatos.join(', ').replace(/, ([^,]*)$/, ' y $1')), ". Compl\xE9talo en su ficha, o usa la f\xF3rmula kcal/d\xEDa (manual).", /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 8 }
  }, /*#__PURE__*/React.createElement(Btn, { size: 'sm', variant: 'outline', onClick: onEditarFicha }, "Abrir su ficha"))) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: 18
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "F\xF3rmula (GEB \xB7 gasto basal)"
  }, /*#__PURE__*/React.createElement(Select, {
    value: calc.formula,
    onChange: e => setCalc({
      formula: e.target.value
    }),
    options: Object.keys(FORMULAS)
  })), calc.formula === 'kcal/día (manual)' ? /*#__PURE__*/React.createElement(Field, {
    label: "Calor\xEDas base (kcal/d\xEDa)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: calc.manualKcal,
    onChange: e => setCalc({
      manualKcal: e.target.value
    }),
    placeholder: "ej. 2200"
  })) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    role: 'group',
    'aria-label': 'Forma de calcular la actividad',
    style: { display: 'flex', gap: 4, background: cbColors.zinc100, borderRadius: 12, padding: 4 }
  }, [['partes', 'Vida diaria + entrenamiento'], ['', 'Nivel general']].map(o => {
    const on = (calc.metodo || '') === o[0];
    return /*#__PURE__*/React.createElement("button", {
      key: o[0],
      type: 'button',
      'aria-pressed': on,
      onClick: () => on || setCalc(o[0] ? { metodo: 'partes', dia: calc.dia || 'sentado', diaF: calc.diaF ?? CB_VIDA_DIARIA[0].f, acts: calc.acts || [] } : { metodo: '' }),
      style: { flex: 1, minHeight: 44, border: 0, borderRadius: 9, padding: '6px 8px', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', background: on ? cbColors.cardBg : 'transparent', color: on ? cbColors.emerald700 : cbColors.zinc500 }
    }, o[1]);
  })), calc.formula === 'Ten Haaf (atletas)' && cage && (cage < 18 || cage > 35) ? /*#__PURE__*/React.createElement("div", {
    style: { background: cbColors.amber100, color: cbColors.amber700, borderRadius: 12, padding: '9px 12px', fontSize: 12.5 }
  }, "Ten Haaf se hizo con personas de 18 a 35 a\xF1os. En esta edad t\xF3mala con cuidado.") : null, calc.metodo === 'partes' ? /*#__PURE__*/React.createElement(CalcPorPartes, {
    calc: calc,
    setCalc: setCalc,
    kg: cw,
    edad: cage
  }) : /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 600,
      color: cbColors.zinc500,
      marginBottom: 6
    }
  }, "Factor de actividad f\xEDsica"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 6
    }
  }, ACT_FACTORS.map(a => {
    const on = calc.actLevel === a.id && (calc.factorOverride === '' || calc.factorOverride == null);
    return /*#__PURE__*/React.createElement("button", {
      key: a.id,
      onClick: () => setCalc({
        actLevel: a.id,
        factorOverride: ''
      }),
      style: {
        textAlign: 'left',
        border: '1px solid ' + (on ? cbColors.emerald500 : cbColors.zinc200),
        background: on ? cbColors.emerald50 : cbColors.cardBg,
        borderRadius: 12,
        padding: '8px 11px',
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 12.5,
        color: on ? cbColors.emerald700 : cbColors.zinc700
      }
    }, a.id, " ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 800
      }
    }, sexo ? '×' + a[sexo] : null)), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        color: cbColors.zinc400
      }
    }, a.desc));
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, calc.metodo === 'partes' ? null : /*#__PURE__*/React.createElement(Field, {
    label: "Factor personalizado"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: calc.factorOverride,
    step: "0.05",
    onChange: e => setCalc({
      factorOverride: e.target.value
    }),
    placeholder: "opcional"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Ajuste d\xE9ficit/super\xE1vit"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: calc.adjustKcal,
    onChange: e => setCalc({
      adjustKcal: e.target.value
    }),
    placeholder: "kcal \xB1"
  }))))), /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.zinc50,
      borderRadius: 14,
      padding: 16,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 8,
      ...(cc.entreno ? { alignSelf: 'start', position: 'sticky', top: 12 } : {})
    }
  }, calc.formula !== 'kcal/día (manual)' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc500
    }
  }, "GEB (gasto basal)"), /*#__PURE__*/React.createElement("b", null, cc.geb != null ? cc.geb.toLocaleString() + ' kcal' : '—')), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc500
    }
  }, cc.entreno ? "Vida diaria" : "Factor de actividad"), /*#__PURE__*/React.createElement("b", null, cc.factor == null ? '—' : '×' + cc.factor)), cc.entreno ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc500
    }
  }, "Entrenamiento (promedio diario)"), /*#__PURE__*/React.createElement("b", null, cw ? '+' + Math.round(cc.entreno.dia).toLocaleString() + ' kcal' : '—')) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc500
    }
  }, "GET (gasto total)"), /*#__PURE__*/React.createElement("b", null, cc.get != null ? cc.get.toLocaleString() + ' kcal' : '—')), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 1,
      background: cbColors.zinc200,
      margin: '4px 0'
    }
  })) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'baseline'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 700,
      color: cbColors.emerald700
    }
  }, "Calor\xEDas del plan"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 28,
      fontWeight: 800,
      color: cbColors.emerald600
    }
  }, sinResultado(calc) ? '—' : cc.planKcal.toLocaleString(), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 14,
      color: cbColors.zinc400
    }
  }, " kcal"))), cc.planKcal > 0 && kcalPlan !== cc.planKcal ? /*#__PURE__*/React.createElement("div", {
    role: 'status',
    style: { background: cbColors.amber100, color: cbColors.amber700, borderRadius: 12, padding: '10px 12px', fontSize: 12.5, lineHeight: 1.45 }
  }, "Este plan tiene ", /*#__PURE__*/React.createElement("b", null, kcalPlan.toLocaleString(), " kcal"), " y la calculadora da ", /*#__PURE__*/React.createElement("b", null, cc.planKcal.toLocaleString()), ". Si mueves la calculadora, el plan toma ese resultado.", /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: 'sm',
    variant: 'outline',
    onClick: () => setCalc({})
  }, "Usar ", cc.planKcal.toLocaleString()), kcalPlan ? /*#__PURE__*/React.createElement(Btn, {
    size: 'sm',
    variant: 'outline',
    // Guarda la diferencia como ajuste; no toca las kcal ni los macros del plan.
    onClick: () => setP({ ...p, calc: cbCalcConKcal(calc, kcalPlan - cc.planKcal) })
  }, "Conservar ", kcalPlan.toLocaleString(), " como ajuste") : null)) : null)), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      letterSpacing: '0.04em'
    }
  }, "Distribuci\xF3n de macros"), /*#__PURE__*/React.createElement(Badge, {
    tone: pctSum === 100 ? 'success' : 'warning'
  }, "Suma ", pctSum, "%")), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12.5,
      minWidth: 460
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Macro', '%', 'Gramos', 'kcal', 'g/kg'].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '6px 10px',
      fontSize: 10.5,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '2px solid ' + cbColors.zinc100
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, [['Proteína', 'pctP', cc.gP, 4, MACRO_COLORS.protein], ['Carbohidratos', 'pctC', cc.gC, 4, MACRO_COLORS.carbs], ['Grasas', 'pctF', cc.gF, 9, MACRO_COLORS.fat]].map(r => /*#__PURE__*/React.createElement("tr", {
    key: r[1]
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 10px',
      fontWeight: 700,
      color: r[4],
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, r[0]), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '6px 10px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: calc[r[1]],
    onChange: e => setCalc({
      [r[1]]: parseFloat(e.target.value) || 0
    }),
    style: {
      width: 64,
      padding: '5px 8px',
      textAlign: 'center'
    }
  })), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 10px',
      fontWeight: 800,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, r[2], " g"), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 10px',
      color: cbColors.zinc500,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, Math.round(r[2] * r[3])), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 10px',
      color: cbColors.zinc500,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, cw ? Math.round(r[2] / cw * 100) / 100 + ' g/kg' : '—')))))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 8
    }
  }, "El resultado llena autom\xE1ticamente las ", /*#__PURE__*/React.createElement("b", null, "Calor\xEDas y macros"), " del plan (abajo). Puedes ajustarlos a mano despu\xE9s."))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: 14,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Datos del plan"), /*#__PURE__*/React.createElement("div", {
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
    value: p.name,
    onChange: set('name')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Inicio"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: p.startDate,
    onChange: set('startDate')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Fin"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: p.endDate,
    onChange: set('endDate')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Notas para el cliente",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: p.notes,
    onChange: set('notes'),
    rows: 2
  })))), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement(Badge, {
      tone: pct >= 90 && pct <= 105 ? 'success' : 'warning'
    }, pct, "% del objetivo")
  }, "Objetivos diarios"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Calor\xEDas (kcal)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: p.kcal,
    onChange: set('kcal')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Prote\xEDna (g)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: p.protein,
    onChange: set('protein')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Carbohidratos (g)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: p.carbs,
    onChange: set('carbs')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Grasas (g)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: p.fat,
    onChange: set('fat')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Agua (ml)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: p.waterMl,
    onChange: set('waterMl')
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      fontSize: 12.5,
      color: cbColors.zinc500
    }
  }, "Un d\xEDa con sus platillos: ", cbE("b", { style: { color: cbColors.zinc900 } }, cbMiles(tot.kcal), " kcal"), " \xB7 P ", Math.round(tot.protein), " \xB7 C ", Math.round(tot.carbs), " \xB7 G ", Math.round(tot.fat), ", en promedio"), avisoMeta, /*#__PURE__*/React.createElement(MicroAlert, {
    micros: totMicros,
    targets: driTargetsFor(cage, client.sex),
    allFoods: catalogo.estado === 'completo' ? allFoods : null
  }), /*#__PURE__*/React.createElement(MicroPanel, {
    micros: totMicros,
    targets: driTargetsFor(cage, client.sex),
    title: "Micronutrientes (promedio de las opciones de cada comida)"
  }))), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', gap: 8, flexWrap: 'wrap' } // en el celular, sin esto, los botones ensanchan la página y cortan las ventanas
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: scaleEquivalencesToTarget,
      title: "Escala proporcionalmente lo que ya armaste hacia la nueva meta de kcal, sin reconstruir nada"
    }, "Escalar a la nueva meta"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: generateEquivalences,
      title: "Calcula autom\xE1ticamente seg\xFAn los macros del plan"
    }, "Calcular autom\xE1tico"))
  }, "Distribuci\xF3n de porciones por comida"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      margin: '0 0 12px 0'
    }
  }, "Define cu\xE1ntas porciones de cada grupo va en cada tiempo de comida. El generador de men\xFAs respetar\xE1 esta distribuci\xF3n."), p.meals.length === 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc400
    }
  }, "Primero agrega las comidas del d\xEDa abajo.") : /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'left',
      padding: '8px 12px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '2px solid ' + cbColors.zinc100,
      minWidth: 120
    }
  }, "Grupo"), p.meals.map(m => /*#__PURE__*/React.createElement("th", {
    key: m.id,
    style: {
      textAlign: 'center',
      padding: '8px 12px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '2px solid ' + cbColors.zinc100,
      minWidth: 90
    }
  }, m.name)), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'center',
      padding: '8px 12px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '2px solid ' + cbColors.zinc100
    }
  }, "Total"))), /*#__PURE__*/React.createElement("tbody", null, EQ_GROUPS.map(g => {
    const rowTotal = p.meals.reduce((sum, m) => sum + (parseFloat((mealEq[m.id] || {})[g.key]) || 0), 0);
    return /*#__PURE__*/React.createElement("tr", {
      key: g.key
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '6px 12px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 600,
        color: g.color
      }
    }, g.label), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        color: cbColors.zinc400
      }
    }, g.kcal, " kcal \xB7 P", g.p, " C", g.c, " G", g.f, " / porci\xF3n")), p.meals.map(m => /*#__PURE__*/React.createElement("td", {
      key: m.id,
      style: {
        padding: '6px 8px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement(NumInput, {
      value: (mealEq[m.id] || {})[g.key] || '',
      step: "0.5",
      min: "0",
      onChange: e => setMealEq(prev => ({
        ...prev,
        [m.id]: {
          ...(prev[m.id] || {}),
          [g.key]: e.target.value
        },
        [m.name]: {
          ...(prev[m.name] || {}),
          [g.key]: e.target.value
        }
      })),
      style: {
        width: 56,
        textAlign: 'center',
        padding: '4px 6px'
      }
    }))), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '6px 12px',
        textAlign: 'center',
        fontWeight: 700,
        color: rowTotal > 0 ? cbColors.zinc700 : cbColors.zinc300,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, rowTotal > 0 ? rowTotal : '—'));
  })), /*#__PURE__*/React.createElement("tfoot", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.zinc50
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 12px',
      fontWeight: 700,
      fontSize: 12,
      color: cbColors.zinc600,
      borderTop: '2px solid ' + cbColors.zinc200
    }
  }, "kcal"), p.meals.map(m => {
    const eq = mealEq[m.id] || {};
    const kcal = Math.round(EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g.kcal, 0));
    return /*#__PURE__*/React.createElement("td", {
      key: m.id,
      style: {
        padding: '8px',
        textAlign: 'center',
        fontWeight: 700,
        fontSize: 13,
        color: kcal > 0 ? cbColors.zinc800 : cbColors.zinc300,
        borderTop: '2px solid ' + cbColors.zinc200
      }
    }, kcal > 0 ? kcal : '—');
  }), (() => {
    const totalKcal = Math.round(p.meals.reduce((t, m) => t + EQ_GROUPS.reduce((tt, g) => tt + (parseFloat((mealEq[m.id] || {})[g.key]) || 0) * g.kcal, 0), 0));
    const diff = totalKcal - (p.kcal || 0);
    const ok = Math.abs(diff) <= p.kcal * 0.05;
    return /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '8px 12px',
        textAlign: 'center',
        fontWeight: 800,
        color: ok ? cbColors.ok600 : Math.abs(diff) < p.kcal * 0.1 ? cbColors.amber : cbColors.red,
        borderTop: '2px solid ' + cbColors.zinc200
      }
    }, totalKcal > 0 ? `${totalKcal} ${diff > 0 ? '↑' : diff < 0 ? '↓' : '✓'}` : '—');
  })()), [['proteína', 'p', cbColors.blue], ['carbs', 'c', cbColors.amber], ['grasa', 'f', cbColors.ok600]].map(([label, key, color]) => /*#__PURE__*/React.createElement("tr", {
    key: key
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '5px 12px',
      fontSize: 11.5,
      color,
      fontWeight: 600,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, label), p.meals.map(m => {
    const eq = mealEq[m.id] || {};
    const val = Math.round(EQ_GROUPS.reduce((t, g) => t + (parseFloat(eq[g.key]) || 0) * g[key], 0));
    return /*#__PURE__*/React.createElement("td", {
      key: m.id,
      style: {
        padding: '5px',
        textAlign: 'center',
        fontSize: 12,
        color: val > 0 ? cbColors.zinc600 : cbColors.zinc300,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, val > 0 ? val + 'g' : '—');
  }), (() => {
    const total = Math.round(p.meals.reduce((t, m) => t + EQ_GROUPS.reduce((tt, g) => tt + (parseFloat((mealEq[m.id] || {})[g.key]) || 0) * g[key], 0), 0));
    const target = key === 'p' ? p.protein : key === 'c' ? p.carbs : p.fat;
    const diff = total - (target || 0);
    const ok = Math.abs(diff) <= (target || 0) * 0.1;
    return /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '5px 12px',
        textAlign: 'center',
        fontSize: 12,
        fontWeight: 700,
        color: ok ? cbColors.ok600 : cbColors.amber,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, total > 0 ? `${total}g ${diff > 0 ? '↑' : diff < 0 ? '↓' : '✓'}` : '—');
  })())), /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.emerald50
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 12px',
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.emerald700
    }
  }, "META PLAN"), /*#__PURE__*/React.createElement("td", {
    colSpan: p.meals.length,
    style: {
      padding: '8px',
      textAlign: 'center',
      fontSize: 12,
      color: cbColors.emerald700,
      fontWeight: 600
    }
  }, p.kcal, " kcal \xB7 P ", p.protein, "g \xB7 C ", p.carbs, "g \xB7 G ", p.fat, "g"), /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 12px',
      textAlign: 'center'
    }
  }, (() => {
    const totalKcal = Math.round(p.meals.reduce((t, m) => t + EQ_GROUPS.reduce((tt, g) => tt + (parseFloat((mealEq[m.id] || {})[g.key]) || 0) * g.kcal, 0), 0));
    const pct = p.kcal ? Math.round(totalKcal / p.kcal * 100) : 0;
    return /*#__PURE__*/React.createElement(Badge, {
      tone: pct >= 90 && pct <= 110 ? 'success' : 'warning'
    }, pct, "%");
  })())))))), /*#__PURE__*/React.createElement(Card, { id: 'cb-comidas' }, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: generateMenus,
      disabled: genBusy,
      title: "Asigna autom\xE1ticamente men\xFAs que se acerquen a las calor\xEDas del plan"
    }, genBusy ? 'Generando…' : 'Generar menús'), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setMenuBuilder(true)
    }, "+ Crear men\xFA"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => setP({
        ...p,
        meals: [...p.meals, {
          id: CB.uid(),
          name: 'Colación',
          time: '',
          options: []
        }]
      })
    }, "+ A\xF1adir comida"))
  }, "Comidas del d\xEDa"), alimentosSinCargar && catalogo.estado === 'error' ? cbE("div", {
    role: 'alert',
    style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 13, padding: '9px 13px', borderRadius: 12, marginBottom: 12, background: cbColors.amber100, color: cbColors.amber700 }
  }, cbE("span", { style: { flex: 1, minWidth: 200 } }, alimentosSinCargar === 1 ? 'No cargó 1 alimento de este plan: sus calorías no están sumadas.' : 'No cargaron ' + alimentosSinCargar + ' alimentos de este plan: sus calorías no están sumadas.'), cbE(Btn, {
    size: 'sm',
    variant: 'outline',
    onClick: () => catalogo.recargar()
  }, "Reintentar")) : null, alergiasTxt === null ? null : cbE("div", {
    role: 'status',
    style: {
      fontSize: 13,
      lineHeight: 1.45,
      borderRadius: 10,
      padding: '10px 12px',
      marginBottom: 12,
      overflowWrap: 'anywhere',
      background: choquesAlergia.length ? cbColors.red100 : alergiasTxt ? cbColors.amber100 : cbColors.zinc50,
      color: choquesAlergia.length ? cbColors.red700 : alergiasTxt ? cbColors.amber700 : cbColors.zinc500
    }
  }, alergiasTxt ? cbE(React.Fragment, null, cbE("b", null, "Alergias o intolerancias en el expediente: "), alergiasTxt, choquesAlergia.length ? cbE("div", {
    style: { marginTop: 6 }
  }, cbE("b", null, "Revisa estas opciones:"), choquesAlergia.map((c, i) => cbE("div", { key: i }, "• " + c)), cambiables('alergia')) : null, cbE("div", {
    style: { marginTop: 6, fontSize: 12 }
  }, (alimentosSinCargar ? "Faltan alimentos de este plan por cargar: todavía no los comparo todos. " : choquesAlergia.length ? "" : "No encontré coincidencias. ") + "La app solo compara nombres y puede faltar alguna: revisa siempre los ingredientes.")) : "Alergias: no hay nada escrito en el expediente o no se pudo leer. Confírmalo con el paciente."), avisoGustos, platillos.length ? cbE("div", {
    style: { fontSize: 12.5, color: cbColors.zinc500, marginBottom: 12 }
  }, "Toca un ingrediente para cambiarlo por otro.") : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, p.meals.map((m, mi) => /*#__PURE__*/React.createElement("div", {
    key: m.id,
    style: {
      border: '1px solid ' + cbColors.zinc200,
      borderRadius: 14,
      padding: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      marginBottom: 10,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: m.name,
    onChange: e => {
      const meals = [...p.meals];
      meals[mi] = {
        ...m,
        name: e.target.value
      };
      setP({
        ...p,
        meals
      });
    },
    style: {
      width: 160,
      fontWeight: 700
    }
  }), /*#__PURE__*/React.createElement(TextInput, {
    value: m.time,
    placeholder: "horario",
    onChange: e => {
      const meals = [...p.meals];
      meals[mi] = {
        ...m,
        time: e.target.value
      };
      setP({
        ...p,
        meals
      });
    },
    style: {
      width: 110
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "ghost",
    onClick: () => setP({
      ...p,
      meals: p.meals.filter(x => x.id !== m.id)
    })
  }, "Quitar")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 8, width: '100%' }
  }, m.options.map((opt, oi) => {
    const mId = optId(opt);
    const scale = optScale(opt);
    const menu = menuById(mId);
    const customItems = typeof opt === 'object' && opt.customItems || null;
    const mm = menu ? menuMacros(menu, scale, customItems) : null;
    // Adecuación vs el objetivo de ESTA comida (mismas reglas que "Ajustar" y "Distribución de porciones")
    const eqOfM = mealEq[m.id] || mealEq[m.name] || {};
    const hasEqM = EQ_GROUPS.some(g => parseFloat(eqOfM[g.key]) > 0);
    const weightOfM = s => s === 'Colación' ? 0.4 : 1;
    const sumWM = p.meals.reduce((a, mx) => a + weightOfM(slotOf(mx.name)), 0) || 1;
    const targetKcalM = hasEqM ? EQ_GROUPS.reduce((t, g) => t + (parseFloat(eqOfM[g.key]) || 0) * g.kcal, 0) : p.kcal * weightOfM(slotOf(m.name)) / sumWM;
    const pctM = mm && targetKcalM ? Math.round(mm.kcal / targetKcalM * 100) : null;
    const dotColor = pctM === null ? cbColors.zinc300 : pctM >= 90 && pctM <= 110 ? cbColors.ok500 : pctM >= 80 && pctM <= 120 ? '#F59E0B' : '#EF4444';
    return /*#__PURE__*/React.createElement("div", {
      key: oi,
      style: {
        background: cbColors.emerald50,
        border: '1px solid ' + cbColors.emerald100,
        borderRadius: 12,
        padding: '8px 12px',
        fontSize: 12.5
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', alignItems: 'center', gap: 8 }
    }, menu ? /*#__PURE__*/React.createElement(MenuPhoto, {
      style: { borderRadius: 11 },
      menu: menu,
      size: 38
    }) : null, /*#__PURE__*/React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        color: cbColors.zinc900, // emerald900 no se lee en modo oscuro
        display: 'flex',
        alignItems: 'center',
        gap: 5
      }
    }, /*#__PURE__*/React.createElement("span", {
      title: pctM !== null ? pctM + '% del objetivo de ' + m.name : '',
      style: {
        width: 8,
        height: 8,
        borderRadius: 9999,
        background: dotColor,
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("span", null, "Op. ", oi + 1, " \xB7 ", (typeof opt === 'object' && opt.customName) || (menu ? menu.name : '?'), customItems ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 400,
        color: cbColors.emerald600
      }
    }, " \xB7 personalizado") : scale !== 1 ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 400,
        color: cbColors.emerald600
      }
    }, " \xD7", scale) : null)), mm ? /*#__PURE__*/React.createElement("div", {
      style: {
        color: cbColors.zinc500,
        fontSize: 11.5
      }
    }, mm.kcal, " kcal \xB7 P ", mm.protein, " \xB7 C ", mm.carbs, " \xB7 G ", mm.fat, pctM !== null ? ' · ' + pctM + '%' : '') : null), menu ? /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setCatalogFilter({ category: '', q: '' });
        setAdjustOpt({
        mealIdx: mi,
        optIdx: oi,
        menu,
        customName: (typeof opt === 'object' && opt.customName) || '',
        customItems: customItems ? customItems.map(x => ({
          ...x
        })) : (menu.items || []).map(it => ({
          foodId: it.foodId,
          qty: Math.max(5, Math.round(it.qty * scale / 5) * 5)
        }))
        });
      },
      title: "Ajustar este men\xFA",
      style: {
        border: '1px solid ' + cbColors.zinc200,
        background: cbColors.emerald50,
        cursor: 'pointer',
        color: cbColors.emerald600,
        fontSize: 13,
        borderRadius: 7,
        padding: '2px 6px',
        fontFamily: 'inherit'
      }
    }, cbE(CbIcon, { name: 'editar', size: 16 })) : null, /*#__PURE__*/React.createElement("button", {
      onClick: () => regenerateOption(mi, oi),
      title: "Generar otra opci\xF3n",
      style: {
        border: '1px solid ' + cbColors.zinc200,
        background: cbColors.emerald50,
        cursor: 'pointer',
        color: cbColors.emerald600,
        fontSize: 13,
        borderRadius: 7,
        padding: '2px 6px',
        fontFamily: 'inherit'
      }
    }, cbE(CbIcon, { name: 'cambiar', size: 16 })), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        const meals = [...p.meals];
        meals[mi] = {
          ...m,
          options: m.options.filter((_, j) => j !== oi)
        };
        setP({
          ...p,
          meals
        });
      },
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400,
        fontSize: 13
      }
    }, "\u2715")), ingredientes(mi + '-' + oi));
  })), addingTo === m.id ? cbE(ElegirMenu, {
    menus: menus.filter(x => !exclusions.includes(x.id)),
    comida: m.name,
    tiempo: slotOf(m.name),
    meta: kcalDeComida(m),
    puestos: m.options.map(optId),
    evitar: x => {
      const choque = evitar.menu(x);
      return choque && CB_MOTIVO[choque.tipo] + (choque.que.length ? ': ' + choque.que.map(name => cbNombreCorto({ name })).join(', ') : '');
    },
    onClose: () => setAddingTo(null),
    onElegir: selMenu => {
      const meals = [...p.meals];
      meals[mi] = {
        ...m,
        options: [...m.options, {
          id: selMenu.id,
          scale: 1
        }]
      };
      setP({
        ...p,
        meals
      });
      setAddingTo(null);
      // Actualizar porciones de la tabla basado en los macros del menú seleccionado
      const mm2 = menuMacros(selMenu, 1);
      // Estimar porciones por grupo a partir de los macros del menú
      const protPorciones = Math.round(mm2.protein / 7 * 2) / 2;
      const grasaPorciones = Math.round((mm2.fat - protPorciones * 3) / 5 * 2) / 2;
      const carbPorciones = Math.round(mm2.carbs / 15 * 2) / 2;
      const verdPorciones = Math.round(mm2.kcal < 200 ? 0 : 1);
      const newEq = {
        proteina: Math.max(0, protPorciones),
        carbohidrato: Math.max(0, carbPorciones),
        grasa: Math.max(0, grasaPorciones),
        verdura: verdPorciones
      };
      setMealEq(prev => {
        // Si el coach ya definió una distribución para esta comida (en la tabla de
        // arriba), la respetamos y NO la pisamos al agregar un menú. Solo autocompletamos
        // cuando la comida todavía no tiene ningún equivalente asignado.
        const existing = prev[m.id] || prev[m.name] || {};
        const yaTieneDistribucion = ['carbohidrato', 'proteina', 'grasa', 'verdura', 'fruta', 'lacteo', 'azucar'].some(k => parseFloat(existing[k]) > 0);
        if (yaTieneDistribucion) return prev;
        return {
          ...prev,
          [m.id]: {
            ...(prev[m.id] || {}),
            ...newEq
          },
          [m.name]: {
            ...(prev[m.name] || {}),
            ...newEq
          }
        };
      });
    }
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setAddingTo(m.id),
    style: {
      border: '1.5px dashed ' + cbColors.zinc300,
      background: 'none',
      borderRadius: 12,
      padding: '8px 14px',
      fontSize: 12.5,
      fontWeight: 600,
      color: cbColors.zinc500,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "+ Opci\xF3n"), /*#__PURE__*/React.createElement("button", {
    onClick: () => createComboMenu(mi),
    disabled: comboMeal === (m.id || mi),
    title: "Arma una combinaci\xF3n nueva desde cero, directo de las porciones \u2014 sin partir de ninguna receta existente",
    style: {
      border: '1.5px dashed ' + cbColors.emerald300,
      background: cbColors.emerald50,
      borderRadius: 12,
      padding: '8px 14px',
      fontSize: 12.5,
      fontWeight: 600,
      color: cbColors.emerald700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, comboMeal === (m.id || mi) ? 'Cargando tu catálogo…' : "Nueva combinaci\xF3n"), /*#__PURE__*/React.createElement("button", {
    onClick: () => composeMealWithAI(mi),
    disabled: composingMeal === (m.id || mi),
    title: "Describe el plat\xEDllo (ej. \"chilaquiles con crema\") y la IA lo arma cuadrado a este tiempo de comida",
    style: {
      border: '1.5px dashed ' + cbColors.violet300,
      background: cbColors.violet100,
      borderRadius: 12,
      padding: '8px 14px',
      fontSize: 12.5,
      fontWeight: 600,
      color: cbColors.violet600,
      cursor: composingMeal === (m.id || mi) ? 'default' : 'pointer',
      fontFamily: 'inherit',
      opacity: composingMeal === (m.id || mi) ? 0.6 : 1
    }
  }, composingMeal === (m.id || mi) ? 'Componiendo\u2026' : 'Componer con IA'))), (() => {
    const eq = mealEq[m.id] || {};
    const totals = getEqTotals(eq);
    const hasEq = EQ_GROUPS.some(g => parseFloat(eq[g.key]) > 0);

    // Cuánto de cada grupo entrega REALMENTE la opción activa del menú (como el
    // volumen de entrenamiento: "te faltan X series" pero aquí con porciones).
    const refOpt = (m.options || [])[0];
    const refMenu = refOpt ? menuById(optId(refOpt)) : null;
    const refCustom = refOpt && typeof refOpt === 'object' && refOpt.customItems || null;
    const byIdRef = {};
    if (refMenu) {
      (refMenu.items || []).forEach(it => {
        byIdRef[it.foodId] = it.food;
      });
      (allFoods || []).forEach(f => {
        if (!byIdRef[f.id]) byIdRef[f.id] = f;
      });
    }
    const rowsRef = refMenu ? refCustom && refCustom.length ? refCustom.map(ci => ({
      qty: ci.qty,
      food: byIdRef[ci.foodId]
    })) : (refMenu.items || []).map(it => ({
      qty: it.qty * optScale(refOpt),
      food: it.food
    })) : [];
    const deliveredKcalByGroup = {};
    rowsRef.forEach(r => {
      if (!r.food) return;
      const cat = r.food.category;
      deliveredKcalByGroup[cat] = (deliveredKcalByGroup[cat] || 0) + (r.food.kcal || 0) * (r.qty / 100);
    });
    const gaps = hasEq && refMenu ? EQ_GROUPS.filter(g => parseFloat(eq[g.key]) > 0).map(g => {
      const neededPortions = parseFloat(eq[g.key]) || 0;
      const deliveredPortions = (deliveredKcalByGroup[g.key] || 0) / g.kcal;
      const gap = Math.round((neededPortions - deliveredPortions) * 2) / 2; // a medias porciones
      return {
        g,
        gap
      };
    }).filter(x => x.gap >= 0.5) : [];
    return /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 12,
        borderTop: '1px solid ' + cbColors.zinc100,
        paddingTop: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: cbColors.zinc400,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: 8
      }
    }, "Equivalentes"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: 6,
        marginBottom: 8
      }
    }, EQ_GROUPS.map(g => /*#__PURE__*/React.createElement("div", {
      key: g.key,
      style: {
        border: '1px solid ' + cbColors.zinc100,
        borderRadius: 8,
        padding: '6px 8px',
        background: cbColors.zinc50
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        fontWeight: 700,
        color: g.color,
        marginBottom: 3
      }
    }, g.label), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement(NumInput, {
      value: eq[g.key] || '',
      step: "0.5",
      min: "0",
      onChange: e => setMealEq(prev => ({
        ...prev,
        [m.id]: {
          ...(prev[m.id] || {}),
          [g.key]: e.target.value
        },
        [m.name]: {
          ...(prev[m.name] || {}),
          [g.key]: e.target.value
        }
      })),
      style: {
        width: 48,
        padding: '3px 5px',
        textAlign: 'center',
        fontSize: 14,
        fontWeight: 700
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        color: cbColors.zinc400
      }
    }, "porc."))))), gaps.length ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 8
      }
    }, gaps.map(({
      g,
      gap
    }) => /*#__PURE__*/React.createElement("span", {
      key: g.key,
      title: `El menú de la Op. 1 trae menos ${g.label.toLowerCase()} de lo que asignaste — le faltan ${gap} porción(es)`,
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        background: cbColors.amber100,
        border: '1px solid #FDE68A',
        color: cbColors.amber700,
        borderRadius: 9999,
        padding: '3px 10px',
        fontSize: 11.5,
        fontWeight: 700
      }
    }, "\u25BC ", g.label, ": faltan ", gap))) : null, hasEq ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 12,
        color: cbColors.zinc500
      }
    }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.zinc800
      }
    }, Math.round(totals.kcal), " kcal"), " \xB7 P", Math.round(totals.p), "g C", Math.round(totals.c), "g G", Math.round(totals.f), "g"), p.id && m.id ? /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "ghost",
      onClick: () => saveEq(m.id, client.id)
    }, "Guardar") : null) : null);
  })())))), menuBuilder ? /*#__PURE__*/React.createElement(MenuBuilder, {
    catalogo: catalogo,
    planEq: mealEq,
    onClose: () => {
      setMenuBuilder(false);
      window.CBS.listMenus().then(setMenus);
    },
    onSaved: () => window.CBS.listMenus().then(setMenus)
  }) : null, adjustOpt ? (() => {
    const menu = adjustOpt.menu;
    const items = adjustOpt.customItems;
    const baseIds = new Set((menu.items || []).map(it => it.foodId));
    const usedIds = new Set(items.map(it => it.foodId));
    const availableToAdd = (menu.items || []).filter(it => !usedIds.has(it.foodId));
    const byId = {};
    (menu.items || []).forEach(it => {
      byId[it.foodId] = it.food;
    });
    (allFoods || []).forEach(f => {
      if (!byId[f.id]) byId[f.id] = f;
    }); // catálogo completo, para poder agregar cualquier alimento
    const catalogToAdd = (allFoods || []).filter(f => !usedIds.has(f.id)); // ya vienen por nombre
    const CAT_LABELS = {
      carbohidrato: 'Carbohidrato',
      proteina: 'Proteína',
      lacteo: 'Lácteo',
      grasa: 'Grasa',
      verdura: 'Verdura',
      fruta: 'Fruta',
      azucar: 'Azúcar',
      otro: 'Otro'
    };
    // Filtro por grupo + búsqueda sobre "agregar cualquier alimento de tu catálogo":
    // catalogToAdd de por sí ya trae los 200+ alimentos disponibles, así que sin esto
    // era el mismo problema que en MenuBuilder -- un <select> gigante sin filtrar.
    // 2026-10-11: el catálogo real ya no son ~204 alimentos -- desde la importación
    // USDA (2026-09-13) son más de 8,000 (usda_fdc_id NOT NULL; 212 son los de
    // siempre, capturados a mano, con usda_fdc_id NULL). El primer intento de
    // arreglo solo topaba el <select> a 200 y lo dejaba vacío si no escribías --
    // pero CASI TODOS los grupos tienen más de 200 filas USDA (fruta: 360,
    // proteína: 3,046...), así que en la práctica elegir un grupo sin buscar
    // dejaba el selector SIEMPRE vacío -- peor que antes, porque antes al menos
    // mandaba la lista completa (desordenada, pero ahí estaba "Manzana").
    //
    // Arreglo real: al elegir solo un grupo (sin escribir nada), se listan los
    // alimentos de siempre de ese grupo -- los capturados a mano, "los que más
    // ocupas" -- que son pocos (≤212 en total) y entran sin tope. Los más de
    // 8,000 de USDA (duplicados casi idénticos entre sí, pensados para datos de
    // micronutrientes, no para armar un plato) solo aparecen si escribes algo en
    // "Buscar…"; ahí lo que coincide exacto o empieza igual que lo escrito sale
    // primero, para que p.ej. "Manzana" no quede perdido detrás de "Manzana
    // rosa, cruda" o "Manzanas fuji crudas con cáscara".
    const CATALOG_OPTIONS_CAP = 200;
    const catalogGroups = [...new Set(catalogToAdd.map(f => f.category))].filter(Boolean).sort();
    const catalogQl = catalogFilter.q.trim().toLowerCase();
    const catalogMatchRank = name => {
      const n = name.toLowerCase();
      if (n === catalogQl) return 0;
      if (n.startsWith(catalogQl)) return 1;
      return 2;
    };
    const catalogByGroup = catalogToAdd
      .filter(f => !catalogFilter.category || f.category === catalogFilter.category);
    const catalogCurated = catalogByGroup.filter(f => f.usda_fdc_id == null).sort((a, b) => (a.category || '').localeCompare(b.category || ''));
    const catalogMatched = catalogByGroup
      .filter(f => !catalogQl || f.name.toLowerCase().includes(catalogQl));
    const catalogExtraUsda = !catalogQl && catalogo.estado === 'completo' ? catalogByGroup.length - catalogCurated.length : 0;
    const catalogFiltered = catalogQl
      ? [...catalogMatched].sort((a, b) => catalogMatchRank(a.name) - catalogMatchRank(b.name) || a.name.localeCompare(b.name)).slice(0, CATALOG_OPTIONS_CAP)
      : catalogCurated;
    const totals = items.reduce((t, it) => {
      const f = byId[it.foodId];
      if (!f) return t;
      const k = (parseFloat(it.qty) || 0) / 100;
      t.kcal += (f.kcal || 0) * k;
      t.protein += (f.protein || 0) * k;
      t.carbs += (f.carbs || 0) * k;
      t.fat += (f.fat || 0) * k;
      return t;
    }, {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    });

    // ── Objetivo de ESTA comida (porciones asignadas o rebanada proporcional del día) ──
    const mm2Meal = p.meals[adjustOpt.mealIdx];
    const eqOfMeal = mealEq[mm2Meal.id] || mealEq[mm2Meal.name] || {};
    const hasEqMeal = EQ_GROUPS.some(g => parseFloat(eqOfMeal[g.key]) > 0);
    const weightOf = s => s === 'Colación' ? 0.4 : 1;
    const sumW = p.meals.reduce((a, mx) => a + weightOf(slotOf(mx.name)), 0) || 1;
    const target = hasEqMeal ? EQ_GROUPS.reduce((t, g) => {
      const n = parseFloat(eqOfMeal[g.key]) || 0;
      t.kcal += n * g.kcal;
      t.protein += n * g.p;
      t.carbs += n * g.c;
      t.fat += n * g.f;
      return t;
    }, {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    }) : {
      kcal: p.kcal * weightOf(slotOf(mm2Meal.name)) / sumW,
      protein: null,
      carbs: null,
      fat: null
    };
    const pct = target.kcal ? Math.round(totals.kcal / target.kcal * 100) : null;
    const kcalOk = pct !== null && pct >= 90 && pct <= 110;
    const kcalWarn = pct !== null && pct >= 80 && pct <= 120;
    const setQty = (foodId, v) => setAdjustOpt({
      ...adjustOpt,
      customItems: items.map(it => it.foodId === foodId ? {
        ...it,
        qty: v
      } : it)
    });
    const removeRow = foodId => setAdjustOpt({
      ...adjustOpt,
      customItems: items.filter(it => it.foodId !== foodId)
    });
    const addRow = foodId => {
      // Calcular una cantidad sensata según las porciones asignadas a su grupo,
      // en vez de siempre poner 100g fijos sin relación con el objetivo.
      const f = byId[foodId];
      const gramos = f ? cbGramosParaPorciones(f, hasEqMeal && parseFloat(eqOfMeal[f.category]) || 1) || +f.portion_g : 0;
      const qty = gramos > 0 ? Math.round(gramos / 5) * 5 || Math.round(gramos) || 5 : 100;
      setAdjustOpt({
        ...adjustOpt,
        customItems: [...items, {
          foodId,
          qty
        }]
      });
    };
    const applyChanges = () => {
      if (pct !== null && !kcalWarn) {
        const ok = window.confirm(`Este ajuste queda en ${pct}% de las calorías de ${mm2Meal.name} (objetivo: ${Math.round(target.kcal)} kcal). Está bastante fuera del rango recomendado (±10%). ¿Aplicar de todos modos?`);
        if (!ok) return;
      }
      const meals = [...p.meals];
      const mm2 = meals[adjustOpt.mealIdx];
      const opts = [...mm2.options];
      const cleanName = (adjustOpt.customName || '').trim();
      opts[adjustOpt.optIdx] = {
        id: optId(opts[adjustOpt.optIdx]),
        scale: 1,
        customItems: items.filter(it => (parseFloat(it.qty) || 0) > 0),
        ...(cleanName && cleanName !== menu.name ? {
          customName: cleanName
        } : {})
      };
      meals[adjustOpt.mealIdx] = {
        ...mm2,
        options: opts
      };
      setP({
        ...p,
        meals
      });
      setAdjustOpt(null);
    };
    const resetToOriginal = () => {
      const meals = [...p.meals];
      const mm2 = meals[adjustOpt.mealIdx];
      const opts = [...mm2.options];
      opts[adjustOpt.optIdx] = {
        id: optId(opts[adjustOpt.optIdx]),
        scale: 1
      };
      meals[adjustOpt.mealIdx] = {
        ...mm2,
        options: opts
      };
      setP({
        ...p,
        meals
      });
      setAdjustOpt(null);
    };
    return /*#__PURE__*/React.createElement(Modal, {
      title: 'Ajustar · ' + menu.name,
      onClose: () => setAdjustOpt(null),
      footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
        variant: "outline",
        onClick: resetToOriginal
      }, "\u21A9 Volver al original"), /*#__PURE__*/React.createElement(Btn, {
        onClick: applyChanges
      }, "Aplicar a esta comida"))
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 12.5,
        color: cbColors.zinc500,
        margin: '0 0 12px 0'
      }
    }, "Cambia las cantidades o quita alimentos \u2014 solo afecta esta comida de este paciente, no el men\xFA original del cat\xE1logo."), /*#__PURE__*/React.createElement("div", {
      style: {
        marginBottom: 14
      }
    }, /*#__PURE__*/React.createElement("label", {
      style: {
        fontSize: 11.5,
        fontWeight: 600,
        color: cbColors.zinc500,
        display: 'block',
        marginBottom: 4
      }
    }, "Nombre para este paciente (opcional \u2014 no cambia el men\xFA del cat\xE1logo)"), /*#__PURE__*/React.createElement("input", {
      type: "text",
      value: adjustOpt.customName != null ? adjustOpt.customName : menu.name,
      placeholder: menu.name,
      onChange: e => setAdjustOpt({
        ...adjustOpt,
        customName: e.target.value
      }),
      style: {
        width: '100%',
        border: '1px solid ' + cbColors.zinc200,
        borderRadius: 10,
        padding: '8px 12px',
        fontSize: 13.5,
        fontFamily: 'inherit',
        boxSizing: 'border-box',
        background: cbColors.inputBg,
        color: cbColors.zinc900
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }
    }, items.map(it => {
      const f = byId[it.foodId];
      // Un alimento que todavía no llega se ve como pendiente. Antes no salía en la lista, y
      // parecía que la comida llevaba menos de lo que lleva.
      if (!f) return /*#__PURE__*/React.createElement("div", {
        key: it.foodId,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: cbColors.zinc50,
          borderRadius: 10,
          padding: '8px 10px',
          fontSize: 13,
          color: cbColors.zinc500
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: { flex: 1 }
      }, catalogo.estado === 'cargando' ? 'Cargando alimento…' : catalogo.estado === 'error' ? 'Alimento sin cargar: sus calorías no están sumadas' : 'Este alimento ya no está en tu catálogo', " \xB7 ", it.qty, " g"), catalogo.estado === 'completo' ? /*#__PURE__*/React.createElement("button", {
        onClick: () => removeRow(it.foodId),
        'aria-label': 'Quitar',
        style: { border: 'none', background: 'none', cursor: 'pointer', color: cbColors.zinc400, fontSize: 13 }
      }, "\u2715") : null);
      const k = (parseFloat(it.qty) || 0) / 100;
      const measure = foodMeasureText(f, it.qty);
      const no = evitar.alimento(f.name);
      return /*#__PURE__*/React.createElement("div", {
        key: it.foodId,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: cbColors.zinc50,
          borderRadius: 10,
          padding: '8px 10px'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          flex: 1,
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: 13,
          fontWeight: 600
        }
      }, f.name, no ? cbE("span", { style: { ...cbTonoMotivo(no), borderRadius: 9999, padding: '1px 8px', marginLeft: 6, fontSize: 11 } }, CB_MOTIVO[no]) : null), measure ? /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: 11,
          color: cbColors.emerald600,
          fontWeight: 600
        }
      }, "\u2248 ", measure) : null, /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: 11,
          color: cbColors.zinc400,
          marginTop: 2
        }
      }, "P: ", Math.round((f.protein || 0) * k), "g \xB7 C: ", Math.round((f.carbs || 0) * k), "g \xB7 G: ", Math.round((f.fat || 0) * k), "g")), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 2
        }
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: () => setQty(it.foodId, Math.max(0, (parseFloat(it.qty) || 0) - 5)),
        style: {
          border: '1px solid ' + cbColors.zinc200,
          background: cbColors.cardBg,
          borderRadius: 6,
          width: 22,
          height: 26,
          cursor: 'pointer',
          fontSize: 14,
          color: cbColors.zinc500,
          lineHeight: 1
        }
      }, "\u2212"), /*#__PURE__*/React.createElement(NumInput, {
        value: it.qty,
        min: "0",
        step: "5",
        onChange: e => setQty(it.foodId, e.target.value),
        onBlur: e => {
          const v = parseFloat(e.target.value) || 0;
          if (v > 0) setQty(it.foodId, Math.max(5, Math.round(v / 5) * 5));
        },
        style: {
          width: 54,
          textAlign: 'center'
        }
      }), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: () => setQty(it.foodId, (parseFloat(it.qty) || 0) + 5),
        style: {
          border: '1px solid ' + cbColors.zinc200,
          background: cbColors.cardBg,
          borderRadius: 6,
          width: 22,
          height: 26,
          cursor: 'pointer',
          fontSize: 14,
          color: cbColors.zinc500,
          lineHeight: 1
        }
      }, "+")), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11,
          color: cbColors.zinc400,
          width: 18
        }
      }, f.base_unit || 'g'), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11,
          color: cbColors.zinc400,
          width: 60,
          textAlign: 'right'
        }
      }, Math.round((f.kcal || 0) * k), " kcal"), cbE("button", {
        type: 'button',
        title: 'Cambiar por otro',
        'aria-label': 'Cambiar ' + f.name + ' por otro',
        onClick: () => setCambio({ de: f, ajuste: true }),
        style: { border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, borderRadius: 7, padding: '4px 6px', cursor: 'pointer', color: cbColors.zinc700, lineHeight: 0 }
      }, cbE(CbIcon, { name: 'cambiar', size: 16 })), /*#__PURE__*/React.createElement("button", {
        onClick: () => removeRow(it.foodId),
        style: {
          border: 'none',
          background: 'none',
          cursor: 'pointer',
          color: cbColors.zinc400,
          fontSize: 13
        }
      }, "\u2715"));
    })), availableToAdd.length ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 10
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: "",
      onChange: e => {
        if (e.target.value) addRow(e.target.value);
      },
      options: [['', '+ volver a agregar un alimento del menú original…'], ...availableToAdd.map(it => [it.foodId, it.food ? it.food.name : '?'])],
      style: {
        fontSize: 13,
        width: '100%'
      }
    })) : null, /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 8
      }
    }, catalogo.suyos ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6,
        marginBottom: 4
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: catalogFilter.category,
      onChange: e => setCatalogFilter({ ...catalogFilter, category: e.target.value }),
      options: [['', 'Todos los grupos'], ...catalogGroups.map(g => [g, CAT_LABELS[g] || g])],
      style: { flex: 1, fontSize: 12 }
    }), /*#__PURE__*/React.createElement(TextInput, {
      value: catalogFilter.q,
      onChange: e => setCatalogFilter({ ...catalogFilter, q: e.target.value }),
      placeholder: catalogExtraUsda > 0 ? `Buscar… (+${catalogExtraUsda} en base USDA)` : 'Buscar…',
      style: { flex: 1, fontSize: 12 }
    })) : null, /*#__PURE__*/React.createElement(Select, {
      value: "",
      onChange: e => {
        if (e.target.value) addRow(e.target.value);
      },
      options: [['', !catalogo.suyos ? catalogo.estado === 'error' ? 'Catálogo sin cargar' : 'Cargando catálogo…' : catalogQl && !catalogFiltered.length ? 'Sin resultados para "' + catalogFilter.q.trim() + '"' : '+ agregar cualquier alimento de tu catálogo…'], ...(catalogo.suyos ? catalogFiltered : []).map(f => [f.id, (CAT_LABELS[f.category] ? CAT_LABELS[f.category] + ' · ' : '') + f.name + (evitar.alimento(f.name) ? ' (' + CB_MOTIVO[evitar.alimento(f.name)].toLowerCase() + ')' : '')])],
      style: {
        fontSize: 13,
        width: '100%'
      },
      disabled: !catalogo.suyos
    }), catalogo.suyos || catalogo.estado === 'error' ? /*#__PURE__*/React.createElement(AvisoCatalogo, {
      catalogo: catalogo
    }) : null, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400,
        marginTop: 4
      }
    }, "\xDAsalo para cambiar el carbohidrato, la fruta o la verdura de la receta por otra que prefieras.")), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 14,
        background: kcalOk ? cbColors.ok50 : kcalWarn ? cbColors.amber100 : cbColors.red100,
        border: '1px solid ' + (kcalOk ? cbColors.ok300 : kcalWarn ? cbColors.amber300 : cbColors.red300),
        borderRadius: 10,
        padding: '10px 14px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 13,
        color: cbColors.zinc800
      }
    }, Math.round(totals.kcal), " kcal \xB7 P ", Math.round(totals.protein), " \xB7 C ", Math.round(totals.carbs), " \xB7 G ", Math.round(totals.fat)), pct !== null ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 800,
        color: kcalOk ? cbColors.ok700 : kcalWarn ? cbColors.amber700 : cbColors.red700
      }
    }, kcalOk ? '✓ Cuadra con ' : kcalWarn ? 'Se aleja de ' : 'No cuadra con ', mm2Meal.name, " (", pct, "% de ", Math.round(target.kcal), " kcal)") : null), !kcalOk && pct !== null ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        marginTop: 4
      }
    }, totals.kcal > target.kcal ? 'Quita o reduce cantidad para bajar ' : 'Agrega o sube cantidad para subir ', "~", Math.abs(Math.round(totals.kcal - target.kcal)), " kcal y quede dentro del \xB110% recomendado.") : null, hasEqMeal && target.protein !== null ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400,
        marginTop: 4
      }
    }, "Objetivo de ", mm2Meal.name, ": P ", Math.round(target.protein), " \xB7 C ", Math.round(target.carbs), " \xB7 G ", Math.round(target.fat)) : null));
  })() : null, ventanaCambio, ventanaAjuste, barraCambio, /*#__PURE__*/React.createElement(Card, {
    style: {
      marginTop: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: showExclusions ? 12 : 0
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 14
    }
  }, "Men\xFAs excluidos para este paciente"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400
    }
  }, "Los men\xFAs marcados no aparecen al generar autom\xE1ticamente ni al elegir opciones")), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => setShowExclusions(!showExclusions)
  }, showExclusions ? 'Cerrar' : 'Editar')), showExclusions ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      marginTop: 4,
      maxHeight: 260,
      overflowY: 'auto'
    }
  }, menus.map(m => {
    const excluded = exclusions.includes(m.id);
    return /*#__PURE__*/React.createElement("div", {
      key: m.id,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 10px',
        borderRadius: 10,
        background: excluded ? cbColors.red100 : cbColors.zinc50
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600,
        color: excluded ? cbColors.red700 : cbColors.zinc700
      }
    }, m.name), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc400,
        marginLeft: 6
      }
    }, m.slot)), /*#__PURE__*/React.createElement("button", {
      onClick: async () => {
        const newExcluded = !excluded;
        await window.CBS.toggleMenuExclusion(client.id, coachId, m.id, newExcluded);
        setExclusions(newExcluded ? [...exclusions, m.id] : exclusions.filter(x => x !== m.id));
      },
      style: {
        border: '1px solid ' + (excluded ? '#FCA5A5' : cbColors.zinc200),
        background: excluded ? cbColors.cardBg : cbColors.cardBg,
        borderRadius: 8,
        padding: '3px 10px',
        fontSize: 12,
        cursor: 'pointer',
        color: excluded ? cbColors.red700 : cbColors.zinc500,
        fontFamily: 'inherit',
        fontWeight: 600
      }
    }, excluded ? '✓ Excluido' : 'Excluir'));
  })) : exclusions.length > 0 ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.red700,
      marginTop: 6
    }
  }, exclusions.length, " men\xFA(s) excluido(s) para este paciente") : null));
}

/* ── Entrenamiento (programación + analítica) ── */
/* Plantillas de split → nombres de sesión */
const SPLIT_TEMPLATES = {
  'Cuerpo completo': ['Día A', 'Día B', 'Día C', 'Día D', 'Día E', 'Día F'],
  'Superior / Inferior': ['Superior A', 'Inferior A', 'Superior B', 'Inferior B', 'Superior C', 'Inferior C'],
  'Push / Pull / Legs': ['Empuje', 'Jalón', 'Pierna', 'Empuje B', 'Jalón B', 'Pierna B'],
  'Torso / Pierna': ['Torso A', 'Pierna A', 'Torso B', 'Pierna B', 'Torso C', 'Pierna C'],
  'Anterior / Posterior': ['Anterior A', 'Posterior A', 'Anterior B', 'Posterior B', 'Anterior C', 'Posterior C'],
  'Por prioridades': ['Prioridades A', 'Prioridades B', 'Prioridades C', 'Prioridades D', 'Prioridades E', 'Prioridades F'],
  'Por grupo (Bro split)': ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazo', 'Glúteo'],
  'Personalizado': ['Día 1', 'Día 2', 'Día 3', 'Día 4', 'Día 5', 'Día 6']
};
function scaffoldProgram(client, cfg) {
  const names = SPLIT_TEMPLATES[cfg.split] || SPLIT_TEMPLATES['Personalizado'];
  const weeks = [];
  for (let w = 1; w <= cfg.weeksTotal; w++) {
    const days = [];
    for (let di = 0; di < cfg.daysPerWeek; di++) {
      days.push({
        id: `d-${CB.uid()}`,
        name: names[di] || `Día ${di + 1}`,
        dayNumber: di + 1,
        warmup: [],
        exercises: []
      });
    }
    weeks.push({
      week: w,
      days
    });
  }
  return {
    id: CB.uid(),
    clientId: client.id,
    name: cfg.name,
    status: 'active',
    startDate: cfg.startDate,
    weeksTotal: cfg.weeksTotal,
    daysPerWeek: cfg.daysPerWeek,
    split: cfg.split,
    notes: cfg.notes || '',
    weeks
  };
}
const ultimoPrograma = ps => ps.find(p => p.status === 'active') || ps[0];
// El bloque nuevo nace en borrador: antes, al crearlo, la persona perdía el que estaba usando y veía sesiones vacías mientras se armaba.
function CuandoLoVe({ borrador, onChange, nombre, activo }) {
  const ops = [[true, 'Cuando yo lo active', activo ? nombre + ' sigue con «' + activo.name + '» mientras armas este.' : nombre + ' no lo ve mientras lo armas.'], [false, 'Desde ya', activo ? 'Deja de ver «' + activo.name + '» en cuanto crees este, aunque falten ejercicios.' : 'Ve las sesiones aunque todavía no tengan ejercicios.']];
  return cbE("div", { role: 'radiogroup', 'aria-label': '¿Cuándo lo ve?', style: { gridColumn: '1/-1' } }, cbE("div", { style: { fontSize: 12, fontWeight: 600, color: cbColors.zinc500, marginBottom: 5, letterSpacing: '0.02em' } }, '¿Cuándo lo ve ' + nombre + '?'),
    cbE("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 } }, ops.map(([v, t, sub]) => cbE("button", {
      key: t, type: 'button', role: 'radio', 'aria-checked': borrador === v, onClick: () => onChange(v),
      style: { textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', borderRadius: 14, padding: '11px 14px', background: borrador === v ? cbColors.zinc50 : cbColors.cardBg, border: '2px solid ' + (borrador === v ? cbColors.sel : cbColors.zinc200) }
    }, cbE("div", { style: { fontWeight: 700, fontSize: 14, color: cbColors.zinc900 } }, t), cbE("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 2, lineHeight: 1.4 } }, sub)))));
}
function NewProgramForm({
  client,
  coachId,
  borradores = [],
  onClose,
  onCreated
}) {
  const [f, setF] = React.useState({
    name: 'Bloque 1',
    goal: 'hipertrofia',
    split: 'Superior / Inferior',
    level: 'I',
    daysPerWeek: 4,
    weeksTotal: 8,
    startDate: CB.TODAY,
    notes: '',
    duplicateFrom: ''
  });
  const [prevPrograms, setPrevPrograms] = React.useState([]);
  const eligio = React.useRef(false); // ya eligió modalidad a mano: no se la cambio
  React.useEffect(() => {
    window.CBS.listPrograms(client.id).then(ps => {
      setPrevPrograms(ps);
      const u = ultimoPrograma(ps);
      if (u && CB_PERFILES[u.goal] && !eligio.current) setF(x => ({ ...x, goal: u.goal }));
    });
  }, [client.id]);
  const previo = ultimoPrograma(prevPrograms);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [borrador, setBorrador] = React.useState(true); // se arma sin que la persona lo vea, hasta que el coach lo activa
  // Usar como plantilla un programa de otro cliente: se copia su semana con más series, sin pesos ni notas
  const [ajenos, setAjenos] = React.useState([]);
  const [plant, setPlant] = React.useState(null); // { id, name, days }
  React.useEffect(() => {
    let alive = true;
    Promise.all([window.CBS.listProgramasDelCoach(coachId), window.CBS.listPatients(coachId)]).then(([r, ps]) => alive && setAjenos(r.data.filter(p => p.patient_id !== client.id).map(p => ({ ...p, quien: (ps.find(x => x.id === p.patient_id) || {}).name || 'Otro cliente' })))).catch(() => {});
    return () => { alive = false; };
  }, [client.id]);
  const elegirPlantilla = async id => {
    setErr('');
    if (!id) return setPlant(null);
    setBusy(true);
    const src = ajenos.find(p => p.id === id);
    const tree = await window.CBS.getProgramById(id, src.patient_id);
    setBusy(false);
    const tot = w => w.days.reduce((a, d) => a + d.exercises.reduce((b, e) => b + (e.sets || 0), 0), 0);
    const best = tree && tree.weeks.slice().sort((a, b) => tot(b) - tot(a))[0];
    if (!best || !tot(best)) return setErr('Ese programa no tiene ejercicios para copiar.');
    setPlant({ id, name: src.name, days: best.days, goal: tree.goal });
    setF(x => ({ ...x, duplicateFrom: '', goal: tree.goal || x.goal, daysPerWeek: best.days.length, split: SPLIT_TEMPLATES[tree.split] ? tree.split : x.split }));
  };
  // En hipertrofia y salud, la lista no trae programas de atletas
  const deAtleta = p => cbPerfil(f.goal).ocultos && !cbPerfil(p.goal).ocultos && !(plant && plant.id === p.id);
  const plantillas = ajenos.filter(p => !deAtleta(p));
  const names = plant ? plant.days.map(d => d.name) : SPLIT_TEMPLATES[f.split] || [];
  const copiarPlantilla = async programId => {
    const [tree, all, off] = await Promise.all([window.CBS.getProgramById(programId, client.id), window.CBS.listExercises(), window.CBS.getExcludedExercises(client.id)]);
    if (!tree) return { error: 'no se pudo abrir el programa nuevo' };
    const rows = [];
    const sinVel = cbPerfilIncluye(f.goal, 'velocidad') ? null : { velocityZone: null, zoneLevel: null };
    tree.weeks.forEach(w => w.days.forEach((d, di) => (plant.days[di] ? plant.days[di].exercises : []).filter(dx => !off.includes(dx.exerciseId)).forEach((dx, i) => rows.push(filaEjercicio({ ...dx, weightRef: null, notes: '', ...sinVel }, d.id, client.id, coachId, i)))));
    const res = await window.CBS.bulkInsertProgramExercises(rows);
    return { error: res.error, sinVel: sinVel ? plant.days.flatMap(d => d.exercises).filter(dx => dx.velocityZone).length : 0, quitados: [...new Set(plant.days.flatMap(d => d.exercises).filter(dx => off.includes(dx.exerciseId)).map(dx => dx.name))] };
  };
  const create = async armar => {
    if (!f.name.trim()) return setErr('Ponle nombre al programa');
    setErr('');
    setBusy(true);
    const res = await window.CBS.createProgram(client.id, coachId, {
      ...f,
      daysPerWeek: +f.daysPerWeek,
      weeksTotal: +f.weeksTotal,
      dayNames: names,
      duplicateFromProgramId: f.duplicateFrom || null,
      borrador
    });
    if (!res.error && plant) {
      const r = await copiarPlantilla(res.programId);
      if (r.error) window.alert('El programa se creó, pero no se copiaron los ejercicios: ' + r.error);else {
        const avisos = [r.quitados.length ? 'No copié estos porque están excluidos para ' + client.name + ': ' + r.quitados.join(', ') + '.' : '', r.sinVel ? 'No copié la velocidad de barra de ' + r.sinVel + (r.sinVel === 1 ? ' ejercicio' : ' ejercicios') + ', porque este programa no es de alto rendimiento. Si la quieres, ponla al editar el ejercicio.' : ''].filter(Boolean);
        if (avisos.length) window.alert(avisos.join('\n\n'));
      }
    }
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    onCreated(res.programId, armar === true);
    onClose();
  };
  return /*#__PURE__*/React.createElement(Modal, {
    title: "Nuevo programa de entrenamiento",
    width: 600,
    onClose: onClose,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      variant: f.duplicateFrom || plant ? undefined : "outline",
      onClick: () => create(false),
      disabled: busy
    }, busy ? 'Creando…' : f.duplicateFrom || plant ? 'Crear programa' : 'Crear vacío'), f.duplicateFrom || plant ? null : /*#__PURE__*/React.createElement(Btn, {
      onClick: () => create(true),
      disabled: busy
    }, 'Crear y armar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Modalidad de entrenamiento",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 10
    }
  }, GOAL_OPTS.map(g => /*#__PURE__*/React.createElement("button", {
    key: g.id,
    type: "button",
    "aria-pressed": f.goal === g.id,
    onClick: () => {
      eligio.current = true;
      setF({
        ...f,
        goal: g.id
      });
    },
    style: {
      flex: '1 1 130px',
      textAlign: 'left',
      cursor: 'pointer',
      fontFamily: 'inherit',
      border: '2px solid ' + (f.goal === g.id ? g.color : cbColors.zinc200),
      background: f.goal === g.id ? g.bg : cbColors.cardBg,
      borderRadius: 14,
      padding: '12px 14px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 20,
      marginBottom: 4
    }
  }, cbE(CbIcon, { name: g.icon, size: 24 })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 14,
      color: f.goal === g.id ? g.color : cbColors.zinc700
    }
  }, g.label), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 2
    }
  }, g.sub)))), showsPerfTools(f) ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 6
    }
  }, f.goal === 'hibrido' ? "Vas a tener disponibles ambos juegos de herramientas: Dosificaci\xF3n por grupo muscular para tus d\xEDas de hipertrofia, y pilar/rol/escalera para tus d\xEDas de preparaci\xF3n f\xEDsica -- se elige ejercicio por ejercicio al armar cada d\xEDa." : "Los d\xEDas se arman por bloques de pilar (movilidad → activación → pliométricos/balísticos → potencia → fuerza → accesorios/hipertrofia → sistemas energéticos → estiramientos) en vez de por grupo muscular.") : null), /*#__PURE__*/React.createElement(Field, {
    label: "Nombre del bloque",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: f.name,
    onChange: e => setF({
      ...f,
      name: e.target.value
    }),
    placeholder: "Ej. Bloque 1 \xB7 Hipertrofia"
  })), prevPrograms.length ? /*#__PURE__*/React.createElement(Field, {
    label: "\xBFEmpezar desde un programa anterior?",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['', 'Empezar en blanco'], ...prevPrograms.map(p => [p.id, p.name + ' (' + p.weeks_total + ' sem. \xB7 ' + (p.status === 'active' ? 'activo' : borradores.some(b => b.id === p.id) ? 'borrador' : 'archivado') + ')'])],
    value: f.duplicateFrom,
    onChange: e => {
      const src = prevPrograms.find(p => p.id === e.target.value);
      setPlant(null);
      setF({
        ...f,
        goal: src && CB_PERFILES[src.goal] ? src.goal : f.goal,
        duplicateFrom: e.target.value
      });
    }
  }), f.duplicateFrom ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 4
    }
  }, "Se copiar\xE1n los ejercicios de la \xFAltima semana de ese programa hacia todas las semanas de este nuevo. Podr\xE1s editarlos despu\xE9s.") : null) : null, ajenos.length ? React.createElement(Field, { label: "O usa como plantilla el programa de otro cliente", style: { gridColumn: '1/-1' } }, React.createElement(Select, {
    value: plant ? plant.id : '', 'aria-label': 'Plantilla de otro cliente', options: [['', 'Ninguno'], ...plantillas.map(p => [p.id, p.name + ', ' + p.quien + ' (' + p.days_per_week + ' días)'])], onChange: e => elegirPlantilla(e.target.value)
  }), plant ? React.createElement("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 6, lineHeight: 1.5 } }, 'Copia a todas las semanas los ejercicios de su semana con más series. No copia pesos ni notas, ni los ejercicios excluidos de ' + client.name + '.' + (f.goal === plant.goal && f.goal !== (previo ? previo.goal : 'hipertrofia') ? ' La modalidad quedó en ' + cbPerfil(f.goal).nombre + ', como el original: cámbiala arriba si no es la de esta persona.' : '')) : plantillas.length < ajenos.length ? React.createElement("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 6, lineHeight: 1.5 } }, 'Solo salen programas de Hipertrofia y salud. Para ver los de atletas, cambia la modalidad arriba.') : null) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Tipo de split (divisi\xF3n)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: Object.keys(SPLIT_TEMPLATES),
    value: f.split,
    onChange: e => {
      setPlant(null);
      setF({
        ...f,
        split: e.target.value
      });
    }
  })), /*#__PURE__*/React.createElement(Field, {
    label: "D\xEDas por semana"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [2, 3, 4, 5, 6].map(n => [n, n + ' días']),
    value: f.daysPerWeek,
    onChange: e => {
      setPlant(null);
      setF({
        ...f,
        daysPerWeek: e.target.value
      });
    }
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Duraci\xF3n (semanas)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [4, 6, 8, 10, 12, 16].map(n => [n, n + ' semanas']),
    value: f.weeksTotal,
    onChange: e => setF({
      ...f,
      weeksTotal: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nivel"
  }, /*#__PURE__*/React.createElement(Select, {
    options: [['P', 'Principiante'], ['I', 'Intermedio'], ['A', 'Avanzado']],
    value: f.level,
    onChange: e => setF({
      ...f,
      level: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de inicio"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.startDate,
    onChange: e => setF({
      ...f,
      startDate: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Notas generales",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: f.notes,
    onChange: e => setF({
      ...f,
      notes: e.target.value
    }),
    placeholder: "Indicaciones, semanas de descarga, etc."
  })), cbE(CuandoLoVe, { borrador, onChange: setBorrador, nombre: client.name.split(' ')[0], activo: prevPrograms.find(p => p.status === 'active') })), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.emerald50,
      borderRadius: 14,
      padding: '12px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.emerald700,
      marginBottom: 6
    }
  }, "SE CREAR\xC1N ESTAS SESIONES POR SEMANA:"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 6
    }
  }, Array.from({
    length: +f.daysPerWeek
  }).map((_, i) => /*#__PURE__*/React.createElement("span", {
    key: i,
    style: {
      background: cbColors.cardBg,
      border: '1px solid ' + cbColors.emerald100,
      borderRadius: 9999,
      padding: '4px 12px',
      fontSize: 12.5,
      fontWeight: 600,
      color: cbColors.emerald900
    }
  }, names[i] || `Día ${i + 1}`)))), err ? /*#__PURE__*/React.createElement("div", {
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
/* ── Calendario semanal (lunes-domingo): prep. física vs sesión de deporte ── */
const DOW_LABELS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const SESSION_TYPE_OPTS_ALL = {
  hipertrofia: {
    id: 'hipertrofia',
    label: 'Hipertrofia',
    color: cbColors.ok700,
    bg: cbColors.ok50
  },
  preparacion_fisica: {
    id: 'preparacion_fisica',
    label: 'Prep. física',
    color: cbColors.violet600,
    bg: cbColors.violet100
  },
  deporte: {
    id: 'deporte',
    label: 'Deporte',
    color: cbColors.red700,
    bg: cbColors.red100
  },
  recuperacion: {
    id: 'recuperacion',
    label: 'Recuperación',
    color: cbColors.blue700,
    bg: cbColors.blue100
  }
};
/* ── Guía de la sesión (punto 5: estandarizar con directrices) -- puramente
   informativo, igual que RIR_BY_PHASE/MACRO_FASE_GUIDELINE. Orden de pilares
   y guía de sesiones onduladas según Modelos de periodización y programación
   (Jay Ehrenstein/Apeks Performance Institute). */
const SESSION_GUIDE = {
  hipertrofia: 'Calentamiento → bloque principal (grupos musculares, ver objetivos en Dosificación) → enfriamiento.',
  preparacion_fisica: 'Calentamiento → orden de pilares: movilidad → activación/core/balance → pliométricos/balísticos → potencia → fuerza → accesorios → sistemas energéticos → estiramientos. Si rotas sesiones en la semana (periodización diariamente ondulada): Potencia (carga 60-80%, recuperación completa, acondicionamiento aláctico) · Resistencia/fuerza (carga 40-60%, circuitos, recuperación incompleta, acondicionamiento láctico) · Fuerza máxima (carga 80-100%, recuperación completa, acondicionamiento aeróbico).',
  deporte: 'Sesión técnico/táctica o sparring -- intensidad y volumen según el plan semanal (intensivo/extensivo/moderado/pesado). Complementa, no sustituye, la preparación física de la semana.',
  recuperacion: 'Intensidad y volumen bajos: activación del SNC con levantamientos de bajo volumen/intensidad moderada-baja, o recuperación activa. Ventana sugerida según el último estímulo: ≥48-72h tras combate/sparring pesado, ≥24-48h tras volumen/intensidad alta, ≥12-24h tras esfuerzos moderados.'
};
// La misma guía para quien no es atleta: sin sparring ni combate
const SESSION_GUIDE_SALUD = {
  ...SESSION_GUIDE,
  preparacion_fisica: 'Este día quedó como preparación física. Si ya no lo es, cámbialo en Calendario.',
  deporte: 'Día de deporte: tu cliente solo anota esfuerzo y minutos. Si ya no lo es, cámbialo en Calendario.',
  recuperacion: SESSION_GUIDE.recuperacion.replace('≥48-72h tras combate/sparring pesado, ', '')
};
const sessionTypeOptsFor = goal => {
  if (goal === 'hibrido') return [SESSION_TYPE_OPTS_ALL.hipertrofia, SESSION_TYPE_OPTS_ALL.preparacion_fisica, SESSION_TYPE_OPTS_ALL.deporte, SESSION_TYPE_OPTS_ALL.recuperacion];
  if (goal === 'rendimiento') return [SESSION_TYPE_OPTS_ALL.preparacion_fisica, SESSION_TYPE_OPTS_ALL.deporte, SESSION_TYPE_OPTS_ALL.recuperacion];
  return [SESSION_TYPE_OPTS_ALL.hipertrofia, SESSION_TYPE_OPTS_ALL.recuperacion];
};
// Sub-tipo de la sesión "🥊 Deporte" -- el botón genérico no decía si era
// sparring, trabajo técnico/táctico o una competencia.
const SPORT_SUBTYPE_OPTS = [
  { id: 'sparring', label: 'Sparring' },
  { id: 'tecnica_tactica', label: 'Técnica/táctica' },
  { id: 'competencia', label: 'Competencia' },
  { id: 'otro', label: 'Otro' }
];
function DTCalendarioSupa({
  program,
  coachId,
  onChanged,
  verCompetencias
}) {
  const [week, setWeek] = React.useState(1);
  const [busyId, setBusyId] = React.useState(null);
  const [nameDrafts, setNameDrafts] = React.useState({});
  const renameTimers = React.useRef({});
  const wk = program.weeks.find(w => w.week === week) || program.weeks[0];
  const typeOpts = sessionTypeOptsFor(program.goal);
  // Si cambió de perfil, el tipo que ya tenía un día sigue a la vista solo en ese día, para poder quitarlo
  const optsDe = day => {
    const o = SESSION_TYPE_OPTS_ALL[day.sessionType];
    if (!o || typeOpts.includes(o)) return typeOpts;
    const sub = !verCompetencias && o.id === 'deporte' && SPORT_SUBTYPE_OPTS.find(x => x.id === day.sportSubtype);
    return [...typeOpts, sub && sub.id !== 'otro' ? { ...o, label: o.label + ': ' + sub.label.toLowerCase() } : o];
  };
  const setDow = async (day, dow) => {
    setBusyId(day.id);
    await window.CBS.setDayMeta(day.id, {
      day_of_week: dow
    });
    setBusyId(null);
    onChanged();
  };
  const setType = async (day, type) => {
    const newType = day.sessionType === type ? null : type;
    setBusyId(day.id);
    await window.CBS.setDayMeta(day.id, {
      session_type: newType,
      sport_subtype: newType === 'deporte' ? day.sportSubtype : null
    });
    setBusyId(null);
    onChanged();
  };
  const setSubtype = async (day, subtype) => {
    setBusyId(day.id);
    await window.CBS.setDayMeta(day.id, {
      sport_subtype: day.sportSubtype === subtype ? null : subtype
    });
    setBusyId(null);
    onChanged();
  };
  const setTime = async (day, v) => {
    setBusyId(day.id);
    await window.CBS.setDayMeta(day.id, {
      scheduled_time: v || null
    });
    setBusyId(null);
    onChanged();
  };
  const addSession = async dow => {
    const raw = window.prompt('Nombre de la nueva sesión (ej. "' + (verCompetencias ? 'Sparring PM' : 'Cardio PM') + '"):', 'Sesión extra');
    if (raw === null) return; // canceló
    const name = raw.trim() || 'Sesión extra';
    setBusyId('new-' + dow);
    const rows = program.weeks.map(w => ({
      program_week_id: w.id,
      patient_id: program.patient_id,
      coach_id: coachId,
      day_index: w.days.length ? Math.max(...w.days.map(d => d.dayIndex)) + 1 : 0,
      name,
      day_of_week: dow
    }));
    await window.CBS.bulkInsertProgramDays(rows);
    setBusyId(null);
    onChanged();
  };
  const renameSession = (day, val) => {
    setNameDrafts(prev => ({ ...prev, [day.id]: val }));
    if (renameTimers.current[day.id]) clearTimeout(renameTimers.current[day.id]);
    renameTimers.current[day.id] = setTimeout(async () => {
      const name = val.trim() || 'Sesión extra';
      await window.CBS.setDayMeta(day.id, { name });
      onChanged();
    }, 900);
  };
  const removeSession = async day => {
    if (!window.confirm('¿Quitar "' + day.name + '" de la Semana ' + week + '? Se borran sus ejercicios capturados. Solo afecta esta semana -- si está repetida en otras semanas, bórrala ahí también.')) return;
    setBusyId(day.id);
    await window.CBS.deleteProgramDay(day.id);
    setBusyId(null);
    onChanged();
  };
  const renderDayCard = day => /*#__PURE__*/React.createElement(Card, {
    key: day.id,
    pad: 12,
    style: {
      marginBottom: 8,
      opacity: busyId === day.id ? 0.6 : 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: nameDrafts[day.id] !== undefined ? nameDrafts[day.id] : day.name,
    onChange: e => renameSession(day, e.target.value),
    style: {
      fontWeight: 700,
      fontSize: 13,
      border: 'none',
      background: 'none',
      padding: 0,
      flex: 1,
      marginRight: 6
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: () => removeSession(day),
    title: "Quitar esta sesi\xF3n (solo esta semana)",
    style: {
      border: 'none',
      background: 'none',
      cursor: 'pointer',
      color: cbColors.zinc300,
      fontSize: 12,
      padding: 0
    }
  }, cbE(CbIcon, { name: 'borrar', size: 16 }))), /*#__PURE__*/React.createElement(Select, {
    value: day.dayOfWeek || '',
    onChange: e => setDow(day, e.target.value ? parseInt(e.target.value) : null),
    options: [['', 'Sin día asignado'], ...DOW_LABELS.map((l, i) => [i + 1, l])],
    style: {
      fontSize: 12,
      marginBottom: 6,
      width: '100%'
    }
  }), /*#__PURE__*/React.createElement(TextInput, {
    type: "time",
    value: day.scheduledTime || '',
    onChange: e => setTime(day, e.target.value),
    style: {
      fontSize: 12,
      marginBottom: 8,
      width: '100%'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      flexWrap: 'wrap'
    }
  }, optsDe(day).map(opt => /*#__PURE__*/React.createElement("button", {
    key: opt.id,
    type: "button",
    onClick: () => setType(day, opt.id),
    style: {
      flex: '1 1 30%',
      cursor: 'pointer',
      fontFamily: 'inherit',
      fontSize: 11,
      fontWeight: 700,
      border: '2px solid ' + (day.sessionType === opt.id ? opt.color : cbColors.zinc200),
      background: day.sessionType === opt.id ? opt.bg : cbColors.cardBg,
      color: day.sessionType === opt.id ? opt.color : cbColors.zinc600,
      borderRadius: 10,
      padding: '6px 4px'
    }
  }, opt.label))), day.sessionType === 'deporte' && verCompetencias ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      flexWrap: 'wrap',
      marginTop: 6
    }
  }, SPORT_SUBTYPE_OPTS.map(opt => /*#__PURE__*/React.createElement("button", {
    key: opt.id,
    type: "button",
    onClick: () => setSubtype(day, opt.id),
    style: {
      flex: '1 1 20%',
      cursor: 'pointer',
      fontFamily: 'inherit',
      fontSize: 10.5,
      fontWeight: 600,
      border: '1.5px solid ' + (day.sportSubtype === opt.id ? cbColors.red700 : cbColors.zinc200),
      background: day.sportSubtype === opt.id ? cbColors.red100 : cbColors.cardBg,
      color: day.sportSubtype === opt.id ? cbColors.red700 : cbColors.zinc500,
      borderRadius: 8,
      padding: '5px 4px'
    }
  }, opt.label))) : null);
  const byDow = {};
  wk.days.forEach(d => {
    const k = d.dayOfWeek || 0;
    (byDow[k] = byDow[k] || []).push(d);
  });
  const weekPicker = program.weeks.length > 1 ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      overflowX: 'auto',
      padding: '2px 2px 14px'
    }
  }, program.weeks.map(w => /*#__PURE__*/React.createElement("button", {
    key: w.week,
    onClick: () => setWeek(w.week),
    style: {
      flexShrink: 0,
      width: 36,
      height: 36,
      borderRadius: 10,
      border: '1px solid ' + (w.week === week ? cbColors.sel : cbColors.zinc200),
      background: w.week === week ? cbColors.sel : cbColors.cardBg,
      color: w.week === week ? '#fff' : cbColors.zinc600,
      fontWeight: 700,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, w.week))) : null;
  const columns = DOW_LABELS.map((label, i) => {
    const dow = i + 1;
    const days = byDow[dow] || [];
    return /*#__PURE__*/React.createElement("div", {
      key: dow,
      style: {
        flex: 1,
        minWidth: 130
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: cbColors.zinc400,
        textAlign: 'center',
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5
      }
    }, label.slice(0, 3)), days.length ? days.map(renderDayCard) : /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc300,
        textAlign: 'center',
        padding: '8px 0'
      }
    }, "Descanso"), /*#__PURE__*/React.createElement("button", {
      onClick: () => addSession(dow),
      disabled: busyId === 'new-' + dow,
      style: {
        width: '100%',
        border: '1px dashed ' + cbColors.zinc200,
        background: 'none',
        color: cbColors.zinc400,
        borderRadius: 10,
        padding: '6px 0',
        fontSize: 11,
        cursor: 'pointer',
        fontFamily: 'inherit'
      }
    }, busyId === 'new-' + dow ? '…' : '+ sesión'));
  });
  const unassigned = byDow[0] || [];
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "Asigna cada sesi\xF3n a un d\xEDa y hora de la semana, y marca su tipo. Usa \"+ sesi\xF3n\" si un d\xEDa tiene m\xE1s de una sesi\xF3n (ej. ", verCompetencias ? "fuerza en la ma\xF1ana + deporte en la tarde" : "pesas en la ma\xF1ana + cardio en la tarde", ") -- se agrega a todas las semanas del bloque."), weekPicker, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      overflowX: 'auto',
      paddingBottom: 8
    }
  }, columns), unassigned.length ? /*#__PURE__*/React.createElement(Card, {
    style: {
      marginTop: 14,
      border: '1.5px solid ' + cbColors.amber
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Sin d\xEDa de la semana asignado"), unassigned.map(renderDayCard)) : null, verCompetencias ? /*#__PURE__*/React.createElement(SportEventsCard, {
    patientId: program.patient_id,
    coachId: coachId
  }) : null);
}

/* ── Calendario deportivo del atleta: competencias/evaluaciones con fecha --
   puramente informativo (el coach decide la fase capacidad/rendimiento a
   mano en Dosificación, esto solo le da el contexto de cuándo es el evento) ── */
const SPORT_EVENT_TYPE_OPTS = [['competencia', 'Competencia'], ['evaluacion', 'Evaluación'], ['otro', 'Otro']];
const SPORT_EVENT_TYPE_LABEL = { competencia: 'Competencia', evaluacion: 'Evaluación', otro: 'Otro' };
function SportEventsCard({ patientId, coachId }) {
  const [events, setEvents] = React.useState(null); // null = cargando
  const [form, setForm] = React.useState({ name: '', event_date: '', event_type: 'competencia', notes: '' });
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const load = () => window.CBS.listSportEvents(patientId).then(setEvents);
  React.useEffect(() => { load(); }, [patientId]);
  const add = async () => {
    if (!form.name.trim() || !form.event_date) { setErr('Escribe un nombre y una fecha'); return; }
    setBusy(true);
    setErr('');
    const res = await window.CBS.saveSportEvent({
      patient_id: patientId,
      coach_id: coachId,
      name: form.name.trim(),
      event_date: form.event_date,
      event_type: form.event_type,
      notes: form.notes.trim()
    });
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    setForm({ name: '', event_date: '', event_type: 'competencia', notes: '' });
    load();
  };
  const remove = async ev => {
    if (!window.confirm('¿Borrar "' + ev.name + '"?')) return;
    await window.CBS.deleteSportEvent(ev.id);
    load();
  };
  const sorted = (events || []).slice().sort((a, b) => a.event_date < b.event_date ? -1 : 1);
  return /*#__PURE__*/React.createElement(Card, { style: { marginTop: 14 } },
    /*#__PURE__*/React.createElement(SectionTitle, null, "Calendario deportivo"),
    /*#__PURE__*/React.createElement("p", { style: { fontSize: 12.5, color: cbColors.zinc500, margin: '0 0 12px' } },
      "Fechas de competencias o evaluaciones del atleta -- sirve de contexto para decidir la fase (capacidad/rendimiento) en Dosificación. No cambia nada automáticamente."),
    events === null ? /*#__PURE__*/React.createElement("div", { style: { color: cbColors.zinc400, fontSize: 12.5 } }, "Cargando…") :
    sorted.length === 0 ? /*#__PURE__*/React.createElement("div", { style: { color: cbColors.zinc400, fontSize: 12.5, marginBottom: 10 } }, "Sin eventos registrados todavía.") :
    sorted.map(ev => /*#__PURE__*/React.createElement("div", {
      key: ev.id,
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid ' + cbColors.zinc100 }
    },
      /*#__PURE__*/React.createElement("div", null,
        /*#__PURE__*/React.createElement("div", { style: { fontWeight: 700, fontSize: 13 } }, ev.name),
        /*#__PURE__*/React.createElement("div", { style: { fontSize: 11.5, color: cbColors.zinc500 } }, CB.fmtDate(ev.event_date, { day: 'numeric', month: 'short', year: 'numeric' }), " \xB7 ", SPORT_EVENT_TYPE_LABEL[ev.event_type] || ev.event_type, ev.notes ? ' · ' + ev.notes : '')
      ),
      /*#__PURE__*/React.createElement("button", {
        onClick: () => remove(ev),
        style: { border: 'none', background: 'none', color: cbColors.zinc400, cursor: 'pointer', fontSize: 14 }
      }, "✕")
    )),
    err ? /*#__PURE__*/React.createElement("div", { style: { marginTop: 8, background: cbColors.red100, color: cbColors.red700, fontSize: 12.5, padding: '8px 12px', borderRadius: 10 } }, err) : null,
    /*#__PURE__*/React.createElement("div", { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'flex-end' } },
      /*#__PURE__*/React.createElement(Field, { label: 'Nombre', style: { flex: 2, minWidth: 140 } },
        /*#__PURE__*/React.createElement(TextInput, { value: form.name, onChange: e => setForm({ ...form, name: e.target.value }), placeholder: 'Ej. Pelea amateur · Arena X' })),
      /*#__PURE__*/React.createElement(Field, { label: 'Fecha', style: { minWidth: 130 } },
        /*#__PURE__*/React.createElement(TextInput, { type: 'date', value: form.event_date, onChange: e => setForm({ ...form, event_date: e.target.value }) })),
      /*#__PURE__*/React.createElement(Field, { label: 'Tipo', style: { minWidth: 140 } },
        /*#__PURE__*/React.createElement(Select, { options: SPORT_EVENT_TYPE_OPTS, value: form.event_type, onChange: e => setForm({ ...form, event_type: e.target.value }) })),
      /*#__PURE__*/React.createElement(Btn, { size: 'sm', onClick: add, disabled: busy }, busy ? 'Agregando…' : '+ Agregar')
    )
  );
}

/* ── Perfil físico del atleta (deportes de combate) ── */
const ATHLETE_QUALITIES = [{
  key: 'fuerza',
  label: 'Fuerza'
}, {
  key: 'velocidad',
  label: 'Velocidad'
}, {
  key: 'potencia',
  label: 'Potencia / explosividad'
}, {
  key: 'resistencia',
  label: 'Resistencia'
}, {
  key: 'reactividad',
  label: 'Reactividad'
}, {
  key: 'pegada',
  label: 'Pegada (poder de golpeo)'
}];
// Arquetipos comunes en deportes de combate, calculados a partir de las 6
// cualidades -- el coach ya los reconoce en consulta, esto solo los hace
// explícitos a partir de lo que calificó.
const ATHLETE_ARCHETYPES = [{
  test: p => p.fuerza >= 4 && p.velocidad <= 2,
  label: 'Fuerte pero lento'
}, {
  test: p => p.velocidad >= 4 && p.fuerza <= 2,
  label: 'Rápido pero débil'
}, {
  test: p => p.reactividad && p.reactividad <= 2,
  label: 'Poco reactivo'
}, {
  test: p => p.potencia >= 4 && p.resistencia <= 2,
  label: 'Explosivo pero se cansa'
}, {
  test: p => p.resistencia >= 4 && p.pegada <= 2,
  label: 'Aguanta pero le falta pegada'
}];
function DTPerfilAtletaSupa({
  client,
  coachId
}) {
  const [p, setP] = React.useState(null); // null = cargando
  const [savedAt, setSavedAt] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    window.CBS.getAthleteProfile(client.id).then(rec => {
      setP({
        fuerza: (rec && rec.fuerza) || 0,
        velocidad: (rec && rec.velocidad) || 0,
        potencia: (rec && rec.potencia) || 0,
        resistencia: (rec && rec.resistencia) || 0,
        reactividad: (rec && rec.reactividad) || 0,
        pegada: (rec && rec.pegada) || 0,
        archetype: (rec && rec.archetype) || '',
        notes: (rec && rec.notes) || ''
      });
    });
  }, [client.id]);
  if (p === null) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…"));
  const setQ = (key, v) => setP({
    ...p,
    [key]: v
  });
  const save = async () => {
    setBusy(true);
    const res = await window.CBS.saveAthleteProfile(client.id, coachId, p);
    setBusy(false);
    if (res.error) {
      window.alert(res.error);
      return;
    }
    setSavedAt(Date.now());
  };
  const matches = ATHLETE_ARCHETYPES.filter(a => a.test(p));
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Cualidades f\xEDsicas (1-5)"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "1 = muy por debajo del nivel esperado para su categor\xEDa \xB7 5 = fortaleza clara. D\xE9jalo en 0/sin calificar si a\xFAn no lo sabes."), ATHLETE_QUALITIES.map(q => /*#__PURE__*/React.createElement("div", {
    key: q.key,
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      marginBottom: 6,
      fontSize: 13
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600
    }
  }, q.label), /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc400
    }
  }, p[q.key] || '—')), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6
    }
  }, [1, 2, 3, 4, 5].map(n => /*#__PURE__*/React.createElement("button", {
    key: n,
    type: "button",
    onClick: () => setQ(q.key, p[q.key] === n ? 0 : n),
    style: {
      flex: 1,
      height: 32,
      cursor: 'pointer',
      fontFamily: 'inherit',
      fontWeight: 700,
      fontSize: 13,
      border: '2px solid ' + (p[q.key] === n ? cbColors.sel : cbColors.zinc200),
      background: p[q.key] === n ? cbColors.sel : cbColors.cardBg,
      color: p[q.key] === n ? '#fff' : cbColors.zinc500,
      borderRadius: 8
    }
  }, n))))), /*#__PURE__*/React.createElement(Field, {
    label: "Notas"
  }, /*#__PURE__*/React.createElement(TextArea, {
    value: p.notes,
    rows: 3,
    placeholder: "Cualquier observaci\xF3n que no encaje arriba…",
    onChange: e => setQ('notes', e.target.value)
  }))), /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Arquetipo del atleta"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 10
    }
  }, "T\xFA decides el arquetipo final -- las calificaciones de arriba solo te dan sugerencias (opcional darles clic para usarlas), tu criterio manda."), matches.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      flexWrap: 'wrap',
      marginBottom: 12
    }
  }, matches.map(a => /*#__PURE__*/React.createElement("button", {
    key: a.label,
    type: "button",
    onClick: () => setQ('archetype', a.label),
    title: "Usar esta sugerencia",
    style: {
      border: '1px solid ' + cbColors.violet600,
      background: cbColors.violet100,
      color: cbColors.violet600,
      borderRadius: 9999,
      padding: '5px 12px',
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, a.label, " +"))) : /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc400,
      marginBottom: 12
    }
  }, "Califica las cualidades de arriba para ver sugerencias aqu\xED."), /*#__PURE__*/React.createElement(Field, {
    label: "Arquetipo que le asignas"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: p.archetype,
    onChange: e => setQ('archetype', e.target.value),
    placeholder: "Ej. Fuerte pero lento, le falta velocidad de reacci\xF3n…"
  }))), /*#__PURE__*/React.createElement(Card, {
    style: { marginBottom: 14 }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Volumen inicial de referencia"), /*#__PURE__*/React.createElement("p", {
    style: { fontSize: 12.5, color: cbColors.zinc500, marginBottom: 10 }
  }, "Punto de partida sugerido (no hay un campo de \"experiencia\" en el expediente -- elige a ojo cuál banda le toca a este atleta)."), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11.5, fontWeight: 700, color: cbColors.zinc700, marginBottom: 4 }
  }, "Pliométricos (contactos por sesión)"), PLIO_VOLUME_BY_EXPERIENCE.map(e => /*#__PURE__*/React.createElement("div", {
    key: e.label,
    style: { display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: cbColors.zinc600, padding: '3px 0' }
  }, /*#__PURE__*/React.createElement("span", null, e.label), /*#__PURE__*/React.createElement("b", null, e.min + '-' + e.max))), /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11.5, fontWeight: 700, color: cbColors.zinc700, margin: '12px 0 4px' }
  }, "Potencia troncal (series, seg\xFAn modalidad)"), POTENCIA_VOLUME_BY_MODALIDAD.map(m => /*#__PURE__*/React.createElement("div", {
    key: m.label,
    style: { display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: cbColors.zinc600, padding: '3px 0' }
  }, /*#__PURE__*/React.createElement("span", null, m.label), /*#__PURE__*/React.createElement("b", null, m.min + '-' + m.max)))), /*#__PURE__*/React.createElement(Btn, {
    onClick: save,
    disabled: busy
  }, busy ? 'Guardando…' : savedAt && Date.now() - savedAt < 4000 ? '✓ Guardado' : 'Guardar perfil'));
}

/* ── Ejercicios excluidos por paciente (para "Generar programa") ── */
function ExcludedExercisesModal({
  client,
  onClose
}) {
  const [catalog, setCatalog] = React.useState(null);
  const [excluded, setExcluded] = React.useState([]);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    Promise.all([window.CBS.listExercises(), window.CBS.getExcludedExercises(client.id)]).then(([cat, exc]) => {
      setCatalog(cat);
      setExcluded(exc);
    });
  }, [client.id]);
  const toggle = id => setExcluded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const save = async () => {
    setBusy(true);
    const res = await window.CBS.setExcludedExercises(client.id, excluded);
    setBusy(false);
    if (res.error) {
      window.alert(res.error);
      return;
    }
    onClose();
  };
  if (!catalog) return /*#__PURE__*/React.createElement(Modal, {
    title: "Ejercicios excluidos",
    onClose: onClose,
    width: 620
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…"));
  const byGroup = {};
  catalog.forEach(x => {
    const g = x.muscle_group || 'Otro';
    (byGroup[g] = byGroup[g] || []).push(x);
  });
  const groups = Object.keys(byGroup).sort();
  return /*#__PURE__*/React.createElement(Modal, {
    title: "Ejercicios excluidos para " + client.name,
    onClose: onClose,
    width: 620,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: save,
      disabled: busy
    }, busy ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "Marca lo que NO se debe usar con este paciente (lesi\xF3n, equipo que no tiene, o simplemente no le gusta). El bot\xF3n \"Generar programa\" en Dosificaci\xF3n nunca va a elegir estos."), groups.map(g => /*#__PURE__*/React.createElement("div", {
    key: g,
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 6
    }
  }, g), byGroup[g].map(x => /*#__PURE__*/React.createElement("label", {
    key: x.id,
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      fontSize: 13,
      padding: '4px 0',
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: excluded.includes(x.id),
    onChange: () => toggle(x.id)
  }), x.name)))));
}

/* ── Perfil del cliente en el panel ──
   Lo que el coach enciende para una persona se guarda en este navegador. En cuanto lo usa con ella ya hay
   datos, y con datos la sección se ve en cualquier aparato. */
const CB_EXTRAS = [
  ['pruebas', 'Pruebas físicas', 'En Progreso. El cliente las ve desde que registras la primera.', 'En Progreso. Tú y el cliente pueden registrarlas.'],
  ['competencias', 'Competencias y fases', 'Fechas en Calendario y fases en Dosificación. Solo tú las ves.'],
  ['velocidad', 'Velocidad de barra', 'La pones al editar un ejercicio. El cliente anota m/s solo en esos.'],
  ['atleta', 'Perfil del atleta', 'Fuerza, velocidad, pegada y más, en la pestaña Atleta. Solo tú lo ves.']
];
const EXTRAS_MEMORIA = {}; // por si el navegador no deja guardar
const extrasDe = id => {
  if (!EXTRAS_MEMORIA[id]) {
    let l = [];
    try { l = JSON.parse(localStorage.getItem('cb_extras_' + id) || '[]'); } catch (e) {}
    EXTRAS_MEMORIA[id] = Array.isArray(l) ? l : [];
  }
  return EXTRAS_MEMORIA[id];
};
const guardarExtras = (id, lista) => {
  EXTRAS_MEMORIA[id] = [...new Set(lista)];
  try { localStorage.setItem('cb_extras_' + id, JSON.stringify(EXTRAS_MEMORIA[id])); } catch (e) {}
  return EXTRAS_MEMORIA[id];
};
const usaVelocidad = program => program.weeks.some(w => w.days.some(d => d.exercises.some(e => e.velocityZone)));
const usaFases = program => !!program.periodization_model || program.weeks.some(w => w.macroFase);
const EnlaceExtra = ({ onClick, style, children }) => React.createElement("button", {
  type: 'button', onClick, style: { display: 'block', border: 'none', background: 'none', padding: 0, minHeight: 44, textAlign: 'left', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, color: cbColors.emerald700, cursor: 'pointer', ...style }
}, children);
function PerfilClienteModal({ client, program, datos, extras, onClose, onSaved }) {
  const h = React.createElement;
  const [goal, setGoal] = React.useState(CB_PERFILES[program.goal] ? program.goal : 'hipertrofia');
  const [on, setOn] = React.useState(extras);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const guardar = async () => {
    setErr('');
    if (goal !== program.goal) {
      setBusy(true);
      const res = await window.CBS.setProgramMeta(program.id, { goal });
      setBusy(false);
      if (res.error) return setErr('No se guardó: ' + res.error);
    }
    onSaved(guardarExtras(client.id, on));
    onClose();
  };
  const nota = { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.5 };
  return h(Modal, {
    title: 'Perfil de ' + (client.name || '').split(' ')[0], width: 560, onClose,
    footer: h(React.Fragment, null, h(Btn, { variant: 'outline', onClick: onClose }, 'Cancelar'), h(Btn, { onClick: guardar, disabled: busy }, busy ? 'Guardando…' : 'Guardar'))
  }, h("p", { style: { ...nota, margin: '0 0 12px' } }, 'Decide qué secciones se ven. No borra datos ni cambia sus ejercicios, y puedes regresarlo cuando quieras.'),
  h("div", { role: 'radiogroup', 'aria-label': 'Perfil', style: { display: 'flex', flexDirection: 'column', gap: 8 } }, Object.keys(CB_PERFILES).map(id => GOAL_OPTS.find(g => g.id === id)).map(g => h("button", {
    key: g.id, type: 'button', role: 'radio', 'aria-checked': goal === g.id, onClick: () => setGoal(g.id),
    style: { textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: cbColors.zinc900, border: '2px solid ' + (goal === g.id ? g.color : cbColors.zinc200), background: goal === g.id ? g.bg : cbColors.cardBg, borderRadius: 14, padding: '12px 14px' }
  }, h("div", { style: { fontWeight: 800, fontSize: 15 } }, cbPerfil(g.id).nombre), h("div", { style: { ...nota, marginTop: 2 } }, cbPerfil(g.id).que)))),
  h("div", { style: { fontWeight: 800, fontSize: 15, margin: '20px 0 4px' } }, 'Secciones especiales'),
  CB_EXTRAS.map(([id, nombre, que, queIncluida]) => {
    const incluida = cbPerfilIncluye(goal, id);
    const guardado = datos[id] && !incluida && cbPerfilOculta(goal, id); // hay datos de antes que este perfil no enseña
    const fijo = incluida ? 'Viene en este perfil.' : datos[id] && !guardado ? 'Ya tiene datos, por eso siempre se ve.' : '';
    const aviso = fijo || (guardado ? id === 'velocidad' ? 'Ya la tiene algún ejercicio: ahí sigue a la vista.' : 'Tiene datos guardados. Enciéndelo para verlos.' : '');
    const si = !!fijo || on.includes(id);
    return h("div", { key: id, style: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid ' + cbColors.zinc100 } },
      h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontWeight: 700, fontSize: 14 } }, nombre), h("div", { style: nota }, incluida && queIncluida || que, aviso ? h("b", { style: { display: 'block' } }, aviso) : null)),
      h("button", { type: 'button', role: 'switch', 'aria-checked': si, 'aria-label': nombre, disabled: !!fijo, onClick: () => setOn(on.includes(id) ? on.filter(x => x !== id) : [...on, id]), style: { width: 60, height: 44, flexShrink: 0, border: 'none', background: 'none', padding: 0, cursor: fijo ? 'default' : 'pointer', opacity: fijo ? 0.5 : 1 } },
        h("span", { style: { display: 'block', width: 50, height: 28, margin: '0 auto', borderRadius: 9999, background: si ? cbColors.sel : cbColors.zinc300, position: 'relative' } }, h("span", { style: { position: 'absolute', top: 3, left: si ? 25 : 3, width: 22, height: 22, borderRadius: 9999, background: '#fff', transition: 'left .15s' } }))));
  }),
  h("p", { style: { ...nota, margin: '12px 0 0', background: cbColors.zinc50, borderRadius: 12, padding: '10px 12px' } }, 'Siempre a la vista para todos: peso, repeticiones, RIR, RPE, minutos, tonelaje, cuestionario, dolencias y check-in.'),
  err ? h("div", { role: 'alert', style: { marginTop: 10, background: cbColors.red100, color: cbColors.red700, fontSize: 13.5, padding: '10px 12px', borderRadius: 10 } }, err) : null);
}

/* ── Bloque en borrador: se arma sin que la persona pierda el que está usando (ver CBS.getBloques) ── */
function TiraBorrador({ program, bloques, nombre, onAbrir, onActivar }) {
  const { activo, borradores } = bloques, esBorrador = program.status !== 'active';
  if (!esBorrador && !borradores.length) return null;
  return cbE("div", { role: 'status', style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px 14px', marginBottom: 14, padding: '12px 16px', borderRadius: 14, background: esBorrador ? cbColors.amber100 : cbColors.zinc50, border: '1px solid ' + (esBorrador ? 'transparent' : cbColors.zinc200) } },
    cbE("div", { style: { flex: '1 1 260px', fontSize: 13.5, lineHeight: 1.45, color: esBorrador ? cbColors.amber700 : cbColors.zinc700 } }, esBorrador ? cbE(React.Fragment, null, cbE("b", null, 'Borrador. '), activo ? nombre + ' sigue con «' + activo.name + '» hasta que actives este.' : nombre + ' todavía no ve este programa.') : borradores.length === 1 ? 'Tienes un bloque en borrador: «' + borradores[0].name + '». ' + nombre + ' todavía no lo ve.' : 'Tienes ' + borradores.length + ' bloques en borrador. ' + nombre + ' todavía no los ve.'),
    esBorrador ? cbE(React.Fragment, null, activo ? cbE(Btn, { size: 'sm', variant: 'outline', onClick: () => onAbrir(null) }, 'Ver el actual') : null, cbE(Btn, { size: 'sm', onClick: onActivar }, 'Activar')) : borradores.map(b => cbE(Btn, { key: b.id, size: 'sm', variant: 'outline', onClick: () => onAbrir(b.id) }, 'Abrir «' + b.name + '»')));
}
function ActivarBloque({ programa, activo, client, onClose, onListo }) {
  const nombre = client.name.split(' ')[0], nuevo = !!programa.weeks; // de Anteriores llega solo el renglón: es uno que ya usó
  const desde = String(programa.start_date || '').slice(0, 10);
  const [inicio, setInicio] = React.useState(nuevo && !(desde >= CB.TODAY) || !desde ? CB.TODAY : desde);
  const [busy, setBusy] = React.useState(false), [err, setErr] = React.useState('');
  const dias = nuevo ? programa.weeks.flatMap(w => w.days).filter(d => d.sessionType !== 'deporte' && d.sessionType !== 'recuperacion') : [];
  const vacias = dias.filter(d => !d.exercises.length && !d.cardio).length;
  const activar = async () => {
    setBusy(true);
    setErr('');
    const r = await window.CBS.activarPrograma(programa.id, client.id, inicio);
    setBusy(false);
    if (r.error) return setErr('No se activó: ' + r.error);
    onListo();
  };
  const linea = (t, estilo) => cbE("div", { style: { fontSize: 14, lineHeight: 1.5, color: cbColors.zinc700, marginBottom: 12, ...estilo } }, t);
  return cbE(Modal, { title: 'Activar «' + programa.name + '»', width: 460, onClose, footer: cbE(React.Fragment, null, cbE(Btn, { variant: 'outline', onClick: onClose }, 'Cancelar'), cbE(Btn, { onClick: activar, disabled: busy || !inicio }, busy ? 'Activando…' : 'Activar')) },
    linea(activo ? nombre + ' deja de ver «' + activo.name + '» y empieza este. El de ahora queda en Anteriores con todo lo que registró, y desde ahí puedes regresarlo.' : nombre + ' va a ver este programa en su app.'),
    vacias ? linea(vacias === dias.length ? 'Ojo: todavía no tiene ejercicios.' : 'Ojo: ' + (vacias === 1 ? 'una sesión no tiene' : vacias + ' de ' + dias.length + ' sesiones no tienen') + ' ejercicios.', { background: cbColors.amber100, color: cbColors.amber700, borderRadius: 12, padding: '10px 14px' }) : null,
    cbE(Field, { label: 'Su semana 1 empieza el' }, cbE(TextInput, { type: 'date', value: inicio, onChange: e => setInicio(e.target.value) })),
    nuevo ? null : linea('Deja la fecha como está para que siga en la semana en la que iba.', { fontSize: 12.5, color: cbColors.zinc500, margin: '8px 0 0' }),
    err ? cbE("div", { role: 'alert', style: { marginTop: 12, background: cbColors.red100, color: cbColors.red700, fontSize: 13, padding: '9px 13px', borderRadius: 12 } }, err) : null);
}
function DTEntreno({
  client,
  coachId,
  refresh
}) {
  const [program, setProgram] = React.useState(undefined); // undefined = cargando
  const [sub, setSub] = React.useState('programa');
  const [creating, setCreating] = React.useState(false);
  const [editingStart, setEditingStart] = React.useState(false);
  const [startDraft, setStartDraft] = React.useState('');
  const [savingStart, setSavingStart] = React.useState(false);
  const [excluding, setExcluding] = React.useState(false);
  const viendo = React.useRef(null); // id del borrador abierto; sin él se abre el programa activo
  const [bloques, setBloques] = React.useState({ activo: null, borradores: [] });
  const load = async () => {
    const id = viendo.current;
    const [b, p] = await Promise.all([window.CBS.getBloques(client.id), id ? window.CBS.getProgramById(id, client.id) : window.CBS.getActiveProgram(client.id)]);
    const solo = !p && b.borradores[0]; // todavía no tiene programa activo: se abre el que se está armando
    if (solo) viendo.current = solo.id;
    setBloques(b);
    setProgram(solo ? await window.CBS.getProgramById(solo.id, client.id) : p);
  };
  const abrirBloque = async id => {
    viendo.current = id;
    setGuia(null);
    setSub('programa');
    setProgram(undefined);
    await load();
  };
  const [activando, setActivando] = React.useState(null); // programa que se va a activar
  React.useEffect(() => {
    viendo.current = null;
    load();
  }, [client.id]);
  // Perfil: qué secciones especiales se ven para esta persona (ver CB_PERFILES)
  const [perfilAbierto, setPerfilAbierto] = React.useState(false);
  const [extras, setExtras] = React.useState(() => extrasDe(client.id));
  const [conDatos, setConDatos] = React.useState({});
  const verDatos = () => [['pruebas', 'fitness_test_results'], ['competencias', 'sport_events'], ['atleta', 'athlete_profiles']].forEach(([id, tabla]) => cbTieneDatos(tabla, client.id).then(si => setConDatos(c => ({ ...c, [id]: si }))));
  React.useEffect(() => {
    setExtras(extrasDe(client.id));
    setConDatos({});
    verDatos();
  }, [client.id]);
  const [guia, setGuia] = React.useState(null); // id del programa que se está armando paso a paso
  const onCreated = async (id, armar) => {
    viendo.current = id;
    await load();
    refresh();
    setGuia(armar ? id : null);
    setSub(armar ? 'dosificacion' : 'programa');
  };
  const startEditStart = () => {
    setStartDraft(program.startDate || '');
    setEditingStart(true);
  };
  const cancelEditStart = () => setEditingStart(false);
  const saveStartDate = () => {
    if (!startDraft) return;
    setSavingStart(true);
    window.CBS.setProgramMeta(program.id, {
      start_date: startDraft
    }).then(res => {
      setSavingStart(false);
      if (res.error) {
        window.alert(res.error);
        return;
      }
      setEditingStart(false);
      load();
    });
  };
  if (program === undefined) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  if (!program || !program.weeks.length) {
    return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
      icon: 'entreno',
      title: "A\xFAn no hay programa de entrenamiento",
      sub: "Crea un programa: eliges el split y los d\xEDas por semana, y armas los ejercicios de cada sesi\xF3n.",
      action: /*#__PURE__*/React.createElement(Btn, {
        size: "lg",
        onClick: () => setCreating(true)
      }, "+ Crear programa de entrenamiento")
    })), creating ? /*#__PURE__*/React.createElement(NewProgramForm, {
      client: client,
      coachId: coachId,
      borradores: bloques.borradores,
      onClose: () => setCreating(false),
      onCreated: onCreated
    }) : null);
  }
  const datos = { ...conDatos, velocidad: usaVelocidad(program), competencias: conDatos.competencias || usaFases(program) };
  const ver = id => cbPerfilIncluye(program.goal, id) || extras.includes(id) || !!datos[id] && !cbPerfilOculta(program.goal, id);
  const vista = sub === 'atleta' && !ver('atleta') ? 'programa' : sub;
  return /*#__PURE__*/React.createElement("div", null, perfilAbierto ? React.createElement(PerfilClienteModal, {
    client: client,
    program: program,
    datos: datos,
    extras: extras,
    onClose: () => setPerfilAbierto(false),
    onSaved: lista => {
      setExtras(lista);
      load();
    }
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
      flexWrap: 'wrap',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 16
    }
  }, program.name), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      flexWrap: 'wrap'
    }
  }, program.split, " \xB7 ", program.daysPerWeek, " d\xEDas/sem \xB7 ", program.weeksTotal, " semanas \xB7 ", editingStart ? /*#__PURE__*/React.createElement(React.Fragment, null, "inici\xF3", /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: startDraft,
    onChange: e => setStartDraft(e.target.value),
    style: {
      padding: '3px 8px',
      fontSize: 12.5,
      width: 'auto'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: saveStartDate,
    disabled: savingStart,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.emerald600,
      fontWeight: 700,
      cursor: 'pointer',
      fontSize: 12.5,
      padding: 0
    }
  }, savingStart ? "Guardando…" : "Guardar"), /*#__PURE__*/React.createElement("button", {
    onClick: cancelEditStart,
    disabled: savingStart,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      cursor: 'pointer',
      fontSize: 12.5,
      padding: 0
    }
  }, "Cancelar")) : program.status !== 'active' ? 'sin empezar' : /*#__PURE__*/React.createElement(React.Fragment, null, "inici\xF3 ", CB.fmtDate(program.startDate), /*#__PURE__*/React.createElement("button", {
    onClick: startEditStart,
    title: "Editar fecha de inicio",
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      cursor: 'pointer',
      fontSize: 12.5,
      padding: 0,
      lineHeight: 1
    }
  }, cbE(CbIcon, { name: 'editar', size: 16 })))), React.createElement(EnlaceExtra, { onClick: () => { verDatos(); setPerfilAbierto(true); } }, React.createElement("span", { style: { color: cbColors.zinc600, fontWeight: 600 } }, 'Perfil: ' + cbPerfil(program.goal).nombre), ' \xB7 Cambiar')), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      flexWrap: 'wrap',
      maxWidth: '100%' // sin esto las pestañas ensanchan la página en el celular ("Armar") y la barra de abajo se sale
    }
  }, /*#__PURE__*/React.createElement(CoachTabs, {
    tabs: [{
      id: 'programa',
      label: 'Programa'
    }, {
      id: 'calendario',
      label: 'Calendario'
    }, {
      id: 'dosificacion',
      label: 'Dosificación'
    }, {
      id: 'analitica',
      label: 'Analítica'
    }, {
      id: 'historial',
      label: 'Historial'
    }, {
      id: 'atleta',
      label: 'Atleta'
    }, {
      id: 'anteriores',
      label: 'Anteriores'
    }].filter(t => t.id !== 'atleta' || ver('atleta')),
    active: vista,
    onChange: id => {
      setGuia(null);
      setSub(id);
    }
  }), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => setExcluding(true)
  }, "Ejercicios excluidos"), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => setCreating(true)
  }, "+ Nuevo"))), React.createElement(TiraBorrador, {
    program, bloques, nombre: client.name.split(' ')[0], onAbrir: abrirBloque, onActivar: () => setActivando(program)
  }), activando ? React.createElement(ActivarBloque, {
    programa: activando, activo: bloques.activo, client, onClose: () => setActivando(null), onListo: () => {
      setActivando(null);
      refresh();
      return abrirBloque(null);
    }
  }) : null, excluding ? /*#__PURE__*/React.createElement(ExcludedExercisesModal, {
    client: client,
    onClose: () => setExcluding(false)
  }) : null, vista === 'programa' ? /*#__PURE__*/React.createElement(ProgramEditorSupa, {
    key: program.id, // otro programa empieza en su propia semana, no en la que se estaba viendo
    program: program,
    client: client,
    coachId: coachId,
    onChanged: load,
    verVelocidad: ver('velocidad'),
    verCompetencias: ver('competencias')
  }) : null, vista === 'calendario' ? /*#__PURE__*/React.createElement(DTCalendarioSupa, {
    program: program,
    coachId: coachId,
    onChanged: load,
    verCompetencias: ver('competencias')
  }) : null, vista === 'dosificacion' ? /*#__PURE__*/React.createElement(DTDosificacionSupa, {
    key: program.id,
    program: program,
    coachId: coachId,
    onChanged: load,
    verCompetencias: ver('competencias'),
    guia: guia === program.id,
    onListo: () => {
      setGuia(null);
      setSub('programa');
    }
  }) : null, vista === 'historial' ? /*#__PURE__*/React.createElement(DTHistorialSupa, {
    program: program
  }) : null, vista === 'analitica' ? /*#__PURE__*/React.createElement(DTAnaliticaSupa, {
    program: program,
    onChanged: load
  }) : null, vista === 'atleta' ? /*#__PURE__*/React.createElement(DTPerfilAtletaSupa, {
    client: client,
    coachId: coachId
  }) : null, vista === 'anteriores' ? /*#__PURE__*/React.createElement(DTProgramosAnteriores, {
    client: client,
    borradores: bloques.borradores,
    onAbrir: abrirBloque,
    onActivar: setActivando,
    onBorrado: id => id === viendo.current ? abrirBloque(null) : load()
  }) : null, creating ? /*#__PURE__*/React.createElement(NewProgramForm, {
    client: client,
    coachId: coachId,
    borradores: bloques.borradores,
    onClose: () => setCreating(false),
    onCreated: onCreated
  }) : null);
}

/* ── Lo que de verdad levantó, para leerlo junto al plan y decidir la carga ── */
// En descarga se baja a propósito: no dice si ya puede subir ni si se estancó.
const sinDescargas = (program, logs) => { const baja = program.weeks.filter(w => w.phase === 'descarga').map(w => w.week); return (logs || []).filter(l => !baja.includes(l.week_number)); };
// Sesiones por ejercicio, la más reciente primero. `passes` = todas las series al tope del rango sin bajar del RIR pedido.
const sesionesPorEjercicio = logs => {
  const byExercise = {};
  logs.forEach(l => {
    const bySet = {};
    (l.sets || []).forEach(s => {
      if (s.reps == null) return;
      const exId = s.exercise_id;
      if (!bySet[exId]) bySet[exId] = {
        reps: [],
        rir: [],
        weights: [],
        name: s.exercises && s.exercises.name || exId
      };
      bySet[exId].reps.push(s.reps);
      if (s.rir != null) bySet[exId].rir.push(s.rir);
      if (s.weight_kg != null) bySet[exId].weights.push(s.weight_kg);
    });
    Object.entries(bySet).forEach(([exId, g]) => {
      if (g.reps.length < 2) return; // al menos 2 series reales para que la sesión sea confiable
      if (g.reps.some(r => r <= 0)) return; // 0 reps = serie fallida/incompleta, no una sesión real de referencia
      const rx = l.rxByExercise && l.rxByExercise[exId];
      const nums = rx && rx.load ? (rx.reps || '').match(/\d+/g) : null;
      const topReps = nums && nums.length ? Math.max(...nums.map(Number)) : null;
      const targetRir = rx && rx.load ? (rx.rir != null ? rx.rir : LOAD_PRESET[rx.load].rir) : null;
      const minRir = g.rir.length ? Math.min(...g.rir) : null;
      const avgReps = Math.round(g.reps.reduce((a, r) => a + r, 0) / g.reps.length * 10) / 10;
      // peso redondeado al 0.5kg más cercano -- agrupa sesiones "a la misma carga"
      // aunque el registro traiga decimales ligeramente distintos entre series/sesiones
      const weight = g.weights.length ? Math.round(g.weights.reduce((a, w) => a + w, 0) / g.weights.length * 2) / 2 : null;
      if (!byExercise[exId]) byExercise[exId] = {
        name: g.name,
        sessions: []
      };
      byExercise[exId].sessions.push({
        date: l.date,
        reps: g.reps,
        avgReps,
        weight,
        top: g.weights.length ? Math.max(...g.weights) : null,
        semana: l.week_number,
        minRir,
        targetRir,
        load: rx && rx.load || null,
        topReps,
        passes: topReps != null && g.reps.every(r => r >= topReps) && (minRir == null || minRir >= targetRir)
      });
    });
  });
  return byExercise;
};
/* Carga que se propone: 5% más, en saltos de 2.5 kg (de 1 kg debajo de 25). Cae en el 2 a 10% de la ACSM (Ratamess 2009,
   10.1249/MSS.0b013e3181915670), salvo en cargas muy ligeras. Nunca se aplica sola: el coach la ajusta y la acepta. */
const cargaSiguiente = kg => { const paso = kg >= 25 ? 2.5 : 1; return Math.max(kg + paso, Math.round(kg * 1.05 / paso) * paso); };
// El peso nuevo va solo en la próxima sesión sin registrar de cada día que lleva el ejercicio; después manda lo que levante.
const parchesDeCarga = (program, semana, exId, kg) => {
  const dias = {}, out = [];
  program.weeks.filter(w => w.week >= semana && w.phase !== 'descarga').sort((a, b) => a.week - b.week).forEach(w => w.days.forEach(d => {
    const es = d.done || dias[d.dayIndex] ? [] : d.exercises.filter(e => e.exerciseId === exId && e.section !== 'calentamiento' && e.section !== 'enfriamiento');
    if (!es.length) return;
    dias[d.dayIndex] = true;
    es.forEach(e => out.push({ id: e.id, patch: { weight_ref: kg, notes: ponerNota(e.notes, NOTA_PESO, true) }, donde: d.name + ', semana ' + w.week }));
  }));
  return out;
};
// El coach ya le puso peso a la próxima sesión pendiente: no se le vuelve a proponer.
const cargaPuesta = (program, semana, exId) => { const p = parchesDeCarga(program, semana, exId, 0)[0]; return !!p && program.weeks.some(w => w.days.some(d => d.exercises.some(e => e.id === p.id && pesoDelCoach(e)))); };
// Sin avanzar: sus últimas 3 sesiones no pasaron por más de 1% de la mejor marca que ya traía (Epley, mismo 1% que usa el aviso de fase)
const estancadosDe = (program, logs) => {
  const ej = {};
  sinDescargas(program, logs).forEach(l => (l.sets || []).forEach(s => {
    const f = fuerzaDe({ kg: parseFloat(s.weight_kg), reps: parseInt(s.reps) });
    if (!f) return;
    const e = ej[s.exercise_id] = ej[s.exercise_id] || { id: s.exercise_id, name: s.exercises && s.exercises.name || s.exercise_id, ses: {} };
    const x = e.ses[l.id] = e.ses[l.id] || { semana: l.week_number, fecha: l.date, f: 0, series: [] };
    x.f = Math.max(x.f, f);
    x.series.push({ n: s.set_number, kg: parseFloat(s.weight_kg), reps: parseInt(s.reps) });
  }));
  return Object.values(ej).map(e => ({ ...e, ses: Object.values(e.ses).sort((a, b) => a.semana - b.semana || (a.fecha < b.fecha ? -1 : 1)) })).filter(e => e.ses.length >= 4 && Math.max(...e.ses.slice(-3).map(x => x.f)) <= Math.max(...e.ses.slice(0, -3).map(x => x.f)) * 1.01);
};
function PesoNuevo({ kg, onSubir, busy }) {
  const h = React.createElement;
  const [v, setV] = React.useState(cargaSiguiente(kg));
  const paso = kg >= 25 ? 2.5 : 1, alto = 40;
  const b = { width: alto, height: alto, borderRadius: 10, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 17, fontWeight: 700, cursor: 'pointer' };
  return h("span", { style: { display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 } },
    h("button", { type: 'button', 'aria-label': 'Menos peso', style: b, onClick: () => setV(Math.max(paso, v - paso)) }, '−'),
    h("span", { style: { minWidth: 52, textAlign: 'center', fontSize: 13.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' } }, v, ' kg'),
    h("button", { type: 'button', 'aria-label': 'Más peso', style: b, onClick: () => setV(v + paso) }, '+'),
    h("button", { type: 'button', disabled: busy, onClick: () => onSubir(v), style: { ...b, width: 'auto', padding: '0 14px', fontSize: 13.5, background: cbColors.sel, borderColor: cbColors.sel, color: '#fff' } }, v > kg ? 'Subir' : 'Poner'));
}

/* ── Historial real de sesiones del paciente (Supabase) ── */
/* ── Analítica real (tonelaje, series y RIR por semana, desde workout_logs/set_logs) ── */
const muestraColor = c => React.createElement("span", { 'aria-hidden': true, style: { display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: c, marginLeft: 6 } });
function DTAnaliticaSupa({
  program,
  onChanged
}) {
  const [verTodo, setVerTodo] = React.useState(false);
  const [hecho, setHecho] = React.useState(null); // { texto, undo } -- lo último que se cambió, para deshacerlo
  const [busy, setBusy] = React.useState(false);
  const cambiarCarga = async lista => { // lista = [{ id, name, kg }]
    const sem = program.startDate ? Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal) : 1;
    const con = lista.map(x => ({ ...x, p: parchesDeCarga(program, sem, x.id, x.kg) })).filter(x => x.p.length);
    if (!con.length) return setHecho({ texto: 'Ya no quedan sesiones sin registrar con ese ejercicio. El peso se pone en el programa que sigue.' });
    setBusy(true);
    const r = await window.CBS.editarEjercicios({ patches: con.flatMap(x => x.p.map(({ id, patch }) => ({ id, patch }))) });
    setBusy(false);
    setHecho({ texto: r.error ? 'No se guardó: ' + r.error : con.length === 1 ? con[0].name + ' sale con ' + con[0].kg + ' kg en ' + con[0].p.map(z => z.donde).join(' y ') + '.' : 'Listo: ' + con.length + ' ejercicios salen con su peso nuevo en la próxima sesión.', undo: r.undo && r.undo.patches.length ? r.undo : null });
    if (onChanged) onChanged();
  };
  const deshacer = async () => { setBusy(true); const r = await window.CBS.editarEjercicios(hecho.undo); setBusy(false); setHecho(r.error ? { texto: 'No se pudo deshacer: ' + r.error } : null); if (onChanged) onChanged(); };
  const [logs, setLogs] = React.useState(null);
  const [dosis, setDosis] = React.useState({ volumeTargets: {}, dayPlan: {} });
  const [readiness, setReadiness] = React.useState([]);
  const [previos, setPrevios] = React.useState([]);
  React.useEffect(() => {
    window.CBS.listPreviousLoad(program).then(setPrevios);
    window.CBS.listWorkoutLogs(program.id).then(setLogs);
    cbPlanCola.then(() => window.CBS.getDosificacionData(program.id)).then(setDosis);
    window.CBS.listReadinessChecks(program.patient_id).then(setReadiness);
  }, [program.id]);
  if (logs === null) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  if (!logs.length) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: 'progreso',
    title: "A\xFAn no hay sesiones registradas",
    sub: "En cuanto tu paciente registre entrenamientos, aqu\xED ver\xE1s tendencias reales de tonelaje, series y RIR por semana."
  }));
  const sportDays = new Set(program.weeks.flatMap(w => w.days).filter(d => d.sessionType === 'deporte').map(d => d.id));
  const byWeek = {};
  logs.forEach(l => {
    const w = l.week_number;
    if (w == null) return; // registros sin semana no rompen la analítica
    byWeek[w] = byWeek[w] || {
      tonnage: 0,
      sets: 0,
      rirSum: 0,
      rirCount: 0,
      sessions: 0,
      rpeSum: 0,
      rpeCount: 0,
      load: 0,
      sportLoad: 0
    };
    byWeek[w].sessions += 1;
    if (l.session_rpe != null) {
      byWeek[w].rpeSum += l.session_rpe;
      byWeek[w].rpeCount += 1;
    }
    if (l.session_rpe != null && l.duration_min != null) {
      byWeek[w].load += l.session_rpe * l.duration_min;
      if (sportDays.has(l.program_day_id)) byWeek[w].sportLoad += l.session_rpe * l.duration_min;
    }
    (l.sets || []).forEach(s => {
      if (s.weight_kg != null && s.reps != null) byWeek[w].tonnage += s.weight_kg * s.reps;
      if (s.reps != null) byWeek[w].sets += 1;
      if (s.rir != null) {
        byWeek[w].rirSum += s.rir;
        byWeek[w].rirCount += 1;
      }
    });
  });
  const weeks = Object.keys(byWeek).map(Number).sort((a, b) => a - b);
  if (!weeks.length) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: 'progreso',
    title: "A\xFAn no hay sesiones registradas",
    sub: "En cuanto tu paciente registre entrenamientos, aqu\xED ver\xE1s tendencias reales de tonelaje, series y RIR por semana."
  }));
  const maxWeek = weeks[weeks.length - 1];

  // Balance muscular de la última semana registrada: series reales por grupo, vs. meta si existe.
  const muscleSets = {};
  logs.filter(l => l.week_number === maxWeek).forEach(l => (l.sets || []).forEach(s => {
    const mg = s.exercises && s.exercises.muscle_group;
    if (mg && s.reps != null) muscleSets[mg] = (muscleSets[mg] || 0) + 1;
  }));
  // La meta son las series planeadas para esa semana en Dosificación; sin plan, el objetivo guardado del músculo.
  const targetByMg = {};
  Object.values(dosis.volumeTargets).forEach(t => {
    targetByMg[t.muscle_group] = t.target_sets != null ? t.target_sets : t.max_sets;
  });
  const metaSemana = {};
  Object.keys(dosis.dayPlan).filter(k => +k.split('-')[0] === maxWeek).forEach(k => Object.entries(dosis.dayPlan[k]).forEach(([mg, n]) => { metaSemana[mg] = (metaSemana[mg] || 0) + n; }));
  Object.entries(metaSemana).forEach(([mg, n]) => { if (n || muscleSets[mg]) targetByMg[mg] = n;else delete targetByMg[mg]; });
  const muscleGroupsAll = Array.from(new Set([...Object.keys(muscleSets), ...Object.keys(targetByMg)])).sort();
  const radarAxes = muscleGroupsAll.map(mg => ({
    label: mg,
    value: muscleSets[mg] || 0,
    target: targetByMg[mg] != null ? targetByMg[mg] : null
  }));

  // Aguda:crónica: carga de la semana entre el promedio de las últimas 4 (incluida). La regla
  // completa está en cbCargaSemanas. Se lee como "cuánto cambió la carga": no predice lesiones en
  // una persona (Impellizzeri 2020, 10.1123/ijspp.2019-0864; Dalen-Lorentsen 2021, 10.1136/bjsports-2020-103003).
  // Los cortes 0.8, 1.3 y 1.5 son los que la app ya usaba.
  const carga = cbCargaSemanas(program, logs, previos);
  const classifyAcwrZone = ratio => ratio < 0.8 ? {
    nivel: 0,
    label: 'Bajó la carga',
    color: '#3B82F6',
    text: 'Hizo menos que su promedio de las últimas 4 semanas. Puede ser una descarga planeada o que entrenó menos.'
  } : ratio <= 1.3 ? {
    nivel: 1,
    label: 'Carga estable',
    color: cbColors.ok600,
    text: 'La carga se parece a su promedio de las últimas 4 semanas.'
  } : ratio <= 1.5 ? {
    nivel: 2,
    label: 'Subió la carga',
    color: cbColors.amber,
    text: 'La carga subió más rápido de lo habitual. Vale la pena vigilar la recuperación antes de seguir subiendo volumen o intensidad.'
  } : {
    nivel: 3,
    label: 'Subió mucho la carga',
    color: cbColors.red,
    text: 'La carga subió mucho frente a su promedio reciente. Revisa cómo se está recuperando antes de subir más.'
  };
  const puntos = serie => serie.filter(p => p.valor != null).map(p => ({
    x: 'S' + p.w,
    y: p.valor
  }));
  const acwrData = puntos(carga.srpe);
  const acwrActual = carga.srpeActual;
  const lastAcwr = acwrActual ? acwrActual.valor : null;
  const acwrZone = lastAcwr == null ? null : classifyAcwrZone(lastAcwr);
  // Sesiones que hizo pero sin RPE o sin minutos, en las semanas que usa el cálculo.
  const huecos = Object.keys(carga.sem).map(Number).sort((a, b) => a - b).filter(w => w > maxWeek - 5 && carga.sem[w].olvidadas);
  const textoHuecos = huecos.map(w => (w < 1 ? 'programa anterior' : 'semana ' + w) + ': ' + carga.sem[w].olvidadas).join(', ');
  const cargaPorSemana = Object.keys(carga.sem).map(Number).sort((a, b) => a - b).filter(w => w > maxWeek - 5).map(w => (w < 1 ? 'antes ' + (1 - w) : 'S' + w) + ' ' + (carga.sem[w].faltan && !carga.sem[w].load ? 'sin dato' : (carga.sem[w].faltan ? 'al menos ' : '') + Math.round(carga.sem[w].load).toLocaleString('es-MX'))).join(' · ');
  // Mismo cálculo con tonelaje (peso × reps): carga externa, no depende del RPE.
  const tonnageAcwrData = puntos(carga.tonelaje);
  const tonnageActual = carga.tonelajeActual;
  const lastTonnageAcwr = tonnageActual ? tonnageActual.valor : null;
  const tonnageAcwrZone = lastTonnageAcwr == null ? null : classifyAcwrZone(lastTonnageAcwr);
  const razonTexto = a => (a.alMenos ? '≥' : '') + a.valor.toFixed(2);
  const razonSemana = a => 'Semana ' + a.w + (a.alMenos ? ', todavía incompleta' : a.w === maxWeek ? '' : ', la última completa') + '. ';
  // Cardio registrado al terminar la sesión.
  const cardioSem = {};
  logs.forEach(l => {
    if (l.week_number == null || !l.cardio_min) return;
    const c = cardioSem[l.week_number] = cardioSem[l.week_number] || { min: 0, rpe: [] };
    c.min += Number(l.cardio_min);
    if (l.cardio_rpe != null) c.rpe.push(Number(l.cardio_rpe));
  });
  const cardioWeeks = Object.keys(cardioSem).map(Number).sort((a, b) => a - b);
  const tonnageData = weeks.map(w => ({
    x: 'S' + w,
    y: Math.round(byWeek[w].tonnage)
  }));
  const setsData = weeks.map(w => ({
    x: 'S' + w,
    y: byWeek[w].sets
  }));
  const rirData = weeks.filter(w => byWeek[w].rirCount > 0).map(w => ({
    x: 'S' + w,
    y: Math.round(byWeek[w].rirSum / byWeek[w].rirCount * 10) / 10
  }));
  const sessionRpeData = weeks.filter(w => byWeek[w].rpeCount > 0).map(w => ({
    x: 'S' + w,
    y: Math.round(byWeek[w].rpeSum / byWeek[w].rpeCount * 10) / 10
  }));
  // Cuestionario de preparación (pre-sesión) -- el paciente lo contesta en la app
  // antes de entrenar (sueño, energía, dolor muscular, nutrición, ánimo, 1-5 c/u).
  // Se guarda por fecha (no por semana de programa), así que la semana se calcula
  // igual que en el resto de Analítica: días desde el inicio del programa / 7.
  const readinessByWeek = {};
  readiness.forEach(r => {
    const wn = Math.floor((new Date(r.date) - new Date(program.startDate)) / 6048e5) + 1;
    if (wn < 1) return;
    readinessByWeek[wn] = readinessByWeek[wn] || {
      total: 0,
      count: 0,
      sleep: 0,
      energy: 0,
      soreness: 0,
      nutrition: 0,
      mood: 0
    };
    const b = readinessByWeek[wn];
    b.total += r.total;
    b.count += 1;
    b.sleep += r.sleep;
    b.energy += r.energy;
    b.soreness += r.soreness;
    b.nutrition += r.nutrition;
    b.mood += r.mood;
  });
  const readinessWeeks = Object.keys(readinessByWeek).map(Number).sort((a, b) => a - b);
  const readinessData = readinessWeeks.map(wn => ({
    x: 'S' + wn,
    y: Math.round(readinessByWeek[wn].total / readinessByWeek[wn].count * 10) / 10
  }));
  const lastReadinessWeek = readinessWeeks[readinessWeeks.length - 1];
  const lastReadinessBucket = lastReadinessWeek != null ? readinessByWeek[lastReadinessWeek] : null;
  const lastReadinessAvg = lastReadinessBucket ? lastReadinessBucket.total / lastReadinessBucket.count : null;
  const readinessItemAvgs = lastReadinessBucket ? {
    'Sueño': lastReadinessBucket.sleep / lastReadinessBucket.count,
    'Energía': lastReadinessBucket.energy / lastReadinessBucket.count,
    'Dolor muscular': lastReadinessBucket.soreness / lastReadinessBucket.count,
    'Nutrición': lastReadinessBucket.nutrition / lastReadinessBucket.count,
    'Ánimo': lastReadinessBucket.mood / lastReadinessBucket.count
  } : null;
  const readinessZone = lastReadinessAvg == null ? null : lastReadinessAvg >= 21 ? {
    label: 'Óptima',
    color: cbColors.ok600
  } : lastReadinessAvg >= 15 ? {
    label: 'Normal',
    color: cbColors.amber
  } : lastReadinessAvg >= 9 ? {
    label: 'Reducida',
    color: cbColors.orange
  } : {
    label: 'Muy baja',
    color: cbColors.red
  };
  const lastW = weeks[weeks.length - 1];
  const lastTon = byWeek[lastW].tonnage;
  // La semana a medias no se compara con una completa.
  const [cmpW, cmpPrevW] = cbSemanasComparables(program, logs, weeks);
  const cmpTon = cmpW != null ? byWeek[cmpW].tonnage : null,
    prevTon = cmpPrevW != null ? byWeek[cmpPrevW].tonnage : null;
  const plannedSessions = program.daysPerWeek * weeks.length;
  // ── Adherencia semanal: sesiones únicas registradas vs planeadas (se reutiliza abajo
  // tanto en su propia tarjeta como en el resumen de revisión) ──
  const curWeek = program.startDate && program.weeksTotal ? Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal) : weeks[weeks.length - 1] || 1;
  const daysByWeek = {};
  logs.forEach(l => {
    daysByWeek[l.week_number] = daysByWeek[l.week_number] || new Set();
    if (l.program_day_id) daysByWeek[l.week_number].add(l.program_day_id);
  });
  const planned = program.daysPerWeek || 1;
  const adherenceRows = [];
  for (let w = 1; w <= curWeek; w++) {
    const done = daysByWeek[w] ? daysByWeek[w].size : 0;
    adherenceRows.push({
      w,
      done,
      pct: Math.min(100, Math.round(done / planned * 100))
    });
  }
  // El promedio usa semanas completas; la que va en curso se ve en su barra. En la primera semana aún no hay promedio.
  const adherenceDone = adherenceRows.filter(r => cbSemanaCompleta(program, logs, r.w));
  const avgAdherence = adherenceDone.length ? Math.round(adherenceDone.reduce((a, r) => a + r.pct, 0) / adherenceDone.length) : null;
  const adherenceColorOf = pct => pct >= 100 ? cbColors.ok500 : pct >= 50 ? '#F59E0B' : '#EF4444';
  // ── Récords personales por ejercicio (mejor peso y mejor e1RM) -- igual, se reutiliza
  // tanto en su tarjeta como en el resumen ──
  // De la sesión más vieja a la más nueva: así, repetir una marca no cuenta como récord, y la primera vez tampoco.
  const prByExercise = {};
  [...logs].sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))).forEach(l => (l.sets || []).forEach(s => {
    const w = parseFloat(s.weight_kg),
      reps = parseInt(s.reps);
    if (isNaN(w) || w <= 0 || isNaN(reps) || reps <= 0) return;
    const name = s.exercises ? s.exercises.name : null;
    if (!name) return;
    const e1rm = w * (1 + reps / 30);
    if (!prByExercise[name]) prByExercise[name] = {
      maxW: 0,
      maxWDate: '',
      maxE: 0,
      maxEDate: '',
      maxEDetail: ''
    };
    const supera = (antes, fecha, ya) => antes > 0 && (fecha < l.date || fecha === l.date && !!ya);
    if (w > prByExercise[name].maxW) {
      prByExercise[name].superaW = supera(prByExercise[name].maxW, prByExercise[name].maxWDate, prByExercise[name].superaW);
      prByExercise[name].maxW = w;
      prByExercise[name].maxWDate = l.date;
    }
    if (e1rm > prByExercise[name].maxE) {
      prByExercise[name].superaE = supera(prByExercise[name].maxE, prByExercise[name].maxEDate, prByExercise[name].superaE);
      prByExercise[name].maxE = e1rm;
      prByExercise[name].maxEDate = l.date;
      prByExercise[name].maxEDetail = w + 'kg × ' + reps;
    }
  }));
  const prItems = Object.entries(prByExercise).sort((a, b) => b[1].maxE - a[1].maxE);
  const prRecentCutoff = CB.addDays(CB.TODAY, -7);
  const prThisWeek = prItems.filter(([, p]) => p.superaE && p.maxEDate >= prRecentCutoff || p.superaW && p.maxWDate >= prRecentCutoff);
  // ── Sobrecarga progresiva: ejercicios donde, en las ÚLTIMAS 2 SESIONES
  // CONSECUTIVAS registradas (no solo la más reciente -- una sola sesión buena
  // puede ser ruido), TODAS las series reales llegaron al tope del rango de reps
  // prescrito (bloque pesada/moderada/ligera) sin bajar del RIR objetivo en
  // ninguna de las dos -- señal de que se puede subir el peso sin salirse de ese
  // RIR. Modelo de doble progresión: ACSM position stand (Ratamess et al. 2009,
  // Med Sci Sports Exerc 41(3):687-708, "2-for-2 rule": 2 reps o más sobre el
  // objetivo en 2 sesiones consecutivas) y Plotkin, Coleman et al. 2022, PeerJ
  // 10:e14142 (10.7717/peerj.14142) -- progresar vía reps o vía carga son ambas
  // estrategias válidas de sobrecarga progresiva. Deliberadamente informativo:
  // nunca cambia `load`/weight_ref por su cuenta, el coach decide.
  // Historial por ejercicio (sesiones más reciente primero) -- base compartida
  // para la alerta de "listo para subir carga" (overloadReady) y para la de
  // "en progresión" (repsProgressing) de abajo.
  const exerciseSessionLog = sesionesPorEjercicio(sinDescargas(program, logs));
  // ── Sobrecarga progresiva: ejercicios donde, en las ÚLTIMAS 2 SESIONES
  // CONSECUTIVAS registradas (no solo la más reciente -- una sola sesión buena
  // puede ser ruido), TODAS las series reales llegaron al tope del rango de reps
  // prescrito (bloque pesada/moderada/ligera) sin bajar del RIR objetivo en
  // ninguna de las dos -- señal de que se puede subir el peso sin salirse de ese
  // RIR. Modelo de doble progresión: ACSM position stand (Ratamess et al. 2009,
  // Med Sci Sports Exerc 41(3):687-708, "2-for-2 rule": 2 reps o más sobre el
  // objetivo en 2 sesiones consecutivas) y Plotkin, Coleman et al. 2022, PeerJ
  // 10:e14142 (10.7717/peerj.14142) -- progresar vía reps o vía carga son ambas
  // estrategias válidas de sobrecarga progresiva. Deliberadamente informativo:
  // nunca cambia `load`/weight_ref por su cuenta, el coach decide.
  const overloadReady = (() => {
    const result = [];
    Object.entries(exerciseSessionLog).forEach(([id, ex]) => {
      const last2 = ex.sessions.slice(0, 2); // las 2 más recientes (sessions ya viene más-reciente-primero)
      if (last2.length < 2 || !last2.every(s => s.passes)) return;
      result.push({
        id,
        kg: last2[0].top,
        name: ex.name,
        load: last2[0].load,
        targetRir: last2[0].targetRir,
        // orden cronológico (más antigua primero) para mostrar la tendencia, no solo el último dato
        sessions: last2.slice().reverse()
      });
    });
    return result;
  })();
  // ── En progresión: todavía no llega al tope del rango, pero a LA MISMA CARGA
  // (incluida en overloadReady si ya topó) las reps promedio por sesión vienen
  // subiendo de forma sostenida -- la otra mitad de la sobrecarga progresiva
  // (Plotkin, Coleman et al. 2022, PeerJ 10:e14142) que overloadReady no cubre,
  // porque esa solo marca cuando YA se puede subir la carga. Agrupa por "racha"
  // de sesiones consecutivas al mismo peso (si el coach subió la carga, la
  // racha anterior no cuenta -- se evalúa de nuevo desde ese peso nuevo).
  const overloadReadyNames = new Set(overloadReady.map(o => o.name));
  const repsProgressing = (() => {
    const result = [];
    Object.values(exerciseSessionLog).forEach(ex => {
      if (overloadReadyNames.has(ex.name)) return; // ya tiene la señal más fuerte (ready) en la otra tarjeta
      const sessions = ex.sessions.filter(s => s.weight != null);
      if (!sessions.length) return;
      const currentWeight = sessions[0].weight;
      const streak = [];
      for (const s of sessions) {
        if (s.weight !== currentWeight) break;
        streak.push(s);
      }
      if (streak.length < 2) return;
      const chrono = streak.slice(0, 4).reverse(); // más antigua primero, máx. 4 puntos
      const rising = chrono.every((s, i) => i === 0 || s.avgReps >= chrono[i - 1].avgReps) && chrono[chrono.length - 1].avgReps > chrono[0].avgReps;
      if (!rising) return;
      result.push({
        name: ex.name,
        weight: currentWeight,
        load: streak[0].load,
        topReps: streak[0].topReps,
        sessions: chrono
      });
    });
    return result;
  })();
  // ── Resumen para tu revisión: lo que vale la pena comentar con el paciente esta semana,
  // sin tener que escanear las 7 tarjetas de abajo una por una ──
  const highlights = [];
  if (prThisWeek.length) highlights.push({
    icon: 'racha',
    tone: 'success',
    text: prThisWeek.length + ' récord' + (prThisWeek.length > 1 ? 's' : '') + ' personal' + (prThisWeek.length > 1 ? 'es' : '') + ' en 7 días: ' + prThisWeek.map(([name]) => name).join(', ')
  });
  if (avgAdherence != null && avgAdherence < 60) highlights.push({
    icon: 'alerta',
    tone: 'error',
    text: 'Adherencia baja: ' + avgAdherence + '% promedio de sesiones completadas vs. planeadas.'
  });else if (avgAdherence >= 85) highlights.push({
    icon: 'ok',
    tone: 'success',
    text: 'Buena adherencia: ' + avgAdherence + '% promedio de sesiones completadas.'
  });
  if (prevTon != null && prevTon > 0) {
    const tonChangePct = Math.round((cmpTon - prevTon) / prevTon * 100);
    if (tonChangePct <= -15) highlights.push({
      icon: 'progreso',
      tone: 'warning',
      text: 'El tonelaje bajó ' + Math.abs(tonChangePct) + '% en la semana ' + cmpW + ' vs. la ' + cmpPrevW + '.'
    });else if (tonChangePct >= 15) highlights.push({
      icon: 'progreso',
      tone: 'success',
      text: 'El tonelaje subió ' + tonChangePct + '% en la semana ' + cmpW + ' vs. la ' + cmpPrevW + '.'
    });
  }
  if (acwrZone && acwrZone.nivel >= 2) highlights.push({
    icon: 'alerta',
    tone: acwrZone.nivel === 3 ? 'error' : 'warning',
    text: acwrZone.label + ' por RPE (' + razonTexto(acwrActual) + ' veces su promedio, semana ' + acwrActual.w + ').'
  });
  if (tonnageAcwrZone && tonnageAcwrZone.nivel >= 2) highlights.push({
    icon: 'alerta',
    tone: tonnageAcwrZone.nivel === 3 ? 'error' : 'warning',
    text: tonnageAcwrZone.label + ' por tonelaje (' + razonTexto(tonnageActual) + ' veces su promedio, semana ' + tonnageActual.w + ').'
  });
  if (huecos.length) highlights.push({
    icon: 'alerta',
    tone: 'warning',
    text: 'Sesiones sin RPE o sin minutos (' + textoHuecos + '). No cuentan como cero.'
  });
  if (readinessZone && (readinessZone.label.includes('Reducida') || readinessZone.label.includes('baja'))) highlights.push({
    icon: 'alerta',
    tone: readinessZone.label.includes('Muy baja') ? 'error' : 'warning',
    text: 'Cuestionario de preparación en ' + readinessZone.label + ' esta semana (' + lastReadinessAvg.toFixed(1) + '/25).'
  });
  if (overloadReady.length) highlights.push({
    icon: 'entreno',
    tone: 'success',
    text: overloadReady.length + ' ejercicio' + (overloadReady.length > 1 ? 's' : '') + ' lleva' + (overloadReady.length > 1 ? 'n' : '') + ' 2 sesiones seguidas al tope del rango: ' + overloadReady.map(o => o.name).join(', ') + '.'
  });
  if (repsProgressing.length) highlights.push({
    icon: 'progreso',
    tone: 'success',
    text: repsProgressing.length + ' ejercicio' + (repsProgressing.length > 1 ? 's' : '') + ' subiendo reps a la misma carga: ' + repsProgressing.map(o => o.name).join(', ') + '.'
  });
  if (!highlights.length) highlights.push({
    icon: 'ok',
    tone: 'neutral',
    text: 'Sin alertas esta semana -- adherencia, carga y tonelaje se ven estables.'
  });
  const h = React.createElement;
  const porSubir = overloadReady.filter(o => o.kg > 0 && !cargaPuesta(program, curWeek, o.id));
  const quietos = estancadosDe(program, logs);
  const AUTO = /^(Ocupado: hizo|Me faltó tiempo|Falta de tiempo|Sin tiempo)/;
  const dichos = logs.filter(l => l.notes && l.date >= CB.addDays(CB.TODAY, -28)).map(l => ({ l, t: l.notes.split('\n').filter(z => z.trim() && !AUTO.test(z.trim())).join(' ') })).filter(z => z.t).slice(0, 4);
  const hechasSem = (adherenceRows.find(r => r.w === curWeek) || { done: 0 }).done;
  const rpeSem = cmpW != null && byWeek[cmpW].rpeCount ? byWeek[cmpW].rpeSum / byWeek[cmpW].rpeCount : null;
  const fila = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', padding: '11px 0', borderTop: '1px solid ' + cbColors.zinc100 };
  const dato = (v, t) => h("div", { key: t, style: { flex: '1 1 130px' } }, h("div", { style: { fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 } }, v), h("div", { style: { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.35, marginTop: 2 } }, t));
  const decidir = h(React.Fragment, null,
    h(Card, { pad: 18 }, h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 18 } }, [dato(hechasSem + ' de ' + planned, 'sesiones esta semana'), dato(avgAdherence == null ? '—' : avgAdherence + '%', 'de sus sesiones cumplidas'), dato(cmpTon != null && prevTon ? (cmpTon >= prevTon ? '+' : '−') + Math.abs(Math.round((cmpTon - prevTon) / prevTon * 100)) + '%' : '—', cmpTon != null && prevTon ? 'de tonelaje, semana ' + cmpW + ' contra la ' + cmpPrevW : 'de tonelaje, faltan dos semanas completas'), dato(rpeSem == null ? '—' : rpeSem.toFixed(1), 'de esfuerzo promedio (RPE)' + (cmpW != null ? ', semana ' + cmpW : '')), dato(lastReadinessAvg == null ? '—' : Math.round(lastReadinessAvg) + ' de 25', 'de preparación' + (readinessZone ? ', ' + readinessZone.label.toLowerCase() : ''))])),
    hecho ? h("div", { role: 'status', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: cbColors.ok50, color: cbColors.ok700, borderRadius: 14, padding: '10px 16px', fontSize: 14.5, fontWeight: 600, lineHeight: 1.4 } }, hecho.texto, hecho.undo ? h(Btn, { size: 'sm', variant: 'outline', disabled: busy, onClick: deshacer }, 'Deshacer') : null) : null,
    h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 16, alignItems: 'start' } },
      h(Card, { pad: 18 }, h("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 } }, h("div", null, h("div", { style: { fontWeight: 800, fontSize: 17 } }, porSubir.length ? porSubir.length + (porSubir.length === 1 ? ' ejercicio listo para subir' : ' ejercicios listos para subir') : 'Nada listo para subir'), h("div", { style: { fontSize: 13, color: cbColors.zinc600, marginTop: 2, lineHeight: 1.4 } }, 'Dos sesiones seguidas al tope del rango, sin pasarse del esfuerzo que pediste.')), porSubir.length > 1 ? h(Btn, { size: 'sm', disabled: busy, style: { background: cbColors.marca, flexShrink: 0 }, onClick: () => cambiarCarga(porSubir.map(o => ({ id: o.id, name: o.name, kg: cargaSiguiente(o.kg) }))) }, 'Subir los ' + porSubir.length) : null),
        porSubir.map(o => h("div", { key: o.id, style: fila }, h("div", { style: { flex: '1 1 160px', minWidth: 0 } }, h("div", { style: { fontWeight: 700, fontSize: 14.5, lineHeight: 1.3 } }, o.name), h("div", { style: { fontSize: 13, color: cbColors.zinc600, marginTop: 2 } }, 'Va en ' + o.kg + ' kg × ' + o.sessions[1].reps.join(', '))), h(PesoNuevo, { key: o.id + o.kg, kg: o.kg, busy, onSubir: kg => cambiarCarga([{ id: o.id, name: o.name, kg }]) })))),
      h("div", { style: { display: 'flex', flexDirection: 'column', gap: 16 } },
        h(Card, { pad: 18 }, h("div", { style: { fontWeight: 800, fontSize: 17, marginBottom: 6 } }, quietos.length ? quietos.length + (quietos.length === 1 ? ' ejercicio sin avanzar' : ' ejercicios sin avanzar') : 'Ningún ejercicio detenido'), quietos.length ? h("div", { style: { fontSize: 13, color: cbColors.zinc600, marginBottom: 4, lineHeight: 1.4 } }, 'Tres sesiones sin pasar su mejor marca. Se cambian en Programa.') : null, quietos.map(e => h("div", { key: e.id, style: { ...fila, flexWrap: 'nowrap' } }, h("div", { style: { minWidth: 0 } }, h("div", { style: { fontWeight: 700, fontSize: 14.5, lineHeight: 1.3 } }, e.name), h("div", { style: { fontSize: 13, color: cbColors.zinc600, marginTop: 2 } }, 'Semana ' + e.ses[0].semana + ': ' + textoSeries(e.ses[0].series) + '. Semana ' + e.ses[e.ses.length - 1].semana + ': ' + textoSeries(e.ses[e.ses.length - 1].series))), h(Spark, { data: e.ses.map(z => z.f), width: 64, height: 24 })))),
        h(Card, { pad: 18 }, h("div", { style: { fontWeight: 800, fontSize: 17, marginBottom: 6 } }, dichos.length ? 'Lo que te escribió' : 'No te ha escrito notas'), dichos.length ? dichos.map(({ l, t }) => h("div", { key: l.id, style: { ...fila, display: 'block' } }, h("div", { style: { fontSize: 15, lineHeight: 1.45 } }, t), h("div", { style: { fontSize: 13, color: cbColors.zinc600, marginTop: 2 } }, (l.dayName || 'Sesión') + ', semana ' + l.week_number + ', ' + CB.fmtDate(l.date)))) : h("div", { style: { fontSize: 13.5, color: cbColors.zinc600 } }, 'En las últimas 4 semanas no dejó notas al terminar sus sesiones.')))),
    h("button", { type: 'button', 'aria-expanded': verTodo, onClick: () => setVerTodo(!verTodo), style: { minHeight: 48, borderRadius: 14, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc900, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' } }, verTodo ? 'Ocultar las gráficas' : 'Ver todas las gráficas'));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }
  }, decidir, !verTodo ? null : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Card, {
    pad: 16,
    style: {
      background: cbColors.zinc50,
      border: '1px solid ' + cbColors.zinc200
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: 0,
      marginBottom: 10
    }
  }, "Resumen para tu revisi\u00F3n"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, highlights.map((h, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      display: 'flex',
      gap: 8,
      alignItems: 'flex-start',
      fontSize: 13,
      fontWeight: 600,
      color: h.tone === 'error' ? cbColors.red : h.tone === 'warning' ? cbColors.amber700 || cbColors.amber : h.tone === 'success' ? cbColors.ok700 : cbColors.zinc600
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: { marginTop: 1 }
  }, cbE(CbIcon, { name: h.icon, size: 16 })), /*#__PURE__*/React.createElement("span", null, h.text))))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Stat, {
    icon: 'entreno',
    value: logs.length,
    label: 'Sesiones registradas de ' + plannedSessions + ' planeadas'
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'peso',
    value: (lastTon / 1000).toFixed(1) + 't',
    label: 'Tonelaje semana ' + lastW,
    tone: cbColors.violet100
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'calendario',
    value: weeks.length,
    label: "Semanas con registro",
    tone: cbColors.blue100
  })), /*#__PURE__*/React.createElement(Card, {
      pad: 16
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement(SectionTitle, {
      style: {
        margin: 0
      }
    }, "Adherencia semanal"), /*#__PURE__*/React.createElement(Badge, {
      tone: avgAdherence == null ? 'neutral' : avgAdherence >= 85 ? 'success' : avgAdherence >= 60 ? 'warning' : 'error'
    }, avgAdherence == null ? 'Primera semana en curso' : avgAdherence + '% promedio')), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 7
      }
    }, adherenceRows.map(r => /*#__PURE__*/React.createElement("div", {
      key: r.w,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: r.w === curWeek ? cbColors.zinc800 : cbColors.zinc400,
        fontWeight: r.w === curWeek ? 800 : 600,
        width: 34
      }
    }, "S", r.w, r.w === curWeek ? ' •' : ''), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        height: 10,
        background: cbColors.zinc100,
        borderRadius: 6,
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: r.pct + '%',
        height: '100%',
        background: adherenceColorOf(r.pct),
        borderRadius: 6,
        transition: 'width .3s'
      }
    })), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc600,
        fontWeight: 700,
        width: 64,
        textAlign: 'right'
      }
    }, r.done, "/", planned, " \xB7 ", r.pct, "%")))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        marginTop: 8
      }
    }, "Sesiones distintas registradas vs las ", planned, " planeadas por semana. La semana actual (\u2022) puede seguir subiendo.")), (() => {
    const items = prItems;
    if (!items.length) return null;
    const recent = prRecentCutoff;
    return /*#__PURE__*/React.createElement(Card, {
      pad: 16
    }, /*#__PURE__*/React.createElement(SectionTitle, null, "R\xE9cords personales"), /*#__PURE__*/React.createElement("div", {
      style: {
        overflowX: 'auto'
      }
    }, /*#__PURE__*/React.createElement("table", {
      style: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 12.5
      }
    }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Ejercicio', 'Mejor peso', 'e1RM estimado', ''].map(hh => /*#__PURE__*/React.createElement("th", {
      key: hh,
      style: {
        textAlign: 'left',
        padding: '7px 10px',
        fontSize: 10.5,
        color: cbColors.zinc400,
        textTransform: 'uppercase',
        borderBottom: '1px solid ' + cbColors.zinc200
      }
    }, hh)))), /*#__PURE__*/React.createElement("tbody", null, items.map(([name, p]) => /*#__PURE__*/React.createElement("tr", {
      key: name
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        fontWeight: 600,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, name), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("b", null, p.maxW, "kg"), " ", /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc400,
        fontSize: 11
      }
    }, CB.fmtDate(p.maxWDate))), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("b", {
      style: {
        color: cbColors.violet500
      }
    }, Math.round(p.maxE), "kg"), " ", /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc400,
        fontSize: 11
      }
    }, "(", p.maxEDetail, ")")), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, p.maxEDate >= recent || p.maxWDate >= recent ? /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "esta semana") : null)))))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        marginTop: 8
      }
    }, "e1RM estimado con f\xF3rmula de Epley (peso \xD7 (1 + reps/30)) \u2014 permite comparar progreso aunque cambien las repeticiones. \xDAsalo para felicitar r\xE9cords."));
  })(), (() => {
    if (!overloadReady.length) return null;
    return /*#__PURE__*/React.createElement(Card, {
      pad: 16
    }, /*#__PURE__*/React.createElement(SectionTitle, null, "Listos para subir carga"), /*#__PURE__*/React.createElement("div", {
      style: {
        overflowX: 'auto'
      }
    }, /*#__PURE__*/React.createElement("table", {
      style: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 12.5
      }
    }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Ejercicio', 'Bloque', 'Sesi\u00F3n anterior', '\u00DAltima sesi\u00F3n'].map(hh => /*#__PURE__*/React.createElement("th", {
      key: hh,
      style: {
        textAlign: 'left',
        padding: '7px 10px',
        fontSize: 10.5,
        color: cbColors.zinc400,
        textTransform: 'uppercase',
        borderBottom: '1px solid ' + cbColors.zinc200
      }
    }, hh)))), /*#__PURE__*/React.createElement("tbody", null, overloadReady.map((o, i) => /*#__PURE__*/React.createElement("tr", {
      key: i
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        fontWeight: 600,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, o.name), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, LOAD_LABEL[o.load], " \xB7 ", LOAD_PRESET[o.load].reps), o.sessions.map((s, si) => /*#__PURE__*/React.createElement("td", {
      key: si,
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("div", null, s.reps.join(', '), /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc400
      }
    }, " \xB7 RIR ", s.minRir != null ? s.minRir : '\u2014', "/", s.targetRir)), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        color: cbColors.zinc400
      }
    }, CB.fmtDate(s.date))))))))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        marginTop: 8
      }
    }, "Las \xFAltimas 2 sesiones seguidas llegaron al tope del rango de reps de su bloque sin bajar del RIR objetivo en ninguna de las dos \u2014 se puede subir el peso sin salirse de ese RIR. Modelo de doble progresi\xF3n: regla \"2-for-2\" (ACSM, Ratamess et al. 2009, ", /*#__PURE__*/React.createElement("i", null, "Med Sci Sports Exerc"), " 41(3):687-708 \u2014 2+ reps sobre el objetivo en 2 sesiones consecutivas); subir reps o subir carga son ambas formas v\xE1lidas de sobrecarga progresiva (Plotkin, Coleman et al. 2022, PeerJ 10:e14142, ", /*#__PURE__*/React.createElement("a", {
      href: "https://doi.org/10.7717/peerj.14142",
      target: "_blank",
      rel: "noopener noreferrer"
    }, "10.7717/peerj.14142"), "). Sugerencia informativa \u2014 la decisi\xF3n y el ajuste del peso quedan en tus manos."));
  })(), (() => {
    if (!repsProgressing.length) return null;
    return /*#__PURE__*/React.createElement(Card, {
      pad: 16
    }, /*#__PURE__*/React.createElement(SectionTitle, null, "En progresi\xF3n (misma carga)"), /*#__PURE__*/React.createElement("div", {
      style: {
        overflowX: 'auto'
      }
    }, /*#__PURE__*/React.createElement("table", {
      style: {
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 12.5
      }
    }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Ejercicio', 'Carga', 'Reps por sesi\u00f3n (m\u00e1s antigua \u2192 reciente)'].map(hh => /*#__PURE__*/React.createElement("th", {
      key: hh,
      style: {
        textAlign: 'left',
        padding: '7px 10px',
        fontSize: 10.5,
        color: cbColors.zinc400,
        textTransform: 'uppercase',
        borderBottom: '1px solid ' + cbColors.zinc200
      }
    }, hh)))), /*#__PURE__*/React.createElement("tbody", null, repsProgressing.map((o, i) => /*#__PURE__*/React.createElement("tr", {
      key: i
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        fontWeight: 600,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, o.name), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, o.weight, "kg", o.load ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc400,
        fontSize: 11
      }
    }, " \xB7 ", LOAD_LABEL[o.load], o.topReps ? ' (tope ' + o.topReps + ')' : '') : null), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        color: cbColors.blue,
        fontWeight: 600
      }
    }, o.sessions.map(s => s.avgReps).join(' \u2192 '), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        fontWeight: 400,
        color: cbColors.zinc400
      }
    }, o.sessions.map(s => CB.fmtDate(s.date)).join('  \xB7  ')))))))), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500,
        marginTop: 8
      }
    }, "Mismo peso en todas estas sesiones, pero el promedio de reps por serie viene subiendo de forma sostenida -- progreso real aunque todav\xEDa no llegue al tope del rango. Subir reps y subir carga son ambas formas v\xE1lidas de sobrecarga progresiva (Plotkin, Coleman et al. 2022, PeerJ 10:e14142, ", /*#__PURE__*/React.createElement("a", {
      href: "https://doi.org/10.7717/peerj.14142",
      target: "_blank",
      rel: "noopener noreferrer"
    }, "10.7717/peerj.14142"), ")."));
  })(), /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: 0
    }
  }, "Tonelaje por semana"), prevTon != null ? /*#__PURE__*/React.createElement(Delta, {
    now: cmpTon,
    prev: prevTon,
    unit: " kg"
  }) : null), /*#__PURE__*/React.createElement(BarChart, {
    data: tonnageData,
    yFmt: v => (v / 1000).toFixed(1) + 't'
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Tonelaje = peso \xD7 reps sumado de todas las series registradas. Sube de forma constante en Acumulaci\xF3n; se espera que baje en Descarga.")), /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Series completadas por semana"), /*#__PURE__*/React.createElement(BarChart, {
    data: setsData,
    color: cbColors.violet500
  })), rirData.length >= 2 ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "RIR real promedio por semana"), /*#__PURE__*/React.createElement(LineChart, {
    data: rirData,
    color: cbColors.amber,
    yFmt: v => v.toFixed(1)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Compara contra el RIR objetivo por fase en Dosificaci\xF3n \u2014 si el real se aleja mucho del objetivo, es se\xF1al para ajustar antes de la siguiente semana.")) : null, sessionRpeData.length >= 2 ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "RPE de sesi\xF3n por semana"), /*#__PURE__*/React.createElement(LineChart, {
    data: sessionRpeData,
    color: cbColors.red,
    yFmt: v => v.toFixed(1)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Percepci\xF3n de esfuerzo promedio al terminar cada sesi\xF3n (1-10). Si sube de forma sostenida sin que cambie el volumen o tonelaje, puede ser se\xF1al de fatiga acumulada \u2014 vale la pena revisarlo antes de la siguiente semana.")) : null, weeks.some(w => byWeek[w].sportLoad > 0) ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Carga por semana: gimnasio y deporte"), (() => {
    const top = Math.max(...weeks.map(w => byWeek[w].load));
    return weeks.map(w => {
      const sport = Math.round(byWeek[w].sportLoad);
      const gym = Math.round(byWeek[w].load - byWeek[w].sportLoad);
      return /*#__PURE__*/React.createElement("div", { key: w, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0', fontSize: 13 } },
        /*#__PURE__*/React.createElement("span", { style: { width: 30, fontWeight: 700 } }, "S", w),
        /*#__PURE__*/React.createElement("div", { style: { flex: 1, display: 'flex', gap: 2, height: 14 } },
          /*#__PURE__*/React.createElement("div", { style: { width: gym / top * 100 + '%', background: cbColors.emerald500, borderRadius: 4 } }),
          /*#__PURE__*/React.createElement("div", { style: { width: sport / top * 100 + '%', background: cbColors.amber, borderRadius: 4 } })),
        /*#__PURE__*/React.createElement("span", { style: { width: 170, color: cbColors.zinc600, textAlign: 'right' } }, "Gimnasio ", gym, ", deporte ", sport));
    });
  })(), /*#__PURE__*/React.createElement("div", { style: { fontSize: 12, color: cbColors.zinc500, marginTop: 6 } }, "Carga = esfuerzo de la sesi\xF3n (1-10) \xD7 minutos. ", muestraColor(cbColors.emerald500), " gimnasio ", muestraColor(cbColors.amber), showsPerfTools(program) ? " sparring, t\xE9cnica o competencia" : " deporte")) : null, cardioWeeks.length ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Cardio por semana"), /*#__PURE__*/React.createElement(BarChart, {
    data: cardioWeeks.map(w => ({
      x: 'S' + w,
      y: cardioSem[w].min
    })),
    color: cbColors.blue,
    yFmt: v => Math.round(v) + ' min'
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Minutos de cardio que anot\xF3 al terminar. ", cardioWeeks.some(w => cardioSem[w].rpe.length) ? 'Esfuerzo promedio: ' + cardioWeeks.filter(w => cardioSem[w].rpe.length).map(w => 'S' + w + ' ' + Math.round(cardioSem[w].rpe.reduce((a, b) => a + b, 0) / cardioSem[w].rpe.length * 10) / 10).join(' · ') + '. ' : '', "Se muestra aparte y no se suma a la carga de la sesi\xF3n, para no contarlo dos veces.")) : null, !acwrZone && acwrActual && acwrActual.motivo === 'faltan' ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Carga aguda:cr\xF3nica (ACWR)"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 15,
      color: cbColors.zinc800
    }
  }, "Faltan datos"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      marginTop: 4
    }
  }, "Hay sesiones sin RPE o sin minutos (", textoHuecos, "). Con ese hueco la comparaci\xF3n saldr\xEDa falsa, as\xED que no se calcula."), acwrData.length >= 2 ? /*#__PURE__*/React.createElement(LineChart, {
    data: acwrData,
    color: cbColors.zinc400,
    goal: 1,
    yFmt: v => v.toFixed(2)
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Carga por semana: ", cargaPorSemana, ".")) : null, acwrZone ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Carga aguda:cr\xF3nica (ACWR)"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16,
      alignItems: 'center',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 32,
      fontWeight: 800,
      color: acwrZone.color
    }
  }, razonTexto(acwrActual)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      color: acwrZone.color,
      fontSize: 13.5
    }
  }, acwrZone.label), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      maxWidth: 380
    }
  }, razonSemana(acwrActual), acwrZone.text))), acwrData.length >= 2 ? /*#__PURE__*/React.createElement(LineChart, {
    data: acwrData,
    color: acwrZone.color,
    goal: 1,
    yFmt: v => v.toFixed(2)
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Carga = RPE de sesi\xF3n \xD7 duraci\xF3n (min). Compara la semana con el promedio de las \xFAltimas 4, incluidas las del programa anterior. Dice cu\xE1nto cambi\xF3 la carga; no predice lesiones. Por semana: ", cargaPorSemana, ".")) : null, tonnageAcwrZone ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Carga aguda:cr\xF3nica (Tonelaje)"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16,
      alignItems: 'center',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 32,
      fontWeight: 800,
      color: tonnageAcwrZone.color
    }
  }, razonTexto(tonnageActual)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      color: tonnageAcwrZone.color,
      fontSize: 13.5
    }
  }, tonnageAcwrZone.label), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      maxWidth: 380
    }
  }, razonSemana(tonnageActual), tonnageAcwrZone.text))), tonnageAcwrData.length >= 2 ? /*#__PURE__*/React.createElement(LineChart, {
    data: tonnageAcwrData,
    color: tonnageAcwrZone.color,
    goal: 1,
    yFmt: v => v.toFixed(2)
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Tonelaje = peso \xD7 reps sumado de todas las series, comparado con el promedio de las \xFAltimas 4 semanas. Mide la carga externa (mec\xE1nica) en vez de la percibida: \xFAtil cuando difieren entre s\xED. No predice lesiones.")) : null, readinessZone ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Cuestionario de preparaci\xF3n (pre-sesi\xF3n)"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16,
      alignItems: 'center',
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 32,
      fontWeight: 800,
      color: readinessZone.color
    }
  }, lastReadinessAvg.toFixed(1), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 15,
      fontWeight: 600,
      color: cbColors.zinc400
    }
  }, "/25")), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      color: readinessZone.color,
      fontSize: 13.5
    }
  }, readinessZone.label, " \xB7 promedio semana ", lastReadinessWeek), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, readinessItemAvgs ? Object.entries(readinessItemAvgs).map(([label, v]) => label + ' ' + v.toFixed(1)).join(' \xB7 ') : null))), readinessData.length >= 2 ? /*#__PURE__*/React.createElement(LineChart, {
    data: readinessData,
    color: readinessZone.color,
    yFmt: v => v.toFixed(1)
  }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Lo que tu paciente contesta en la app antes de entrenar (sue\xF1o, energ\xEDa, dolor muscular, nutrici\xF3n, \xE1nimo -- 1-5 c/u, m\xE1x. 25). Correlaciona con el RPE real de sesi\xF3n y la fatiga percibida (Matos et al. 2019, Front Physiol); bajarlo de forma sostenida es se\xF1al para ajustar la sesi\xF3n antes de que se note en el rendimiento.")) : null, radarAxes.length >= 3 ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Balance muscular \u2014 semana ", maxWeek), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 340
    }
  }, /*#__PURE__*/React.createElement(RadarChart, {
    axes: radarAxes
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 14,
      justifyContent: 'center',
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 10,
      height: 10,
      borderRadius: '50%',
      background: cbColors.emerald500,
      marginRight: 4
    }
  }), "Series reales"), radarAxes.some(a => a.target != null) ? /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      width: 10,
      height: 2,
      background: cbColors.violet500,
      marginRight: 4,
      verticalAlign: 'middle'
    }
  }), "Meta de volumen") : null), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6,
      textAlign: 'center'
    }
  }, "Series completadas por grupo muscular en la semana m\xE1s reciente. Si alg\xFAn grupo se ve claramente m\xE1s peque\xF1o que los dem\xE1s (o por debajo de su meta), puede valer la pena redistribuir volumen.")) : null));
}
function DTHistorialSupa({
  program
}) {
  const [logs, setLogs] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  const [exSel, setExSel] = React.useState('');
  const [mgSel, setMgSel] = React.useState('');
  const [historial, setHistorial] = React.useState([]); // todos sus bloques, no solo el activo
  React.useEffect(() => {
    window.CBS.listWorkoutLogs(program.id).then(setLogs);
    window.CBS.historialEjercicios(program.patient_id).then(r => setHistorial(r.ejercicios || []));
  }, [program.id]);
  if (logs === null) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  if (!logs.length) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: 'mensaje',
    title: "Tu paciente a\xFAn no registra sesiones",
    sub: "En cuanto registre un entrenamiento desde su app, aparecer\xE1 aqu\xED con sus pesos, reps y RIR reales."
  }));

  // Índice de ejercicios registrados con nombre
  const exMap = {};
  logs.forEach(l => (l.sets || []).forEach(s => {
    if (!exMap[s.exercise_id]) exMap[s.exercise_id] = s.exercises && s.exercises.name || s.exercise_id;
  }));
  const exOptions = Object.entries(exMap).sort((a, b) => a[1].localeCompare(b[1]));
  const selectedEx = exSel || exOptions[0] && exOptions[0][0] || '';

  // Progresión del ejercicio seleccionado: peso máximo por semana
  const exProgression = (() => {
    if (!selectedEx) return [];
    const byWeek = {};
    logs.forEach(l => {
      (l.sets || []).filter(s => s.exercise_id === selectedEx && s.weight_kg && s.reps).forEach(s => {
        const w = l.week_number;
        const e1rm = s.weight_kg * (1 + s.reps / 30);
        if (!byWeek[w] || e1rm > byWeek[w].e1rm) {
          byWeek[w] = {
            week: w,
            maxKg: s.weight_kg,
            reps: s.reps,
            e1rm: Math.round(e1rm * 10) / 10
          };
        }
      });
    });
    return Object.values(byWeek).sort((a, b) => a.week - b.week);
  })();
  const exE1rmData = exProgression.map(pt => ({
    x: 'S' + pt.week,
    y: pt.e1rm
  }));
  const firstKg = exProgression[0] && exProgression[0].maxKg;
  const lastKg = exProgression[exProgression.length - 1] && exProgression[exProgression.length - 1].maxKg;
  const gainKg = firstKg && lastKg ? Math.round((lastKg - firstKg) * 10) / 10 : null;

  // Repeticiones promedio por serie, por semana -- "peso máximo" (arriba) solo mira
  // la mejor serie de la semana; si el peso se mantiene pero las reps promedio de
  // TODAS las series suben, hay progreso real que ese gráfico no refleja.
  const exRepsProgression = (() => {
    if (!selectedEx) return [];
    const byWeek = {};
    logs.forEach(l => {
      const w = l.week_number;
      (l.sets || []).filter(s => s.exercise_id === selectedEx && s.weight_kg && s.reps).forEach(s => {
        if (!byWeek[w]) byWeek[w] = { week: w, repsSum: 0, setCount: 0 };
        byWeek[w].repsSum += s.reps;
        byWeek[w].setCount += 1;
      });
    });
    return Object.values(byWeek).sort((a, b) => a.week - b.week);
  })();
  const exAvgRepsData = exRepsProgression.map(pt => ({
    x: 'S' + pt.week,
    y: Math.round(pt.repsSum / pt.setCount * 10) / 10
  }));
  const lastExSetCount = exRepsProgression.length ? exRepsProgression[exRepsProgression.length - 1].setCount : null;

  // Índice de grupos musculares registrados
  const mgMap = {};
  logs.forEach(l => (l.sets || []).forEach(s => {
    const mg = s.exercises && s.exercises.muscle_group;
    if (mg) mgMap[mg] = true;
  }));
  const mgOptions = Object.keys(mgMap).sort();
  const selectedMg = mgSel || mgOptions[0] || '';

  // Progresión del grupo muscular seleccionado: tonelaje y series por semana
  const mgProgression = (() => {
    if (!selectedMg) return [];
    const byWeek = {};
    logs.forEach(l => {
      const w = l.week_number;
      (l.sets || []).filter(s => s.exercises && s.exercises.muscle_group === selectedMg && s.weight_kg && s.reps).forEach(s => {
        if (!byWeek[w]) byWeek[w] = { week: w, tonKg: 0, sets: 0 };
        byWeek[w].tonKg += s.weight_kg * s.reps;
        byWeek[w].sets += 1;
      });
    });
    return Object.values(byWeek).sort((a, b) => a.week - b.week);
  })();
  // La semana que va a medias se dibuja, pero no se compara con una completa.
  const mgCompletas = mgProgression.filter(p => cbSemanaCompleta(program, logs, p.week));
  const mgFirstTon = mgCompletas[0] && mgCompletas[0].tonKg;
  const mgLastTon = mgCompletas.length > 1 && mgCompletas[mgCompletas.length - 1].tonKg;
  const mgGainPct = mgFirstTon && mgLastTon ? Math.round((mgLastTon - mgFirstTon) / mgFirstTon * 100) : null;
  const mgLastSets = mgProgression.length ? mgProgression[mgProgression.length - 1].sets : null;

  // Tonelaje por semana (para el indicador de progresión)
  const tonByWeek = {};
  logs.forEach(l => {
    const w = l.week_number;
    (l.sets || []).forEach(s => {
      if (s.weight_kg && s.reps) tonByWeek[w] = (tonByWeek[w] || 0) + s.weight_kg * s.reps;
    });
  });
  const weekNums = Object.keys(tonByWeek).map(Number).sort((a, b) => a - b);
  const lastTon = weekNums.length ? tonByWeek[weekNums[weekNums.length - 1]] : null;
  // La semana a medias no se compara con una completa.
  const [cmpW, cmpPrevW] = cbSemanasComparables(program, logs, weekNums);
  const cmpTon = tonByWeek[cmpW];
  const prevTon = tonByWeek[cmpPrevW];
  const progPct = cmpTon && prevTon ? Math.round((cmpTon - prevTon) / prevTon * 100) : null;
  const progColor = cbColorTonelaje(program, [cmpW, cmpPrevW], progPct);
  const progLabel = progPct == null ? '—' : progPct > 0 ? '+' + progPct + '%' : progPct + '%';
  // La misma cuenta que ve el cliente en "Fuerza": mejor serie de cada sesión, sin descargas, de todos sus bloques
  const todos = ((historial.find(e => e.id === selectedEx) || {}).sesiones || []).filter(s => !s.descarga && mejorSerie(s.series)).map(s => ({ ...s, f: fuerzaDe(mejorSerie(s.series)) }));
  const bloques = new Set(todos.map(s => s.programId)).size;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, weekNums.length >= 2 ? /*#__PURE__*/React.createElement(Card, {
    pad: 14,
    style: {
      display: 'flex',
      gap: 20,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 28,
      fontWeight: 800,
      color: progColor
    }
  }, progLabel), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc400
    }
  }, "tonelaje vs semana anterior")), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 180
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.zinc600,
      marginBottom: 6
    }
  }, "Tonelaje por semana"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      alignItems: 'flex-end',
      height: 48
    }
  }, weekNums.map(w => {
    const ton = tonByWeek[w];
    const maxTon = Math.max(...Object.values(tonByWeek));
    const h = maxTon ? Math.max(8, ton / maxTon * 100) : 8;
    const isLast = w === weekNums[weekNums.length - 1];
    return /*#__PURE__*/React.createElement("div", {
      key: w,
      style: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 3
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: '100%',
        height: Math.round(h * 0.34), // en px: con % la barra medía cero
        borderRadius: 4,
        background: isLast ? cbColors.emerald500 : cbColors.zinc200
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc600
      }
    }, "S", w));
  }))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, "Semana actual: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, lastTon ? (lastTon / 1000).toFixed(1) + ' t' : '—')), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, "Total sesiones: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, logs.length)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, "Semanas activas: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, weekNums.length)))) : null, exOptions.length > 0 ? /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Progresi\xF3n por ejercicio"), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: selectedEx,
    onChange: e => setExSel(e.target.value),
    options: exOptions.map(([id, name]) => [id, name]),
    style: {
      maxWidth: 360
    }
  })), exProgression.length >= 2 ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(BarChart, {
    data: exProgression.map(pt => ({
      x: 'S' + pt.week,
      y: pt.maxKg
    })),
    color: cbColors.emerald500,
    yFmt: v => Math.round(v) + 'kg'
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16,
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", null, "Inicio: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, firstKg, " kg")), /*#__PURE__*/React.createElement("span", null, "Actual: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, lastKg, " kg")), gainKg !== null ? /*#__PURE__*/React.createElement("span", null, "Ganancia: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: gainKg >= 0 ? cbColors.ok600 : cbColors.red
    }
  }, gainKg >= 0 ? '+' : '', gainKg, " kg")) : null)) : exProgression.length === 1 ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc400
    }
  }, "Solo hay 1 semana registrada \u2014 aparecer\xE1 la gr\xE1fica cuando haya 2 o m\xE1s.") : /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc400
    }
  }, "Este ejercicio no tiene cargas registradas todav\xEDa."), bloques > 1 ? React.createElement("div", { style: { marginTop: 16, paddingTop: 14, borderTop: '1px solid ' + cbColors.zinc100 } }, React.createElement("div", { style: { fontWeight: 700, fontSize: 14, marginBottom: 6 } }, 'Sus últimos ' + bloques + ' bloques, fuerza estimada en kg'), React.createElement(LineChart, { data: todos.map(s => ({ x: CB.fmtDate(s.fecha), y: Math.round(s.f * 10) / 10 })), yFmt: v => Math.round(v) }), React.createElement("div", { style: { fontSize: 13, color: cbColors.zinc600, marginTop: 6 } }, 'De ' + textoSeries([mejorSerie(todos[0].series)]) + ' a ' + textoSeries([mejorSerie(todos[todos.length - 1].series)]) + ' en ' + todos.length + ' sesiones. Sin las descargas.')) : null) : null, exE1rmData.length >= 2 ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "1RM estimado (f\xF3rmula Epley)"), /*#__PURE__*/React.createElement(LineChart, {
    data: exE1rmData,
    color: cbColors.violet500,
    yFmt: v => v.toFixed(1) + 'kg'
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "1RM = peso \xD7 (1 + reps/30). Normaliza cargas con distinto n\xFAmero de repeticiones para comparar fuerza real semana a semana, aunque no siempre entrenes al mismo rango de reps.")) : null, exAvgRepsData.length >= 2 ? /*#__PURE__*/React.createElement(Card, {
    pad: 16
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Repeticiones promedio por serie"), /*#__PURE__*/React.createElement(LineChart, {
    data: exAvgRepsData,
    color: cbColors.blue,
    yFmt: v => v.toFixed(1)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 6
    }
  }, "Promedio de repeticiones por serie registrada esa semana (" + lastExSetCount + " serie" + (lastExSetCount !== 1 ? 's' : '') + " la \xFAltima semana). Si el peso se mantiene pero las reps promedio suben, tambi\xE9n es progreso real -- vale la pena revisarlo junto con el 1RM estimado de arriba.")) : null, mgOptions.length > 0 ? /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Progresi\xF3n por grupo muscular"), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: selectedMg,
    onChange: e => setMgSel(e.target.value),
    options: mgOptions.map(mg => [mg, mg]),
    style: {
      maxWidth: 360
    }
  })), mgProgression.length >= 2 ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(BarChart, {
    data: mgProgression.map(pt => ({
      x: 'S' + pt.week,
      y: pt.tonKg
    })),
    color: cbColors.emerald500,
    yFmt: v => (v / 1000).toFixed(1) + 't'
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16,
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement("span", null, "Series \xFAltima semana: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, mgLastSets)), mgGainPct !== null ? /*#__PURE__*/React.createElement("span", null, "Tonelaje vs. inicio: ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: mgGainPct >= 0 ? cbColors.ok600 : cbColors.red
    }
  }, mgGainPct >= 0 ? '+' : '', mgGainPct, "%")) : null)) : mgProgression.length === 1 ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc400
    }
  }, "Solo hay 1 semana registrada \u2014 aparecer\xE1 la gr\xE1fica cuando haya 2 o m\xE1s.") : /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      color: cbColors.zinc400
    }
  }, "Este grupo muscular no tiene cargas registradas todav\xEDa.")) : null, (() => {
    // Agrupar sesiones por semana
    const byWeek = {};
    logs.forEach(l => {
      const w = l.week_number;
      if (!byWeek[w]) byWeek[w] = {
        week: w,
        sessions: [],
        tonnage: 0
      };
      byWeek[w].sessions.push(l);
      (l.sets || []).forEach(s => {
        if (s.weight_kg && s.reps) byWeek[w].tonnage += s.weight_kg * s.reps;
      });
    });
    return Object.values(byWeek).sort((a, b) => b.week - a.week).map(wk => /*#__PURE__*/React.createElement("div", {
      key: wk.week
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 4px',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 800,
        fontSize: 13,
        color: cbColors.zinc600
      }
    }, "Semana ", wk.week), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc400
      }
    }, wk.sessions.length, wk.sessions.length !== 1 ? ' sesiones' : ' sesi\xF3n', " \xB7 ", (wk.tonnage / 1000).toFixed(1), " t tonelaje")), wk.sessions.map(l => {
      const isOpen = open === l.id;
      return /*#__PURE__*/React.createElement(Card, {
        key: l.id,
        pad: 14,
        onClick: () => setOpen(isOpen ? null : l.id),
        style: {
          marginBottom: 8
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer'
        }
      }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
        style: {
          fontWeight: 700,
          fontSize: 14
        }
      }, l.dayName || 'Sesión'), /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: 12,
          color: cbColors.zinc500,
          marginTop: 2
        }
      }, CB.fmtDate(l.date, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }), l.session_rpe ? ' · RPE ' + l.session_rpe : '', l.duration_min ? ' · ' + l.duration_min + ' min' : '')), /*#__PURE__*/React.createElement("span", {
        style: {
          color: cbColors.zinc400,
          fontSize: 13
        }
      }, isOpen ? '▲' : '▼')), isOpen ? /*#__PURE__*/React.createElement("div", {
        style: {
          marginTop: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }
      }, l.notes ? /*#__PURE__*/React.createElement("div", {
        style: {
          fontSize: 12.5,
          color: cbColors.zinc600,
          background: cbColors.zinc50,
          borderRadius: 10,
          padding: '8px 12px'
        }
      }, l.notes) : null, Object.entries(l.sets.reduce((acc, s) => {
        const k = s.exercise_id;
        (acc[k] = acc[k] || {
          name: s.exercises && s.exercises.name || s.exercise_id,
          sets: []
        }).sets.push(s);
        return acc;
      }, {})).map(([exId, ex]) => /*#__PURE__*/React.createElement("div", {
        key: exId,
        style: {
          borderTop: '1px solid ' + cbColors.zinc100,
          paddingTop: 8
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          fontWeight: 600,
          fontSize: 13
        }
      }, ex.name), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          marginTop: 4
        }
      }, ex.sets.map((s, i) => /*#__PURE__*/React.createElement("span", {
        key: i,
        style: {
          fontSize: 11.5,
          fontWeight: 600,
          padding: '3px 9px',
          borderRadius: 9999,
          background: cbColors.zinc100,
          color: cbColors.zinc700
        }
      }, "S", s.set_number, ": ", s.weight_kg ?? '—', "kg \xD7 ", s.reps ?? '—', s.rir != null ? ' · RIR ' + s.rir : '', s.velocity_ms != null ? ' · ' + s.velocity_ms + ' m/s' : '')))))) : null);
    })));
  })());
}

/* ── El plan de series en pantalla ──
   Se ve al momento, se guarda solo lo que cambió y se puede deshacer. Los guardados van en una sola fila (cbPlanCola): no se
   cruzan entre sí, y Programa y Analítica esperan a que terminen antes de leer. */
let cbPlanCola = Promise.resolve();
const sinCalentar = day => day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
function usePlan(program, coachId, groups) {
  const [data, setData] = React.useState(null); // { volumeTargets, dayPlan, weekTargets }
  const [estado, setEstado] = React.useState('');
  const [undos, setUndos] = React.useState([]);
  const [sinLeer, setSinLeer] = React.useState(''); // por qué no se pudo leer el plan
  const vivo = React.useRef(true), ahora = React.useRef(null), guardado = React.useRef(null), enFila = React.useRef(false), clave = React.useRef(null), cambios = React.useRef(0), fallo = React.useRef('');
  const ses = sesionesDe(program);
  const mostrar = d => { ahora.current = d; if (vivo.current) setData(d); };
  const cargar = async () => {
    for (;;) {
      await cbPlanCola;
      const n = cambios.current;
      const d = await window.CBS.getDosificacionData(program.id).catch(e => ({ error: e && e.message || 'revisa tu conexión' }));
      if (n !== cambios.current) continue; // se escribió algo mientras se leía: primero se guarda y se lee otra vez
      if (vivo.current) setSinLeer(d.error || '');
      if (d.error) return null;
      guardado.current = d;
      mostrar(d);
      return d;
    }
  };
  React.useEffect(() => {
    vivo.current = true;
    cargar();
    return () => { vivo.current = false; };
  }, [program.id]);
  const guardar = () => {
    if (enFila.current) return;
    enFila.current = true;
    setEstado('guardando');
    cbPlanCola = cbPlanCola.then(async () => {
      enFila.current = false;
      const d = ahora.current, b = guardado.current, ids = { program_id: program.id, patient_id: program.patient_id, coach_id: coachId };
      const celdas = Object.keys(d.dayPlan).flatMap(k => Object.keys(d.dayPlan[k]).filter(g => d.dayPlan[k][g] !== (b.dayPlan[k] || {})[g]).map(g => ({ ...ids, week_number: +k.split('-')[0], day_index: +k.split('-')[1], muscle_group: g, sets: d.dayPlan[k][g] })));
      const semanas = program.weeks.filter(w => (d.weekTargets[w.week] ?? null) !== (b.weekTargets[w.week] ?? null)).map(w => ({ id: w.id, target_sets: d.weekTargets[w.week] ?? null }));
      const metas = Object.keys(d.volumeTargets).filter(g => { const x = d.volumeTargets[g], y = b.volumeTargets[g]; return !y || x.priority !== y.priority || x.target_sets !== y.target_sets; });
      let res = celdas.length ? await window.CBS.upsertDayPlan(celdas) : { error: null };
      if (!res.error && semanas.length) res = await window.CBS.bulkUpdateWeeks(semanas);
      if (!res.error && metas.length) res = (await Promise.all(metas.map(g => { const t = d.volumeTargets[g], r = VOL_PRIORITY[t.priority]; return window.CBS.setVolumeTarget(program.id, program.patient_id, coachId, g, { priority: t.priority, min_sets: r.min, max_sets: r.max, target_sets: t.target_sets }); }))).find(r => r.error) || res;
      if (res.error) throw new Error(res.error);
      guardado.current = d;
      fallo.current = '';
      if (vivo.current && !enFila.current) setEstado('guardado');
    }).catch(e => {
      fallo.current = 'No se guardó: ' + (e && e.message || 'revisa tu conexión');
      if (vivo.current) setEstado(fallo.current);
    });
  };
  // Termina de guardar lo que esté en fila (y reintenta lo que falló). Regresa el error, si sigue.
  const alDia = async () => { if (fallo.current) guardar(); await cbPlanCola; return fallo.current; };
  const planDe = (g, d = ahora.current) => planDeMusculo(program, d.dayPlan, ses, g);
  const totalDe = (d, i) => groups.reduce((a, g) => a + sumaFila(planDe(g, d)[i]), 0);
  /* cambio = { planes: { músculo: matriz }, metas: { músculo: { priority, target_sets } }, semanas: { semana: total } }. Con la misma
     `llave` seguida (ir escribiendo 1 y luego 12), Deshacer regresa al principio. */
  const poner = (cambio, llave, sinUndo) => {
    const d = ahora.current, planes = cambio.planes || {};
    const antes = { planes: Object.fromEntries(Object.keys(planes).map(g => [g, planDe(g, d)])), metas: Object.fromEntries(Object.keys(cambio.metas || {}).map(g => [g, d.volumeTargets[g] || cambio.era && cambio.era[g]]).filter(x => x[1])), semanas: d.weekTargets };
    let dayPlan = d.dayPlan;
    Object.keys(planes).forEach(g => { dayPlan = ponerPlan(dayPlan, program, ses, g, antes.planes[g], planes[g]); });
    const n = { ...d, dayPlan, volumeTargets: { ...d.volumeTargets, ...cambio.metas } };
    // El objetivo de la semana sigue al total, salvo que el coach le haya puesto otro número
    n.weekTargets = cambio.semanas ? { ...d.weekTargets, ...cambio.semanas } : Object.fromEntries(Object.entries(d.weekTargets).map(([w, t]) => { const i = program.weeks.findIndex(x => x.week === +w); return [w, i >= 0 && t === totalDe(d, i) ? totalDe(n, i) : t]; }));
    if (!sinUndo && !(llave && llave === clave.current)) setUndos(l => [...l.slice(-19), antes]);
    clave.current = llave || null;
    cambios.current++;
    mostrar(n);
    guardar();
  };
  const deshacer = () => {
    const u = undos[undos.length - 1];
    if (!u) return;
    poner(u, null, true);
    setUndos(undos.slice(0, -1));
  };
  return { data, ses, estado, sinLeer, planDe, poner, deshacer, undos, alDia, cargar: () => { setUndos([]); clave.current = null; return cargar(); }, reintentar: guardar };
}
/* ── Dosificación + Periodización + Reparto por sesión (Supabase) ── */
function DTDosificacionSupa({
  program,
  coachId,
  onChanged,
  guia,
  onListo,
  verCompetencias
}) {
  const groups = VOL_GROUPS;
  const P = usePlan(program, coachId, groups);
  const data = P.data;
  const curWeek = Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal);
  const [view, setView] = React.useState('dia');
  const [week, setWeek] = React.useState(curWeek);
  const [err, setErr] = React.useState('');
  const [editCell, setEditCell] = React.useState(null); // {g, w} -- celda grupo×semana en edición (vista semanal)
  const [confirmClone, setConfirmClone] = React.useState(false); // modal propio en vez de window.confirm -- Chrome puede suprimir confirms nativos repetidos sin avisar
  const rirIni = React.useRef(false);
  const [fasesIni, setFasesIni] = React.useState(null); // fases propuestas por el aviso
  const [fasesOpen, setFasesOpen] = React.useState(!!guia); // propuesta de volumen por fases
  const [genOpen, setGenOpen] = React.useState(false); // armar las sesiones con la receta
  const [receta, setReceta] = React.useState(leerReceta);
  const toggleFrac = () => { const r = { ...leerReceta(), verFrac: !receta.verFrac }; setReceta(r); try { localStorage.setItem('cb_receta_sesion', JSON.stringify(r)); } catch (e) {} };
  const [passOpen, setPassOpen] = React.useState(false); // pasar las series del plan a los ejercicios
  const [alcance, setAlcance] = React.useState('adelante'); // a qué semanas llega lo que se cambia en la tabla
  const [alcanceCelda, setAlcanceCelda] = React.useState('semana'); // lo mismo, al tocar una semana en "Por semana"
  const [movido, setMovido] = React.useState(null); // último músculo que cambió, para decir cómo quedó
  const [pasado, setPasado] = React.useState(null); // { texto, op } de lo último que se pasó a los ejercicios
  const foto = React.useRef(null);
  const [interes, setInteres] = React.useState(null); // qué quiere trabajar, según su expediente; la ventana lo espera
  React.useEffect(() => {
    let vivo = true;
    setInteres(null);
    cargarInteres(program.patient_id).then(i => vivo && setInteres(i));
    return () => { vivo = false; };
  }, [program.id]);
  if (P.sinLeer) return React.createElement(Card, null, React.createElement("div", { role: 'alert', style: { padding: 20, textAlign: 'center', fontSize: 14, lineHeight: 1.5 } }, 'No se pudo leer el plan de series: ' + P.sinLeer + '. No se cambió nada.', React.createElement("div", { style: { marginTop: 12 } }, React.createElement(Btn, { variant: 'outline', onClick: P.cargar }, 'Reintentar'))));
  if (!data) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  const weeks = program.weeks.map(w => w.week);
  const ses = P.ses;
  // El plan por músculo, semana y sesión. Lo que no tiene número planeado toma las series de sus ejercicios.
  const planes = Object.fromEntries(groups.map(g => [g, P.planDe(g, data)]));
  const puestos = Object.fromEntries(groups.map(g => [g, planDeMusculo(program, {}, ses, g)])); // series que ya llevan los ejercicios
  const semanaDe = w => program.weeks.findIndex(x => x.week === w);
  const weekVol = (w, g) => semanaDe(w) < 0 ? 0 : sumaFila(planes[g][semanaDe(w)]);
  const weekTotal = {};
  weeks.forEach(w => weekTotal[w] = groups.reduce((a, g) => a + weekVol(w, g), 0));
  const weekTotalData = weeks.map(w => ({
    x: 'S' + w,
    y: weekTotal[w]
  }));
  const programTotal = Object.values(weekTotal).reduce((a, b) => a + b, 0);
  const avgWeek = Math.round(programTotal / (weeks.length || 1));
  const curTotal = weekTotal[week] || 0,
    prevTotal = weekTotal[week - 1];
  function targetOf(g) {
    const t = data.volumeTargets[g];
    if (t) return {
      priority: VOL_PRIORITY[t.priority] ? t.priority : '—',
      target: t.target_sets
    };
    const prog = sumaFila(puestos[g][0] || []);
    return {
      priority: prog >= 18 ? 'Máxima' : prog >= 12 ? 'Primaria' : prog >= 6 ? 'Secundaria' : prog >= 2 ? 'Terciaria' : prog >= 1 ? 'Mantenimiento' : '—',
      target: null
    };
  }
  // Sin ninguna prioridad guardada ni series puestas, la ventana abre con lo que el cliente marcó en su expediente
  const delExpediente = program.goal !== 'rendimiento' && !!(interes && interes.prioridades) && !Object.keys(data.volumeTargets).length && groups.every(g => targetOf(g).priority === '—');
  const phaseOf = w => {
    const wkObj = program.weeks.find(x => x.week === w);
    return wkObj && wkObj.phase || '';
  };
  const hoyI = Math.max(0, semanaDe(curWeek));
  const fases = weeks.map(phaseOf);
  const reglas = reglasDelPlan({ groups, ses, base: planes, hoy: hoyI });
  const borrador = reglas.inicial(fases, fases, g => targetOf(g).priority);
  const metaDe = (priority, target_sets) => ({ priority, target_sets });
  // Al entrar a una casilla se guarda cómo estaba: escribir "12" se calcula desde ahí, no desde el 1.
  const entrar = g => { foto.current = { g, n: (foto.current ? foto.current.n : 0) + 1, m: planes[g], r: borrador.rows[g], vacio: reglas.vacio(planes[g]) }; };
  /* Cambia las series de un músculo desde la semana que se ve. cambio = { total } (Objetivo) o { di, v } (un día). Las semanas
     que siguen se mueven igual, como en "Prioridades y volumen"; una semana que ya pasó solo se cambia sola. */
  const mover = (g, w, cambio, alc) => {
    if (!foto.current || foto.current.g !== g) entrar(g);
    const f = foto.current, i = semanaDe(w), seguir = alc === 'adelante' && i >= hoyI;
    let usa;
    if (cambio.total && !sumaFila(f.m[i]) && (f.vacio || !f.r.days.length)) {
      usa = reglas.escogerDias(borrador, g, { ...f.r, start: cambio.total });
      if (!usa.length) usa = diasPara(ses.map((s, k) => k).filter(k => ses[k].tipo !== 'deporte'), f.r.priority, cambio.total, ses.map((s, k) => groups.reduce((a, x) => a + (planes[x][i][k] || 0), 0)));
    }
    const m = cambiarSeries(f.m, i, cambio, reglas.opciones(borrador, f.r, { seguir, usa }));
    const t = targetOf(g);
    P.poner({ planes: { [g]: m }, metas: cambio.total != null ? { [g]: metaDe(t.priority, cambio.total) } : {}, era: { [g]: metaDe(t.priority, sumaFila(f.m[i])) } }, g + '|' + w + '|' + (cambio.di ?? 'total') + '|' + f.n);
    setMovido({ g, desde: i, hasta: seguir ? weeks.length - 1 : i });
  };
  const setPriority = (g, k) => {
    const r = reglas.conPrioridad(borrador, g, k);
    P.poner({ planes: k === '—' ? {} : { [g]: r.m }, metas: { [g]: metaDe(k, r.start) }, era: { [g]: metaDe(targetOf(g).priority, sumaFila(planes[g][hoyI])) } });
    setMovido({ g, desde: hoyI, hasta: weeks.length - 1 });
  };
  const weekTargetOf = w => data.weekTargets[w] != null ? data.weekTargets[w] : weekTotal[w];
  const setWeekTarget = (w, v) => P.poner({ semanas: { ...data.weekTargets, [w]: v } }, 'semana|' + w);
  const cyclePhase = w => {
    const cur = phaseOf(w);
    const orden = fasesPara(verCompetencias, cur);
    const next = orden[orden.indexOf(cur) + 1] || ''; // sin fase = -1: empieza por la primera
    const wkObj = program.weeks.find(x => x.week === w);
    if (!wkObj) return;
    wkObj.phase = next; // refleja de inmediato en pantalla
    window.CBS.setWeekMeta(wkObj.id, {
      phase: next || null
    }).then(res => {
      if (res.error) setErr(res.error);
      onChanged();
    });
  };
  const macroFaseOf = w => {
    const wkObj = program.weeks.find(x => x.week === w);
    return wkObj && wkObj.macroFase || '';
  };
  const setMacroFase = (w, value) => {
    const wkObj = program.weeks.find(x => x.week === w);
    if (!wkObj) return;
    wkObj.macroFase = value; // refleja de inmediato en pantalla
    window.CBS.setWeekMeta(wkObj.id, {
      macro_fase: value || null
    }).then(res => {
      if (res.error) setErr(res.error);
      onChanged();
    });
  };
  const setLevel = lv => {
    program.level = lv;
    window.CBS.setProgramMeta(program.id, {
      level: lv
    }).then(res => {
      if (res.error) setErr(res.error);
      onChanged();
    });
  };
  const periodize = () => {
    const n = weeks.length;
    const patches = [];
    const fases = fasesSugeridas(n, showsPerfTools(program));
    weeks.forEach((w, i) => {
      const ph = fases[i];
      const wkObj = program.weeks.find(x => x.week === w);
      if (wkObj) {
        wkObj.phase = ph;
        patches.push({
          id: wkObj.id,
          phase: ph
        });
      }
    });
    window.CBS.bulkUpdateWeeks(patches).then(res => {
      if (res.error) setErr(res.error);
      onChanged();
    });
  };
  const wk = program.weeks.find(x => x.week === week) || program.weeks[0];
  const wi = semanaDe(wk.week);
  const sesDe = day => ses.findIndex(s => s.k === day.dayIndex);
  // Alerta de volumen POR SESIÓN (distinta de Primaria/Secundaria/Terciaria, que es por semana):
  // 6-8 series/grupo/sesión es lo recomendado; 9+ empieza a generar demasiada fatiga; menos de 6 es poco.
  const isDarkTheme = cbColors.cardBg !== '#fff';
  const sessionAlert = v => {
    if (!v) return null;
    if (v >= 9) return {
      bg: cbColors.red100,
      fg: cbColors.red700,
      label: 'Alto — riesgo de fatiga excesiva'
    };
    if (v >= 6) return {
      bg: isDarkTheme ? '#4A2A0F' : '#FFEDD5',
      fg: cbColors.orange,
      label: 'Recomendado (6–8/sesi\xF3n)'
    };
    return {
      bg: cbColors.amber100,
      fg: cbColors.amber700,
      label: 'Bajo — pocas series para la sesi\xF3n'
    };
  };
  const propagate = () => {
    if (wi >= weeks.length - 1) {
      setErr('La Semana ' + week + ' ya es la última del programa, no hay semanas siguientes.');
      return;
    }
    setConfirmClone(true);
  };
  // Las mismas series en cada sesión; una semana que no tenga esa sesión se queda sin ella.
  const doPropagate = () => {
    setConfirmClone(false);
    P.poner({ planes: Object.fromEntries(groups.map(g => [g, planes[g].map((f, i) => i <= wi ? f : f.map((v, k) => v == null ? null : planes[g][wi][k] || 0))])) });
    setMovido(null);
  };
  const changeSplit = splitName => {
    const names = SPLIT_TEMPLATES[splitName] || SPLIT_TEMPLATES['Personalizado'];
    program.split = splitName;
    program.weeks.forEach(wkx => wkx.days.forEach((day, i) => {
      day.name = names[i] || 'Día ' + (i + 1);
    }));
    window.CBS.setProgramMeta(program.id, {
      split: splitName
    }).then(res => {
      if (res.error) setErr(res.error);
    });
    window.CBS.renameProgramDays(program.id, program.weeks.map(w => w.id), names).then(res => {
      if (res.error) setErr(res.error);
      onChanged();
    });
  };
  const indWeek = receta.verFrac ? seriesIndirectas(wk.days.flatMap(d => d.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento').map(dx => ({ id: dx.exerciseId, sets: dx.sets, parcial: esParcial(dx.notes) }))), receta.indirecta) : {};
  // Lo que falta para que los ejercicios lleven el plan
  const comp = seriesPorPasar(program, groups, curWeek, data.dayPlan);
  const deshacerPasado = async () => {
    const r = await window.CBS.editarEjercicios(pasado.op);
    setPasado(r.error ? { texto: 'No se pudo deshacer: ' + r.error } : null);
    onChanged();
  };
  const cell = (v, max) => /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'inline-block',
      minWidth: 28,
      padding: '3px 0',
      borderRadius: 8,
      fontWeight: 700,
      fontSize: 12.5,
      background: v ? `rgba(113,113,122,${0.12 + 0.45 * v / (max || 1)})` : 'transparent',
      color: v ? cbColors.zinc900 : cbColors.zinc300
    }
  }, v || '·');
  const th = (txt, extra) => /*#__PURE__*/React.createElement("th", {
    key: txt,
    style: {
      textAlign: 'center',
      padding: '10px 6px',
      fontSize: 10.5,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      letterSpacing: '0.03em',
      ...extra
    }
  }, txt);
  const roleCoverageForDay = day => {
    const budget = day.exerciseBudget;
    if (!budget || !ROLE_TEMPLATE[budget]) return null;
    const template = ROLE_TEMPLATE[budget];
    const rows = ROLE_ORDER.map(r => ({
      role: r,
      planned: template[r],
      actual: day.exercises.filter(dx => COUNTABLE_PILLARS.includes(dx.pillar) && dx.role === r).length
    }));
    return {
      budget,
      rows,
      total: rows.reduce((a, r) => a + r.actual, 0),
      allDone: rows.every(r => r.actual >= r.planned)
    };
  };
  const setExerciseBudgetFor = async (day, v) => {
    const n = v ? parseInt(v) : null;
    await window.CBS.setDayMeta(day.id, {
      exercise_budget: n
    });
    onChanged();
  };
  // Antes solo "hibrido" veía pilares/roles aquí -- un programa 100%
  // "Alto rendimiento" (rendimiento) también debe verlos, y para ESE caso
  // son TODOS los días (no solo los marcados "preparación física" en
  // Calendario, que es un matiz que solo aplica a híbrido).
  const perfDays = program.goal === 'rendimiento' ? wk.days : program.goal === 'hibrido' ? wk.days.filter(d => d.sessionType === 'preparacion_fisica') : [];
  const perfVol = PERF_VOL_PILLARS.map(pillar => {
    let sesiones = 0, series = 0, contactos = 0;
    wk.days.forEach(day => {
      const dxs = day.exercises.filter(dx => dx.pillar === pillar);
      if (dxs.length) sesiones += 1;
      series += dxs.reduce((a, dx) => a + (dx.sets || 0), 0);
      contactos += pillarContactsForDay(day, pillar);
    });
    const range = PERF_FREQ_RANGE[pillar];
    const estado = sesiones < range.min ? 'bajo' : sesiones > range.max ? 'alto' : 'ok';
    const cap = PERF_WEEK_CAP[pillar];
    const sobreTope = cap != null && contactos > cap;
    return { pillar, sesiones, series, contactos, range, estado, cap, sobreTope };
  });
  const perfVolTable = (program.goal === 'rendimiento' || program.goal === 'hibrido') ? /*#__PURE__*/React.createElement(Card, {
    style: { marginBottom: 14 }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Volumen semanal · pliométricos / balísticos"),
    /*#__PURE__*/React.createElement("p", {
      style: { fontSize: 12, color: cbColors.zinc500, marginBottom: 10 }
    }, "Sesiones con al menos 1 ejercicio de ese pilar esta semana (Semana " + week + "), contra la frecuencia recomendada. Contactos/lanzamientos = series × repeticiones (aproximado -- las repeticiones se guardan como texto libre)."),
    perfVol.map(row => /*#__PURE__*/React.createElement("div", {
      key: row.pillar,
      style: { display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid ' + cbColors.zinc100, flexWrap: 'wrap' }
    },
      /*#__PURE__*/React.createElement("span", { style: { fontWeight: 700, fontSize: 13, width: 110 } }, PILLAR_LABEL[row.pillar]),
      /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 9999,
          background: row.estado === 'ok' ? cbColors.ok50 : cbColors.amber100,
          color: row.estado === 'ok' ? cbColors.ok700 : cbColors.amber700
        }
      }, row.sesiones, "/sem (recomendado ", row.range.min, "-", row.range.max, ")"),
      /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 9999,
          background: row.sobreTope ? cbColors.red100 : cbColors.zinc50,
          color: row.sobreTope ? cbColors.red700 : cbColors.zinc600
        }
      }, "~", Math.round(row.contactos), row.pillar === 'pliometria' ? ' contactos' : ' lanzamientos', row.cap != null ? ' (tope ' + row.cap + '/sem)' : ''),
      /*#__PURE__*/React.createElement("span", { style: { fontSize: 11.5, color: cbColors.zinc500 } }, row.series, " series totales")
    ))
  ) : null;
  const perfSection = (program.goal === 'hibrido' || program.goal === 'rendimiento') ? /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14,
      border: '1.5px solid ' + cbColors.violet600
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Pilares y roles — días de preparación física"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      marginBottom: 12
    }
  }, "Esto complementa la tabla de arriba (que es por grupo muscular) con el modelo de rendimiento — presupuesto de ejercicios y rol en la sesión — para los días que marcaste como “preparación física” en el Calendario, en la Semana " + week + "."), !perfDays.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc400
    }
  }, "Ningún día de esta semana está marcado como “preparación física” en el Calendario todavía.") : perfDays.map(day => {
    const rc = roleCoverageForDay(day);
    return /*#__PURE__*/React.createElement("div", {
      key: day.id,
      style: {
        marginBottom: 12,
        paddingBottom: 12,
        borderBottom: '1px dashed ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        fontSize: 13
      }
    }, day.name), /*#__PURE__*/React.createElement(Select, {
      value: day.exerciseBudget ?? '',
      onChange: e => setExerciseBudgetFor(day, e.target.value),
      options: [['', 'Sin presupuesto'], [3, '3 · mínimo'], [5, '5 · medio'], [7, '7 · mucho tiempo']],
      style: {
        fontSize: 11,
        padding: '2px 6px',
        width: 'auto'
      }
    }), rc ? ROLE_ORDER.map(r => /*#__PURE__*/React.createElement("span", {
      key: r,
      style: {
        fontSize: 10.5,
        fontWeight: 700,
        padding: '2px 8px',
        borderRadius: 9999,
        background: rc.rows.find(x => x.role === r).actual >= rc.rows.find(x => x.role === r).planned ? cbColors.ok50 : cbColors.amber100,
        color: rc.rows.find(x => x.role === r).actual >= rc.rows.find(x => x.role === r).planned ? cbColors.ok700 : cbColors.amber700
      }
    }, ROLE_LABEL[r], " ", rc.rows.find(x => x.role === r).actual, "/", rc.rows.find(x => x.role === r).planned)) : null));
  })) : null;
  const mainContent = /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, program.goal === 'rendimiento' ? null : React.createElement(PasosPrograma, {
    delExpediente, prioridades: groups.filter(g => targetOf(g).priority !== '—').length, semana: curWeek, series: weekTotal[curWeek] || 0, comp, puestos: groups.some(g => puestos[g].slice(hoyI).some(sumaFila)),
    onPrioridades: () => setFasesOpen(true), onGenerar: () => setGenOpen(true), onPasar: () => setPassOpen(true), onPrograma: onListo
  }), program.goal === 'rendimiento' ? null : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Stat, {
    icon: 'peso',
    value: programTotal,
    label: 'Series totales · ' + weeks.length + ' sem'
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'calendario',
    value: avgWeek,
    label: "Promedio por semana"
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'meta',
    value: curTotal,
    label: 'Series semana ' + week,
    delta: prevTotal != null ? (curTotal >= prevTotal ? '+' : '') + (curTotal - prevTotal) + ' vs sem ' + (week - 1) : null
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'progreso',
    value: weeks.length > 1 && weekTotal[1] ? (weekTotal[weeks.length - 1] >= weekTotal[1] ? '+' : '') + Math.round((weekTotal[weeks.length - 1] / weekTotal[1] - 1) * 100) + '%' : '—',
    label: "Volumen sem. final vs 1"
  })), /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 22,
      flexWrap: 'wrap',
      alignItems: 'flex-end'
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: 6
    }
  }, "Vista"), /*#__PURE__*/React.createElement(Tabs, {
    tabs: [{
      id: 'dia',
      label: 'Por día'
    }, {
      id: 'semana',
      label: 'Por semana'
    }],
    active: view,
    onChange: setView
  })), view === 'dia' ? /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: 6
    }
  }, "Split diario \xB7 nombra las sesiones (columnas)"), /*#__PURE__*/React.createElement(Select, {
    value: program.split,
    onChange: e => changeSplit(e.target.value),
    options: Object.keys(SPLIT_TEMPLATES),
    style: {
      width: 230
    }
  })) : null)), /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: 0
    }
  }, "Periodizaci\xF3n del mesociclo"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      letterSpacing: '0.03em'
    }
  }, "Nivel"), ['P', 'I', 'A'].map(lv => /*#__PURE__*/React.createElement("button", {
    key: lv,
    onClick: () => setLevel(lv),
    title: LEVELS[lv],
    style: {
      padding: '5px 11px',
      borderRadius: 9,
      border: '1px solid ' + (program.level === lv ? cbColors.sel : cbColors.zinc200),
      background: program.level === lv ? cbColors.sel : cbColors.cardBg,
      color: program.level === lv ? '#fff' : cbColors.zinc600,
      fontWeight: 700,
      fontSize: 12,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, lv)), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    onClick: periodize
  }, "Periodizar"))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 10,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 12.5,
      padding: '8px 12px',
      borderRadius: 10
    }
  }, err, " ", /*#__PURE__*/React.createElement("button", {
    onClick: () => setErr(''),
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.red700,
      fontWeight: 700,
      cursor: 'pointer',
      marginLeft: 6
    }
  }, "\u2715")) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      overflowX: 'auto',
      paddingBottom: 4
    }
  }, weeks.map(w => {
    const ph = phaseOf(w);
    const col = PHASE_COLOR[ph];
    const rir = ph ? RIR_BY_PHASE[ph][program.level] : null;
    return /*#__PURE__*/React.createElement("button", {
      key: w,
      onClick: () => cyclePhase(w),
      title: "Clic para cambiar la fase de esta semana",
      style: {
        flexShrink: 0,
        minWidth: 88,
        padding: '8px 6px',
        borderRadius: 12,
        border: '1px solid ' + col,
        background: ph ? col + '18' : cbColors.cardBg,
        cursor: 'pointer',
        fontFamily: 'inherit',
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12.5,
        fontWeight: 800,
        color: cbColors.zinc700
      }
    }, "Semana ", w), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        fontWeight: 800,
        color: col,
        marginTop: 3,
        letterSpacing: '0.03em'
      }
    }, (showsPerfTools(program) ? PHASE_ABBR_PERF : PHASE_ABBR)[ph]), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 9.5,
        color: cbColors.zinc400,
        marginTop: 1
      }
    }, (showsPerfTools(program) ? PHASE_LABEL_PERF : PHASE_LABEL)[ph]), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10,
        color: cbColors.zinc500,
        marginTop: 2
      }
    }, rir ? 'RIR ' + rir : ''));
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      marginTop: 8
    }
  }, "Clic en una semana para cambiar su fase \xB7 ", /*#__PURE__*/React.createElement("b", null, "Periodizar"), " propone la estructura (", showsPerfTools(program) ? "introducci\u00f3n \u2192 acumulaci\u00f3n \u2192 impacto \u2192 descarga" : "introducci\u00f3n \u2192 acumulaci\u00f3n \u2192 mantenimiento \u2192 descarga", "). El ", /*#__PURE__*/React.createElement("b", null, "RIR objetivo"), " es el sugerido por fase y nivel.")), PHASE_GUIDELINE[phaseOf(week)] ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11.5, color: cbColors.red700, background: cbColors.red100, borderRadius: 10, padding: '8px 12px', marginBottom: 10, lineHeight: 1.6 }
  }, verCompetencias ? PHASE_GUIDELINE[phaseOf(week)] : 'La semana ' + week + ' quedó como "' + PHASE_LABEL[phaseOf(week)] + '", que es de preparación física. Tócala arriba para cambiarla.') : !showsPerfTools(program) && PHASE_GUIDELINE_HIP[phaseOf(week)] ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 13, color: cbColors.zinc600, background: cbColors.zinc50, borderRadius: 10, padding: '10px 12px', lineHeight: 1.5 }
  }, "Semana ", week, ". ", PHASE_GUIDELINE_HIP[phaseOf(week)]) : null, verCompetencias ? /*#__PURE__*/React.createElement(MacroFaseCard, {
    program: program,
    weeks: weeks,
    selectedWeek: week,
    macroFaseOf: macroFaseOf,
    setMacroFase: setMacroFase,
    onChanged: onChanged
  }) : null, view === 'dia' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      overflowX: 'auto',
      paddingBottom: 4
    }
  }, program.weeks.map(x => /*#__PURE__*/React.createElement("button", {
    key: x.week,
    onClick: () => setWeek(x.week),
    style: {
      flexShrink: 0,
      minWidth: 38,
      height: 38,
      borderRadius: 11,
      border: '1px solid ' + (x.week === week ? cbColors.sel : cbColors.zinc200),
      background: x.week === week ? cbColors.sel : cbColors.cardBg,
      color: x.week === week ? '#fff' : cbColors.zinc600,
      fontWeight: 700,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, x.week))), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: propagate
  }, 'Clonar a las semanas siguientes'), program.goal === 'rendimiento' ? /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: () => setGenOpen(true)
  }, 'Generar programa') : /*#__PURE__*/React.createElement("label", {
    style: { display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }
  }, /*#__PURE__*/React.createElement("input", { type: 'checkbox', checked: receta.verFrac, onChange: toggleFrac, style: { width: 20, height: 20 } }), 'Ver series fraccionadas')), receta.verFrac && program.goal !== 'rendimiento' ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600, background: cbColors.zinc50, borderRadius: 10, padding: '9px 12px' }
  }, 'En "En ejercicios" ves directas más indirectas. Las indirectas salen de los ejercicios ya puestos en la semana ' + week + ' y cuentan ' + ({ 1: 'completas', 0.5: 'a la mitad', 0: 'nada' }[receta.indirecta] || 'x' + receta.indirecta) + '. "En rango" y la eficiencia usan ese total.') : null, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 12.5,
      padding: '8px 12px',
      borderRadius: 10
    }
  }, err, " ", /*#__PURE__*/React.createElement("button", {
    onClick: () => setErr(''),
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.red700,
      fontWeight: 700,
      cursor: 'pointer',
      marginLeft: 6
    }
  }, "\u2715")) : null, program.goal === 'rendimiento' ? /*#__PURE__*/React.createElement(React.Fragment, null, perfVolTable, perfSection) : /*#__PURE__*/React.createElement(React.Fragment, null, React.createElement(GuiaLimites, { contadores: true, cuenta: k => groups.filter(g => targetOf(g).priority === k).length }), (() => {
    const h = React.createElement;
    const paso = wi < hoyI;
    const serie = n => n + (n === 1 ? ' serie' : ' series');
    const nums = movido ? planes[movido.g].slice(movido.desde, movido.hasta + 1).map(sumaFila) : [];
    const tramo = movido ? movido.desde === movido.hasta ? 'en la S' + weeks[movido.desde] : 'de la S' + weeks[movido.desde] + ' a la S' + weeks[movido.hasta] : '';
    const quedo = !movido ? '' : nums.every(n => n === nums[0]) ? movido.g + ': ' + serie(nums[0]) + ' ' + tramo + '.' : movido.g + ', series ' + tramo + ': ' + nums.join(', ') + '.';
    const fallo = /^No se/.test(P.estado);
    return h("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', fontSize: 13.5 } }, h("label", { style: { display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontWeight: 600 } }, 'Lo que cambies en la tabla se aplica a', h(Select, {
      value: paso ? 'semana' : alcance, 'aria-label': 'A qué semanas se aplica lo que cambies en la tabla', onChange: e => setAlcance(e.target.value), options: (paso ? ['semana'] : ['adelante', 'semana']).map(k => [k, ALCANCE_LABEL[k]]), style: { width: 235, minHeight: 44, padding: '6px 10px', fontSize: 13.5 }
    })), h(Btn, { size: 'sm', variant: 'outline', disabled: !P.undos.length, onClick: () => { P.deshacer(); setMovido(null); }, style: { minHeight: 44 } }, 'Deshacer'), h("span", { role: 'status', style: { flex: '1 1 220px', lineHeight: 1.45, color: fallo ? cbColors.red700 : cbColors.zinc600 } }, fallo ? P.estado + ' ' : [quedo, P.estado === 'guardando' ? 'Guardando…' : P.estado ? 'Guardado.' : ''].filter(Boolean).join(' '), fallo ? h(Btn, { size: 'sm', variant: 'outline', onClick: P.reintentar }, 'Reintentar') : null));
  })(), comp.difieren.length || pasado ? React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', fontSize: 13.5, lineHeight: 1.45, borderRadius: 10, padding: '8px 12px', background: comp.difieren.length ? cbColors.amber100 : cbColors.ok50, color: comp.difieren.length ? cbColors.amber700 : cbColors.ok700 } }, React.createElement("span", { style: { flex: '1 1 240px' } }, comp.difieren.length ? 'Los ejercicios todavía llevan otras series en ' + enLista([...new Set(comp.difieren.map(x => x.g))]) + '. Tu cliente ve las de los ejercicios.' : pasado.texto), comp.difieren.length ? React.createElement(Btn, { size: 'sm', onClick: () => setPassOpen(true), style: { minHeight: 44 } }, 'Pasar series a los ejercicios') : pasado.op ? React.createElement(Btn, { size: 'sm', variant: 'outline', onClick: deshacerPasado, style: { minHeight: 44 } }, 'Deshacer en los ejercicios') : null) : null, /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12.5,
      minWidth: 700
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.zinc50
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'left',
      padding: '10px 14px',
      fontSize: 11,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      position: 'sticky',
      left: 0,
      zIndex: 1,
      background: cbColors.zinc50
    }
  }, "Grupo muscular"), /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'left',
      padding: '10px 8px',
      fontSize: 11,
      color: cbColors.zinc500,
      textTransform: 'uppercase'
    }
  }, "Prioridad"), th('Objetivo'), wk.days.map(day => th(day.name)), th('En ejercicios', {
    color: cbColors.zinc700
  }), th('Estado'))), /*#__PURE__*/React.createElement("tbody", null, groups.map(g => {
    const t = targetOf(g);
    const fila = planes[g][wi];
    const prog = sumaFila(fila);
    const hay = sumaFila(puestos[g][wi]);
    const indG = receta.verFrac ? indWeek[g] || 0 : 0;
    const rng = VOL_PRIORITY[t.priority];
    const cuenta = prog + indG;
    const ok = rng.max === 0 ? null : cuenta < rng.min ? 'under' : cuenta > rng.max ? 'over' : 'ok';
    const gap = ok === 'under' ? rng.min - cuenta : ok === 'over' ? cuenta - rng.max : 0;
    // Abajo del rango a propósito: está en descarga, o llega en una semana que sigue
    const llega = ok !== 'under' || !prog ? -1 : weeks.findIndex((w, i) => i > wi && !esSuave(fases[i]) && sumaFila(planes[g][i]) + indG >= rng.min);
    const distinto = wk.days.some(day => { const k = sesDe(day); return !day.done && puestos[g][wi][k] > 0 && puestos[g][wi][k] !== fila[k]; });
    return /*#__PURE__*/React.createElement("tr", {
      key: g
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '8px 14px',
        fontWeight: 700,
        borderBottom: '1px solid ' + cbColors.zinc100,
        position: 'sticky',
        left: 0,
        zIndex: 1,
        background: cbColors.cardBg
      }
    }, g), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '6px 8px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement(Select, {
      value: t.priority,
      'aria-label': 'Prioridad de ' + g,
      onChange: e => setPriority(g, e.target.value),
      options: Object.keys(VOL_PRIORITY),
      style: {
        padding: '5px 8px',
        fontSize: 12,
        width: 128
      }
    })), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '6px 8px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement(CeldaSeries, {
      valor: prog,
      etiqueta: 'Objetivo de ' + g,
      ancho: 54,
      onEntrar: () => entrar(g),
      onCambio: v => mover(g, wk.week, { total: v }, alcance)
    }), rng.max > 0 ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        color: cbColors.zinc400,
        marginTop: 3,
        fontWeight: 600
      }
    }, "ref. ", rng.min, "\u2013", rng.max) : null, (() => {
      const et = efficiencyTier(prog + indG);
      return et ? /*#__PURE__*/React.createElement("div", {
        title: et.label,
        style: {
          fontSize: 10,
          color: cbColors.zinc400,
          marginTop: 2,
          cursor: 'default'
        }
      }, "efic. ", /*#__PURE__*/React.createElement("b", null, et.short)) : null;
    })()), wk.days.map(day => /*#__PURE__*/React.createElement("td", {
      key: day.id,
      style: {
        textAlign: 'center',
        padding: '5px 3px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, (() => {
      const k = sesDe(day);
      const v = fila[k] || 0;
      const al = sessionAlert(v);
      return /*#__PURE__*/React.createElement(CeldaSeries, {
        valor: v,
        etiqueta: g + ' en ' + day.name,
        titulo: al ? al.label : undefined,
        ancho: 42,
        onEntrar: () => entrar(g),
        onCambio: n => mover(g, wk.week, { di: k, v: n }, alcance),
        estilo: {
          padding: '5px 2px',
          fontSize: 13,
          fontWeight: al ? 700 : 400,
          ...(al ? { background: al.bg, color: al.fg } : {})
        }
      });
    })())), /*#__PURE__*/React.createElement("td", {
      title: hay ? distinto ? 'Los ejercicios no llevan las series de tu tabla' : undefined : prog ? 'Sin ejercicios todavía' : undefined,
      style: {
        textAlign: 'center',
        padding: '7px 8px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 800,
        color: distinto ? cbColors.amber700 : hay ? undefined : cbColors.zinc400
      }
    }, hay || (indG ? 0 : '—'), distinto ? /*#__PURE__*/React.createElement("div", { style: { fontSize: 11, fontWeight: 700 } }, 'distinto') : null, indG ? /*#__PURE__*/React.createElement("div", { style: { fontSize: 12, fontWeight: 600, color: cbColors.zinc500, whiteSpace: 'nowrap' } }, '+ ' + indG + ' = ' + (hay + indG)) : null), /*#__PURE__*/React.createElement("td", {
      style: {
        textAlign: 'center',
        padding: '7px 12px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, ok === 'ok' ? /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "En rango") : ok === 'under' ? esSuave(fases[wi]) && prog ? /*#__PURE__*/React.createElement(Badge, {
      tone: "neutral"
    }, "Descarga") : llega > 0 ? /*#__PURE__*/React.createElement(Badge, {
      tone: "neutral"
    }, "Llega en S", weeks[llega]) : /*#__PURE__*/React.createElement(Badge, {
      tone: "warning"
    }, "\u25BC faltan ", gap) : ok === 'over' ? /*#__PURE__*/React.createElement(Badge, {
      tone: "accent"
    }, "\u25B2 +", gap) : /*#__PURE__*/React.createElement(Badge, {
      tone: "neutral"
    }, "\u2014")));
  })), /*#__PURE__*/React.createElement("tfoot", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.zinc50,
      fontWeight: 800
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '10px 14px',
      position: 'sticky',
      left: 0,
      background: cbColors.zinc50
    }
  }, "TOTAL SEMANA ", week), /*#__PURE__*/React.createElement("td", null), /*#__PURE__*/React.createElement("td", {
    style: {
      textAlign: 'center',
      padding: '10px 8px',
      color: cbColors.emerald700
    }
  }, weekTotal[wk.week]), wk.days.map(day => /*#__PURE__*/React.createElement("td", {
    key: day.id,
    style: {
      textAlign: 'center',
      padding: '10px 6px',
      color: cbColors.emerald700,
      fontWeight: 800
    }
  }, groups.reduce((a, g) => a + (planes[g][wi][sesDe(day)] || 0), 0))), /*#__PURE__*/React.createElement("td", {
    style: {
      textAlign: 'center',
      padding: '10px 8px'
    }
  }, groups.reduce((a, g) => a + sumaFila(puestos[g][wi]), 0) || '—'), /*#__PURE__*/React.createElement("td", null))))))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      lineHeight: 1.55,
      color: cbColors.zinc500,
      padding: '0 4px'
    }
  }, /*#__PURE__*/React.createElement("b", null, "Objetivo"), " es la suma de los d\xEDas de esa semana: si lo cambias, se reparte en sus d\xEDas; si cambias un d\xEDa, se suma solo. Es el mismo n\xFAmero que ves en ", /*#__PURE__*/React.createElement("b", null, "Prioridades y volumen"), ". ", /*#__PURE__*/React.createElement("b", null, "En ejercicios"), " es lo que ya llevan los ejercicios, que es lo que ve tu cliente. Las columnas son las sesiones de tu split (c\xE1mbialo en ", /*#__PURE__*/React.createElement("b", null, "Split diario"), " arriba)."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 14,
      flexWrap: 'wrap',
      fontSize: 11.5,
      color: cbColors.zinc500,
      padding: '0 4px 4px 4px'
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.amber700
    }
  }, "●"), " <6/sesi\xF3n — poco"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.orange
    }
  }, "●"), " 6–8/sesi\xF3n — recomendado"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.red700
    }
  }, "●"), " 9+/sesi\xF3n — mucha fatiga")), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc400,
      padding: '2px 4px 8px 4px',
      borderTop: '1px dashed ' + cbColors.zinc100,
      marginTop: 2
    }
  }, /*#__PURE__*/React.createElement("b", null, "Objetivo"), " = series/semana por grupo — eficiencia volum\xE9trica (Pelland et al. 2026, Sports Med): ", EFFICIENCY_TIERS.map((t, i) => {
    const prevMax = i > 0 ? EFFICIENCY_TIERS[i - 1].max : 0;
    const range = t.max === Infinity ? prevMax + 1 + '+' : i === 0 ? '≤' + t.max : prevMax + 1 + '–' + t.max;
    return /*#__PURE__*/React.createElement("span", {
      key: t.short,
      title: t.label
    }, i > 0 ? ' · ' : '', /*#__PURE__*/React.createElement("b", null, t.short), " ", range);
  }))) : /*#__PURE__*/React.createElement(React.Fragment, null, program.goal !== 'rendimiento' ? /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 16px 4px 16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: 0
    }
  }, "Progresi\xF3n de volumen semana a semana")), weeks.length >= 2 ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 16px 10px 16px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      letterSpacing: '0.04em',
      marginBottom: 4
    }
  }, "Tendencia \xB7 series totales por semana"), /*#__PURE__*/React.createElement(BarChart, {
    data: weekTotalData,
    height: 110
  })) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12.5,
      minWidth: 640
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.zinc50
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      textAlign: 'left',
      padding: '10px 14px',
      fontSize: 11,
      color: cbColors.zinc500,
      textTransform: 'uppercase',
      position: 'sticky',
      left: 0,
      background: cbColors.zinc50
    }
  }, "Grupo muscular"), weeks.map(w => th('S' + w, w === curWeek ? {
    color: cbColors.emerald700
  } : null)), th('Total', {
    color: cbColors.zinc700
  }))), /*#__PURE__*/React.createElement("tbody", null, groups.map(g => {
    const vals = weeks.map(w => weekVol(w, g));
    const max = Math.max(1, ...vals);
    const tot = vals.reduce((a, b) => a + b, 0);
    return /*#__PURE__*/React.createElement("tr", {
      key: g
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '8px 14px',
        fontWeight: 700,
        borderBottom: '1px solid ' + cbColors.zinc100,
        position: 'sticky',
        left: 0,
        background: cbColors.cardBg
      }
    }, g), vals.map((v, i) => /*#__PURE__*/React.createElement("td", {
      key: i,
      onClick: () => setEditCell({
        g,
        w: weeks[i]
      }),
      title: 'Clic para repartir las series de ' + g + ' entre los días de la Semana ' + weeks[i] + (efficiencyTier(v) ? ' \xB7 ' + efficiencyTier(v).label : ''),
      style: {
        textAlign: 'center',
        padding: '7px 4px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        cursor: 'pointer'
      }
    }, cell(v, max))), /*#__PURE__*/React.createElement("td", {
      style: {
        textAlign: 'center',
        padding: '7px 8px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 800
      }
    }, tot));
  })), /*#__PURE__*/React.createElement("tfoot", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.zinc50,
      fontWeight: 800
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '9px 14px',
      position: 'sticky',
      left: 0,
      background: cbColors.zinc50
    }
  }, "PROGRAMADO/sem"), weeks.map(w => /*#__PURE__*/React.createElement("td", {
    key: w,
    style: {
      textAlign: 'center',
      padding: '9px 4px',
      color: cbColors.emerald700
    }
  }, weekTotal[w])), /*#__PURE__*/React.createElement("td", {
    style: {
      textAlign: 'center',
      padding: '9px 8px',
      color: cbColors.emerald700
    }
  }, programTotal)), /*#__PURE__*/React.createElement("tr", {
    style: {
      background: cbColors.cardBg
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '8px 14px',
      position: 'sticky',
      left: 0,
      background: cbColors.cardBg,
      fontSize: 11.5,
      color: cbColors.zinc500,
      fontWeight: 700
    }
  }, "OBJETIVO/sem"), weeks.map(w => {
    const tgt = weekTargetOf(w);
    const diff = weekTotal[w] - tgt;
    return /*#__PURE__*/React.createElement("td", {
      key: w,
      style: {
        textAlign: 'center',
        padding: '4px 3px'
      }
    }, /*#__PURE__*/React.createElement(CeldaSeries, {
      valor: tgt,
      etiqueta: 'Objetivo total de la semana ' + w,
      ancho: 42,
      max: 400,
      onCambio: v => setWeekTarget(w, v),
      estilo: {
        padding: '4px 2px',
        fontSize: 12
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 9.5,
        fontWeight: 700,
        color: Math.abs(diff) <= 2 ? cbColors.ok600 : diff < 0 ? cbColors.amber : cbColors.violet600
      }
    }, diff === 0 ? '✓' : diff > 0 ? '+' + diff : diff));
  }), /*#__PURE__*/React.createElement("td", null))))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      padding: '8px 16px 14px 16px'
    }
  }, "Cada celda = series de ese grupo esa semana \u2014 haz ", /*#__PURE__*/React.createElement("b", null, "clic en una celda"), " para repartirlas entre los d\xEDas de esa semana. Edita el ", /*#__PURE__*/React.createElement("b", null, "Objetivo/sem"), " a mano para comparar contra lo programado. Pasa el cursor sobre una celda para ver su eficiencia volum\xE9trica (Pelland et al. 2026).")) : null, perfVolTable, perfSection));
  const editCellModal = editCell ? (() => {
    const h = React.createElement;
    const wkObj = program.weeks.find(x => x.week === editCell.w);
    if (!wkObj) return null;
    const g = editCell.g, i = semanaDe(editCell.w), paso = i < hoyI;
    const fila = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 };
    return h(Modal, {
      title: g + ' \u2014 Semana ' + editCell.w,
      onClose: () => setEditCell(null),
      width: 420,
      footer: h(Btn, {
        onClick: () => setEditCell(null)
      }, 'Cerrar')
    }, h("div", { style: { display: 'flex', flexDirection: 'column', gap: 10 } }, wkObj.days.map(day => h("div", { key: day.id, style: fila }, h("span", { style: { fontSize: 13.5, fontWeight: 600 } }, day.name), h(CeldaSeries, {
      valor: planes[g][i][sesDe(day)] || 0, etiqueta: g + ' en ' + day.name + ', semana ' + editCell.w, ancho: 60,
      onEntrar: () => entrar(g), onCambio: n => mover(g, editCell.w, { di: sesDe(day), v: n }, alcanceCelda)
    }))), h("div", { style: { ...fila, borderTop: '1px solid ' + cbColors.zinc100, paddingTop: 10, fontWeight: 800 } }, h("span", null, 'Total de la semana'), h(CeldaSeries, {
      valor: sumaFila(planes[g][i]), etiqueta: 'Total de ' + g + ', semana ' + editCell.w, ancho: 60,
      onEntrar: () => entrar(g), onCambio: n => mover(g, editCell.w, { total: n }, alcanceCelda)
    })), h("label", { style: { ...fila, flexWrap: 'wrap', fontSize: 13.5, marginTop: 6 } }, 'Se aplica a', h(Select, {
      value: paso ? 'semana' : alcanceCelda, 'aria-label': 'A qué semanas se aplica', onChange: e => setAlcanceCelda(e.target.value), options: (paso ? ['semana'] : ['semana', 'adelante']).map(k => [k, ALCANCE_LABEL[k]]), style: { width: 235, maxWidth: '100%', minHeight: 44 }
    })), h("div", { style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc500 } }, 'Semanas 1 a ' + weeks.length + ': ' + planes[g].map(sumaFila).join(', ') + '.')));
  })() : null;
  const cloneConfirmModal = confirmClone ? /*#__PURE__*/React.createElement(Modal, {
    title: 'Clonar a las semanas siguientes',
    onClose: () => setConfirmClone(false),
    width: 440,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "secondary",
      onClick: () => setConfirmClone(false)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: doPropagate
    }, "S\xED, clonar"))
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: cbColors.zinc600,
      margin: 0
    }
  }, "Vas a clonar el reparto de series de la Semana ", week, " (tal cual, incluyendo los grupos en 0) hacia todas las semanas siguientes. Esto reemplaza lo que ya tengan esas semanas. El incremento de volumen semana a semana lo haces despu\xE9s a mano, desde la vista “Por semana”.")) : null;
  return /*#__PURE__*/React.createElement(React.Fragment, null, program.goal === 'rendimiento' ? null : React.createElement(AvisoFase, { program, curWeek, onProponer: f => { setFasesIni(f); setFasesOpen(true); } }), mainContent, program.goal === 'rendimiento' ? null : React.createElement(PorcionesSemana, { week: program.weeks.find(w => w.week === week) || program.weeks[0] }), editCellModal, cloneConfirmModal, fasesOpen && interes ? /*#__PURE__*/React.createElement(VolumenFasesModal, {
    program, coachId, groups, curWeek, week, targetOf, fasesIni, conDeporte: verCompetencias, antes: P.alDia, interes, delExpediente, onLeerInteres: () => cargarInteres(program.patient_id).then(setInteres),
    planDe: g => planes[g], tienePlan: g => Object.values(data.dayPlan).some(x => x[g] != null),
    onClose: () => { setFasesOpen(false); setFasesIni(null); },
    onApplied: async conSeries => {
      const d = await P.cargar(); // se cierra cuando la tabla ya trae lo nuevo
      setFasesOpen(false);
      setFasesIni(null);
      setMovido(null);
      // Lo que sigue: poner los ejercicios si el programa es nuevo, o llevarles las series si ya están puestos
      if (d && fasesIni) { rirIni.current = true; setPassOpen(true); } else if (d && guia && Object.values(d.dayPlan).some(x => Object.values(x).some(n => n > 0))) setGenOpen(true);else if (d && conSeries && seriesPorPasar(program, groups, curWeek, d.dayPlan).difieren.length) setPassOpen(true);
      onChanged();
    }
  }) : null, genOpen ? /*#__PURE__*/React.createElement(GenerarSesionesModal, {
    program, coachId, groups, week, dayPlan: data.dayPlan, priorityOf: g => targetOf(g).priority,
    onClose: () => {
      setGenOpen(false);
      setReceta(leerReceta());
    },
    onApplied: () => {
      setGenOpen(false);
      setReceta(leerReceta());
      P.cargar(); // el generador baja directas donde ya cuentan las indirectas
      onChanged();
      if (guia) onListo();
    }
  }) : null, passOpen ? /*#__PURE__*/React.createElement(PasarSeriesModal, {
    program, groups, curWeek, dayPlan: data.dayPlan, rirIni: rirIni.current,
    onClose: () => { setPassOpen(false); rirIni.current = false; },
    onApplied: x => {
      setPassOpen(false);
      rirIni.current = false;
      setPasado(x);
      onChanged();
    },
    // Los ejercicios mandan: la tabla toma sus series
    onAlReves: xs => {
      const nuevos = {};
      xs.forEach(x => { nuevos[x.g] = (nuevos[x.g] || planes[x.g]).map((f, i) => i === x.wi ? f.map((v, k) => k === sesDe(x.day) ? x.suma : v) : f); });
      P.poner({ planes: nuevos });
      setMovido(null);
      setPassOpen(false);
    }
  }) : null);
}

const FASE_CORTA = { introduccion: 'Introducción', acumulacion: 'Acumulación', base: 'Base', mantenimiento: 'Mantenimiento', competitivo: 'Competencia', descarga: 'Descarga' };
const enlacesPubMed = l => l.map(([t, d], i) => React.createElement(React.Fragment, { key: d }, i ? ', ' : '', React.createElement("a", { href: 'https://doi.org/' + d, target: '_blank', rel: 'noopener noreferrer', style: { color: cbColors.emerald700 } }, t)));
/* ── El bloque completo de un vistazo: propósito, fases, cargas, RIR y cuándo pasar a la siguiente. Solo informa. ── */
const PASA_CUANDO = {
  introduccion: 'Pasa cuando bajen las molestias de los primeros días.', acumulacion: 'Pasa cuando lleve 2 semanas sin avanzar.',
  mantenimiento: 'Pasa cuando el rendimiento caiga claro.', descarga: 'Al terminar, revisa el bloque antes de empezar otro.'
};
function BloqueResumen({ fases, weeks, totals, level, programId }) {
  const [ini, setIni] = React.useState(() => bloqueIniDe(programId));
  const h = React.createElement;
  const [receta, setReceta] = React.useState(leerReceta);
  const setR = (k, v) => { const n = { ...leerReceta(), [k]: v }; setReceta(n); try { localStorage.setItem('cb_receta_sesion', JSON.stringify(n)); } catch (e) {} };
  const bl = bloquesDe(fases);
  const n = Math.max(...bl) + 1;
  const lv = level || 'I';
  const sel = { minHeight: 44, fontSize: 14 };
  return h("div", { style: { marginTop: 18 } }, h("div", { style: { fontSize: 15, fontWeight: 700, marginBottom: 8 } }, n > 1 ? 'Tus ' + n + ' bloques completos' : 'Tu bloque completo'), h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '8px 20px', alignItems: 'center', fontSize: 13.5, marginBottom: 10 } }, h("label", { style: { display: 'inline-flex', alignItems: 'center', gap: 8 } }, 'Empieza en el bloque', h(Select, {
    value: ini, 'aria-label': 'Número del primer bloque', options: [1, 2, 3, 4].map(x => [x, x]), onChange: e => { setIni(+e.target.value); ponerProg(programId, { bloqueIni: +e.target.value }); }, style: { ...sel, width: 76 }
  })), h("label", { style: { display: 'inline-flex', alignItems: 'center', gap: 8 } }, 'En descarga, bajar el peso', h(Select, {
    value: receta.descPeso, 'aria-label': 'Cuánto baja el peso en descarga', options: [0, 10, 15, 20, 25, 30].map(x => [x, x + '%']), onChange: e => setR('descPeso', +e.target.value), style: { ...sel, width: 90 }
  }))), Array.from({ length: n }, (_, b) => {
    const num = Math.min(4, b + ini);
    const idx = fases.map((_, i) => i).filter(i => bl[i] === b);
    const tramos = [];
    idx.forEach(i => { const t = tramos[tramos.length - 1]; if (t && t.f === fases[i]) t.w.push(i);else tramos.push({ f: fases[i], w: [i] }); });
    const m = cargasDeBloque(num);
    return h("div", { key: b, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: 12, marginBottom: 10 } }, h("div", { style: { fontSize: 14.5, fontWeight: 700 } }, 'Bloque ' + num), h("div", { style: { fontSize: 13.5, color: cbColors.zinc600, lineHeight: 1.5, marginBottom: 8 } }, PROPOSITO_BLOQUE[num - 1] + '. ', receta.cargas ? 'Cargas de la semana: ' + m[0] + '% pesada, ' + m[1] + '% moderada, ' + m[2] + '% ligera.' : ''), h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 8 } }, tramos.map((t, k) => {
      const uno = t.w[0], fin = t.w[t.w.length - 1];
      const rirs = i => receta.rirCarga ? CARGAS.map(c => rirPorCarga(fases, i, lv, c)).join(' / ') : String(rirDeSemana(fases, i, lv));
      const s = t.w.map(i => totals[i]);
      return h("div", { key: k, style: { background: cbColors.zinc50, borderRadius: 10, padding: 10, fontSize: 13, lineHeight: 1.5 } }, h("div", { style: { fontWeight: 700, fontSize: 14, color: PHASE_COLOR[t.f] } }, FASE_CORTA[t.f] || t.f), h("div", null, (uno === fin ? 'Semana ' + weeks[uno].week : 'Semanas ' + weeks[uno].week + ' a ' + weeks[fin].week) + ', ' + (Math.min(...s) === Math.max(...s) ? s[0] : s[0] + ' a ' + s[s.length - 1]) + ' series'), h("div", null, 'RIR ' + rirs(uno) + (rirs(fin) !== rirs(uno) ? ', al final ' + rirs(fin) : '')), t.f === 'descarga' && receta.descPeso ? h("div", null, 'Peso: ' + receta.descPeso + '% menos') : null, PASA_CUANDO[t.f] ? h("div", { style: { color: cbColors.zinc500 } }, PASA_CUANDO[t.f]) : null);
    })));
  }), h("div", { style: { fontSize: 13, color: cbColors.zinc500, lineHeight: 1.5 } }, receta.rirCarga ? 'El RIR va en orden: pesada / moderada / ligera. ' : '', 'La estructura, los porcentajes de carga y el escalón de RIR son criterio práctico. En estudios, de 5 a 30 repeticiones crecen parecido si la serie queda cerca del fallo (', enlacesPubMed([['Lopez 2021', '10.1249/MSS.0000000000002585']]), ').'));
}
/* ── Aviso para cambiar de fase según lo registrado. No cambia nada solo: abre la propuesta y el coach aplica. ── */
function AvisoFase({ program, curWeek, onProponer }) {
  const h = React.createElement;
  const [logs, setLogs] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    window.CBS.listWorkoutLogs(program.id).then(l => alive && setLogs(l)).catch(() => {});
    return () => { alive = false; };
  }, [program]);
  if (!logs || !program.weeks.some(w => w.phase)) return null;
  const r = leerFase(program, logs, curWeek);
  const pct = x => (x > 0 ? '+' : '') + (Math.round(x * 10) / 10) + '%';
  const con = r.ejercicios.filter(e => e.total != null).sort((a, b) => a.total - b.total);
  if (!con.length) return null;
  const sugiere = e => {
    const v = r.semanas.map(w => e.cambio[w]).filter(x => x != null);
    if (v.length < 2) return 'Mantener, faltan datos';
    if (v.every(x => x <= AVISO_FASE.caida)) return 'Cambiar por otro del mismo movimiento';
    if (v.every(x => x <= AVISO_FASE.estancado)) return 'Ajustar técnica, carga o RIR';
    return 'Mantener';
  };
  const ultima = curWeek >= program.weeks[program.weeks.length - 1].week;
  const titulo = r.paso === 'descarga' ? 'El rendimiento cayó: revisa si toca descarga' : r.paso === 'mantenimiento' ? 'Lleva 2 semanas sin avanzar: revisa si toca mantenimiento' : r.quietos.length ? 'Sigue en ' + (FASE_CORTA[r.fase] || 'su fase').toLowerCase() + ', con ' + (r.quietos.length === 1 ? 'un músculo quieto' : r.quietos.length + ' músculos quietos') : 'Va avanzando en ' + (FASE_CORTA[r.fase] || 'su fase').toLowerCase();
  const texto = r.paso === 'descarga' ? 'En promedio levantó ' + pct(r.caida) + ' contra su mejor semana.' : r.quietos.length ? 'Sin avance en las últimas 2 semanas: ' + r.quietos.map(m => m.g.toLowerCase()).join(', ') + '. ' + (r.fase === 'acumulacion' ? 'A esos no les subas series todavía.' : '') : '';
  return h(Card, { style: { marginBottom: 14, border: r.paso ? '2px solid ' + cbColors.amber300 : undefined } }, h("div", { style: { fontSize: 15, fontWeight: 700 } }, titulo), texto ? h("div", { style: { fontSize: 13.5, color: cbColors.zinc600, lineHeight: 1.5, marginTop: 4 } }, texto) : null, r.paso && !ultima ? h(Btn, { onClick: () => onProponer(fasesConPaso(program, curWeek, r.paso)), style: { marginTop: 10, minHeight: 44 } }, 'Ver cómo quedaría con ' + (r.paso === 'descarga' ? 'descarga' : 'mantenimiento')) : null, h("details", null, h("summary", { style: { cursor: 'pointer', minHeight: 44, padding: '12px 0', fontSize: 13.5, fontWeight: 700 } }, 'Cómo va cada ejercicio en este bloque'), h("div", { style: { overflowX: 'auto' } }, h("table", { style: { width: '100%', borderCollapse: 'collapse', fontSize: 13 } }, h("thead", null, h("tr", null, ['Ejercicio', 'Cambio', 'RIR real', 'Idea'].map(t => h("th", { key: t, style: { textAlign: 'left', padding: '6px 6px 6px 0', color: cbColors.zinc500 } }, t)))), h("tbody", null, con.map(e => h("tr", { key: e.id }, [e.name, pct(e.total), e.difRir == null ? 'Sin dato' : Math.abs(e.difRir) < 0.5 ? 'Como lo pediste' : (Math.abs(Math.round(e.difRir * 10) / 10)) + (e.difRir > 0 ? ' más del pedido' : ' menos del pedido'), sugiere(e)].map((v, i) => h("td", { key: i, style: { padding: '7px 6px 7px 0', borderTop: '1px solid ' + cbColors.zinc100, fontWeight: i ? 400 : 700 } }, v))))))), h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, lineHeight: 1.5, marginTop: 8 } }, 'Se compara el 1RM estimado con peso, repeticiones y RIR. Cuento como estancado hasta +' + AVISO_FASE.estancado + '% y como caída desde ' + AVISO_FASE.caida + '%. Son cortes propuestos, falta que los valides. La fatiga y el sueño los ves en su monitoreo.')));
}
/* ── Guía de la técnica elegida, en el editor del ejercicio ── */
function GuiaTecnica({ dx, fase, nivel, onNotes }) {
  const h = React.createElement;
  const t = TECNICAS[dx.technique];
  const check = (frase, texto) => h("label", { style: { display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, fontSize: 13.5 } }, h("input", { type: 'checkbox', checked: tieneNota(dx.notes, frase), onChange: e => onNotes(ponerNota(dx.notes, frase, e.target.checked)), style: { width: 20, height: 20 } }), texto);
  const avisos = t ? avisosTecnica({ technique: dx.technique, fase, nivel, exerciseId: dx.exerciseId, load: dx.load }) : [];
  return h("div", { style: { marginTop: 6 } }, t ? h(React.Fragment, null, check(NOTA_ULTIMA, 'Solo en la última serie'), h("div", { style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600, background: cbColors.zinc50, borderRadius: 10, padding: '9px 12px' } }, h("b", null, 'Para qué: '), t.para, ' ', h("b", null, 'Cuidado: '), t.cuidado, ' ', h("b", null, 'Estudios: '), t.estudios[0], ' ', enlacesPubMed(t.estudios[1]), '.'), avisos.length ? h("div", { style: { fontSize: 13, lineHeight: 1.5, color: cbColors.amber700, background: cbColors.amber100, borderRadius: 10, padding: '9px 12px', marginTop: 6 } }, avisos.join(' ') + ' Puedes dejarla así si es lo que buscas.') : null) : null, check(NOTA_PARCIALES, 'Terminar con parciales en estiramiento'));
}
/* ── Cuántas series de la semana son no tradicionales y cuándo conviene cada una ── */
function SeriesNoTradicionales({ week }) {
  const h = React.createElement;
  const exs = week.days.flatMap(d => d.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento'));
  const total = exs.reduce((a, dx) => a + (dx.sets || 0), 0);
  if (!total) return null;
  const n = exs.filter(dx => dx.technique).reduce((a, dx) => a + (tieneNota(dx.notes, NOTA_ULTIMA) ? 1 : dx.sets || 0), 0);
  const pct = Math.round(100 * n / total);
  const pasa = pct > TOPE_NO_TRADICIONALES;
  return h("details", { style: { marginBottom: 12, fontSize: 13.5 } }, h("summary", { style: { cursor: 'pointer', minHeight: 44, padding: '12px 0', fontWeight: 600, color: pasa ? cbColors.amber700 : undefined } }, 'Series no tradicionales: ' + n + ' de ' + total + ' (' + pct + '%)' + (pasa ? ', arriba de ' + TOPE_NO_TRADICIONALES + '%' : '') + '. Ver cuándo usar cada una'), h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 8 } }, Object.values(TECNICAS).map(t => h("div", { key: t.label, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: 12, background: cbColors.cardBg, fontSize: 13, lineHeight: 1.5 } }, h("div", { style: { fontWeight: 700, fontSize: 14 } }, t.label), h("div", null, t.para), h("div", { style: { color: cbColors.zinc600 } }, 'Fase: ' + t.fases.map(f => FASE_CORTA[f].toLowerCase()).join(' o ') + '. ' + (t.tipo === 'A' ? 'Aislados' : 'Multiarticulares') + ', carga ' + t.cargas.join(' o ') + '.'), h("div", { style: { color: cbColors.zinc600 } }, t.cuidado), h("div", { style: { color: cbColors.zinc500 } }, 'Estudios: ' + t.estudios[0] + ' ', enlacesPubMed(t.estudios[1]), '.')))), h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, lineHeight: 1.5, marginTop: 8 } }, 'Fase, tipo de ejercicio y tope de ' + TOPE_NO_TRADICIONALES + '% son criterio práctico de tu material. No hallé estudios que comparen usarlas en acumulación contra mantenimiento. En conjunto no hacen crecer más que las series normales (', enlacesPubMed([['Tsartsapakis 2026', '10.3390/jfmk11010080']]), '); sirven sobre todo para ahorrar tiempo.'));
}

/* ── Una casilla de series. Se escribe o se usan las flechas del teclado; vacía no cambia nada. Recibe en onCambio el número
   ya completo, y `onEntrar` avisa que se empieza a escribir (para calcular siempre desde lo que había antes). ── */
function CeldaSeries({ valor, etiqueta, ancho = 44, max = 60, titulo, onCambio, onEntrar, estilo }) {
  const [txt, setTxt] = React.useState(null);
  return React.createElement("input", {
    type: 'number', inputMode: 'numeric', min: 0, max, className: 'cb-sin-flechas', 'aria-label': etiqueta, title: titulo, value: txt != null ? txt : valor,
    onFocus: e => { setTxt(String(valor)); if (onEntrar) onEntrar(); e.target.select(); },
    onChange: e => { setTxt(e.target.value); const n = parseInt(e.target.value); if (n >= 0 && n <= max && n !== valor) onCambio(n); },
    onBlur: () => setTxt(null), onWheel: e => e.currentTarget.blur(), onKeyDown: e => { if (e.key === 'Enter') e.currentTarget.blur(); },
    style: { ...getInputStyle(), width: ancho, padding: '7px 2px', textAlign: 'center', fontWeight: 700, ...estilo }
  });
}
/* ── Series con − y +, o escritas. Vacío no cambia nada. ── */
function ContadorSeries({ valor, min = 0, etiqueta, onCambio, sobreColor }) {
  const h = React.createElement;
  const [txt, setTxt] = React.useState(null);
  const btn = (s, n, que) => h("button", {
    type: 'button', 'aria-label': que + ': ' + etiqueta, disabled: n < min, onClick: () => onCambio(n),
    style: { width: 40, height: 40, flexShrink: 0, border: 'none', borderRadius: 10, background: sobreColor ? 'rgba(255,255,255,.2)' : cbColors.zinc100, color: sobreColor ? '#fff' : cbColors.zinc900, opacity: n < min ? .4 : 1, fontFamily: 'inherit', fontSize: 20, fontWeight: 700, lineHeight: 1, cursor: n < min ? 'default' : 'pointer' }
  }, s);
  return h("div", { role: 'group', 'aria-label': etiqueta, style: { display: 'flex', alignItems: 'center', gap: 4 } }, btn('−', valor - 1, 'Una menos'), h("input", {
    type: 'number', inputMode: 'numeric', className: 'cb-sin-flechas', min, 'aria-label': etiqueta, value: txt != null ? txt : valor,
    onFocus: e => { setTxt(String(valor)); e.target.select(); },
    onChange: e => { setTxt(e.target.value); const n = parseInt(e.target.value); if (n >= min && n <= 60) onCambio(n); },
    onBlur: () => setTxt(null), onWheel: e => e.currentTarget.blur(), onKeyDown: e => { if (e.key === 'Enter') e.currentTarget.blur(); },
    style: { flex: 1, width: 40, minWidth: 0, height: 40, boxSizing: 'border-box', textAlign: 'center', border: '1px solid ' + (sobreColor ? 'rgba(255,255,255,.45)' : cbColors.zinc200), borderRadius: 10, background: sobreColor ? 'transparent' : cbColors.inputBg, color: sobreColor ? '#fff' : cbColors.zinc900, fontFamily: 'inherit', fontSize: 16, fontWeight: 700 }
  }), btn('+', valor + 1, 'Una más'));
}
/* Compara el plan con los ejercicios puestos, de la semana actual en adelante y en sesiones sin registrar. `suma` = lo que
   llevan hoy los ejercicios; `next` = cómo quedaría cada uno para sumar lo planeado. */
const seriesPorPasar = (program, groups, curWeek, dayPlan) => {
  const r = { iguales: [], difieren: [], faltan: [], sobran: [] };
  program.weeks.forEach((w, wi) => w.week < curWeek || w.days.forEach(day => {
    if (day.done || dayShowsPerf(program, day)) return;
    const pl = dayPlan[w.week + '-' + day.dayIndex] || {};
    groups.forEach(g => {
      if (pl[g] == null) return;
      const exs = sinCalentar(day).filter(dx => dx.group === g);
      const x = { g, week: w.week, wi, day, exs, plan: pl[g], suma: exs.reduce((a, dx) => a + (dx.sets || 0), 0) };
      if (!exs.length) { if (x.plan) r.faltan.push(x); return; }
      if (!x.plan) return r.sobran.push(x);
      x.next = ajustarSeries(exs.map(dx => dx.sets || 1), x.plan);
      (x.suma === x.plan ? r.iguales : r.difieren).push(x);
    });
  }));
  return r;
};
// [1, 2, 3, 5] -> "S1 a S3 y S5"
const semanasTexto = ws => {
  const t = [];
  [...new Set(ws)].sort((a, b) => a - b).forEach(w => { const u = t[t.length - 1]; if (u && u[1] === w - 1) u[1] = w;else t.push([w, w]); });
  return t.map(([a, b]) => a === b ? 'S' + a : 'S' + a + (b === a + 1 ? ' y S' : ' a S') + b).join(', ').replace(/, ([^,]*)$/, ' y $1');
};
/* ── El orden para armar un programa: qué ya está, qué sigue y el botón de cada paso. ── */
function PasosPrograma({ delExpediente, prioridades, semana, series, puestos, comp, onPrioridades, onGenerar, onPasar, onPrograma }) {
  const h = React.createElement;
  const faltan = [...new Set(comp.faltan.map(x => x.g))];
  const cambian = new Set(comp.difieren.flatMap(x => x.exs.filter((dx, k) => x.next[k] !== dx.sets).map(dx => x.day.dayIndex + '|' + dx.exerciseId))).size;
  const pasos = [{
    t: 'Prioridades y volumen', ok: prioridades > 0 && series > 0,
    d: prioridades && series ? prioridades + (prioridades === 1 ? ' músculo' : ' músculos') + ' con prioridad y ' + series + ' series en la semana ' + semana + '. Aquí cambias con cuántas arranca cada uno.' : delExpediente ? 'Ya salen puestas según su expediente: las revisas y las aplicas. La tabla se llena sola.' : 'Eliges qué músculos van primero y con cuántas series arranca cada uno. La tabla se llena sola.',
    b: [['Prioridades y volumen', onPrioridades]]
  }, {
    t: 'Ejercicios', ok: puestos && !faltan.length && !comp.difieren.length,
    d: !puestos ? 'La app los propone según tu plan y tú los revisas antes de ponerlos.' : [cambian ? (cambian === 1 ? '1 ejercicio lleva' : cambian + ' ejercicios llevan') + ' otras series que tu plan.' : '', faltan.length ? 'Sin ejercicios: ' + enLista(faltan) + '.' : ''].filter(Boolean).join(' ') || 'Los ejercicios llevan las series de tu plan.',
    b: cambian || comp.difieren.length ? [['Pasar series a los ejercicios', onPasar], ['Generar programa', onGenerar]] : [['Generar programa', onGenerar], ...(puestos ? [['Pasar series a los ejercicios', onPasar]] : [])]
  }, { t: 'Ajustes finos', d: 'Cambias un ejercicio, sus series o su peso, y lo que ajustes ahí también cambia aquí.', b: [['Ir a Programa', onPrograma]] }];
  const sigue = pasos.findIndex(p => !p.ok);
  return h(Card, { pad: 16 }, h("div", { style: { fontSize: 16, fontWeight: 700, marginBottom: 10 } }, 'Así se arma el programa'), h("ol", { style: { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 } }, pasos.map((p, i) => h("li", {
    key: p.t, 'aria-current': i === sigue ? 'step' : undefined,
    style: { display: 'flex', flexDirection: 'column', gap: 6, border: (i === sigue ? '2px solid ' + cbColors.sel : '1px solid ' + cbColors.zinc200), borderRadius: 12, padding: i === sigue ? 11 : 12 }
  }, h("div", { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, fontWeight: 700 } }, h("span", { 'aria-hidden': true, style: { width: 24, height: 24, flexShrink: 0, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, background: p.ok ? cbColors.ok50 : i === sigue ? cbColors.sel : cbColors.zinc100, color: p.ok ? cbColors.ok700 : i === sigue ? '#fff' : cbColors.zinc600 } }, p.ok ? '✓' : i + 1), p.t, p.ok ? h("span", { style: { fontSize: 12.5, fontWeight: 600, color: cbColors.ok700 } }, 'Listo') : i === sigue ? h("span", { style: { fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', color: cbColors.zinc600 } }, 'Sigue este') : null), h("div", { style: { flex: 1, fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600 } }, p.d), h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } }, p.b.map(([txt, f], k) => h(Btn, { key: txt, size: 'sm', variant: i === sigue && !k ? undefined : 'outline', onClick: f, style: { minHeight: 40, whiteSpace: 'normal' } }, txt)))))), h("div", { style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600, marginTop: 10 } }, 'La tabla de abajo es este mismo plan, semana por semana. No hace falta llenarla: úsala para revisar, o para cambiar un solo día o una sola semana.'));
}
/* ── Prioridades y volumen. Abre con las MISMAS series que tiene la tabla de Dosificación y solo cambia lo que el coach
   mueve; lo demás se queda como está. Escribe al tocar "Aplicar al plan" y nunca toca ejercicios, registros ni semanas
   que ya pasaron. ── */
function VolumenFasesModal({ program, coachId, groups, curWeek, week, targetOf, planDe, tienePlan, antes, onClose, onApplied, fasesIni, conDeporte, interes, delExpediente, onLeerInteres }) {
  const h = React.createElement;
  const [ses] = React.useState(() => sesionesDe(program));
  const [base] = React.useState(() => Object.fromEntries(groups.map(g => [g, planDe(g)]))); // lo que dice la tabla
  const names = ses.map(s => s.name);
  const hoy = Math.max(0, program.weeks.findIndex(w => w.week >= curWeek));
  const future = program.weeks.map((w, i) => i).filter(i => i >= hoy);
  const fasesHoy = program.weeks.map(w => w.phase || '');
  const { vacio, semanaIni, opciones, arranqueDe, conFormula, conInicio, conPrioridad, conDias, inicial } = reglasDelPlan({ groups, ses, base, hoy });
  const enOrden = l => l.slice().sort((a, b) => ORDEN_PRIORIDAD.indexOf(a.k) - ORDEN_PRIORIDAD.indexOf(b.k));
  const [b, setB] = React.useState(() => {
    const e = inicial(fasesIni || (fasesHoy.every(Boolean) ? fasesHoy : fasesSugeridas(program.weeks.length, showsPerfTools(program))), fasesHoy, g => delExpediente ? interes.prioridades[g] : targetOf(g).priority);
    // Con prioridad y sin nada planeado todavía: se propone. Si el coach lo dejó en 0 en la tabla, se respeta.
    enOrden(groups.map(g => ({ g, k: e.rows[g].priority }))).forEach(({ g, k }) => { if (k !== '—' && vacio(base[g]) && !tienePlan(g)) e.rows[g] = conPrioridad(e, g, k); });
    // Cambio de fase a mitad del programa: parte de las series que lleva hoy. Mantenimiento las conserva, descarga las baja y
    // el siguiente bloque sí empieza de nuevo.
    if (fasesIni) groups.forEach(g => {
      const r = e.rows[g], lleva = sumaFila(r.m[hoy]);
      if (!lleva) return;
      const prog = progresionDesde(fasesIni, 0, sumaFila(r.m[0]) || lleva, r);
      const bloque = bloquesDe(fasesIni);
      const m = r.m.slice();
      future.filter(i => i > hoy && !esSuave(fasesIni[i])).forEach(i => { m[i] = moverSeries(r.m[i], bloque[i] === bloque[hoy] ? lleva : prog[i], r.days); });
      future.filter(i => i > hoy && esSuave(fasesIni[i])).forEach(i => { m[i] = filaDescarga(m[normalAntes(fasesIni, i)] || m[hoy], r.m[i], e); });
      e.rows[g] = { ...r, m, ref: m };
    });
    return e;
  });
  const [hist, setHist] = React.useState([]);
  const llave = React.useRef(null); // varios toques seguidos al mismo control se deshacen juntos
  const cambiar = (patch, k) => { if (!k || k !== llave.current) setHist(l => [...l.slice(-29), b]); llave.current = k || null; setB({ ...b, ...patch }); };
  const deshacer = () => { llave.current = null; setB(hist[hist.length - 1]); setHist(hist.slice(0, -1)); };
  const ponerFila = (g, r, k) => cambiar({ rows: { ...b.rows, [g]: r } }, k);
  const conVarios = (lista, f) => cambiar({ rows: { ...b.rows, ...Object.fromEntries(lista.map(g => [g, f(b.rows[g])])) } });
  const { rows, fases, types, split, rename } = b;
  const i0 = semanaIni(b);
  const plan = Object.fromEntries(groups.map(g => [g, rows[g].m.map(sumaFila)]));
  const active = groups.filter(g => rows[g].start > 0 || plan[g].slice(hoy).some(Boolean));
  const assign = map => {
    const e = { ...b, rows: { ...rows } };
    enOrden(groups.filter(g => map[g] && map[g] !== rows[g].priority).map(g => ({ g, k: map[g] }))).forEach(({ g, k }) => { e.rows[g] = conPrioridad(e, g, k); });
    cambiar({ rows: e.rows });
  };
  // Con cuántas series arranca una prioridad: mueve a sus músculos que llevan ese mismo número; los que ajustó aparte se quedan.
  const ponerArranque = (k, v, todos) => {
    const era = arranqueDe(b, k);
    const suyos = groups.filter(g => rows[g].priority === k);
    const e = { ...b, rows: { ...rows } };
    suyos.filter(g => todos || rows[g].start === era || suyos.every(x => !rows[x].start)).forEach(g => { e.rows[g] = conInicio(e, g, v); });
    cambiar({ rows: e.rows, arr: { ...b.arr, [k]: v } }, todos ? null : 'arranque ' + k);
  };
  const chooseTypes = ty => {
    const pico = Object.fromEntries(groups.map(g => [g, rows[g].priority === '—' ? 0 : Math.max(rows[g].start, ...plan[g].slice(hoy))]));
    const dias = diasPorDivision(ty, groups, g => rows[g].priority, pico);
    const e = { ...b, types: ty, split: true };
    cambiar({ types: ty, split: true, rows: Object.fromEntries(groups.map(g => [g, pico[g] ? conDias(e, rows[g], dias[g], false) : rows[g]])) });
  };
  // Un músculo que sigue sus fases se vuelve a calcular; en uno ajustado a mano solo cambia esa semana.
  const cambiarFase = (i, f) => {
    const e = { ...b, fases: fases.map((x, k) => k === i ? f : x) };
    const j = normalAntes(e.fases, i);
    cambiar({ fases: e.fases, rows: Object.fromEntries(groups.map(g => {
      const r = rows[g];
      if (r.start && r.days.length && sigueFases(r.m, i0, opciones(b, r))) return [g, conFormula(e, r)];
      if (j < 0 || esSuave(fases[i]) === esSuave(f) || !plan[g][i]) return [g, r];
      const m = r.m.map((x, k) => k !== i ? x : esSuave(f) ? filaDescarga(r.m[j], x, b) : moverSeries(x, plan[g][j]));
      return [g, { ...r, m, ref: m, start: sumaFila(m[semanaIni(e)]) }];
    })) });
  };
  const ponerDescarga = patch => {
    const o = { pct: b.pct, min: b.min, ...patch };
    if (patch.min) try { localStorage.setItem('cb_min_descarga', patch.min); } catch (e) {}
    const otra = m => m.map((f, i) => i >= hoy && esSuave(fases[i]) && sumaFila(f) && normalAntes(fases, i) >= 0 ? filaDescarga(m[normalAntes(fases, i)], f, o) : f);
    cambiar({ ...patch, rows: Object.fromEntries(groups.map(g => [g, { ...rows[g], m: otra(rows[g].m), ref: otra(rows[g].ref) }])) });
  };
  const [verI, setVerI] = React.useState(() => Math.max(hoy, program.weeks.findIndex(w => w.week === week)));
  const [detail, setDetail] = React.useState(window.innerWidth >= 900);
  const [cap, setCapState] = React.useState(() => { try { return parseInt(localStorage.getItem('cb_tope_series_dia')) || 8; } catch (e) { return 8; } });
  const setCap = v => { setCapState(v); try { if (v) localStorage.setItem('cb_tope_series_dia', v); } catch (e) {} };
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  // Qué cambia contra la tabla
  const cambiaEn = (g, i) => i >= hoy && rows[g].m[i].some((v, k) => v !== base[g][i][k]);
  const movidos = groups.filter(g => future.some(i => cambiaEn(g, i)));
  const changed = groups.filter(g => rows[g].priority !== targetOf(g).priority);
  const semanas = future.filter(i => fases[i] !== fasesHoy[i] || movidos.some(g => cambiaEn(g, i)));
  const hayCambios = !!(movidos.length || changed.length || semanas.length || split && rename);
  const savePriorities = async () => {
    const res = await Promise.all(changed.map(g => {
      const pr = rows[g].priority;
      return window.CBS.setVolumeTarget(program.id, program.patient_id, coachId, g, { priority: pr, min_sets: VOL_PRIORITY[pr].min, max_sets: VOL_PRIORITY[pr].max, target_sets: rows[g].start });
    }));
    return res.find(r => r.error) || { error: null };
  };
  const onlyPriorities = async () => {
    setBusy(true);
    setErr('');
    const pendiente = await antes();
    const res = pendiente ? { error: pendiente } : await savePriorities();
    if (!res.error) return onApplied();
    setBusy(false);
    setErr('No se guardó completo: ' + res.error + '. Puedes volver a intentarlo.');
  };
  const apply = async () => {
    setBusy(true);
    setErr('');
    const pendiente = await antes(); // primero termina de guardarse lo que escribió en la tabla
    if (pendiente) { setBusy(false); return setErr(pendiente + '. Puedes volver a tocar Aplicar.'); }
    const cells = movidos.flatMap(g => future.filter(i => cambiaEn(g, i)).flatMap(i => ses.map((s, k) => ({ program_id: program.id, patient_id: program.patient_id, coach_id: coachId, week_number: program.weeks[i].week, day_index: s.k, muscle_group: g, sets: rows[g].m[i][k] })).filter(c => c.sets != null)));
    let res = cells.length ? await window.CBS.upsertDayPlan(cells) : { error: null };
    if (!res.error && semanas.length) res = await window.CBS.bulkUpdateWeeks(semanas.map(i => ({ id: program.weeks[i].id, phase: fases[i] || null, target_sets: groups.reduce((a, g) => a + plan[g][i], 0) })));
    if (!res.error) res = await savePriorities();
    if (!res.error && split && rename) {
      const nn = nombresPorTipo(types);
      const days = future.flatMap(i => program.weeks[i].days.map(day => ({ day, name: nn[ses.findIndex(s => s.k === day.dayIndex)] })).filter(x => !x.day.done && x.day.sessionType !== 'deporte' && x.name !== x.day.name));
      const r = await Promise.all(days.map(x => window.CBS.setDayMeta(x.day.id, { name: x.name })));
      res = r.find(x => x && x.error) || res;
    }
    if (!res.error) return onApplied(true);
    setBusy(false);
    setErr('No se guardó completo: ' + res.error + '. Puedes volver a tocar Aplicar.');
  };
  const noDays = active.filter(g => !rows[g].days.length);
  const celdas = g => rows[g].days.length ? future.flatMap(i => rows[g].m[i]) : [];
  const heavy = active.filter(g => cap > 0 && Math.max(0, ...celdas(g)) > cap);
  const unaSerie = active.filter(g => celdas(g).includes(1));
  const aMano = fasesIni ? [] : active.filter(g => rows[g].priority !== '—' && rows[g].start && rows[g].days.length && !sigueFases(rows[g].m, i0, opciones(b, rows[g])));
  const unDia = active.filter(g => ['Máxima', 'Primaria', 'Secundaria'].includes(rows[g].priority) && rows[g].days.length === 1);
  // Máxima que no llega al mínimo de su rango, con dos formas de lograrlo
  const cortas = groups.filter(g => rows[g].priority === 'Máxima' && Math.max(...plan[g]) < VOL_PRIORITY['Máxima'].min);
  const subidas = Math.max(1, fases.slice(0, (bloquesDe(fases).indexOf(1) + 1 || fases.length + 1) - 1).filter(f => f === 'acumulacion').length);
  const llegar = [
    { t: 'Empezar en ' + VOL_FASES_DEFAULT['Máxima'].start + ' y subir de ' + Math.ceil((VOL_PRIORITY['Máxima'].min - VOL_FASES_DEFAULT['Máxima'].start) / subidas) + ' en ' + Math.ceil((VOL_PRIORITY['Máxima'].min - VOL_FASES_DEFAULT['Máxima'].start) / subidas), v: { start: VOL_FASES_DEFAULT['Máxima'].start, step: Math.ceil((VOL_PRIORITY['Máxima'].min - VOL_FASES_DEFAULT['Máxima'].start) / subidas) } },
    { t: 'Empezar en ' + Math.max(8, VOL_PRIORITY['Máxima'].min - 2 * subidas) + ' y subir de 2 en 2', v: { start: Math.max(8, VOL_PRIORITY['Máxima'].min - 2 * subidas), step: 2 } }
  ].filter((o, i, l) => o.v.step <= 4 && l.findIndex(z => z.t === o.t) === i);
  const td = { padding: '6px 5px', borderBottom: '1px solid ' + cbColors.zinc100, textAlign: 'center', fontSize: 13 };
  const num = (g, k, label) => h(CeldaSeries, {
    valor: rows[g][k], etiqueta: label + ' ' + g, ancho: 50,
    onCambio: v => ponerFila(g, k === 'start' ? conInicio(b, g, v) : conFormula(b, { ...rows[g], [k]: v }), k + ' ' + g)
  });
  const note = (text, bad, boton) => h("div", { style: { fontSize: 13, lineHeight: 1.5, borderRadius: 10, padding: '9px 12px', marginTop: 10, background: bad ? cbColors.amber100 : cbColors.zinc50, color: bad ? cbColors.amber700 : cbColors.zinc600 } }, text, boton ? h("div", { style: { marginTop: 8 } }, h(Btn, { size: 'sm', variant: 'outline', style: { minHeight: 44, whiteSpace: 'normal' }, onClick: boton[1] }, boton[0])) : null);
  const sem = i => 'S' + program.weeks[i].week;
  // "Pecho 1 a 2" si cambia la semana que se ve; si no, en qué semanas cambia
  const resumen = movidos.map(g => { const a = sumaFila(base[g][verI]), d = plan[g][verI], en = future.filter(i => cambiaEn(g, i)); return g + (a !== d ? ' de ' + a + ' a ' + d : ' en ' + sem(en[0]) + (en.length > 1 ? ' a ' + sem(en[en.length - 1]) : '')); });
  return h(Modal, {
    title: 'Prioridades y volumen',
    width: 1080,
    onClose,
    footer: h(React.Fragment, null, h("div", { role: 'status', style: { flex: '1 1 220px', alignSelf: 'center', fontSize: 13, lineHeight: 1.4, color: cbColors.zinc600 } }, movidos.length ? 'Cambia ' + enLista(movidos) + '. Lo demás se queda como está en tu tabla.' : hayCambios ? 'Las series se quedan como están en tu tabla.' : 'Son las mismas series de tu tabla. Mueve algo para aplicarlo.'), h(Btn, { variant: 'outline', onClick: onlyPriorities, disabled: busy || !changed.length }, 'Solo prioridades'), h(Btn, {
      onClick: apply, disabled: busy || !hayCambios || !!noDays.length
    }, busy ? 'Guardando…' : 'Aplicar al plan'))
  }, h("div", { style: { fontSize: 13.5, color: cbColors.zinc600, marginBottom: 12, lineHeight: 1.5 } }, h("b", null, '1. '), 'Elige una prioridad y con cuántas series arranca. ', h("b", null, '2. '), 'Toca los músculos que van en ella. ', h("b", null, '3. '), 'Toca "Aplicar al plan". Las series son por semana y cuentan directas más indirectas.'), h(AvisoInteres, { interes, groups, rows, onAssign: assign, onRetry: onLeerInteres }), h(PrioridadesEnGrupo, {
    groups, rows, plan, fases, weeks: program.weeks, i0, coachId, program, arranqueDe: k => arranqueDe(b, k), elegido: b.arr, onArranque: ponerArranque, onSeries: (g, v) => ponerFila(g, conInicio(b, g, v), 'start ' + g), onAssign: assign, onUndo: hist.length ? deshacer : null
  }), aMano.length ? note('No llevan la progresión de las fases, porque alguna semana se ajustó a mano: ' + enLista(aMano.map(g => {
    const otras = plan[g].filter((_, i) => i > i0 && !esSuave(fases[i]));
    return otras.length && otras[0] !== rows[g].start && otras.every(v => v === otras[0]) ? g + ' (' + rows[g].start + ' en la ' + sem(i0) + ' y ' + otras[0] + ' en las demás)' : g;
  })) + '. Así se quedan, o calculo las que siguen desde su número de la ' + sem(i0) + '.', false, ['Calcular las semanas que siguen', () => conVarios(aMano, r => conFormula(b, r))]) : null, unaSerie.length ? note('Quedan con 1 sola serie en alguna sesión: ' + enLista(unaSerie) + '.', true, ['Dejar 2 como mínimo', () => conVarios(unaSerie, r => {
    const m = r.m.map((f, i) => i < hoy ? f : f.map(v => v === 1 ? 2 : v));
    return { ...r, m, ref: m, start: sumaFila(m[i0]) };
  })]) : null, h(RepartoPorDia, {
    groups, rows, names, types, split, rename, cap, weeks: program.weeks, verI, semanas: future, onVer: setVerI, onTypes: chooseTypes, onRename: v => cambiar({ rename: v }), onCap: setCap, onDays: (g, days) => ponerFila(g, conDias(b, rows[g], days, true))
  }), cortas.length && !fasesIni ? h("div", { style: { fontSize: 13.5, lineHeight: 1.5, borderRadius: 10, padding: '9px 12px', marginTop: 10, background: cbColors.amber100, color: cbColors.amber700 } }, 'En Máxima no llegan a ' + VOL_PRIORITY['Máxima'].min + ' series en su semana más alta: ' + cortas.join(', ') + '. Elige cómo llegar, o déjalo así.', h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } }, llegar.map(o => h(Btn, { key: o.t, size: 'sm', variant: 'outline', style: { minHeight: 44 }, onClick: () => conVarios(cortas, r => conFormula(b, { ...r, ...o.v })) }, o.t)))) : null, h(BloqueResumen, { fases, weeks: program.weeks, totals: fases.map((_, i) => groups.reduce((a, g) => a + plan[g][i], 0)), level: program.level, programId: program.id }), h("button", {
    onClick: () => setDetail(!detail), 'aria-expanded': detail,
    style: { display: 'block', minHeight: 44, margin: '14px 0 12px', padding: '0 14px', border: '1px solid ' + cbColors.zinc200, borderRadius: 10, background: cbColors.cardBg, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer' }
  }, detail ? 'Ocultar el ajuste por músculo' : 'Ajustar series, días y fases a mano'), detail ? h(React.Fragment, null, h("div", { style: { fontSize: 13, fontWeight: 700, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 10 } }, "En descarga, bajar las series", h(Select, {
    value: b.pct, 'aria-label': 'Cuánto bajan las series en descarga', onChange: e => ponerDescarga({ pct: parseInt(e.target.value) }), options: [30, 40, 50, 60, 70].map(v => [v, v + '%']), style: { width: 90, padding: '6px 8px' }
  }), "y dejar al menos", h(Select, {
    value: b.min, 'aria-label': 'Mínimo de series por sesión en descarga', onChange: e => ponerDescarga({ min: parseInt(e.target.value) }), options: [1, 2], style: { width: 64, padding: '6px 8px' }
  }), "por sesión"), h("div", { style: { overflowX: 'auto' } }, h("table", { style: { borderCollapse: 'collapse', width: '100%', minWidth: 760 + 62 * fases.length } }, h("thead", null, h("tr", null, ['Músculo', 'Prioridad', i0 ? 'En ' + sem(i0) : 'Inicio', 'Sube/sem', 'Tope', 'Días'].map(t => h("th", { key: t, style: { ...td, fontSize: 12, color: cbColors.zinc500, textAlign: t === 'Músculo' ? 'left' : 'center' } }, t)), fases.map((f, i) => h("th", { key: i, style: { ...td, fontSize: 12, opacity: future.includes(i) ? 1 : 0.45 } }, h("div", null, "S", program.weeks[i].week), h("select", {
    value: f, 'aria-label': 'Fase de la semana ' + program.weeks[i].week, disabled: !future.includes(i),
    onChange: e => cambiarFase(i, e.target.value),
    style: { width: 64, fontSize: 11, fontWeight: 700, color: PHASE_COLOR[f], border: '1px solid ' + PHASE_COLOR[f], borderRadius: 8, background: cbColors.cardBg, padding: '4px 1px', fontFamily: 'inherit' }
  }, fasesPara(conDeporte, f).map(x => h("option", { key: x, value: x }, { introduccion: 'Intro', acumulacion: 'Acum', base: 'Base', mantenimiento: 'Mant', competitivo: 'Comp', descarga: 'Desc' }[x]))))))), h("tbody", null, groups.map(g => h("tr", { key: g, style: { opacity: active.includes(g) ? 1 : 0.6 } }, h("td", { style: { ...td, textAlign: 'left', fontWeight: 700, whiteSpace: 'nowrap', position: 'sticky', left: 0, zIndex: 1, background: cbColors.cardBg } }, g), h("td", { style: td }, h(Select, {
    value: rows[g].priority, 'aria-label': 'Prioridad ' + g, options: ORDEN_PRIORIDAD.map(k => [k, k === '—' ? 'Sin definir' : k]),
    onChange: e => assign({ [g]: e.target.value }), style: { width: 128, padding: '6px 8px', fontSize: 13 }
  })), h("td", { style: td }, num(g, 'start', 'Series al inicio')), h("td", { style: td }, num(g, 'step', 'Series que sube')), h("td", { style: td }, num(g, 'max', 'Tope')), h("td", { style: { ...td, whiteSpace: 'nowrap' } }, names.map((n, di) => h("button", {
    key: di, title: n, 'aria-label': g + ', ' + n, 'aria-pressed': rows[g].days.includes(di),
    onClick: () => ponerFila(g, conDias(b, rows[g], rows[g].days.includes(di) ? rows[g].days.filter(x => x !== di) : [...rows[g].days, di], true)),
    style: { width: 28, height: 28, marginRight: 3, borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 700, border: '1px solid ' + (rows[g].days.includes(di) ? cbColors.emerald600 : cbColors.zinc200), background: rows[g].days.includes(di) ? cbColors.emerald600 : cbColors.cardBg, color: rows[g].days.includes(di) ? '#fff' : cbColors.zinc500 }
  }, di + 1))), plan[g].map((v, i) => h("td", { key: i, style: { ...td, fontWeight: 700, opacity: future.includes(i) ? 1 : 0.45 } }, v || '·'))))), h("tfoot", null, h("tr", null, h("td", { colSpan: 6, style: { ...td, textAlign: 'left', fontWeight: 700 } }, "Total, y RIR de la fase"), fases.map((f, i) => h("td", { key: i, style: { ...td, fontWeight: 700 } }, groups.reduce((a, g) => a + plan[g][i], 0), h("div", { style: { fontSize: 11, color: cbColors.zinc500 } }, "RIR ", leerReceta().rirCarga ? CARGAS.map(c => rirPorCarga(fases, i, program.level || 'I', c)).join('/') : rirDeSemana(fases, i, program.level || 'I')))))))), h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 8 } }, "Días: ", names.map((n, i) => i + 1 + ' ' + n).join(', '))) : null, noDays.length ? note('Falta elegir en qué días va: ' + noDays.join(', ') + '.', true) : null, heavy.length ? note('Pasan de ' + cap + ' series en un mismo día en alguna semana: ' + heavy.join(', ') + '. Puedes agregarles otro día o bajar sus series.', true) : null, unDia.length ? note('Quedan en un solo día: ' + unDia.join(', ') + '. Si buscas que crezcan, dos días ayudan a acomodar el volumen; con las mismas series, los estudios no lo exigen.') : null, active.some(g => rows[g].priority === '—') ? note('Sin prioridad, pero con series en tu tabla: ' + enLista(active.filter(g => rows[g].priority === '—')) + '. Se quedan como están. Si quieres quitarlas, ponlas en 0.') : null, note((resumen.length ? 'Al aplicar cambia en tu tabla: ' + resumen.join(', ') + '. ' : '') + (hoy ? 'Las semanas que ya pasaron no cambian. ' : '') + 'Los ejercicios no se tocan aquí: después te digo cuáles llevan otras series y tú decides si pasarlas.'), err ? note(err, true) : null);
}

const PRIORIDAD_COLOR = { 'Máxima': '#B91C1C', 'Primaria': '#047857', 'Secundaria': '#0369A1', 'Terciaria': '#92400E', 'Mantenimiento': '#52525B' };
/* Puntos de partida para repartir prioridades. PROPUESTA pendiente de validar por el coach; lo que no
   aparece queda en Mantenimiento. */
const PRIORIDAD_PLANTILLAS = {
  'Glúteo y pierna': { Primaria: ['Glúteo', 'Cuádriceps', 'Isquiotibiales'], Secundaria: ['Espalda', 'Deltoide lateral'], Terciaria: ['Pantorrilla', 'Aductores', 'Abdomen'] },
  'Torso': { Primaria: ['Pecho', 'Espalda', 'Deltoide lateral'], Secundaria: ['Bíceps', 'Tríceps', 'Deltoide posterior'], Terciaria: ['Cuádriceps', 'Isquiotibiales', 'Glúteo', 'Abdomen'] }
};
/* Prioridades por categoría de culturismo, tomadas del material de Azael (criterio práctico, sin estudios). Trapecio
   no es un grupo de volumen aquí. Classic Physique y Bodybuilding ponen 8 grupos en Máxima: son más de 140 series por
   semana, así que se propone todo un escalón abajo y el coach sube el énfasis de cada bloque. */
const DELTOIDES = ['Deltoide anterior', 'Deltoide lateral', 'Deltoide posterior'];
const PRIORIDAD_CATEGORIAS = {
  'Bikini': { 'Máxima': ['Glúteo', 'Isquiotibiales', 'Deltoide lateral'], Primaria: ['Espalda', 'Deltoide posterior', 'Pantorrilla'], Secundaria: ['Abdomen', 'Bíceps', 'Tríceps', 'Deltoide anterior', 'Cuádriceps', 'Aductores'], Terciaria: ['Pecho'] },
  'Wellness': { 'Máxima': ['Cuádriceps', 'Glúteo', 'Isquiotibiales', 'Aductores'], Primaria: ['Deltoide lateral', 'Deltoide posterior', 'Espalda', 'Pantorrilla'], Secundaria: ['Abdomen', 'Deltoide anterior', 'Bíceps', 'Tríceps'], Terciaria: ['Pecho'] },
  'Figura': { Primaria: ['Cuádriceps', 'Glúteo', 'Isquiotibiales', 'Espalda', ...DELTOIDES], Secundaria: ['Aductores', 'Bíceps', 'Tríceps', 'Pantorrilla'], Terciaria: ['Abdomen', 'Pecho'] },
  "Men's Physique": { 'Máxima': [...DELTOIDES, 'Pecho', 'Espalda'], Primaria: ['Bíceps', 'Tríceps', 'Abdomen'], Secundaria: ['Pantorrilla', 'Glúteo'], Terciaria: ['Cuádriceps', 'Isquiotibiales', 'Aductores'] },
  'Classic Physique': { Primaria: [...DELTOIDES, 'Pecho', 'Espalda', 'Cuádriceps', 'Isquiotibiales', 'Aductores'], Secundaria: ['Pantorrilla', 'Bíceps', 'Tríceps', 'Glúteo'], Terciaria: ['Abdomen'] },
  'Bodybuilding': { Primaria: [...DELTOIDES, 'Pecho', 'Espalda', 'Cuádriceps', 'Isquiotibiales', 'Aductores'], Secundaria: ['Pantorrilla', 'Bíceps', 'Tríceps', 'Glúteo', 'Abdomen'] }
};
const CATEGORIA_BAJA = ['Figura', 'Classic Physique', 'Bodybuilding'];
/* Cuántos músculos caben en cada prioridad por bloque, del material de Azael (criterio práctico). Con algún
   músculo en Máxima el programa es de especialización y bajan los topes. Solo avisa, nunca bloquea. */
const LIMITES_PRIORIDAD = {
  general: { 'Máxima': [0, 2], Primaria: [1, 4], Secundaria: [2, 6] },
  especializacion: { 'Máxima': [1, 2], Primaria: [1, 3], Secundaria: [2, 4] }
};
const limitesDe = cuenta => {
  const esp = !!cuenta('Máxima');
  const tope = LIMITES_PRIORIDAD[esp ? 'especializacion' : 'general'];
  return { esp, tope, pasados: Object.keys(tope).filter(k => cuenta(k) > tope[k][1]) };
};
const seriesDe = k => VOL_PRIORITY[k].min === VOL_PRIORITY[k].max ? VOL_PRIORITY[k].max + (VOL_PRIORITY[k].max === 1 ? ' serie' : ' series') : VOL_PRIORITY[k].min + ' a ' + VOL_PRIORITY[k].max + ' series';
const llevasDe = (k, tope, cuenta) => tope[k] ? cuenta(k) + ' de ' + tope[k][1] + ' músculos' : cuenta(k) + (cuenta(k) === 1 ? ' músculo' : ' músculos');
/* El límite que toca y el aviso si se pasa. La usan la ventana de prioridades y la tabla de Dosificación;
   en la tabla van además los contadores, porque ahí no hay botones que los lleven. */
function GuiaLimites({ cuenta, contadores }) {
  const h = React.createElement;
  const { esp, tope, pasados } = limitesDe(cuenta);
  return h("div", { style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600, margin: '2px 0 8px' } }, contadores ? h("div", { role: 'group', 'aria-label': 'Músculos por prioridad', style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 } }, Object.keys(PRIORIDAD_COLOR).map(k => h("span", {
    key: k, style: { padding: '5px 10px', borderRadius: 10, border: '2px solid ' + PRIORIDAD_COLOR[k], fontWeight: 700, color: pasados.includes(k) ? cbColors.amber700 : cbColors.zinc700, background: pasados.includes(k) ? cbColors.amber100 : cbColors.cardBg }
  }, k + ': ' + llevasDe(k, tope, cuenta) + ', ' + seriesDe(k)))) : null, h("b", null, esp ? 'Especialización: ' : 'Programa general: '), (esp ? '1 a 2 en Máxima, 1 a 3 en Primaria y 2 a 4 en Secundaria' : '1 a 4 en Primaria y 2 a 6 en Secundaria') + '; el resto en Terciaria.' + (esp ? '' : ' Si pones alguno en Máxima, bajan los límites.'), pasados.length ? h("div", { role: 'status', style: { fontSize: 13.5, borderRadius: 10, padding: '9px 12px', marginTop: 8, background: cbColors.amber100, color: cbColors.amber700 } }, 'Pasas el límite por bloque en ' + pasados.join(' y ') + '. Puedes bajar algunos y rotarlos en el siguiente bloque, o dejarlo así.') : null);
}
/* ── Prioridades en grupo: cada prioridad enseña su rango y con cuántas series arranca; se escoge una y se tocan todos los
   músculos que van en ella. El número de cada músculo también se puede mover suelto. ── */
function PrioridadesEnGrupo({ groups, rows, plan, fases, weeks, i0, coachId, program, arranqueDe, elegido, onArranque, onSeries, onAssign, onUndo }) {
  const h = React.createElement;
  const [brush, setBrush] = React.useState('Primaria');
  const [categ, setCateg] = React.useState('');
  const [saved, setSaved] = React.useState([]);
  const [savedErr, setSavedErr] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    Promise.all([window.CBS.listPrioridadesGuardadas(coachId, program.id), window.CBS.listPatients(coachId)]).then(([r, pats]) => {
      if (!alive) return;
      const names = {};
      pats.forEach(x => { names[x.id] = x.name; });
      setSavedErr(!!r.error);
      setSaved(r.data.map(x => ({ ...x, own: x.patient_id === program.patient_id, label: (x.patient_id === program.patient_id ? 'Este cliente' : names[x.patient_id] || 'Otro cliente') + ': ' + (x.name || 'Programa sin nombre') })).sort((a, b) => b.own - a.own));
    }).catch(() => alive && setSavedErr(true));
    return () => { alive = false; };
  }, [program.id]);
  const keys = Object.keys(PRIORIDAD_COLOR);
  const free = groups.filter(g => rows[g].priority === '—');
  const cuenta = k => groups.filter(g => rows[g].priority === k).length;
  const { tope, pasados } = limitesDe(cuenta);
  const all = (list, pr) => Object.fromEntries(list.map(g => [g, pr]));
  const usePreset = map => onAssign({ ...all(groups, 'Mantenimiento'), ...Object.assign({}, ...Object.keys(map).map(pr => all(map[pr], pr))) });
  const totals = fases.map((_, i) => groups.reduce((a, g) => a + plan[g][i], 0));
  const top = Math.max(1, ...totals);
  const sem = i => 'S' + weeks[i].week;
  const small = { minHeight: 44, padding: '0 14px', borderRadius: 10, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' };
  const line = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' };
  const enlace = { display: 'block', width: '100%', minHeight: 32, padding: '4px 0 0', border: 'none', background: 'none', textAlign: 'left', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, color: cbColors.emerald700, textDecoration: 'underline', cursor: 'pointer' };
  const tarjeta = k => {
    const on = brush === k, v = arranqueDe(k), idea = VOL_FASES_DEFAULT[k], minimo = VOL_PRIORITY[k].min;
    const suyos = groups.filter(g => rows[g].priority === k);
    const llega = v < minimo ? progresionDesde(fases, i0, v, { step: idea.step, max: VOL_PRIORITY[k].max }).findIndex((x, i) => i >= i0 && !esSuave(fases[i]) && x >= minimo) : i0;
    return h("div", { key: k, style: { border: '2px solid ' + PRIORIDAD_COLOR[k], borderRadius: 12, overflow: 'hidden', background: cbColors.cardBg } }, h("button", {
      'aria-pressed': on, onClick: () => setBrush(k),
      style: { display: 'block', width: '100%', minHeight: 64, padding: '8px 10px', lineHeight: 1.4, textAlign: 'left', border: 'none', background: on ? PRIORIDAD_COLOR[k] : 'transparent', color: on ? '#fff' : cbColors.zinc700, fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, cursor: 'pointer' }
    }, h("div", null, k), h("div", { style: { fontSize: 12.5, fontWeight: 600 } }, seriesDe(k) + ' por semana'), h("div", { style: { fontSize: 12.5, fontWeight: 600, ...(pasados.includes(k) ? { display: 'inline-block', padding: '0 6px', marginLeft: -6, borderRadius: 6, background: cbColors.amber100, color: cbColors.amber700 } : {}) } }, llevasDe(k, tope, cuenta))), h("div", { style: { padding: '8px 10px 10px' } }, h("div", { style: { fontSize: 12.5, fontWeight: 700, color: cbColors.zinc600, marginBottom: 4 } }, i0 ? 'En la ' + sem(i0) + ' lleva' : 'Arranca en'), h(ContadorSeries, {
      valor: v, min: 1, etiqueta: 'Series con las que arranca ' + k, onCambio: n => onArranque(k, n)
    }), v === idea.start ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, paddingTop: 6 } }, 'Sugerido para iniciar') : h("button", { style: enlace, onClick: () => onArranque(k, idea.start) }, 'Puedes iniciar en ' + idea.start), llega !== i0 ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, llega < 0 ? 'No llega a ' + minimo + ' en este programa' : 'Llega a ' + minimo + ' en la ' + sem(llega)) : null, suyos.some(g => rows[g].start !== v) && (v >= idea.start || v === elegido[k]) ? h("button", { style: enlace, onClick: () => onArranque(k, v, true) }, 'Poner ' + v + ' a los ' + suyos.length + ' músculos') : null));
  };
  return h("div", { style: { display: 'flex', flexDirection: 'column', gap: 12 } }, h("div", { style: line }, Object.keys(PRIORIDAD_PLANTILLAS).map(k => h("button", { key: k, style: small, onClick: () => usePreset(PRIORIDAD_PLANTILLAS[k]) }, k)), h(Select, {
    value: '', 'aria-label': 'Plantilla por categoría', options: [['', 'Plantilla por categoría…'], ...Object.keys(PRIORIDAD_CATEGORIAS).map(k => [k, k])],
    onChange: e => { if (e.target.value) { setCateg(e.target.value); usePreset(PRIORIDAD_CATEGORIAS[e.target.value]); } }, style: { width: 230, maxWidth: '100%', minHeight: 44, fontSize: 13.5 }
  }), saved.length ? h(Select, {
    value: '', 'aria-label': 'Copiar prioridades de otro programa',
    options: [['', 'Copiar de otro programa…'], ...saved.map(x => [x.id, x.label])],
    onChange: e => { const src = saved.find(x => String(x.id) === e.target.value); if (src) onAssign({ ...all(groups, '—'), ...src.prioridades }); },
    style: { width: 230, maxWidth: '100%', minHeight: 44, fontSize: 13.5 }
  }) : null, h("button", { style: { ...small, opacity: onUndo ? 1 : .45, cursor: onUndo ? 'pointer' : 'default' }, disabled: !onUndo, onClick: onUndo }, 'Deshacer')), categ ? h("div", { style: { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.5 } }, categ + ': punto de partida según cómo se juzga la categoría. Ajústalo a la persona.' + (CATEGORIA_BAJA.includes(categ) ? ' La puse un escalón abajo de tu material, porque con tantos músculos en Máxima el volumen no cabe en la semana.' : '')) : null, savedErr ? h("div", { style: { fontSize: 13, color: cbColors.amber700 } }, 'No se pudieron cargar tus programas anteriores para copiar sus prioridades.') : null, h("div", null, h("div", { role: 'group', 'aria-label': 'Prioridad que vas a asignar', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginBottom: 8 } }, keys.map(tarjeta)), h(GuiaLimites, { cuenta }), h("div", { style: { position: 'sticky', top: -6, zIndex: 2, background: cbColors.modalBg, padding: '8px 0', fontSize: 14, fontWeight: 700 } }, 'Toca los músculos que van en ', h("span", { style: { display: 'inline-block', padding: '2px 10px', borderRadius: 8, background: PRIORIDAD_COLOR[brush], color: '#fff' } }, brush), h("span", { style: { fontSize: 13, fontWeight: 400, color: cbColors.zinc500 } }, '  El número es de la semana ' + weeks[i0].week + '.')), h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 } }, groups.map(g => {
    const pr = rows[g].priority;
    const on = pr !== '—';
    const pico = Math.max(...plan[g].slice(i0));
    return h("div", { key: g, style: { display: 'flex', flexDirection: 'column', borderRadius: 12, border: on ? '2px solid ' + PRIORIDAD_COLOR[pr] : '2px dashed ' + cbColors.zinc200, background: on ? PRIORIDAD_COLOR[pr] : cbColors.cardBg, color: on ? '#fff' : cbColors.zinc700 } }, h("button", {
      'aria-label': g + ', ' + (on ? pr : 'sin prioridad'), onClick: () => onAssign({ [g]: pr === brush ? '—' : brush }),
      style: { flex: 1, minHeight: 56, padding: '9px 10px 6px', textAlign: 'left', border: 'none', background: 'none', color: 'inherit', fontFamily: 'inherit', cursor: 'pointer' }
    }, h("div", { style: { fontSize: 14.5, fontWeight: 700 } }, g), h("div", { style: { fontSize: 12.5, marginTop: 2 } }, on ? pr + (pico > rows[g].start ? ', sube a ' + pico : '') : 'Sin prioridad')), on || pico ? h("div", { style: { padding: '0 8px 8px' } }, h(ContadorSeries, { valor: rows[g].start, etiqueta: 'Series por semana de ' + g, sobreColor: on, onCambio: v => onSeries(g, v) })) : null);
  }))), free.length && free.length < groups.length ? h("button", { style: { ...small, alignSelf: 'flex-start' }, onClick: () => onAssign(all(free, brush)) }, (free.length === 1 ? 'Poner el que falta en ' : 'Poner los ' + free.length + ' que faltan en ') + brush) : null, h("div", null, h("div", { style: { fontSize: 13.5, fontWeight: 700, marginBottom: 6 } }, 'Series totales por semana'), h("div", { style: { display: 'flex', gap: 4, alignItems: 'flex-end' } }, totals.map((t, i) => h("div", { key: i, style: { flex: 1, minWidth: 0, textAlign: 'center' } }, h("div", { style: { fontSize: 13, fontWeight: 700 } }, t), h("div", { style: { height: Math.round(4 + 44 * t / top), borderRadius: 4, background: PHASE_COLOR[fases[i]] } }), h("div", { style: { fontSize: 11.5, color: cbColors.zinc500, marginTop: 3 } }, sem(i)))))));
}

/* ── En qué días va cada músculo: división de la semana, o un tipo distinto para cada día. Enseña la misma semana que la tabla. ── */
function RepartoPorDia({ groups, rows, names, types, split, rename, cap, weeks, verI, semanas, onVer, onTypes, onRename, onCap, onDays }) {
  const h = React.createElement;
  const div = split ? Object.keys(DIVISIONES).find(k => {
    let n = 0;
    return types.every(t => t === 'deporte' || t === DIVISIONES[k][n++ % DIVISIONES[k].length]);
  }) || 'mix' : '';
  const choose = k => {
    let n = 0;
    onTypes(types.map(t => t === 'deporte' ? t : DIVISIONES[k][n++ % DIVISIONES[k].length]));
  };
  const inDay = di => groups.filter(g => rows[g].days.length && rows[g].m[verI][di] > 0).map(g => [g, rows[g].m[verI][di]]);
  const field = { minHeight: 44, fontSize: 14 };
  return h("div", { style: { marginTop: 18 } }, h("div", { style: { fontSize: 15, fontWeight: 700, marginBottom: 8 } }, 'Cómo se reparte en la semana'), h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' } }, h(Select, {
    value: div, 'aria-label': 'División de la semana',
    options: [...(split ? [] : [['', 'Como está hoy']]), ...Object.keys(DIVISIONES).map(k => [k, k === 'Cuerpo completo' ? 'Full body' : k === 'Push / Pull / Legs' ? 'Push / Pull / Pierna' : k]), ...(div === 'mix' ? [['mix', 'Combinada']] : [])],
    onChange: e => { if (DIVISIONES[e.target.value]) choose(e.target.value); }, style: { ...field, width: 230, maxWidth: '100%' }
  }), h("label", { style: { fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 8 } }, 'Ver la', h(Select, {
    value: verI, 'aria-label': 'Semana que ves en el reparto', options: semanas.map(i => [i, 'Semana ' + weeks[i].week]), onChange: e => onVer(+e.target.value), style: { ...field, width: 132 }
  })), h("label", { style: { fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 8 } }, 'Avisar si un músculo pasa de', h(NumInput, { value: cap || '', min: '1', 'aria-label': 'Tope de series por músculo en un día', onChange: e => onCap(Math.max(0, parseInt(e.target.value) || 0)), style: { width: 56, minHeight: 44, textAlign: 'center' } }), 'series al día')), h("div", { style: { fontSize: 13, color: cbColors.zinc500, margin: '10px 0' } }, 'Series de la semana ' + weeks[verI].week + ', las mismas de tu tabla. Toca un músculo para quitarlo de ese día; sus series pasan a sus otros días.'), h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 } }, names.map((n, di) => {
    const list = inDay(di);
    const total = list.reduce((a, x) => a + x[1], 0);
    if (types[di] === 'deporte') return h("div", { key: di, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: 12 } }, h("div", { style: { fontWeight: 700, fontSize: 14 } }, 'Día ' + (di + 1) + ': ' + n), h("div", { style: { fontSize: 13, color: cbColors.zinc500, marginTop: 4 } }, 'Día de deporte. No se le ponen series.'));
    return h("div", { key: di, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: 12 } }, h("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, fontWeight: 700, marginBottom: 8 } }, h("span", null, /^d[ií]a \d/i.test(n) ? n : 'Día ' + (di + 1) + ': ' + n), h("span", { style: { whiteSpace: 'nowrap' } }, total + (total === 1 ? ' serie' : ' series'))), h(Select, {
      value: types[di], 'aria-label': 'Tipo del día ' + (di + 1), options: Object.keys(TIPO_DIA_LABEL).map(k => [k, TIPO_DIA_LABEL[k]]),
      onChange: e => onTypes(types.map((t, i) => i === di ? e.target.value : t)), style: { ...field, width: '100%' }
    }), h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0' } }, list.map(([g, s]) => h("button", {
      key: g, 'aria-label': 'Quitar ' + g + ' del día ' + (di + 1), onClick: () => onDays(g, rows[g].days.filter(x => x !== di)),
      style: { minHeight: 40, padding: '0 10px', borderRadius: 9, border: cap && s > cap ? '2px solid ' + cbColors.amber700 : '1px solid transparent', background: cap && s > cap ? cbColors.amber100 : cbColors.zinc100, color: cap && s > cap ? cbColors.amber700 : cbColors.zinc700, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer' }
    }, g + ' ' + s, h("span", { 'aria-hidden': true, style: { marginLeft: 6, color: cbColors.zinc500 } }, '✕')))), h(Select, {
      value: '', 'aria-label': 'Agregar músculo al día ' + (di + 1),
      options: [['', 'Agregar músculo…'], ...groups.filter(g => rows[g].start > 0 && !rows[g].days.includes(di)).map(g => [g, g])],
      onChange: e => { const g = e.target.value; if (g) onDays(g, [...rows[g].days, di]); }, style: { ...field, width: '100%' }
    }));
  })), split ? h("label", { style: { display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, marginTop: 8, fontSize: 13.5 } }, h("input", { type: 'checkbox', checked: rename, onChange: e => onRename(e.target.checked), style: { width: 20, height: 20 } }), 'Cambiar también el nombre de los días: ' + nombresPorTipo(types).map((x, i) => types[i] === 'deporte' ? names[i] : x).join(', ')) : null);
}

/* ── Qué porción de cada músculo se enfatiza en la semana y cuál no. Solo informa y solo lo ve el coach. ── */
const RESPALDO_LABEL = { crecimiento: 'medido en crecimiento', activacion: 'solo activación', anatomia: 'solo anatomía' };
const PORCION_NOTA = {
  'Bíceps': ['Cambiar la posición del hombro no hizo crecer más el bíceps completo en dos estudios; no midieron cada cabeza.', [['Attarieh 2025', '10.1002/ejsc.12279'], ['Larsen 2026', '10.3389/fphys.2026.1750722']]],
  'Tríceps': ['La cabeza larga creció más con la extensión sobre la cabeza que con el brazo abajo, pero con las dos creció.', [['Maeo 2023', '10.1080/17461391.2022.2100279']]],
  'Cuádriceps': ['El recto femoral creció más con extensión de rodilla que con sentadilla; el vasto lateral distal, más con sentadilla.', [['Kassiano 2026', '10.1519/JSC.0000000000005338']]],
  'Isquiotibiales': ['El curl sentado hizo crecer más que el acostado.', [['Maeo 2021', '10.1249/MSS.0000000000002523']]],
  'Pantorrilla': ['De pie creció mucho más el gastrocnemio que sentado; el sóleo creció parecido.', [['Kinoshita 2023', '10.3389/fphys.2023.1272106']]],
  'Pecho': ['El press inclinado activa más la parte clavicular y el plano la esternocostal. Activación no es lo mismo que crecimiento.', [['Cabral 2022', '10.1111/sms.14082']]],
  'Glúteo': ['El glúteo mayor creció parecido con hip thrust y sentadilla; el medio y menor casi no crecieron con ninguno.', [['Plotkin 2023', '10.3389/fphys.2023.1279170']]]
};
function PorcionesSemana({ week }) {
  const h = React.createElement;
  const exs = week.days.flatMap(d => d.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento'));
  const orden = Object.keys(RESPALDO_LABEL);
  const rows = [...new Set(PORCIONES.map(x => x[0]))].map(m => {
    const mine = exs.filter(dx => dx.group === m);
    const total = mine.reduce((a, dx) => a + (dx.sets || 0), 0);
    return { m, total, sin: mine.filter(dx => !EJ_PORCION[dx.exerciseId]).map(dx => dx.name), partes: [...new Set(PORCIONES.filter(x => x[0] === m).map(x => x[1]))].map(n => {
      const con = mine.filter(dx => (EJ_PORCION[dx.exerciseId] || []).some(z => z.porcion === n && z.musculo === m));
      return { n, sets: con.reduce((a, dx) => a + (dx.sets || 0), 0), nombres: orden.map(k => [k, [...new Set(con.filter(dx => EJ_PORCION[dx.exerciseId].find(z => z.porcion === n && z.musculo === m).respaldo === k).map(dx => dx.name))]]).filter(z => z[1].length).map(z => z[1].join(', ') + ' (' + RESPALDO_LABEL[z[0]] + ')').join('; ') };
    }) };
  }).filter(r => r.total);
  const piezas = Object.keys(PIEZAS).map(m => {
    const mine = exs.filter(dx => dx.group === m);
    const hay = new Set(mine.map(dx => piezaDe(m, patronDe({ id: dx.exerciseId, name: dx.name, group: m }))));
    return { m, n: mine.length, si: Object.keys(PIEZAS[m]).filter(k => hay.has(k)), no: Object.keys(PIEZAS[m]).filter(k => !hay.has(k)) };
  }).filter(x => x.n);
  if (!rows.length && !piezas.length) return null;
  return h(Card, { style: { marginTop: 14 } }, piezas.length ? h("details", null, h("summary", { style: { cursor: 'pointer', fontSize: 15, fontWeight: 700, minHeight: 44, padding: '10px 0' } }, 'Movimientos que faltan en la semana ' + week.week), h("div", { style: { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.5, marginBottom: 6 } }, 'No hace falta tenerlos todos. Úsalo para decidir qué agregar a los músculos prioritarios.'), piezas.map(x => h("div", { key: x.m, style: { fontSize: 13.5, lineHeight: 1.5, padding: '7px 0', borderTop: '1px solid ' + cbColors.zinc100 } }, h("b", null, x.m + ': '), x.si.join(', ').toLowerCase() || 'sin clasificar', x.no.length ? h("span", { style: { color: cbColors.amber700 } }, '. Falta: ' + x.no.join(', ').toLowerCase()) : '. Completo'))) : null, !rows.length ? null : h("details", null, h("summary", { style: { cursor: 'pointer', fontSize: 15, fontWeight: 700, minHeight: 44, padding: '10px 0' } }, 'Porciones que trabajas en la semana ' + week.week), h("div", { style: { fontSize: 13, color: cbColors.zinc600, lineHeight: 1.5, marginBottom: 10 } }, 'Series directas de los ejercicios que ponen énfasis en cada porción. Una serie puede contar en dos porciones. Que una porción no tenga énfasis no quiere decir que no se trabaje.'), h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 } }, rows.map(r => h("div", { key: r.m, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: 12, fontSize: 13.5 } }, h("div", { style: { fontWeight: 700, marginBottom: 4 } }, r.m + ', ' + r.total + ' series'), r.partes.map(x => h("div", { key: x.n, style: { padding: '6px 0', borderTop: '1px solid ' + cbColors.zinc100 } }, h("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 8 } }, h("span", null, x.n), h("b", { style: { whiteSpace: 'nowrap', color: x.sets ? undefined : cbColors.amber700 } }, x.sets ? x.sets + ' series' : 'Sin énfasis')), x.sets ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, x.nombres) : null)), r.sin.length ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 4 } }, 'Sin clasificar: ' + [...new Set(r.sin)].join(', ')) : null, PORCION_NOTA[r.m] ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc600, lineHeight: 1.45, marginTop: 6 } }, PORCION_NOTA[r.m][0], ' PubMed: ', PORCION_NOTA[r.m][1].map(([t, d], i) => h(React.Fragment, { key: d }, i ? ', ' : '', h("a", { href: 'https://doi.org/' + d, target: '_blank', rel: 'noopener noreferrer', style: { color: cbColors.emerald700 } }, t))), '.') : null)))));
}

function FatigaTag({ x, receta }) {
  const f = fatigaDe(x, receta);
  const [bg, fg] = { alta: [cbColors.red100, cbColors.red700], media: [cbColors.amber100, cbColors.amber700], baja: [cbColors.zinc100, cbColors.zinc700] }[f];
  return React.createElement("span", { style: { display: 'inline-block', background: bg, color: fg, borderRadius: 7, padding: '2px 8px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' } }, 'Fatiga ' + f);
}
/* ── Arma las sesiones con una receta (multiarticulares y aislados). Enseña los ejercicios antes de
   guardarlos, solo llena músculos vacíos y nunca pisa ejercicios que ya estén puestos. ── */
function GenerarSesionesModal({ program, coachId, groups, week, dayPlan, priorityOf, onClose, onApplied }) {
  const h = React.createElement;
  const [cat, setCat] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [swaps, setSwaps] = React.useState({}); // 'día|id original' -> id elegido por el coach
  const [loads, setLoads] = React.useState({}); // 'día|id' -> carga elegida por el coach
  const [receta, setReceta] = React.useState(leerReceta);
  const [parc, setParc] = React.useState({}); // 'día|id' -> sentadilla en rango parcial
  const [conCal, setConCal] = React.useState(true);
  const [conEq, setConEq] = React.useState(true);
  const [cal, setCal] = React.useState({}); // día -> calentamiento editado por el coach
  const [cuid, setCuid] = React.useState(null);
  const setR = (k, v) => { const r = { ...receta, [k]: v }; setReceta(r); setSwaps({}); setLoads({}); try { localStorage.setItem('cb_receta_sesion', JSON.stringify(r)); } catch (e) {} };
  React.useEffect(() => {
    let alive = true;
    Promise.all([window.CBS.listExercises(), window.CBS.getExcludedExercises(program.patient_id)]).then(([all, ex]) => alive && setCat(all.filter(x => !ex.includes(x.id)))).catch(() => alive && setErr('No se pudo cargar el catálogo. Cierra y vuelve a abrir.'));
    window.CBS.getClinicalRecord(program.patient_id).then(r => alive && setCuid(leerCuidados(r))).catch(() => {});
    return () => { alive = false; };
  }, [program.id]);
  const order = Object.keys(PRIORIDAD_COLOR);
  const byGroup = {};
  (cat || []).forEach(x => (byGroup[x.muscle_group] = byGroup[x.muscle_group] || []).push(x));
  const setsOf = (w, day, g) => { const pl = dayPlan[w.week + '-' + day.dayIndex]; return pl && pl[g] || 0; };
  const already = (day, g) => day.exercises.some(dx => dx.group === g);
  // La semana que se está viendo decide qué ejercicios ya hay. Cuentan desde el principio, también los puestos a mano en otros días.
  const ref = program.weeks.find(w => w.week === week) || program.weeks[0];
  const used = {};
  puestosEn(ref.days).forEach(x => contarUso(used, x, x.group));
  const nDays = Math.max(0, ...program.weeks.map(w => w.days.length));
  // Una sola selección por día, con la semana más alta: así los ejercicios se repiten y se ve el progreso.
  const sel = !cat ? [] : Array.from({ length: nDays }, (_, di) => {
    const need = groups.map((g, i) => ({ g, i, maxima: priorityOf(g) === 'Máxima', sets: Math.max(0, ...program.weeks.map(w => { const d = w.days[di]; return d && !d.done && !already(d, g) ? setsOf(w, d, g) : 0; })) })).filter(n => n.sets > 0).sort((a, b) => (order.indexOf(priorityOf(a.g)) + 99) % 99 - (order.indexOf(priorityOf(b.g)) + 99) % 99 || a.i - b.i);
    const have = (ref.days[di] ? ref.days[di].exercises : []).map(dx => EJ_CLASE[dx.exerciseId]).filter(Boolean);
    return armarDia({ need, byGroup, receta, used, yaPatron: (ref.days[di] ? ref.days[di].exercises : []).filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento').map(dx => patronDe({ id: dx.exerciseId, name: dx.name, group: dx.group })).filter(Boolean), yaMulti: have.filter(c => c.tipo === 'M').length, yaAlta: (ref.days[di] ? ref.days[di].exercises : []).filter(dx => fatigaDe(dx, receta) === 'alta').length }).map(k => {
      const id = swaps[di + '|' + k.ex.id];
      const ex = id && cat.find(x => x.id === id) || k.ex;
      return { ...k, from: k.ex.id, ex, load: loads[di + '|' + ex.id] || loadOf(ex) };
    });
  });
  // Series de cada ejercicio en una semana: el total del músculo es exactamente el planeado
  const mains = day => day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
  const forDay = (w, wi, di, plan) => {
    const day = w.days[di];
    if (!day || day.done) return [];
    const list = [];
    groups.forEach(g => {
      const total = plan ? plan[di][g] : setsOf(w, day, g);
      if (!total || already(day, g)) return;
      const mine = sel[di].filter(k => k.g === g).slice(0, cuantosEjercicios(total, priorityOf(g) === 'Máxima'));
      repartirSeries(total, mine.length || 1).forEach((s, k) => mine[k] && list.push({ ...mine[k], sets: s }));
    });
    return list.sort((a, b) => sel[di].findIndex(k => k.from === a.from) - sel[di].findIndex(k => k.from === b.from));
  };
  const comoExs = (w, listas) => w.days.flatMap((d, di) => [...mains(d).map(dx => ({ id: dx.exerciseId, sets: dx.sets || 0, parcial: esParcial(dx.notes) })), ...listas[di].map(k => ({ id: k.ex.id, sets: k.sets, parcial: !!parc[di + '|' + k.ex.id] }))]);
  // La meta de cada músculo cuenta directas más indirectas: se bajan directas hasta que el total quede en la
  // meta, sin pasar de quitar la mitad, sin bajar del mínimo de su rango y dejando al menos 2 series en cada día. Bajar un músculo cambia las
  // indirectas de otros, por eso se repite unas veces.
  const ajustar = w => {
    const base = w.days.map(d => Object.fromEntries(groups.map(g => [g, d.done || already(d, g) ? 0 : setsOf(w, d, g)])));
    if (!receta.descontar || !receta.indirecta) return base;
    let cur = base;
    for (let n = 0; n < 6; n++) {
      const ind = seriesIndirectas(comoExs(w, w.days.map((_, di) => forDay(w, 0, di, cur))), receta.indirecta);
      const next = base.map(d => ({ ...d }));
      groups.forEach(g => {
        const tot = base.reduce((a, d) => a + d[g], 0);
        const r = VOL_PRIORITY[priorityOf(g)] || { min: 0, max: 0 };
        const suma = tot + (ind[g] || 0);
        // Prioridad máxima conserva su trabajo directo; solo baja si se pasa del tope de su rango
        let quitar = Math.min(Math.floor(tot / 2), priorityOf(g) === 'Máxima' ? Math.max(0, Math.ceil(suma - r.max)) : Math.min(Math.floor(ind[g] || 0), Math.max(0, Math.floor(suma - r.min))));
        while (quitar > 0) {
          const di = next.reduce((b, d, i) => d[g] > next[b][g] ? i : b, 0);
          if (next[di][g] <= 2) break;
          next[di][g]--;
          quitar--;
        }
      });
      if (JSON.stringify(next) === JSON.stringify(cur)) break;
      cur = next;
    }
    return cur;
  };
  const planes = !cat ? [] : program.weeks.map(ajustar);
  const cells = planes.flatMap((pl, wi) => program.weeks[wi].days.flatMap((d, di) => groups.filter(g => pl[di][g] && pl[di][g] !== setsOf(program.weeks[wi], d, g) && forDay(program.weeks[wi], wi, di, pl).some(k => k.g === g)).map(g => ({ g, week: program.weeks[wi].week, di: d.dayIndex, de: setsOf(program.weeks[wi], d, g), sets: pl[di][g] }))));
  // Músculos que bajan en la tabla de Dosificación porque sus indirectas ya cuentan (en la semana que se ve)
  const bajan = w => groups.map(g => ({ g, de: w.days.reduce((a, d) => a + setsOf(w, d, g), 0), menos: cells.filter(c => c.g === g && c.week === w.week).reduce((a, c) => a + c.de - c.sets, 0) })).filter(x => x.menos);
  const fases = program.weeks.map(w => w.phase || '');
  // Reparto de cargas: uno por bloque, con la semana de más series del bloque. Lo que el coach elige a mano manda.
  const bloques = bloquesDe(fases);
  const cargasPorBloque = [...new Set(bloques)].map(b => {
    if (!cat || !receta.cargas) return {};
    const listas = wi => program.weeks[wi].days.flatMap((_, di) => forDay(program.weeks[wi], wi, di, planes[wi]).map(k => ({ ...k, di })));
    const wi = program.weeks.map((_, i) => i).filter(i => bloques[i] === b).sort((x, y) => listas(y).reduce((a, k) => a + k.sets, 0) - listas(x).reduce((a, k) => a + k.sets, 0))[0];
    return repartirCargas(listas(wi).map(k => ({ key: k.di + '|' + k.ex.id, di: k.di, sets: k.sets, tipo: k.tipo || (EJ_CLASE[k.ex.id] || {}).tipo, load: k.load, fijo: !!loads[k.di + '|' + k.ex.id] })), cargasDeBloque(b + bloqueIniDe(program.id)), receta.maxAlta || 99);
  });
  const cargaDe = (k, wi, di) => loads[di + '|' + k.ex.id] || cargasPorBloque[bloques[wi]][di + '|' + k.ex.id] || k.load;
  // Calentamiento de cada día: la plantilla de su tipo o lo que el coach dejó. No toca días que ya tienen.
  const mainOf = day => day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
  const calOf = di => cal[di] || armarCalentamiento(calentPara([...sel[di].map(k => k.g), ...program.weeks.flatMap(w => w.days[di] ? mainOf(w.days[di]).map(dx => dx.group) : [])]), cat, conEq);
  const llevaCal = (w, wi, di) => conCal && !w.days[di].done && w.days[di].sessionType !== 'deporte' && !w.days[di].exercises.some(dx => dx.section === 'calentamiento') && (mainOf(w.days[di]).length > 0 || forDay(w, wi, di, planes[wi]).length > 0);
  const calRows = !cat ? [] : program.weeks.flatMap((w, wi) => w.days.flatMap((day, di) => llevaCal(w, wi, di) ? calOf(di).map((x, i) => ({ program_day_id: day.id, patient_id: program.patient_id, coach_id: coachId, ...filaCalentamiento(cat.find(c => c.id === x.id), i) })) : []));
  const rows = !cat ? [] : program.weeks.flatMap((w, wi) => w.days.flatMap((day, di) => {
    return forDay(w, wi, di, planes[wi]).map((k, i) => {
      const ld = cargaDe(k, wi, di);
      const rirFase = rirDe(fases, wi, program.level || 'I', ld, receta);
      return { program_day_id: day.id, patient_id: program.patient_id, coach_id: coachId, exercise_id: k.ex.id, sets: k.sets, reps: LOAD_PRESET[ld].reps, rir: rirFase != null ? rirFase : LOAD_PRESET[ld].rir, load: ld, rest_sec: restSecForExercise(k.ex), section: 'principal', notes: [parc[di + '|' + k.ex.id] ? RANGO_PARCIAL : '', fases[wi] === 'descarga' && receta.descPeso && !esAsistido(k.ex.name) ? notaDescarga(receta.descPeso) : ''].filter(Boolean).join(' '), pillar: k.ex.pillar || null, sort: day.exercises.length + i };
    });
  }));
  const [seeW, setSeeW] = React.useState(null);
  const fills = program.weeks.filter((w, wi) => cat && w.days.some((_, di) => forDay(w, wi, di, planes[wi]).length));
  const fx = (k, wi) => ({ id: k.ex.id, load: k.load, reps: LOAD_PRESET[k.load].reps, rir: rirDe(fases, wi, program.level || 'I', k.load, receta) ?? LOAD_PRESET[k.load].rir });
  const showW = program.weeks.find(w => w.week === seeW) || fills.find(w => w.week === week) || fills[0] || program.weeks.find(w => w.week === week) || program.weeks[0];
  const showI = program.weeks.indexOf(showW);
  const days = !cat ? [] : showW.days.map((day, di) => {
    const list = forDay(showW, showI, di, planes[showI]).map(k => ({ ...k, load: cargaDe(k, showI, di) }));
    const main = day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
    const all = [...main.map(dx => EJ_CLASE[dx.exerciseId]), ...list.map(k => EJ_CLASE[k.ex.id])];
    const n = t => all.filter(c => c && c.tipo === t).length;
    const faltan = groups.filter(g => planes[showI][di][g] && !list.some(k => k.g === g)).map(g => g + ' (' + planes[showI][di][g] + ')');
    return { day, di, list, faltan, cargados: list.filter(k => k.sets > 5), repite: movimientosRepetidos([...main.map(dx => ({ id: dx.exerciseId, name: dx.name, group: dx.group })), ...list.map(k => k.ex)]), m: n('M'), a: n('A'), alta: [...main, ...list.map(k => fx(k, showI))].filter(x => fatigaDe(x, receta) === 'alta').length, nc: all.filter(c => !c).length };
  });
  const enVista = days.flatMap(d => [...puestosEn([d.day]), ...d.list.map(k => ({ id: k.ex.id, name: k.ex.name, group: k.g, pillar: k.ex.pillar, di: d.day.dayIndex, dia: d.day.name, from: k.from }))]);
  const movs = porMovimiento(enVista);
  // Si un propuesto repite el movimiento de otro día y el músculo tiene otro sin usar, lo dice una vez: en el último que se puede cambiar
  const repiteSemana = (d, k) => {
    const suyos = (movs[patronDe(k.ex)] || []).filter(z => z.group === k.g && !(z.di === d.day.dayIndex && z.from === k.from));
    if (suyos.some(z => z.from && z.di > d.day.dayIndex)) return '';
    const ya = yaEsta({ [patronDe(k.ex)]: suyos }, k.ex, d.day.dayIndex);
    const libres = ya && ya !== REPITE ? (byGroup[k.g] || []).filter(x => ordenDe(k.g).includes(patronDe(x)) && !movs[patronDe(x)] && !esPotencia(x) && !ULTIMA_OPCION.includes(x.id)) : [];
    if (!libres.length) return '';
    const porReceta = k.ex.id === k.from && d.m >= receta.multiMax && libres.every(x => (EJ_CLASE[x.id] || {}).tipo === 'M');
    return ' ' + ya[0].toUpperCase() + ya.slice(1) + '. Sin usar en la semana: ' + conY(ordenDe(k.g).filter(m => libres.some(x => patronDe(x) === m))).toLowerCase() + (porReceta ? ', pero pasaría tu máximo de multiarticulares.' : '.');
  };
  const direct = {};
  const weekExs = days.flatMap(d => [...d.day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento').map(dx => ({ id: dx.exerciseId, g: dx.group, sets: dx.sets || 0, parcial: esParcial(dx.notes) })), ...d.list.map(k => ({ id: k.ex.id, g: k.g, sets: k.sets, parcial: !!parc[d.di + '|' + k.ex.id] }))]);
  weekExs.forEach(x => { direct[x.g] = (direct[x.g] || 0) + x.sets; });
  const indirect = seriesIndirectas(weekExs, receta.indirecta);
  const rangoTxt = (g, t) => { const r = VOL_PRIORITY[priorityOf(g)]; return !r || !r.max ? '' : r.min + ' a ' + r.max + (t > r.max ? ', arriba' : t < r.min ? ', abajo' : ''); };
  const enSemana = days.flatMap(d => [...d.day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento'), ...d.list].map(x => ({ load: x.load, sets: x.sets || 0 })));
  const pcts = pctCargas(enSemana);
  const metaCargas = cargasDeBloque((bloques[showI] || 0) + bloqueIniDe(program.id));
  const save = async () => {
    setBusy(true);
    setErr('');
    // Todas las filas llevan las mismas columnas para poder guardarse en una sola llamada
    let res = await window.CBS.bulkInsertProgramExercises([...calRows, ...rows]);
    if (!res.error && cells.length) {
      res = await window.CBS.upsertDayPlan(cells.map(c => ({ program_id: program.id, patient_id: program.patient_id, coach_id: coachId, week_number: c.week, day_index: c.di, muscle_group: c.g, sets: c.sets })));
      if (res.error) {
        setBusy(false);
        window.alert('Los ejercicios sí se pusieron, pero Dosificación quedó con las series de antes: ' + res.error);
        return onApplied();
      }
    }
    setBusy(false);
    if (res.error) setErr('No se guardó: ' + res.error);else onApplied();
  };
  const box = { fontSize: 13, lineHeight: 1.5, borderRadius: 10, padding: '9px 12px', marginTop: 8 };
  const num = (k, label) => h(NumInput, { value: receta[k], min: '0', 'aria-label': label, onChange: e => setR(k, Math.max(0, parseInt(e.target.value) || 0)), style: { width: 52, minHeight: 44, textAlign: 'center', padding: '6px 4px' } });
  const line = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 14 };
  const tag = c => c ? c.tipo === 'M' ? 'Multiarticular' : 'Aislado' : 'Sin clasificar';
  return h(Modal, {
    title: 'Armar las sesiones', width: 980, onClose,
    footer: h(React.Fragment, null, h(Btn, { variant: 'outline', onClick: onClose }, 'Cancelar'), h(Btn, { onClick: save, disabled: busy || !rows.length && !calRows.length }, busy ? 'Guardando…' : 'Poner ejercicios'))
  }, h("details", null, h("summary", { style: { minHeight: 44, fontSize: 14, lineHeight: 1.5, cursor: 'pointer', padding: '10px 0' } }, h("b", null, 'Receta: '), receta.multiMin + ' a ' + receta.multiMax + ' multiarticulares y ' + receta.aisMin + ' a ' + receta.aisMax + ' aislados. ', h("span", { style: { color: cbColors.emerald700, fontWeight: 700 } }, 'Cambiar receta')), h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '8px 24px' } }, h("div", { style: line }, 'Multiarticulares por sesión', num('multiMin', 'Mínimo de multiarticulares'), 'a', num('multiMax', 'Máximo de multiarticulares')), h("div", { style: line }, 'Aislados por sesión', num('aisMin', 'Mínimo de aislados'), 'a', num('aisMax', 'Máximo de aislados')), h("div", { style: line }, 'De fatiga alta, máximo', num('maxAlta', 'Máximo de fatiga alta')), h("div", { style: line }, 'Orden en la sesión', h(Select, {
    value: receta.orden, 'aria-label': 'Orden de los ejercicios', options: [['multi', 'Multiarticulares primero'], ['prioridad', 'Músculo prioritario primero']], onChange: e => setR('orden', e.target.value), style: { width: 240, maxWidth: '100%', minHeight: 44 }
  })), h("div", { style: line }, 'Marcar la fatiga por', h(Select, {
    value: receta.modo, 'aria-label': 'Cómo se marca la fatiga', options: [['carga', 'Carga (tu sistema)'], ['ejercicio', 'Ejercicio y RIR']], onChange: e => setR('modo', e.target.value), style: { width: 190, minHeight: 44 }
  })), receta.modo === 'carga' ? h("div", { style: line }, 'Alta hasta', num('altaHasta', 'Fatiga alta hasta estas repeticiones'), 'reps, media hasta', num('mediaHasta', 'Fatiga media hasta estas repeticiones')) : null, h("div", { style: line }, 'Series indirectas cuentan', h(Select, {
    value: receta.indirecta, 'aria-label': 'Cómo cuentan las series indirectas', options: [[1, 'Completas'], [0.5, 'A la mitad'], [0, 'Nada']], onChange: e => setR('indirecta', parseFloat(e.target.value)), style: { width: 140, minHeight: 44 }
  })))), h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '0 24px' } }, h("label", { style: { ...line, minHeight: 44 } }, h("input", { type: 'checkbox', checked: receta.descontar, onChange: e => setR('descontar', e.target.checked), style: { width: 20, height: 20 } }), 'La meta incluye las indirectas'), h("label", { style: { ...line, minHeight: 44 } }, h("input", { type: 'checkbox', checked: receta.cargas, onChange: e => setR('cargas', e.target.checked), style: { width: 20, height: 20 } }), 'Repartir cargas según el bloque'), h("label", { style: { ...line, minHeight: 44 } }, h("input", { type: 'checkbox', checked: receta.rirCarga, onChange: e => setR('rirCarga', e.target.checked), style: { width: 20, height: 20 } }), 'RIR según la carga'), h("label", { style: { ...line, minHeight: 44 } }, h("input", { type: 'checkbox', checked: conCal, onChange: e => setConCal(e.target.checked), style: { width: 20, height: 20 } }), 'Poner calentamiento'), conCal ? h("label", { style: { ...line, minHeight: 44 } }, h("input", { type: 'checkbox', checked: conEq, onChange: e => { setConEq(e.target.checked); setCal({}); }, style: { width: 20, height: 20 } }), 'Con equilibrio en pierna y full body') : null), cuid && (cuid.activas.length || cuid.detalle || cuid.equipo) ? h("div", { style: { ...box, background: cbColors.amber100, color: cbColors.amber700 } }, h("b", null, 'De su expediente. '), cuid.activas.length ? 'Lesión sin resolver: ' + cuid.activas.map(k => LESION_REGION[k][0]).join(', ') + '. ' : '', cuid.detalle ? 'Detalle: ' + cuid.detalle.replace(/\.$/, '') + '. ' : '', cuid.equipo ? 'Lugar y equipo: ' + cuid.equipo.replace(/\.$/, '') + '. ' : '', 'No quité ningún ejercicio por esto: cambia los que no le convengan. Los que marques en "Ejercicios excluidos" no se proponen.') : null, err ? h("div", { style: { ...box, background: cbColors.red100, color: cbColors.red700 } }, err) : null, !cat && !err ? h("div", { style: { padding: 24, textAlign: 'center', color: cbColors.zinc500 } }, 'Cargando catálogo…') : null, cat && !rows.length && !calRows.length && !days.some(d => d.faltan.length) ? h("div", { style: { ...box, background: cbColors.zinc50, color: cbColors.zinc600 } }, 'No hay nada que poner: los músculos con series ya tienen ejercicios, o todavía no repartiste series en "Prioridades y volumen".') : null, cat ? h("label", { style: { ...line, fontWeight: 700, margin: '16px 0 8px' } }, 'Ver', h(Select, { value: showW.week, 'aria-label': 'Semana que quieres ver', options: program.weeks.map(w => [w.week, 'Semana ' + w.week]), onChange: e => setSeeW(+e.target.value), style: { width: 140, minHeight: 44 } }), showW.phase ? h("span", { style: { color: PHASE_COLOR[showW.phase] } }, FASE_CORTA[showW.phase] || showW.phase) : null) : null, cat && enSemana.length ? h("div", { style: { fontSize: 13.5, lineHeight: 1.5, marginBottom: 10 } }, h("div", { 'aria-hidden': true, style: { display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 6 } }, pcts.map((v, i) => h("div", { key: i, style: { width: v + '%', background: [cbColors.red700, cbColors.amber700, cbColors.zinc400][i] } }))), h("b", null, 'Cargas de la semana: '), pcts[0] + '% pesada, ' + pcts[1] + '% moderada, ' + pcts[2] + '% ligera.', receta.cargas ? ' Referencia del bloque: ' + metaCargas.join(', ') + '.' + (pcts.some((v, i) => Math.abs(v - metaCargas[i]) > 10) ? ' No se acercó más sin poner pesado un aislado, ligero un multiarticular o pasar tu tope de fatiga alta.' : '') : '', showW.phase === 'descarga' && receta.descPeso ? ' En esta semana tu cliente ve ' + receta.descPeso + '% menos de peso.' : '', cuid && cuid.activas.length ? ' Tiene una lesión sin resolver: considera menos carga pesada.' : '') : null, bajan(showW).length ? h("div", { style: { ...box, margin: '0 0 10px', background: cbColors.zinc50, color: cbColors.zinc600 } }, 'Con las indirectas ya llegan a su número, así que en la semana ' + showW.week + ' pongo menos directas y tu tabla queda igual: ' + bajan(showW).map(x => x.g + ' de ' + x.de + ' a ' + (x.de - x.menos)).join(', ') + '. Si las quieres todas directas, quita "La meta incluye las indirectas".') : null, h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 } }, days.map(d => {
    const w = [];
    if (d.list.length) {
      if (d.m > receta.multiMax || d.m < receta.multiMin) w.push('Multiarticulares: ' + d.m + '; tu receta pide de ' + receta.multiMin + ' a ' + receta.multiMax + '.');
      if (d.a > receta.aisMax || d.a < receta.aisMin) w.push('Aislados: ' + d.a + '; tu receta pide de ' + receta.aisMin + ' a ' + receta.aisMax + '.');
    }
    if (d.repite.length) w.push('Se repite el movimiento: ' + d.repite.join('; ') + '.');
    if (d.faltan.length) w.push('Sin otro ejercicio adecuado, dejé series sin poner en: ' + d.faltan.join(', ') + '.');
    d.cargados.forEach(k => w.push(k.ex.name + ' se queda con ' + k.sets + ' series, porque no hay otro movimiento distinto para ' + k.g.toLowerCase() + ' ese día. Puedes pasar series a otro día.'));
    if (d.alta > receta.maxAlta) w.push('Hay ' + d.alta + ' de fatiga alta el mismo día.');
    return h("div", { key: d.di, style: { border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: 12 } }, h("div", { style: { fontWeight: 700, fontSize: 14.5 } }, d.day.name), d.day.exercises.length ? h("div", { style: { fontSize: 13, color: cbColors.zinc500, marginTop: 4 } }, 'Ya tiene ' + d.day.exercises.length + (d.day.exercises.length === 1 ? ' ejercicio' : ' ejercicios') + '; se quedan igual.') : null, llevaCal(showW, showI, d.di) ? h("div", { style: { background: cbColors.zinc50, borderRadius: 10, padding: 10, marginTop: 8 } }, h("div", { style: { fontSize: 13, fontWeight: 700 } }, 'Calentamiento, unos ' + calOf(d.di).length + ' min'), calOf(d.di).map((x, i) => h("div", { key: x.id, style: { marginTop: 6 } }, x.que ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginBottom: 2 } }, x.que) : null, h("div", { style: { display: 'flex', gap: 4, alignItems: 'center' } }, h(Select, {
      value: x.id, 'aria-label': 'Calentamiento ' + (i + 1) + ' de ' + d.day.name, options: cat.filter(z => CALENT_GRUPOS.includes(z.muscle_group) && (z.id === x.id || !calOf(d.di).some(o => o.id === z.id)) || z.id === x.id).map(z => [z.id, z.name]),
      onChange: e => setCal({ ...cal, [d.di]: calOf(d.di).map((o, j) => j === i ? { que: '', id: e.target.value } : o) }), style: { flex: 1, minWidth: 0, minHeight: 44, fontSize: 13 }
    }), h("button", { 'aria-label': 'Quitar calentamiento ' + (i + 1) + ' de ' + d.day.name, onClick: () => setCal({ ...cal, [d.di]: calOf(d.di).filter((_, j) => j !== i) }), style: { width: 40, height: 44, border: 'none', background: 'none', color: cbColors.zinc500, cursor: 'pointer' } }, cbE(CbIcon, { name: 'borrar', size: 16 }))))), h(Select, {
      value: '', 'aria-label': 'Agregar al calentamiento de ' + d.day.name, options: [['', 'Agregar…'], ...cat.filter(z => CALENT_GRUPOS.includes(z.muscle_group) && !calOf(d.di).some(o => o.id === z.id)).map(z => [z.id, z.name])],
      onChange: e => { if (e.target.value) setCal({ ...cal, [d.di]: [...calOf(d.di), { que: '', id: e.target.value }] }); }, style: { width: '100%', minHeight: 44, fontSize: 13, marginTop: 6 }
    })) : null, d.list.map(k => {
      const c = EJ_CLASE[k.ex.id];
      const rev = cuid ? revisarPor(k.ex, k.g, cuid.activas) : [];
      return h("div", { key: k.from, style: { padding: '9px 0', borderBottom: '1px solid ' + cbColors.zinc100 } }, h("div", { style: { display: 'flex', gap: 8, alignItems: 'center' } }, h(Select, {
        value: k.ex.id, 'aria-label': 'Ejercicio de ' + k.g + ' en ' + d.day.name, options: (byGroup[k.g] || []).filter(x => x.id === k.ex.id || !sel[d.di].some(z => z.ex.id === x.id)).map(x => {
          // Primero lo que no se repite en la semana, luego lo que ya está otro día, y al final lo que repite algo de esta sesión
          const ya = x.id === k.ex.id ? '' : esPotencia(x) ? 'potencia' : yaEsta(movs, x, d.day.dayIndex, z => z.di === d.day.dayIndex && z.from === k.from);
          return [x.id, x.name + (ya ? ' (' + ya + ')' : ''), { '': 0, [REPITE]: 20, potencia: 30 }[ya] ?? 10, lugarDe(k.g, x) + (ULTIMA_OPCION.includes(x.id) ? 9 : 0)];
        }).sort((a, b) => a[2] - b[2] || a[3] - b[3]),
        onChange: e => setSwaps({ ...swaps, [d.di + '|' + k.from]: e.target.value }), style: { flex: 1, minWidth: 0, minHeight: 44, fontSize: 13.5, fontWeight: 600 }
      }), h("b", { style: { fontSize: 14, whiteSpace: 'nowrap' } }, k.sets + (k.sets === 1 ? ' serie' : ' series'))), h("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 12.5, marginTop: 6, color: cbColors.zinc500 } }, h(Select, {
        value: k.load, 'aria-label': 'Carga de ' + k.ex.name + ' en ' + d.day.name, options: Object.keys(LOAD_PRESET).map(l => [l, LOAD_LABEL[l] + ', ' + LOAD_PRESET[l].reps]),
        onChange: e => setLoads({ ...loads, [d.di + '|' + k.ex.id]: e.target.value }), style: { width: 150, minHeight: 40, fontSize: 13, padding: '4px 8px' }
      }), EJ_PATRON[k.ex.id] === 'Sentadilla' ? h(Select, {
        value: parc[d.di + '|' + k.ex.id] ? 'p' : 'c', 'aria-label': 'Rango de ' + k.ex.name + ' en ' + d.day.name, options: [['c', 'Completa'], ['p', 'Parcial']],
        onChange: e => setParc({ ...parc, [d.di + '|' + k.ex.id]: e.target.value === 'p' }), style: { width: 120, minHeight: 40, fontSize: 13, padding: '4px 8px' }
      }) : null, h("b", { style: { color: cbColors.zinc700 } }, 'RIR ' + fx(k, showI).rir), h(FatigaTag, { x: fx(k, showI), receta }), h("span", null, (k.ex.id === k.from ? k.por : 'Elegido por ti para ' + k.g.toLowerCase()) + '. ' + tag(c) + (patronDe(k.ex) ? ', ' + patronDe(k.ex).toLowerCase() : '') + '.' + repiteSemana(d, k)), rev.length ? h("span", { style: { fontWeight: 700, color: cbColors.amber700 } }, 'Revisar por ' + rev.join(', ')) : null));
    }), !d.list.length && !d.day.exercises.length ? h("div", { style: { fontSize: 13, color: cbColors.zinc500, marginTop: 6 } }, 'Sin series planeadas.') : null, w.length ? h("div", { style: { ...box, background: cbColors.amber100, color: cbColors.amber700 } }, w.join(' ')) : null, d.nc ? h("div", { style: { fontSize: 12.5, color: cbColors.zinc500, marginTop: 6 } }, d.nc + ' sin clasificar; no cuentan en la receta.') : null);
  })), cat && Object.keys(direct).length ? h("div", { style: { marginTop: 16 } }, h("div", { style: { fontSize: 15, fontWeight: 700, marginBottom: 6 } }, 'Series por músculo en la semana ' + showW.week), h("table", { style: { width: '100%', maxWidth: 520, borderCollapse: 'collapse', fontSize: 13.5 } }, h("thead", null, h("tr", null, ['Músculo', 'Directas', 'Indirectas', 'Total', 'Tu rango'].map((t, i) => h("th", { key: t, style: { textAlign: i ? 'right' : 'left', padding: '6px 4px', color: cbColors.zinc500, fontSize: 12.5 } }, t)))), h("tbody", null, groups.filter(g => direct[g] || indirect[g]).map(g => h("tr", { key: g }, [g, direct[g] || 0, indirect[g] || 0, (direct[g] || 0) + (indirect[g] || 0), rangoTxt(g, (direct[g] || 0) + (indirect[g] || 0))].map((v, i) => h("td", { key: i, style: { textAlign: i ? 'right' : 'left', padding: '6px 4px', borderTop: '1px solid ' + cbColors.zinc100, fontWeight: i === 0 || i === 3 ? 700 : 400, color: i === 4 && /arriba/.test(v) ? cbColors.amber700 : undefined } }, v))))))) : null, h("div", { style: { ...box, background: cbColors.zinc50, color: cbColors.zinc600 } }, 'La receta y el calentamiento son tus plantillas, no proporciones probadas en estudios. ' + (receta.modo === 'carga' ? 'La fatiga se marca con el promedio de repeticiones: 5 a 10 cuenta como 7.5. ' : 'Fatiga alta: multiarticular con RIR 1 o menos. Baja: aislado con RIR 2 o más. Lo demás, media. ') + 'Para escoger se toma en cuenta toda la semana, también lo que ya pusiste a mano: primero los movimientos que el músculo todavía no hace. Se ponen los mismos ejercicios en todas las semanas, con las series de cada una. Solo se llenan músculos sin ejercicios. El total con indirectas es informativo: no cambia tu plan.'));
}

/* ── Calentamiento: plantillas por tipo de sesión, según lo que Azael busca en cada una. Cada renglón
   es [para qué, ejercicios en orden de preferencia]; se usa el primero que exista y no esté excluido. ── */
const CALENT = {
  pierna: { label: 'Pierna', slots: [['Tobillo', ['e296']], ['Cadera', ['e290', 'e_vp63', 'e282']], ['Rodilla', ['e277', 'e281']], ['Activación', ['e193', 'e41']], ['Equilibrio', ['e219', 'e218']]] },
  superior: { label: 'Superior', slots: [['Escápulas', ['e291', 'e_vp68']], ['Tórax', ['e293', 'e_vp67']], ['Hombro', ['e292', 'e287']], ['Manguito rotador', ['e295']], ['Manguito rotador', ['e294']]] },
  full: { label: 'Full body', slots: [['Tobillo', ['e296']], ['Cadera', ['e290', 'e_vp63', 'e282']], ['Tórax', ['e293', 'e_vp67']], ['Escápulas', ['e291', 'e_vp68']], ['Manguito rotador', ['e295']], ['Activación', ['e200', 'e193']], ['Equilibrio', ['e219', 'e218']]] }
};
const CALENT_GRUPOS = ['Movilidad', 'Core', 'Balance', 'Estiramiento'];
const calentPara = groups => {
  const g = groups.filter(x => x !== 'Abdomen');
  const low = g.filter(x => MUSC_PIERNA.includes(x)).length;
  return g.length && low === g.length ? 'pierna' : g.length && !low ? 'superior' : 'full';
};
const armarCalentamiento = (tipo, catalog, equilibrio) => {
  const out = [];
  CALENT[tipo].slots.forEach(([que, ids]) => {
    if (que === 'Equilibrio' && !equilibrio) return;
    const id = ids.find(x => !out.some(o => o.id === x) && catalog.some(c => c.id === x));
    if (id) out.push({ que, id });
  });
  return out;
};
const filaCalentamiento = (ex, i) => ({ exercise_id: ex.id, sets: 1, reps: '30 seg', rir: LOAD_PRESET.ligera.rir, load: 'ligera', rest_sec: 30, section: 'calentamiento', notes: '', pillar: ex.pillar || null, sort: i });

/* Lesiones del expediente: solo avisa qué ejercicios revisar, no quita nada. */
const LESION_REGION = {
  lesion_tobillo_pie: ['tobillo o pie', ['Pantorrilla']],
  lesion_rodilla: ['rodilla', ['Cuádriceps', 'Isquiotibiales']],
  lesion_cadera: ['cadera', ['Glúteo', 'Aductores', 'Isquiotibiales']],
  lesion_espalda_baja: ['espalda baja', ['Isquiotibiales', 'Glúteo', 'Espalda', 'Abdomen']],
  lesion_espalda_alta_hombro: ['espalda alta u hombro', ['Pecho', 'Espalda', 'Deltoide anterior', 'Deltoide lateral', 'Deltoide posterior']],
  lesion_codo_muneca: ['codo o muñeca', ['Bíceps', 'Tríceps', 'Pecho', 'Espalda']],
  lesion_cuello: ['cuello', ['Deltoide lateral', 'Espalda']]
};
const leerCuidados = rec => {
  const all = Object.assign({}, ...Object.values(rec || {}).filter(v => v && typeof v === 'object' && !Array.isArray(v)));
  return {
    activas: Object.keys(LESION_REGION).filter(k => all[k] && all[k] !== 'sin_lesion' && all[k] !== 'resuelta'),
    detalle: [all.lesiones_detalle, all.lesiones_limitaciones].filter(Boolean).join('. '),
    equipo: all.lugar_entrenamiento || ''
  };
};
const revisarPor = (ex, group, activas) => {
  const c = EJ_CLASE[ex.id];
  const gs = [group, ...(c ? c.indirecto : [])];
  return activas.filter(k => LESION_REGION[k][1].some(g => gs.includes(g))).map(k => LESION_REGION[k][0]);
};

/* ── Edición rápida del programa ── */
const filaEjercicio = (dx, dayId, patientId, coachId, sort) => ({
  program_day_id: dayId, patient_id: patientId, coach_id: coachId, exercise_id: dx.exerciseId, sets: dx.sets, reps: dx.reps, rir: dx.rir,
  target_rpe: dx.targetRpe || null, load: dx.load, rest_sec: dx.restSec, weight_ref: null, notes: notaAlCopiar(dx.notes), sort, // el peso sale de lo último que se levantó
  section: dx.section || 'principal', pillar: dx.pillar || null, duration_min: dx.durationMin || null, role: dx.role || null,
  energy_system: dx.energySystem || null, energy_quality: dx.energyQuality || null, velocity_zone: dx.velocityZone || null, zone_level: dx.zoneLevel || null,
  interval_rounds: dx.intervalRounds || null, interval_work_sec: dx.intervalWorkSec || null, interval_rest_sec: dx.intervalRestSec || null,
  combo_type: dx.comboType || 'normal', combo_group: dx.comboGroup || null, technique: dx.technique || null, technique_pause_sec: dx.techniquePauseSec || null,
  technique_rounds: dx.techniqueRounds || null, technique_mini_reps: dx.techniqueMiniReps || null, technique_drop_pct: dx.techniqueDropPct || null
});
const ALCANCE_LABEL = { semana: 'Solo esta semana', adelante: 'Esta semana y las que siguen', fase: 'Toda esta fase' };
// Semanas que toca un cambio. "fase" = semanas seguidas con la misma fase que la que se está viendo.
const semanasDeAlcance = (weeks, week, alcance) => {
  const i = weeks.findIndex(w => w.week === week);
  if (alcance === 'adelante') return weeks.slice(i);
  if (alcance !== 'fase' || !weeks[i].phase) return [weeks[i]];
  let a = i, b = i;
  while (a > 0 && weeks[a - 1].phase === weeks[i].phase) a--;
  while (b < weeks.length - 1 && weeks[b + 1].phase === weeks[i].phase) b++;
  return weeks.slice(a, b + 1);
};
// El mismo ejercicio en esas semanas (mismo día, sección y, si se repite, mismo lugar). Sin sesiones registradas.
const mismosEjercicios = (weeks, day, dx) => {
  const same = d => d.exercises.filter(e => e.exerciseId === dx.exerciseId && e.section === dx.section);
  const n = same(day).findIndex(e => e.id === dx.id);
  return weeks.map(w => w.days.find(d => d.dayIndex === day.dayIndex)).filter(d => d && !d.done).map(d => same(d)[n]).filter(Boolean);
};
// ¿x repetiría el movimiento de otro ejercicio de la sesión? (sin contar el que se va a cambiar)
const repiteEn = (x, dx, day) => {
  const m = patronDe(x);
  return !!m && day.exercises.some(e => e.id !== dx.id && e.section === dx.section && patronDe({ id: e.exerciseId, name: e.name, group: e.group }) === m);
};
// Parecidos primero: mismo movimiento, tipo y carga; al final los que repetirían algo que ya está en la sesión.
const ejerciciosParecidos = (catalog, dx, day) => {
  const tipo = id => EJ_CLASE[id] ? EJ_CLASE[id].tipo : '';
  const mov = patronDe({ id: dx.exerciseId, name: dx.name, group: dx.group });
  const pts = x => (repiteEn(x, dx, day) ? -8 : 0) + (mov && patronDe(x) === mov ? 4 : 0) + (tipo(dx.exerciseId) && tipo(x.id) === tipo(dx.exerciseId) ? 2 : 0) + (x.load === dx.load ? 1 : 0);
  return catalog.filter(x => x.muscle_group === dx.group && esPotencia(x) === esPotencia(dx) && !day.exercises.some(e => e.exerciseId === x.id)).sort((a, b) => pts(b) - pts(a) || a.name.localeCompare(b.name));
};
// "Prensa, multiarticular": qué movimiento es y de qué tipo
const queEs = x => { const t = (EJ_CLASE[x.id] || {}).tipo; return [patronDe(x), t ? t === 'M' ? 'multiarticular' : 'aislado' : ''].filter(Boolean).join(', '); };
// Ejercicios recomendados, uno por movimiento, para escoger con un toque
function Recomendados({ ops, sel, busy, onPick, children }) {
  const h = React.createElement;
  return h("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } }, ops.map(x => h("button", {
    key: x.id, type: 'button', disabled: busy, 'aria-pressed': sel == null ? undefined : sel === x.id, onClick: () => onPick(x),
    style: { textAlign: 'left', minHeight: 48, padding: '7px 12px', borderRadius: 10, border: '1px solid ' + (sel === x.id ? cbColors.sel : cbColors.zinc300), boxShadow: sel === x.id ? 'inset 0 0 0 1px ' + cbColors.sel : 'none', background: cbColors.cardBg, color: cbColors.zinc900, fontFamily: 'inherit', cursor: 'pointer' }
  }, h("div", { style: { fontSize: 13.5, fontWeight: 700 } }, x.name), h("div", { style: { fontSize: 12.5, color: cbColors.zinc600 } }, queEs(x)))), children);
}
/* Sin buscar, enseña una opción por movimiento: primero los que no se repiten en la semana. En días de rendimiento los
   levantamientos se repiten a propósito, así que ahí se queda la lista de parecidos (`days` llega vacío). */
function CambiarEjercicioModal({ day, days, dx, catalog, excluded, alcance, onPick, onClose, busy }) {
  const h = React.createElement;
  const [q, setQ] = React.useState('');
  const [todos, setTodos] = React.useState({}); // movimiento -> enseñar todos sus ejercicios
  const t = q.trim().toLowerCase();
  const puestos = puestosEn(days || []).filter(x => x.dx.id !== dx.id);
  const movs = porMovimiento(puestos);
  const mio = patronDe({ id: dx.exerciseId, name: dx.name, group: dx.group });
  const porMov = !t && days && esPrincipal(dx) && ordenDe(dx.group).length && !esPotencia(dx);
  const grupos = porMov ? opcionesDeMusculo({ catalog, g: dx.group, day, puestos, dx }) : [];
  const list = porMov ? [] : t ? catalog.filter(x => x.name.toLowerCase().includes(t) && !day.exercises.some(e => e.exerciseId === x.id)) : ejerciciosParecidos(catalog, dx, day);
  const fila = (x, extra) => {
    const off = excluded.includes(x.id), c = EJ_CLASE[x.id];
    const por = (EJ_PORCION[x.id] || []).map(z => z.porcion.toLowerCase()).join(' y ');
    const ya = extra != null ? extra : repiteEn(x, dx, day) ? 'repite un movimiento de esta sesión' : yaEsta(movs, x, day.dayIndex).replace(REPITE, '');
    return h("button", {
      key: x.id, disabled: busy || off, onClick: () => onPick(x),
      style: { display: 'block', width: '100%', textAlign: 'left', minHeight: 52, padding: '8px 12px', borderRadius: 10, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: off ? cbColors.zinc400 : cbColors.zinc900, fontFamily: 'inherit', cursor: off ? 'default' : 'pointer' }
    }, h("div", { style: { fontSize: 14, fontWeight: 700 } }, x.name), h("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, off ? 'Excluido para este cliente' : [porMov ? patronDe(x) || 'Sin clasificar' : x.muscle_group + (por ? ' (' + por + ')' : ''), c ? c.tipo === 'M' ? 'multiarticular' : 'aislado' : '', porMov ? por : '', x.load ? 'carga ' + (LOAD_LABEL[x.load] || x.load).toLowerCase() : '', ya].filter(Boolean).join(', ')));
  };
  const TITULO = { libre: 'No se repiten en la semana', otroDia: 'Ya están otro día de la semana', otro: 'Otros de ' + (dx.group || '').toLowerCase(), sesion: 'Ya están en esta sesión' };
  return h(Modal, { title: 'Cambiar ' + dx.name, width: 560, onClose }, h("p", { style: { fontSize: 13.5, color: cbColors.zinc600, margin: '0 0 10px', lineHeight: 1.5 } }, 'Se aplica a: ' + ALCANCE_LABEL[alcance].toLowerCase() + '. Se conservan series, repeticiones, RIR, descanso y notas. El peso de referencia se vacía, porque era del otro ejercicio.'), h(TextInput, {
    value: q, 'aria-label': 'Buscar en todo el catálogo', placeholder: 'Buscar en todo el catálogo', onChange: e => setQ(e.target.value), style: { minHeight: 44, marginBottom: 8 }
  }), h("div", { style: { maxHeight: 420, overflowY: 'auto' } }, grupos.map((o, i) => {
    // Uno por movimiento; del que ya trae, tres, por si solo quiere otra variante
    const van = o.exs.filter(x => !excluded.includes(x.id)).slice(0, o.m === mio && o.estado === 'libre' ? 3 : 1);
    const ver = todos[o.m] || !van.length ? [...van, ...o.exs.filter(x => !van.includes(x))] : van;
    const mas = o.exs.length - ver.length;
    const dias = o.dias.length ? (o.estado === 'sesion' ? 'también en ' : 'ya está en ') + conY(o.dias) : '';
    return h(React.Fragment, { key: o.m }, !i || grupos[i - 1].estado !== o.estado ? h("h4", { style: { fontSize: 13.5, fontWeight: 700, margin: i ? '14px 0 6px' : '4px 0 6px' } }, TITULO[o.estado]) : null, ver.map((x, j) => h("div", { key: x.id, style: { display: 'flex', gap: 6, marginBottom: 6 } }, fila(x, dias), !j && mas ? h("button", {
      type: 'button', 'aria-label': 'Ver ' + mas + ' más de ' + (o.m || 'otros').toLowerCase(), onClick: () => setTodos({ ...todos, [o.m]: true }),
      style: { flexShrink: 0, minWidth: 68, borderRadius: 10, border: 'none', background: cbColors.zinc100, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }
    }, mas + ' más') : null)));
  }), list.slice(0, 60).map(x => h("div", { key: x.id, style: { marginBottom: 6 } }, fila(x))), list.length || grupos.length ? null : h("div", { style: { fontSize: 13.5, color: cbColors.zinc500, padding: 12 } }, 'No hay otro parecido. Búscalo por nombre arriba.')));
}
/* Aviso de Programa: qué movimientos se repiten en la semana habiendo otro sin usar, y con qué cambiarlos. Cerrado es un
   renglón; no es un error, porque repetir a propósito se vale. */
function RepetidosSemana({ lista, alcance, busy, onPick, onMas }) {
  const h = React.createElement;
  const dias = r => conY(diasDe(r.donde));
  return h("details", { style: { fontSize: 13.5, lineHeight: 1.5, background: cbColors.zinc50, border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: '0 14px', marginBottom: 12 } }, h("summary", { style: { cursor: 'pointer', boxSizing: 'border-box', minHeight: 44, padding: '11px 0' } }, h("b", null, 'Se repite en la semana: '), lista.slice(0, 3).map(r => r.m.toLowerCase() + ' (' + dias(r) + ')').join(', ') + (lista.length > 3 ? ' y ' + (lista.length - 3) + ' más' : '') + '. ', h("span", { style: { color: cbColors.emerald700, fontWeight: 700 } }, 'Ver opciones')), lista.map(r => h("div", { key: r.x.dx.id, style: { borderTop: '1px solid ' + cbColors.zinc200, padding: '10px 0 12px' } }, h("div", { style: { marginBottom: 8 } }, 'En ', h("b", null, r.x.dia), ' puedes cambiar ', h("b", null, r.x.name), ' por algo que no está en la semana:'), h(Recomendados, { ops: r.ops, busy, onPick: x => onPick(x, { day: r.x.day, dx: r.x.dx }) }, h("button", {
    type: 'button', disabled: busy, 'aria-label': 'Ver más opciones para cambiar ' + r.x.name, onClick: () => onMas({ day: r.x.day, dx: r.x.dx }),
    style: { minHeight: 48, padding: '7px 12px', borderRadius: 10, border: 'none', background: cbColors.zinc100, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }
  }, 'Ver más')))), h("div", { style: { color: cbColors.zinc600, fontSize: 13, paddingBottom: 12 } }, 'Se aplica a: ' + alcance + '. Si lo repites a propósito, déjalo así.'));
}
function CopiarSesionModal({ day, days, alcance, onCopy, onClose, busy }) {
  const h = React.createElement;
  const [to, setTo] = React.useState('');
  const target = days.find(d => d.id === to);
  return h(Modal, {
    title: 'Copiar ' + day.name, width: 480, onClose,
    footer: h(React.Fragment, null, h(Btn, { variant: 'outline', onClick: onClose }, 'Cancelar'), h(Btn, { disabled: !to || busy, onClick: () => onCopy(target) }, busy ? 'Copiando…' : 'Copiar'))
  }, h(Field, { label: '¿A qué sesión?' }, h(Select, { value: to, 'aria-label': 'Sesión destino', options: [['', 'Elige la sesión'], ...days.filter(d => d.id !== day.id).map(d => [d.id, d.name + ' (' + d.exercises.length + ')' + (d.done ? ', ya registrada' : '')])], onChange: e => setTo(e.target.value), style: { minHeight: 44 } })), target ? h("p", { style: { fontSize: 13.5, lineHeight: 1.5, color: target.done ? cbColors.red700 : cbColors.zinc600 } }, target.done ? 'Esa sesión ya está registrada esta semana y no se toca.' : (target.exercises.length ? 'Se reemplazan los ' + target.exercises.length + ' ejercicios que tiene ' + target.name + '. ' : '') + 'Se aplica a: ' + ALCANCE_LABEL[alcance].toLowerCase() + '. Puedes deshacerlo.') : null, h("p", { style: { fontSize: 13, color: cbColors.zinc500, lineHeight: 1.5 } }, 'Para pasar la sesión a otro día de la semana sin copiarla, usa la pestaña Calendario.'));
}

/* ── Pasa las series planeadas a los ejercicios que YA están puestos. Solo cambia `sets` (y el RIR si
   el coach lo pide), de la semana actual en adelante y en sesiones sin registrar. También al revés: si el coach ajustó los
   ejercicios a mano, deja la tabla como están ellos. ── */
function PasarSeriesModal({ program, groups, curWeek, dayPlan, onClose, onApplied, onAlReves, rirIni }) {
  const h = React.createElement;
  const [withRir, setWithRir] = React.useState(!!rirIni);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const fases = program.weeks.map(w => w.phase || '');
  const comp = seriesPorPasar(program, groups, curWeek, dayPlan);
  const changes = [];
  [...comp.iguales, ...comp.difieren].sort((a, b) => a.wi - b.wi || a.day.dayIndex - b.day.dayIndex).forEach(({ day, exs, next, week, wi }) => exs.forEach((dx, k) => {
    const rir = withRir ? rirDe(fases, wi, program.level || 'I', loadOf(dx)) : null;
    const pct = leerReceta().descPeso;
    const sin = (dx.notes || '').replace(/\s*descarga: \d+% menos de peso\.?/i, '').trim();
    const nota = fases[wi] === 'descarga' && pct && !esAsistido(dx.name) ? (sin ? sin + ' ' : '') + notaDescarga(pct) : sin;
    const patch = withRir && nota !== (dx.notes || '').trim() ? { notes: nota } : {};
    if (next[k] !== dx.sets) patch.sets = next[k];
    if (rir != null && String(dx.rir) !== String(rir)) patch.rir = rir;
    if (Object.keys(patch).length) changes.push({ id: dx.id, patch, week, di: day.dayIndex, dia: day.name, name: dx.name, que: [patch.sets ? 'de ' + dx.sets + ' a ' + patch.sets + ' series' : '', patch.rir != null ? 'RIR ' + (dx.rir ?? '—') + ' a ' + patch.rir : '', patch.notes != null ? nota !== sin ? pct + '% menos de peso' : 'sin la nota de descarga' : ''].filter(Boolean).join(', ') });
  }));
  // Un renglón por ejercicio y cambio, con sus semanas juntas
  const lista = Object.values(changes.reduce((o, c) => { const k = c.di + '|' + c.name + '|' + c.que; (o[k] = o[k] || { ...c, weeks: [] }).weeks.push(c.week); return o; }, {})).sort((a, b) => a.di - b.di || a.weeks[0] - b.weeks[0]);
  const ejercicios = new Set(changes.map(c => c.di + '|' + c.name)).size;
  const porDia = xs => enLista([...new Set(xs.map(x => x.g + ' (' + x.day.name + ')'))], 6);
  const short = comp.difieren.filter(x => x.next.reduce((a, b) => a + b, 0) !== x.plan).map(x => 'S' + x.week + ' ' + x.day.name + ', ' + x.g + ': queda en ' + x.next.reduce((a, b) => a + b, 0) + ' de ' + x.plan);
  const apply = async () => {
    setBusy(true);
    const res = await window.CBS.editarEjercicios({ patches: changes.map(({ id, patch }) => ({ id, patch })) });
    setBusy(false);
    if (res.error) setErr('No se guardó completo: ' + res.error + '. Puedes volver a intentarlo.');else onApplied({ texto: ejercicios + (ejercicios === 1 ? ' ejercicio cambió' : ' ejercicios cambiaron') + ' en ' + semanasTexto(changes.map(c => c.week)) + '.', op: res.undo });
  };
  const aviso = { fontSize: 13, lineHeight: 1.6, borderRadius: 10, padding: '9px 12px', marginTop: 10, background: cbColors.amber100, color: cbColors.amber700 };
  const alReves = [...comp.difieren, ...comp.sobran];
  return h(Modal, {
    title: 'Pasar series a los ejercicios',
    width: 600,
    onClose,
    footer: h(React.Fragment, null, h(Btn, { variant: 'outline', onClick: onClose }, 'Cancelar'), h(Btn, { onClick: apply, disabled: busy || !changes.length }, busy ? 'Guardando…' : changes.length ? 'Cambiar ' + ejercicios + (ejercicios === 1 ? ' ejercicio' : ' ejercicios') : 'Sin cambios'))
  }, h("p", { style: { fontSize: 13.5, color: cbColors.zinc600, margin: '0 0 12px', lineHeight: 1.5 } }, "Ajusta las series de los ejercicios que ya pusiste para que sumen lo de tu tabla. Tu cliente verá el cambio. No toca semanas pasadas, sesiones ya registradas ni pesos."), h("label", { style: { display: 'flex', gap: 8, alignItems: 'center', minHeight: 44, fontSize: 14, fontWeight: 600, marginBottom: 8 } }, h("input", { type: 'checkbox', checked: withRir, onChange: e => setWithRir(e.target.checked), style: { width: 20, height: 20 } }), "También poner el RIR de cada fase y el peso de la descarga"), lista.length ? h("div", { role: 'list', 'aria-label': 'Lo que cambia', style: { maxHeight: 300, overflowY: 'auto', fontSize: 13.5, lineHeight: 1.5, border: '1px solid ' + cbColors.zinc100, borderRadius: 10, padding: '4px 12px' } }, lista.map((c, i) => h("div", { key: i, role: 'listitem', style: { padding: '7px 0', borderTop: i ? '1px solid ' + cbColors.zinc100 : 'none' } }, h("b", null, c.name), ' ', c.que, h("div", { style: { fontSize: 12.5, color: cbColors.zinc500 } }, c.dia + ', ' + semanasTexto(c.weeks))))) : h("div", { style: { fontSize: 13.5, color: cbColors.zinc500 } }, comp.iguales.length ? 'No hay nada que cambiar: los ejercicios ya suman lo de tu tabla.' : 'No hay nada que cambiar: todavía no hay ejercicios o falta poner series en la tabla.'), comp.faltan.length ? h("div", { style: aviso }, 'Con series en la tabla y sin ejercicios: ' + porDia(comp.faltan) + '. Ponlos con "Generar programa" o agrégalos en Programa.') : null, comp.sobran.length ? h("div", { style: aviso }, 'En 0 en la tabla, pero con ejercicios: ' + porDia(comp.sobran) + '. Aquí no quito ejercicios: si ya no van, quítalos en Programa.') : null, short.length ? h("div", { style: aviso }, "Uso de 1 a 6 series por ejercicio, así que aquí falta agregar o quitar uno a mano: ", short.slice(0, 6).join('; '), short.length > 6 ? ' y ' + (short.length - 6) + ' más.' : '.') : null, alReves.length && onAlReves ? h("div", { style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600, borderTop: '1px solid ' + cbColors.zinc100, marginTop: 14, paddingTop: 12 } }, '¿Ajustaste los ejercicios a mano y esos son los buenos?', h("div", { style: { marginTop: 8 } }, h(Btn, { size: 'sm', variant: 'outline', disabled: busy, style: { minHeight: 44, whiteSpace: 'normal' }, onClick: () => onAlReves(alReves) }, 'Dejar la tabla como los ejercicios'))) : null, err ? h("div", { style: { color: cbColors.red700, fontSize: 13, marginTop: 10 } }, err) : null);
}

/* ── Fase macro por semana (capacidad/rendimiento/específico) -- el coach la
   asigna a mano semana por semana, igual que ya hace con PHASES arriba.
   Muestra también los próximos eventos deportivos del atleta como contexto
   para decidir, sin calcular nada automáticamente. ── */
function MacroFaseCard({ program, weeks, selectedWeek, macroFaseOf, setMacroFase, onChanged }) {
  const [events, setEvents] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listSportEvents(program.patient_id).then(evs => {
      const upcoming = (evs || []).filter(e => e.event_date >= CB.TODAY).sort((a, b) => a.event_date < b.event_date ? -1 : 1);
      setEvents(upcoming);
    });
  }, [program.patient_id]);
  const selected = macroFaseOf(selectedWeek);
  const setModel = value => {
    program.periodization_model = value; // refleja de inmediato en pantalla
    window.CBS.setProgramMeta(program.id, { periodization_model: value || null }).then(() => {
      if (onChanged) onChanged();
    });
  };
  return /*#__PURE__*/React.createElement(Card, { style: { marginTop: 14 } },
    /*#__PURE__*/React.createElement(SectionTitle, null, "Periodización macro · capacidad / rendimiento / específico"),
    /*#__PURE__*/React.createElement("div", { style: { marginBottom: 10 } },
      /*#__PURE__*/React.createElement("div", { style: { fontSize: 11.5, fontWeight: 800, color: cbColors.zinc700, marginBottom: 4 } }, "Modelo de planificación"),
      /*#__PURE__*/React.createElement(Select, {
        options: MODEL_OPTS,
        value: program.periodization_model || '',
        onChange: e => setModel(e.target.value),
        style: { fontSize: 12, maxWidth: 260 }
      }),
      MODEL_GUIDELINE[program.periodization_model] ? /*#__PURE__*/React.createElement("div", {
        style: { fontSize: 11.5, color: cbColors.zinc500, marginTop: 6 }
      }, MODEL_GUIDELINE[program.periodization_model]) : null
    ),
    events && events.length ? /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 12, color: cbColors.zinc600, background: cbColors.zinc50, borderRadius: 10, padding: '8px 12px', marginBottom: 10 }
    }, "Próximo evento: ", /*#__PURE__*/React.createElement("b", null, events[0].name), " — ", CB.fmtDate(events[0].event_date, { day: 'numeric', month: 'short', year: 'numeric' }), " (", SPORT_EVENT_TYPE_LABEL[events[0].event_type] || events[0].event_type, ")") : null,
    events && events.length && daysUntil(events[0].event_date) >= 0 && daysUntil(events[0].event_date) <= 28 ? (() => {
      const d = daysUntil(events[0].event_date);
      const urgent = d <= 14;
      return /*#__PURE__*/React.createElement("div", {
        style: { fontSize: 12, color: urgent ? cbColors.red700 : cbColors.amber700, background: urgent ? cbColors.red100 : cbColors.amber100, borderRadius: 10, padding: '10px 12px', marginBottom: 10, lineHeight: 1.6 }
      },
      /*#__PURE__*/React.createElement("div", { style: { fontWeight: 800, marginBottom: 4 } }, "Taper -- faltan ", d, d === 1 ? ' día' : ' días', " para ", events[0].name),
      /*#__PURE__*/React.createElement("div", null, TAPER_GENERAL_GUIDE),
      /*#__PURE__*/React.createElement("div", { style: { marginTop: 6 } }, Object.values(TAPER_TYPE_GUIDE).map(t => /*#__PURE__*/React.createElement("div", { key: t }, "· ", t))),
      /*#__PURE__*/React.createElement("div", { style: { marginTop: 6, fontStyle: 'italic' } }, "Si esta es tu semana de puesta a punto, márcala abajo como \"Específico · Fase 3\" para ver la directriz completa de esa fase."));
    })() : null,
    /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }
    }, weeks.map(w => /*#__PURE__*/React.createElement("div", {
      key: w,
      style: { flexShrink: 0, minWidth: 150, padding: '8px 10px', borderRadius: 12, border: '1px solid ' + cbColors.zinc200 }
    },
      /*#__PURE__*/React.createElement("div", { style: { fontSize: 11.5, fontWeight: 800, color: cbColors.zinc700, marginBottom: 4 } }, "Semana ", w),
      /*#__PURE__*/React.createElement(Select, {
        options: MACRO_FASE_OPTS,
        value: macroFaseOf(w),
        onChange: e => setMacroFase(w, e.target.value),
        style: { fontSize: 11.5, padding: '4px 6px' }
      })
    ))),
    /*#__PURE__*/React.createElement("div", { style: { fontSize: 11.5, color: cbColors.zinc500, marginTop: 10 } },
      MACRO_FASE_GUIDELINE[selected] || ('Asigna una fase macro a la Semana ' + selectedWeek + ' para ver aquí su directriz. Puramente informativo -- tú decides, la app no cambia nada sola.'))
  );
}

/* ── Editor de Programa (Supabase) — núcleo: semana → sesiones → ejercicios ── */
function ProgramEditorSupa({
  program,
  client,
  coachId,
  onChanged,
  verVelocidad,
  verCompetencias
}) {
  const [week, setWeek] = React.useState(Math.min(Math.max(1, Math.floor((new Date(CB.TODAY) - new Date(program.startDate)) / 6048e5) + 1), program.weeksTotal));
  const [editEx, setEditEx] = React.useState(null); // { dayId, dx }
  const [alcance, setAlcance] = React.useState('semana'); // a qué semanas llegan los cambios rápidos
  const [undos, setUndos] = React.useState([]); // [{ text, op }] -- vive mientras la pantalla está abierta
  const [swapEx, setSwapEx] = React.useState(null); // { day, dx }
  const [copyDay, setCopyDay] = React.useState(null);
  const [excluded, setExcluded] = React.useState([]);
  React.useEffect(() => {
    setUndos([]);
    window.CBS.getExcludedExercises(program.patient_id).then(x => setExcluded(x || [])).catch(() => {});
  }, [program.id]);
  const hacer = async (text, op) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setErr('');
    const res = await window.CBS.editarEjercicios(op);
    busyRef.current = false;
    setBusy(false);
    const u = res.undo;
    if (u.patches.length || u.deleteIds.length || u.insertRows.length) setUndos(l => [...l, { text, op: u }].slice(-15));
    if (res.error) setErr('No se guardó completo: ' + res.error);else seguirPlan(op.patches);
    onChanged();
    return !res.error;
  };
  /* Si los ejercicios de un músculo sumaban lo que dice la tabla de Dosificación y aquí cambian sus series, la tabla toma el
     número nuevo: así los dos lados dicen lo mismo. Si ya eran distintos, la tabla se queda como está. */
  const seguirPlan = async (patches = []) => {
    const plan = await planListo.current;
    const nuevas = Object.fromEntries(patches.filter(x => x.patch.sets != null).map(x => [x.id, x.patch.sets]));
    const celdas = program.weeks.flatMap(w => w.days.flatMap(day => [...new Set(day.exercises.filter(dx => nuevas[dx.id] != null).map(dx => dx.group))].flatMap(g => {
      const exs = sinCalentar(day).filter(dx => dx.group === g), suma = f => exs.reduce((a, dx) => a + f(dx), 0);
      const hay = (plan[w.week + '-' + day.dayIndex] || {})[g], sets = suma(dx => nuevas[dx.id] ?? (dx.sets || 0));
      return hay != null && hay === suma(dx => dx.sets || 0) && hay !== sets ? [{ program_id: program.id, patient_id: program.patient_id, coach_id: coachId, week_number: w.week, day_index: day.dayIndex, muscle_group: g, sets }] : [];
    })));
    if (!celdas.length) return;
    const nuevo = celdas.reduce((o, c) => ({ ...o, [c.week_number + '-' + c.day_index]: { ...o[c.week_number + '-' + c.day_index], [c.muscle_group]: c.sets } }), plan);
    planListo.current = Promise.resolve(nuevo);
    setDayPlan(nuevo);
    cbPlanCola = cbPlanCola.then(() => window.CBS.upsertDayPlan(celdas)).then(r => { if (r.error) setErr('Los ejercicios sí cambiaron, pero Dosificación quedó con las series de antes: ' + r.error); }).catch(() => {});
  };
  const deshacer = async () => {
    const last = undos[undos.length - 1];
    if (!last || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setErr('');
    const res = await window.CBS.editarEjercicios(last.op);
    busyRef.current = false;
    setBusy(false);
    if (res.error) setErr('No se pudo deshacer: ' + res.error);else {
      setUndos(l => l.slice(0, -1));
      seguirPlan(last.op.patches);
    }
    onChanged();
  };
  const YA_REGISTRADA = 'Esa sesión ya está registrada, así que no la cambié.';
  const enSemanas = () => semanasDeAlcance(program.weeks, week, alcance);
  const masSeries = (day, dx, n) => {
    const list = mismosEjercicios(enSemanas(), day, dx).filter(e => (e.sets || 1) + n >= 1);
    if (!list.length) return setErr(day.done ? YA_REGISTRADA : 'Ya está en 1 serie.');
    hacer((n > 0 ? '+1' : '−1') + ' serie en ' + dx.name, { patches: list.map(e => ({ id: e.id, patch: { sets: (e.sets || 1) + n } })) });
  };
  const cambiarPor = async (x, { day, dx } = swapEx) => {
    const list = mismosEjercicios(enSemanas(), day, dx);
    setSwapEx(null);
    if (!list.length) return setErr(YA_REGISTRADA);
    hacer(dx.name + ' por ' + x.name, { patches: list.map(e => ({ id: e.id, patch: { exercise_id: x.id, pillar: pillarOf(x), weight_ref: null, ...(esParcial(e.notes) && patronDe(x) !== 'Sentadilla' ? { notes: ponerParcial(e.notes, false) } : {}) } })) });
  };
  const copiarSesion = async target => {
    const op = { deleteIds: [], insertRows: [] };
    enSemanas().forEach(w => {
      const t = w.days.find(d => d.dayIndex === target.dayIndex);
      if (!t || t.done) return;
      op.deleteIds.push(...t.exercises.map(e => e.id));
      op.insertRows.push(...copyDay.exercises.map((e, i) => filaEjercicio(e, t.id, client.id, coachId, i)));
    });
    const from = copyDay.name;
    setCopyDay(null);
    if (!op.insertRows.length) return setErr(YA_REGISTRADA);
    hacer('copiar ' + from + ' a ' + target.name, op);
  };
  const [bulkWarmup, setBulkWarmup] = React.useState(null); // { dayId, dayIndex, section, muscleFilter, search, selected: Set<exerciseId> }
  const [bulkPillar, setBulkPillar] = React.useState(null); // { dayId, dayIndex, groupId, groupLabel, pillars, search, selected: Set<exerciseId> }
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [dupWarmup, setDupWarmup] = React.useState(null); // { day, group, targetDayId } -- duplicar TODO el calentamiento (group null) o un bloque C1-C7 (group = entrada de PILLAR_QUICK_GROUPS) a otra sesión
  const [dupWarmupBusy, setDupWarmupBusy] = React.useState(false);
  const [catalog, setCatalog] = React.useState(null);
  const [velocityZones, setVelocityZones] = React.useState([]);
  const [dayPlan, setDayPlan] = React.useState({});
  const planListo = React.useRef(Promise.resolve({})); // el plan de Dosificación ya leído, con lo que se cambie aquí
  const [showAll, setShowAll] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [, dayMetaTick] = React.useState(0);
  const [catsOpen, setCatsOpen] = React.useState({}); // { [dayId]: bool } -- ver categorías de movimiento de la escalera
  const dayMetaTimers = React.useRef({});
  const [dragSrc, setDragSrc] = React.useState(null); // { dayId, exId } -- ejercicio que se está arrastrando
  const [dragOverId, setDragOverId] = React.useState(null); // id del ejercicio sobre el que pasa el cursor al arrastrar
  const [dupEx, setDupEx] = React.useState(null); // { dx, day, targetDayId } -- modal "duplicar a otra sesión"
  const [readiness, setReadiness] = React.useState([]);
  const [workoutLogs, setWorkoutLogs] = React.useState(null); // sesiones registradas de este programa -- para estimar el e1RM por ejercicio (calculadora de periodización)
  const [sportEvents, setSportEvents] = React.useState([]); // para la calculadora de taper del editor de ejercicio
  React.useEffect(() => {
    window.CBS.listExercises().then(setCatalog);
    window.CBS.listVelocityZones().then(setVelocityZones);
    planListo.current = cbPlanCola.then(() => window.CBS.getDosificacionData(program.id)).then(d => { setDayPlan(d.dayPlan); return d.dayPlan; }).catch(() => ({}));
    window.CBS.listReadinessChecks(client.id).then(setReadiness);
    window.CBS.listWorkoutLogs(program.id).then(setWorkoutLogs);
    window.CBS.listSportEvents(client.id).then(setSportEvents);
  }, [program.id]);
  // Días hasta el próximo evento deportivo del paciente -- null si no tiene
  // ninguno agendado. Misma lógica que MacroFaseCard (Dosificación).
  const daysToNextEvent = React.useMemo(() => {
    const upcoming = (sportEvents || []).filter(e => e.event_date >= CB.TODAY).sort((a, b) => a.event_date < b.event_date ? -1 : 1);
    return upcoming.length ? daysUntil(upcoming[0].event_date) : null;
  }, [sportEvents]);
  // Mejor e1RM (Epley) por ejercicio registrado en este programa -- mismo cálculo que ya usa
  // la pestaña Progreso, reutilizado aquí para la calculadora de periodización del editor.
  const bestE1rmByExercise = React.useMemo(() => {
    const best = {};
    (workoutLogs || []).forEach(l => (l.sets || []).forEach(s => {
      if (s.weight_kg == null || s.reps == null || !s.exercise_id) return;
      const e1rm = s.weight_kg * (1 + s.reps / 30);
      if (!best[s.exercise_id] || e1rm > best[s.exercise_id]) best[s.exercise_id] = e1rm;
    }));
    return best;
  }, [workoutLogs]);
  const wk = program.weeks.find(w => w.week === week) || program.weeks[0];
  // Movimientos de toda la semana: qué ya está y qué conviene. En días de rendimiento se repite a propósito y no se avisa.
  const puestos = React.useMemo(() => puestosEn(wk.days), [wk]);
  const movs = React.useMemo(() => porMovimiento(puestos), [puestos]);
  // Un ejercicio por movimiento que el músculo no haga en la semana. Si ya los hace todos, los menos usados.
  const recomendadosPara = (day, g) => {
    const grupos = opcionesDeMusculo({ catalog, g, day, puestos });
    const ops = recomendados(grupos, excluded);
    return ops.length ? { ops } : { ops: recomendados(grupos.filter(o => o.estado === 'otroDia').slice(0, 3).map(o => ({ ...o, estado: 'libre' })), excluded), todos: !grupos.some(o => o.estado === 'libre') };
  };
  const repetidos = React.useMemo(() => catalog ? repetidosEnSemana({ puestos, catalog, excluded, avisar: day => !dayShowsPerf(program, day) }) : [], [puestos, catalog, excluded]);
  // Lo que hizo el cliente, para leerlo junto al plan sin cambiar de pestaña
  const diaDe = React.useMemo(() => Object.fromEntries(program.weeks.flatMap(w => w.days.map(d => [d.id, d.dayIndex]))), [program]);
  const listos = React.useMemo(() => {
    const porEj = sesionesPorEjercicio(sinDescargas(program, workoutLogs || []));
    return Object.fromEntries(Object.entries(porEj).filter(([, e]) => e.sessions.length > 1 && e.sessions.slice(0, 2).every(s => s.passes) && e.sessions[0].top > 0).map(([id, e]) => [id, e.sessions[0]]));
  }, [workoutLogs, program]);
  const seriesDe = (log, exId) => log ? (log.sets || []).filter(s => s.exercise_id === exId && (s.reps != null || s.weight_kg != null)).map(s => ({ n: s.set_number, kg: s.weight_kg == null ? null : Number(s.weight_kg), reps: s.reps, rir: s.rir })) : [];
  const anteriorDe = (day, exId) => (workoutLogs || []).filter(l => l.week_number < week && seriesDe(l, exId).length).sort((a, b) => (diaDe[b.program_day_id] === day.dayIndex) - (diaDe[a.program_day_id] === day.dayIndex) || b.week_number - a.week_number)[0];
  const subirPeso = (dx, kg) => {
    const p = parchesDeCarga(program, week, dx.exerciseId, kg);
    if (!p.length) return setErr('No queda ninguna sesión sin registrar con ' + dx.name + '. El peso se pone en el programa que sigue.');
    hacer(dx.name + ' a ' + kg + ' kg', { patches: p.map(({ id, patch }) => ({ id, patch })) });
  };
  const loQueHizo = (day, dx) => {
    if (!workoutLogs || dx.pillar === 'sistemas_energeticos') return null;
    const h = React.createElement, antes = anteriorDe(day, dx.exerciseId), sAntes = antes ? seriesDe(antes, dx.exerciseId) : [];
    const renglon = (titulo, texto, extra) => h("div", { style: { fontSize: 13, lineHeight: 1.45, marginTop: 4, color: cbColors.zinc900 } }, h("span", { style: { color: cbColors.zinc600 } }, titulo, ' '), h("b", { style: { fontWeight: 700, fontVariantNumeric: 'tabular-nums' } }, texto), extra || null);
    if (day.done) {
      const s = seriesDe(workoutLogs.find(l => l.program_day_id === day.id && l.week_number === week), dx.exerciseId);
      if (!s.length) return renglon('Hizo:', 'no lo registró');
      const c = sAntes.length ? comparaSeries(s, sAntes) : null, rir = s.map(z => z.rir).filter(z => z != null);
      return renglon('Hizo:', textoSeries(s), h(React.Fragment, null, rir.length ? h("span", { style: { color: cbColors.zinc600, marginRight: 8 } }, ' · RIR ' + Math.min(...rir)) : ' ', c ? h("span", { style: { display: 'inline-block', color: c.subio ? cbColors.ok700 : cbColors.zinc600, fontWeight: c.subio ? 700 : 400 } }, c.subio ? c.dKg > 0 ? 'Subió ' + c.dKg + ' kg' : 'Subió ' + c.dReps + (c.dReps === 1 ? ' repetición' : ' repeticiones') : (c.igual ? 'Igual que la semana ' : 'Menos que la semana ') + antes.week_number) : null));
    }
    const puesto = pesoDelCoach(dx), listo = listos[dx.exerciseId];
    return h(React.Fragment, null, sAntes.length ? renglon('Semana ' + antes.week_number + ':', textoSeries(sAntes)) : null,
      puesto ? renglon('Esta semana sale con', puesto + ' kg') : listo ? h("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 6 } }, h("span", { style: { fontSize: 13, fontWeight: 700, color: cbColors.ok700 } }, 'Listo para subir'), h(PesoNuevo, { key: dx.id + listo.top, kg: listo.top, busy, onSubir: kg => subirPeso(dx, kg) })) : null);
  };
  const macroFase = verCompetencias ? wk.macroFase : null;
  const plannedGroupsFor = day => {
    const pl = dayPlan[week + '-' + day.dayIndex];
    if (!pl) return [];
    return Object.keys(pl).filter(g => pl[g] > 0);
  };
  const coverageFor = day => {
    const pg = plannedGroupsFor(day);
    if (!pg.length) return null;
    const pl = dayPlan[week + '-' + day.dayIndex];
    const rows = pg.map(g => ({
      g,
      planned: pl[g] || 0,
      actual: day.exercises.filter(dx => dx.group === g).reduce((a, dx) => a + (dx.sets || 0), 0)
    }));
    return {
      rows,
      allDone: rows.every(r => r.actual >= r.planned)
    };
  };
  const roleCoverageFor = day => {
    const budget = day.exerciseBudget;
    if (!budget || !ROLE_TEMPLATE[budget]) return null;
    const template = ROLE_TEMPLATE[budget];
    const rows = ROLE_ORDER.map(r => ({
      role: r,
      planned: template[r],
      actual: day.exercises.filter(dx => COUNTABLE_PILLARS.includes(dx.pillar) && dx.role === r).length
    }));
    return {
      budget,
      rows,
      total: rows.reduce((a, r) => a + r.actual, 0),
      allDone: rows.every(r => r.actual >= r.planned)
    };
  };
  // Encabezado de bloque de sesión (C1-C7) antes del primer ejercicio de cada
  // componente -- solo en días con modelo de rendimiento (dayShowsPerf), y solo
  // si el pilar cambió respecto al ejercicio anterior en la misma lista. No
  // reordena nada: refleja el orden en que el coach ya puso los ejercicios.
  const blockHeaderFor = (day, dx, idx, arr) => {
    if (!dayShowsPerf(program, day)) return null;
    const blk = SESSION_BLOCK_OF_PILLAR[dx.pillar];
    if (!blk) return null;
    const prevBlk = idx > 0 ? SESSION_BLOCK_OF_PILLAR[arr[idx - 1].pillar] : null;
    if (prevBlk && prevBlk.id === blk.id) return null;
    return /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        fontWeight: 800,
        color: cbColors.violet600,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginTop: idx > 0 ? 10 : 0,
        marginBottom: 4,
        paddingTop: idx > 0 ? 6 : 0,
        borderTop: idx > 0 ? '1px dashed ' + cbColors.zinc200 : 'none'
      }
    }, blk.id + ' · ' + blk.label);
  };
  const ladderFor = day => {
    const table = NIVEL_LADDER[program.daysPerWeek];
    if (!table) return null; // la escalera real solo está definida para semanas de 3 o 4 días
    const n = Math.min(day.exerciseBudget || 7, 7);
    const rows = table.slice(0, n).map(row => ({
      nivel: row.nivel,
      // Variación semanal de acomodo: la secuencia Día I/II/III no es fija semana
      // a semana -- rota un lugar cada semana (ciclo de row.region.length
      // semanas) para no repetir siempre la misma región en el mismo día.
      region: row.region[(day.dayIndex + (wk.week - 1)) % row.region.length],
      clase: row.clase
    }));
    // El tipo de sesión de este día esta semana = la región que le tocó al
    // nivel 1 (el Fundamental) -- con eso elegimos cuál de las 3 tablas
    // Sesión Cuerpo Completo/Inferior/Superior aplica para el resto de niveles.
    const tipoSesion = rows[0] ? rows[0].region : null;
    const movs = tipoSesion && NIVEL_MOVIMIENTO[tipoSesion];
    return movs ? rows.map((row, i) => ({ ...row, movimiento: movs[i] })) : rows;
  };
  const filteredCatalog = day => {
    if (!catalog) return [];
    const pg = plannedGroupsFor(day);
    if (showAll || !pg.length) return catalog;
    // "Mostrando solo lo planeado en Dosificación" solo tiene sentido para los grupos de
    // VOL_GROUPS (los que Dosificación de verdad mide en series). Ejercicios de un grupo que
    // NO es de volumen -- Sistemas energéticos (elíptica, bicicleta, caminadora...), Movilidad,
    // Estiramiento -- nunca van a estar "planeados" ahí, así que antes quedaban escondidos sin
    // forma de encontrarlos salvo dando clic en "Ver todos". Ahora siempre se incluyen.
    const f = catalog.filter(x => pg.includes(x.muscle_group) || !VOL_GROUPS.includes(x.muscle_group));
    return f.length ? f : catalog;
  };
  const elegirEjercicio = x => {
    const l = loadOf(x);
    setEditEx({
      ...editEx,
      suyo: false,
      dx: {
        ...editEx.dx,
        exerciseId: x.id,
        weightRef: '', // el peso era del otro ejercicio
        load: l,
        reps: LOAD_PRESET[l].reps,
        rir: LOAD_PRESET[l].rir,
        pillar: pillarOf(x),
        role: COUNTABLE_PILLARS.includes(pillarOf(x)) ? x.default_role || editEx.dx.role : null,
        // Descanso automático según región muscular del ejercicio elegido (tren inferior
        // 120s, tren superior/core 90s) -- en calentamiento/enfriamiento se deja igual,
        // ahí el descanso corto (30s) no depende del grupo muscular.
        restSec: editEx.dx.section === 'calentamiento' || editEx.dx.section === 'enfriamiento' ? editEx.dx.restSec : restSecForExercise(x)
      }
    });
  };
  // ¿El ejercicio abierto se compara con la semana? No en calentamiento, enfriamiento ni días de rendimiento
  const veSemana = !!editEx && esPrincipal(editEx.dx) && !dayShowsPerf(program, wk.days.find(d => d.id === editEx.dayId));
  // Arriba de la lista al agregar uno: qué conviene de ese músculo según lo que ya hay en la semana
  const bloqueRecomendados = () => {
    const g = editEx.muscleFilter || (CB.byId(catalog, editEx.dx.exerciseId) || {}).muscle_group;
    if (!veSemana || editEx.dx.id || !ordenDe(g).length) return null;
    const { ops, todos } = recomendadosPara(wk.days.find(d => d.id === editEx.dayId), g);
    if (!ops.length) return null;
    const hay = ordenDe(g).filter(m => movs[m]).map(m => m.toLowerCase() + ' (' + conY(diasDe(movs[m])) + ')');
    return React.createElement("div", { style: { gridColumn: '1/-1' } }, React.createElement("div", { style: { fontSize: 13.5, lineHeight: 1.5, marginBottom: 8 } }, React.createElement("b", null, 'Recomendados de ' + g.toLowerCase() + '. '), hay.length ? 'En la semana ya hay ' + conY(hay) + '.' + (todos ? ' Son todos sus movimientos, así que toca repetir uno.' : '') : 'Todavía no hay ninguno en la semana.'), React.createElement(Recomendados, { ops, sel: editEx.dx.exerciseId, onPick: elegirEjercicio }));
  };
  const openNew = (day, section, muscleGroup, role) => {
    if (!catalog || !catalog.length) return;
    setShowAll(false);
    const warmupGroups = ['Movilidad', 'Core', 'Estiramiento'];
    const cooldownGroups = ['Estiramiento', 'Movilidad'];
    // Si viene de hacer clic en una caja de grupo muscular ("Pecho 4/12") o en una caja de rol
    // de rendimiento ("Fundamental 1/2"), se salta el filtro manual: la lista de ejercicios
    // arranca ya acotada a ese grupo o a ese rol.
    const byGroup = muscleGroup ? catalog.filter(x => x.muscle_group === muscleGroup) : null;
    const byRole = role ? catalog.filter(x => x.default_role === role) : null;
    const opts = byGroup && byGroup.length ? byGroup : byRole && byRole.length ? byRole : section === 'calentamiento' ? catalog.filter(x => warmupGroups.includes(x.muscle_group)).length ? catalog.filter(x => warmupGroups.includes(x.muscle_group)) : catalog : section === 'enfriamiento' ? catalog.filter(x => cooldownGroups.includes(x.muscle_group)).length ? catalog.filter(x => cooldownGroups.includes(x.muscle_group)) : catalog : filteredCatalog(day).length ? filteredCatalog(day) : catalog;
    // Sin rol ni calentamiento arranca en lo recomendado del músculo que tocó, o del que tiene más series por llenar
    const falta = section !== 'principal' || role || dayShowsPerf(program, day) ? null : muscleGroup || ((coverageFor(day) || { rows: [] }).rows.filter(r => r.actual < r.planned).sort((a, b) => b.planned - b.actual - a.planned + a.actual)[0] || {}).g;
    const ex0 = falta && recomendadosPara(day, falta).ops[0] || opts[0];
    const l = loadOf(ex0);
    const isSupportSection = section === 'calentamiento' || section === 'enfriamiento';
    setEditEx({
      dayId: day.id,
      dayIndex: day.dayIndex,
      muscleFilter: byGroup && byGroup.length ? muscleGroup : '',
      roleFilter: byRole && byRole.length ? role : '',
      dx: {
        exerciseId: ex0.id,
        sets: isSupportSection ? 1 : 3,
        reps: isSupportSection ? '30 seg' : LOAD_PRESET[l].reps,
        rir: LOAD_PRESET[l].rir,
        targetRpe: '',
        load: l,
        restSec: isSupportSection ? 30 : restSecForExercise(ex0),
        weightRef: '',
        notes: '',
        section: section || 'principal',
        pillar: pillarOf(ex0),
        durationMin: '',
        role: ex0.default_role || null,
        energySystem: null,
        energyQuality: null,
        velocityZone: null,
        zoneLevel: null
      }
    });
  };
  // Agregar varios ejercicios de calentamiento de un jalón, en vez de repetir el modal de
  // "Nuevo ejercicio" uno por uno -- se guardan todos con los mismos valores por defecto
  // (1 serie, 30 seg, 30 seg de descanso) que ya usa el calentamiento individual; el coach
  // los puede ajustar después abriendo cada uno si hace falta.
  const openBulkWarmup = day => {
    if (!catalog || !catalog.length) return;
    setBulkWarmup({
      dayId: day.id,
      dayIndex: day.dayIndex,
      muscleFilter: '',
      search: '',
      selected: new Set()
    });
  };
  const toggleBulkWarmup = exId => {
    setBulkWarmup(bw => {
      const selected = new Set(bw.selected);
      if (selected.has(exId)) selected.delete(exId);else selected.add(exId);
      return {
        ...bw,
        selected
      };
    });
  };
  const saveBulkWarmup = async () => {
    if (!bulkWarmup || !bulkWarmup.selected.size) return;
    setBulkBusy(true);
    for (const exId of bulkWarmup.selected) {
      const ex = CB.byId(catalog, exId);
      if (!ex) continue;
      const l = loadOf(ex);
      await window.CBS.saveProgramExercise(bulkWarmup.dayId, client.id, coachId, {
        exerciseId: ex.id,
        sets: 1,
        reps: '30 seg',
        rir: LOAD_PRESET[l].rir,
        targetRpe: '',
        load: l,
        restSec: 30,
        weightRef: '',
        notes: '',
        section: 'calentamiento',
        pillar: pillarOf(ex),
        durationMin: '',
        role: ex.default_role || null,
        energySystem: null,
        energyQuality: null,
        velocityZone: null,
        zoneLevel: null
      });
    }
    setBulkBusy(false);
    setBulkWarmup(null);
    onChanged();
  };
  // Agregar varios ejercicios de un bloque C1-C7 del principal de un jalón (misma
  // lógica de "🔥 Calentamiento" de arriba, pero para Activación/Movilidad/Potencia/
  // Sistemas energéticos/etc. en vez de solo calentamiento). C5 Fuerza no tiene botón
  // aquí porque ya tiene los suyos de rol (Fundamental/Suplementario/...) arriba.
  const openBulkPillar = (day, group) => {
    if (!catalog || !catalog.length) return;
    setBulkPillar({
      dayId: day.id,
      dayIndex: day.dayIndex,
      groupId: group.id,
      groupLabel: group.label,
      pillars: group.pillars,
      muscleFilter: '',
      search: '',
      selected: new Set()
    });
  };
  const toggleBulkPillar = exId => {
    setBulkPillar(bp => {
      const selected = new Set(bp.selected);
      if (selected.has(exId)) selected.delete(exId);else selected.add(exId);
      return {
        ...bp,
        selected
      };
    });
  };
  const saveBulkPillar = async () => {
    if (!bulkPillar || !bulkPillar.selected.size) return;
    setBulkBusy(true);
    for (const exId of bulkPillar.selected) {
      const ex = CB.byId(catalog, exId);
      if (!ex) continue;
      const l = loadOf(ex);
      await window.CBS.saveProgramExercise(bulkPillar.dayId, client.id, coachId, {
        exerciseId: ex.id,
        sets: 3,
        reps: LOAD_PRESET[l].reps,
        rir: LOAD_PRESET[l].rir,
        targetRpe: '',
        load: l,
        restSec: restSecForExercise(ex),
        weightRef: '',
        notes: '',
        section: 'principal',
        // Si el pilar real del ejercicio ya es de este bloque (ej. ya es "core"), se respeta
        // -- si no (ej. es un ejercicio de Glúteo/hipertrofia que el coach está reutilizando
        // a propósito como activación), se etiqueta con el pilar principal de este botón para
        // que SÍ cuente como ese bloque (encabezado C1-C7, orden al insertar, Dosificación).
        pillar: bulkPillar.pillars.includes(pillarOf(ex)) ? pillarOf(ex) : bulkPillar.pillars[0],
        durationMin: '',
        role: ex.default_role || null,
        energySystem: null,
        energyQuality: null,
        velocityZone: null,
        zoneLevel: null
      });
    }
    setBulkBusy(false);
    setBulkPillar(null);
    onChanged();
  };
  // suyo: el peso lo puso el coach. La marca vive en las notas, pero en el editor no se ve.
  const editar = (day, dx) => {
    setShowAll(false);
    setEditEx({ dayId: day.id, dayIndex: day.dayIndex, suyo: !!pesoDelCoach(dx), dx: { ...dx, notes: ponerNota(dx.notes, NOTA_PESO, false) } });
  };
  const save = async () => {
    setErr('');
    setBusy(true);
    const res = await window.CBS.saveProgramExercise(editEx.dayId, client.id, coachId, { ...editEx.dx, notes: ponerNota(editEx.dx.notes, NOTA_PESO, !!editEx.suyo && Number(editEx.dx.weightRef) > 0) });
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    if (editEx.dx.id) seguirPlan([{ id: editEx.dx.id, patch: { sets: parseInt(editEx.dx.sets) || 1 } }]);
    setEditEx(null);
    onChanged();
  };
  // Enter guarda el ejercicio (series, reps, descanso, RIR...) igual que darle clic a
  // "Guardar" -- escuchando en document (no solo en el <div> del modal) para que no
  // dependa de en qué campo exacto quedó el foco (p.ej. justo después de cerrar un
  // <select>, donde el navegador a veces no deja que el Enter burbujee normal).
  // Los refs evitan que el listener se quede con una versión vieja de save/busy/editEx.
  const saveRef = React.useRef(save);
  saveRef.current = save;
  const busyRef = React.useRef(busy);
  busyRef.current = busy;
  React.useEffect(() => {
    if (!editEx) return;
    const onKey = e => {
      if (e.key !== 'Enter' || busyRef.current) return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'TEXTAREA') return;
      e.preventDefault();
      saveRef.current();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [!!editEx]);
  const remove = async dxId => {
    const dx = wk.days.flatMap(d => d.exercises).find(e => e.id === dxId);
    hacer('quitar ' + (dx ? dx.name : 'ejercicio'), { deleteIds: [dxId] });
  };
  const moveEx = async (day, dx, dir) => {
    const main = day.exercises.filter(e => e.section !== 'calentamiento' && e.section !== 'enfriamiento');
    const idx = main.findIndex(e => e.id === dx.id);
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= main.length) return;
    const updates = main.map((e, i) => ({
      id: e.id,
      sort: i
    }));
    // swap
    const tmp = updates[idx].sort;
    updates[idx].sort = updates[newIdx].sort;
    updates[newIdx].sort = tmp;
    const res = await window.CBS.reorderExercises(updates);
    if (res.error) setErr(res.error);
    onChanged();
  };
  const dropEx = async (day, targetDx) => {
    const src = dragSrc;
    setDragSrc(null);
    setDragOverId(null);
    if (!src || src.dayId !== day.id || src.exId === targetDx.id) return;
    const main = day.exercises.filter(e => e.section !== 'calentamiento' && e.section !== 'enfriamiento');
    const fromIdx = main.findIndex(e => e.id === src.exId);
    const toIdx = main.findIndex(e => e.id === targetDx.id);
    if (fromIdx < 0 || toIdx < 0) return;
    const reordered = main.slice();
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    const updates = reordered.map((e, i) => ({
      id: e.id,
      sort: i
    }));
    const res = await window.CBS.reorderExercises(updates);
    if (res.error) setErr(res.error);
    onChanged();
  };
  const duplicateEx = async () => {
    if (!dupEx || !dupEx.targetDayId) return;
    setBusy(true);
    setErr('');
    const {
      dx
    } = dupEx;
    const res = await window.CBS.saveProgramExercise(dupEx.targetDayId, client.id, coachId, {
      exerciseId: dx.exerciseId,
      sets: dx.sets,
      reps: dx.reps,
      rir: dx.rir,
      targetRpe: dx.targetRpe,
      load: dx.load,
      restSec: dx.restSec,
      weightRef: null,
      notes: notaAlCopiar(dx.notes),
      section: dx.section,
      pillar: dx.pillar,
      durationMin: dx.durationMin,
      role: dx.role,
      energySystem: dx.energySystem,
      energyQuality: dx.energyQuality,
      velocityZone: dx.velocityZone,
      zoneLevel: dx.zoneLevel,
      intervalRounds: dx.intervalRounds,
      intervalWorkSec: dx.intervalWorkSec,
      intervalRestSec: dx.intervalRestSec,
      comboType: dx.comboType,
      comboGroup: dx.comboGroup,
      technique: dx.technique,
      techniquePauseSec: dx.techniquePauseSec,
      techniqueRounds: dx.techniqueRounds,
      techniqueMiniReps: dx.techniqueMiniReps,
      techniqueDropPct: dx.techniqueDropPct
    });
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setDupEx(null);
    onChanged();
  };
  // Duplicar TODO el calentamiento (o, si dupWarmup.group viene de PILLAR_QUICK_GROUPS, todo
  // un bloque C1-C7 como Activación/Movilidad/Potencia) de un jalón a otra sesión -- antes solo
  // existía el botón 📋 por ejercicio individual (duplicateEx), que obligaba a repetirlo uno por
  // uno si el bloque tenía varios ejercicios.
  const duplicateWarmupBlock = async () => {
    if (!dupWarmup || !dupWarmup.targetDayId) return;
    setDupWarmupBusy(true);
    setErr('');
    const warmupExs = dupWarmup.group ? dupWarmup.day.exercises.filter(dx => dupWarmup.group.pillars.includes(dx.pillar)) : dupWarmup.day.exercises.filter(dx => dx.section === 'calentamiento');
    for (const dx of warmupExs) {
      const res = await window.CBS.saveProgramExercise(dupWarmup.targetDayId, client.id, coachId, {
        exerciseId: dx.exerciseId,
        sets: dx.sets,
        reps: dx.reps,
        rir: dx.rir,
        targetRpe: dx.targetRpe,
        load: dx.load,
        restSec: dx.restSec,
        weightRef: null,
        notes: notaAlCopiar(dx.notes),
        section: dx.section,
        pillar: dx.pillar,
        durationMin: dx.durationMin,
        role: dx.role,
        energySystem: dx.energySystem,
        energyQuality: dx.energyQuality,
        velocityZone: dx.velocityZone,
        zoneLevel: dx.zoneLevel,
        intervalRounds: dx.intervalRounds,
        intervalWorkSec: dx.intervalWorkSec,
        intervalRestSec: dx.intervalRestSec,
        comboType: dx.comboType,
        comboGroup: dx.comboGroup
      });
      if (res.error) {
        setDupWarmupBusy(false);
        setErr(res.error);
        return;
      }
    }
    setDupWarmupBusy(false);
    setDupWarmup(null);
    onChanged();
  };
  const setDayMetaDebounced = (day, patch, dbPatch) => {
    Object.assign(day, patch);
    dayMetaTick(t => t + 1); // refresco inmediato: escribir se siente fluido
    const key = day.id + '_' + Object.keys(dbPatch)[0];
    if (dayMetaTimers.current[key]) clearTimeout(dayMetaTimers.current[key]);
    dayMetaTimers.current[key] = setTimeout(() => {
      window.CBS.setDayMeta(day.id, dbPatch);
    }, 600);
  };
  const setDuration = (day, v) => {
    const n = parseInt(v) || null;
    setDayMetaDebounced(day, {
      estDurationMin: n
    }, {
      est_duration_min: n
    });
  };
  const setDayText = (day, field, v) => setDayMetaDebounced(day, {
    [field]: v
  }, {
    [field]: v
  });
  const setExerciseBudget = (day, v) => {
    const n = v ? parseInt(v) : null;
    setDayMetaDebounced(day, {
      exerciseBudget: n
    }, {
      exercise_budget: n
    });
  };
  const propagateProgram = () => {
    const targetWeeks = program.weeks.filter(w => w.week > week);
    if (!targetWeeks.length) {
      setErr('La Semana ' + week + ' ya es la última del programa, no hay semanas siguientes.');
      return;
    }
    const totalEx = wk.days.reduce((a, d) => a + d.exercises.length, 0);
    if (!totalEx) {
      setErr('No hay ejercicios capturados en la Semana ' + week + ' para copiar.');
      return;
    }
    if (!window.confirm('Vas a copiar TODOS los ejercicios de la Semana ' + week + ' hacia las semanas ' + (week + 1) + ' a ' + program.weeksTotal + '.\n\nEsto reemplaza por completo lo que ya tengan esas semanas (se borra y se sustituye por la copia). Puedes deshacerlo mientras no salgas de esta pantalla. ¿Continuar?')) return;
    const deleteIds = [];
    const insertRows = [];
    targetWeeks.forEach(tw => {
      wk.days.forEach(srcDay => {
        const tDay = tw.days.find(d => d.dayIndex === srcDay.dayIndex);
        if (!tDay) return;
        deleteIds.push(...tDay.exercises.map(e => e.id));
        srcDay.exercises.forEach((dx, i) => insertRows.push(filaEjercicio(dx, tDay.id, client.id, coachId, i)));
      });
    });
    hacer('copiar la semana ' + week + ' a las siguientes', { deleteIds, insertRows });
  };
  const exportProgramPDF = () => {
    const secLabel = {
      calentamiento: 'Calentamiento',
      principal: 'Principal',
      enfriamiento: 'Enfriamiento'
    };
    const exRow = dx => `<div class="ex-row"><span>${dx.name}</span><span>${dx.sets}×${dx.reps}${dx.rir != null ? ' · RIR ' + dx.rir : ''} · ${LOAD_LABEL[dx.load] || dx.load || ''} · ${dx.restSec || 60}s desc.</span></div>`;
    const dayBlock = day => {
      const warm = day.exercises.filter(dx => dx.section === 'calentamiento');
      const main = day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
      const cool = day.exercises.filter(dx => dx.section === 'enfriamiento');
      return `<div class="day"><div class="day-hdr">${day.name}${day.estDurationMin ? ' · ' + day.estDurationMin + ' min' : ''}${day.cardio ? ' · ' + day.cardio : ''}</div>
      ${warm.length ? `<div class="sec-lbl">${secLabel.calentamiento}</div>${warm.map(exRow).join('')}` : ''}
      ${main.length ? main.map(exRow).join('') : '<div class="ex-row" style="color:#9CA3AF">Sin ejercicios.</div>'}
      ${cool.length ? `<div class="sec-lbl">${secLabel.enfriamiento}</div>${cool.map(exRow).join('')}` : ''}
      </div>`;
    };
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Rutina · ${client.full_name || client.name || ''}</title>
    <style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:780px;margin:0 auto;padding:32px;color:#111}
    h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 8px;color:#065F46;border-bottom:2px solid #D1FAE5;padding-bottom:4px}
    .meta{font-size:13px;color:#6B7280;margin-bottom:16px}
    .day{margin-bottom:14px;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden}
    .day-hdr{background:#F9FAFB;padding:10px 14px;font-weight:700;font-size:14px}
    .sec-lbl{padding:6px 14px 0 14px;font-size:11px;font-weight:700;color:#6B7280}
    .ex-row{display:flex;justify-content:space-between;padding:6px 14px;font-size:12.5px;border-top:1px dashed #F3F4F6}
    @media print{body{padding:12px}}</style></head><body>
    <h1>Rutina de entrenamiento</h1>
    <div class="meta">${client.full_name || client.name || ''} · ${program.name || ''} · Generado el ${CB.fmtDate(CB.TODAY)}</div>
    ${program.weeks.map(w => `<h2>Semana ${w.week}</h2>${w.days.map(dayBlock).join('')}`).join('')}
    <p style="font-size:11px;color:#9CA3AF;margin-top:32px;text-align:center">Corbella Balance · Generado el ${CB.fmtDate(CB.TODAY)} · Registra lo que de verdad hiciste en la app cuando puedas</p>
    </body></html>`;
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };
  // Aviso (no automático) de preparación pre-sesión -- si el último cuestionario
  // de wellness del paciente (readiness_checks) está reciente (≤3 días) y en
  // nivel reducido/muy bajo, se lo señalamos al coach aquí mismo, donde edita
  // la sesión, para que decida si subir RIR o quitar una serie. Nunca edita
  // nada solo. Ver [[corbella_balance_project]] -- Larsen et al. 2021 (PeerJ,
  // autorregulación subjetiva) y Matos et al. 2019 (Front Physiol).
  const lastReadinessEntry = readiness.length ? readiness[readiness.length - 1] : null;
  const daysSinceReadiness = lastReadinessEntry ? Math.floor((new Date(CB.TODAY) - new Date(lastReadinessEntry.date)) / 864e5) : null;
  const READINESS_ITEM_LABELS = {
    sleep: 'sue\xF1o',
    energy: 'energ\xEDa',
    soreness: 'dolor muscular',
    nutrition: 'nutrici\xF3n',
    mood: '\xE1nimo'
  };
  const readinessBanner = lastReadinessEntry && daysSinceReadiness != null && daysSinceReadiness <= 3 && (lastReadinessEntry.level === 'reducido' || lastReadinessEntry.level === 'muy_bajo') ? (() => {
    const lowItems = Object.keys(READINESS_ITEM_LABELS).filter(k => lastReadinessEntry[k] <= 2).map(k => READINESS_ITEM_LABELS[k]);
    const isVeryLow = lastReadinessEntry.level === 'muy_bajo';
    return /*#__PURE__*/React.createElement(Card, {
      style: {
        marginBottom: 14,
        border: '1.5px solid ' + (isVeryLow ? cbColors.red : cbColors.amber)
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 20
      }
    }, cbE(CbIcon, { name: 'alerta', size: 20, color: isVeryLow ? cbColors.red : cbColors.amber700 })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 13.5,
        marginBottom: 2
      }
    }, client.name || 'El paciente', " marc\xF3 preparaci\xF3n ", isVeryLow ? 'muy baja' : 'reducida', " hace ", daysSinceReadiness === 0 ? 'hoy' : daysSinceReadiness + ' d\xEDa(s)', lowItems.length ? ' — bajo en: ' + lowItems.join(', ') : ''), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc500
      }
    }, "Considera subir el RIR objetivo (dejar m\xE1s repeticiones en reserva) o quitar la \xFAltima serie accesoria de hoy. T\xFA decides -- esto no cambia nada solo."))));
  })() : null;
  // En hipertrofia y salud el editor va directo a lo que se usa: el pilar y la calculadora con % de 1RM quedan en
  // "Más opciones". Si el ejercicio es cardio, movilidad u otro tipo, su pilar se ve siempre.
  const verTipo = !editEx || showsPerfTools(program) || !!editEx.mas || !['hipertrofia', 'fuerza', 'accesorios'].includes(editEx.dx.pillar || 'hipertrofia');
  return /*#__PURE__*/React.createElement("div", null, readinessBanner, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 8,
      flexWrap: 'wrap',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      overflowX: 'auto',
      padding: '2px 2px 6px'
    }
  }, program.weeks.map(w => /*#__PURE__*/React.createElement("button", {
    key: w.week,
    onClick: () => setWeek(w.week),
    style: {
      flexShrink: 0,
      width: 36,
      height: 36,
      borderRadius: 10,
      border: '1px solid ' + (w.week === week ? cbColors.sel : cbColors.zinc200),
      background: w.week === week ? cbColors.sel : cbColors.cardBg,
      color: w.week === week ? '#fff' : cbColors.zinc600,
      fontWeight: 700,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, w.week))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: exportProgramPDF,
    title: "Descargar la rutina completa como PDF \u2014 \xFAtil si al paciente no le carga la app"
  }, "PDF"), /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    onClick: propagateProgram,
    disabled: busy
  }, busy ? 'Copiando…' : 'Copiar a las semanas siguientes'))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 12.5,
      padding: '8px 12px',
      borderRadius: 10
    }
  }, err, " ", /*#__PURE__*/React.createElement("button", {
    onClick: () => setErr(''),
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.red700,
      fontWeight: 700,
      cursor: 'pointer',
      marginLeft: 6
    }
  }, "\u2715")) : null, React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '8px 12px', alignItems: 'center', marginBottom: 12, fontSize: 13.5 } }, React.createElement("label", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 } }, 'Cambiar, + y − se aplican a', React.createElement(Select, {
    value: alcance === 'fase' && !wk.phase ? 'semana' : alcance, 'aria-label': 'A qué semanas se aplican los cambios', options: Object.keys(ALCANCE_LABEL).filter(k => k !== 'fase' || wk.phase).map(k => [k, ALCANCE_LABEL[k] + (k === 'fase' ? ' (' + wk.phase + ')' : '')]), onChange: e => setAlcance(e.target.value), style: { width: 240, maxWidth: '100%', minHeight: 44 }
  })), undos.length ? React.createElement(Btn, { size: 'sm', variant: 'outline', onClick: deshacer, disabled: busy, style: { minHeight: 44 } }, 'Deshacer: ' + undos[undos.length - 1].text) : null), repetidos.length ? React.createElement(RepetidosSemana, { lista: repetidos, alcance: ALCANCE_LABEL[alcance === 'fase' && !wk.phase ? 'semana' : alcance].toLowerCase(), busy, onPick: cambiarPor, onMas: setSwapEx }) : null, program.goal === 'rendimiento' ? null : React.createElement(SeriesNoTradicionales, { week: wk }), swapEx && catalog ? React.createElement(CambiarEjercicioModal, { ...swapEx, days: dayShowsPerf(program, swapEx.day) ? null : wk.days, catalog, excluded, alcance: alcance === 'fase' && !wk.phase ? 'semana' : alcance, busy, onPick: x => cambiarPor(x), onClose: () => setSwapEx(null) }) : null, copyDay ? React.createElement(CopiarSesionModal, { day: copyDay, days: wk.days, alcance: alcance === 'fase' && !wk.phase ? 'semana' : alcance, busy, onCopy: copiarSesion, onClose: () => setCopyDay(null) }) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: 14
    }
  }, wk.days.map(day => {
    const cov = coverageFor(day);
    const roleCov = dayShowsPerf(program, day) ? roleCoverageFor(day) : null;
    const ladder = dayShowsPerf(program, day) ? ladderFor(day) : null;
    const categoriesToggleBtn = ladder ? /*#__PURE__*/React.createElement("button", {
      key: 'cats-toggle',
      onClick: () => setCatsOpen({ ...catsOpen, [day.id]: !catsOpen[day.id] }),
      style: {
        border: 'none',
        background: 'none',
        color: cbColors.emerald700,
        fontSize: 10.5,
        fontWeight: 700,
        cursor: 'pointer',
        fontFamily: 'inherit',
        padding: 0,
        marginTop: 4,
        display: 'block'
      }
    }, catsOpen[day.id] ? '▾ Ocultar categorías de movimiento' : '▸ Ver categorías de movimiento') : null;
    const categoriesPanel = ladder && catsOpen[day.id] ? renderMovementCategories(ladder) : null;
    const doseAlerts = renderDoseAlerts(day);
    const repite = dayShowsPerf(program, day) ? [] : movimientosRepetidos(day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento').map(dx => ({ id: dx.exerciseId, name: dx.name, group: dx.group })));
    return /*#__PURE__*/React.createElement(Card, {
      key: day.id,
      pad: 16
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 800,
        fontSize: 14
      }
    }, day.name), cov ? cov.allDone ? /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "Series completas") : /*#__PURE__*/React.createElement(Badge, {
      tone: "warning"
    }, "Faltan series") : roleCov ? /*#__PURE__*/React.createElement(Badge, {
      tone: roleCov.allDone ? "success" : "warning"
    }, roleCov.total, "/", roleCov.budget, " ejercicios") : null), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc500,
        marginBottom: 6,
        lineHeight: 1.4
      },
      title: "Gu\xEDa de la sesi\xF3n \u2014 puramente informativo, no cambia nada autom\xE1ticamente"
    }, (verCompetencias ? SESSION_GUIDE : SESSION_GUIDE_SALUD)[day.sessionType || 'hipertrofia']), doseAlerts, repite.length ? React.createElement("div", { style: { fontSize: 12.5, lineHeight: 1.45, background: cbColors.amber100, color: cbColors.amber700, borderRadius: 10, padding: '7px 10px', marginBottom: 8 } }, 'Se repite el movimiento: ' + repite.join('; ') + '.') : null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: () => openBulkWarmup(day)
    }, "Calentamiento"), day.exercises.some(dx => dx.section === 'calentamiento') ? /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "ghost",
      onClick: () => setDupWarmup({
        day
      }),
      title: "Duplicar todo el calentamiento de este d\u00EDa a otra sesi\u00F3n"
    }, "Duplicar calentamiento") : null, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: () => openNew(day, 'principal')
    }, "+ Ejercicio"), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "secondary",
      onClick: () => openNew(day, 'enfriamiento')
    }, "Enfriamiento"), day.exercises.length && wk.days.length > 1 ? React.createElement(Btn, { size: 'sm', variant: 'ghost', onClick: () => setCopyDay(day) }, 'Copiar sesión') : null)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, "duraci\xF3n estimada"), /*#__PURE__*/React.createElement(NumInput, {
      value: day.estDurationMin ?? '',
      onChange: e => setDuration(day, e.target.value),
      style: {
        width: 48,
        padding: '2px 4px',
        fontSize: 11,
        textAlign: 'center'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, "min")), dayShowsPerf(program, day) ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        marginBottom: 6,
        flexWrap: 'wrap'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400
      }
    }, "presupuesto"), /*#__PURE__*/React.createElement(Select, {
      value: day.exerciseBudget ?? '',
      onChange: e => setExerciseBudget(day, e.target.value),
      options: [['', 'Sin definir'], [3, '3 · mínimo efectivo'], [5, '5 · medio'], [7, '7 · mucho tiempo']],
      style: {
        fontSize: 11,
        padding: '2px 6px',
        width: 'auto'
      }
    }), roleCov ? ROLE_ORDER.map(r => /*#__PURE__*/React.createElement("button", {
      key: r,
      type: "button",
      onClick: () => openNew(day, 'principal', null, r),
      title: "Agregar ejercicio de rol " + ROLE_LABEL[r],
      style: {
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 10.5,
        fontWeight: 700,
        padding: '2px 8px',
        borderRadius: 9999,
        background: roleCov.rows.find(x => x.role === r).actual >= roleCov.rows.find(x => x.role === r).planned ? cbColors.ok50 : cbColors.amber100,
        color: roleCov.rows.find(x => x.role === r).actual >= roleCov.rows.find(x => x.role === r).planned ? cbColors.ok700 : cbColors.amber700
      }
    }, ROLE_LABEL[r], " ", roleCov.rows.find(x => x.role === r).actual, "/", roleCov.rows.find(x => x.role === r).planned, " +")) : null) : null, dayShowsPerf(program, day) ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        marginBottom: 10,
        flexWrap: 'wrap'
      }
    }, PILLAR_QUICK_GROUPS.map(group => /*#__PURE__*/React.createElement(React.Fragment, {
      key: group.id
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => openBulkPillar(day, group),
      title: "Agregar varios ejercicios de " + group.label + " (" + group.id + ")",
      style: {
        border: '1px dashed ' + cbColors.violet600,
        background: cbColors.cardBg,
        color: cbColors.violet600,
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 10.5,
        fontWeight: 700,
        padding: '4px 9px',
        borderRadius: 9999
      }
    }, "+ ", group.id, " · ", group.label), DUPLICABLE_BLOCK_IDS.includes(group.id) && day.exercises.some(dx => group.pillars.includes(dx.pillar)) ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setDupWarmup({
        day,
        group
      }),
      title: "Duplicar todo el bloque " + group.label + " (" + group.id + ") de este día a otra sesión",
      style: {
        border: '1px dashed ' + cbColors.zinc400,
        background: cbColors.cardBg,
        color: cbColors.zinc500,
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 10.5,
        fontWeight: 700,
        padding: '4px 7px',
        borderRadius: 9999
      }
    }, cbE(CbIcon, { name: 'copiar', size: 16 })) : null))) : null, ladder ? /*#__PURE__*/React.createElement("div", {
      style: {
        background: cbColors.zinc50,
        border: '1px solid ' + cbColors.zinc100,
        borderRadius: 10,
        padding: '6px 8px',
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        fontWeight: 700,
        color: cbColors.zinc400,
        marginBottom: 4
      }
    }, "Escalera real (", program.daysPerWeek, " d\xEDas/sem \xB7 D\xEDa ", day.dayIndex + 1, ")"), ladder.map(row => /*#__PURE__*/React.createElement("div", {
      key: row.nivel,
      style: {
        fontSize: 11,
        color: cbColors.zinc600,
        display: 'flex',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 700,
        width: 14,
        flexShrink: 0
      }
    }, row.nivel), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600,
        width: 64,
        flexShrink: 0
      }
    }, row.region), /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc400,
        width: 90,
        flexShrink: 0
      }
    }, row.clase), row.movimiento ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc500,
        fontStyle: 'italic'
      }
    }, row.movimiento) : null)), categoriesToggleBtn, categoriesPanel) : null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: cbColors.zinc400,
        width: 92,
        flexShrink: 0
      }
    }, "cardio"), /*#__PURE__*/React.createElement(TextInput, {
      value: day.cardio ?? '',
      onChange: e => setDayText(day, 'cardio', e.target.value),
      placeholder: "ej. 15 min bici, RPE 6",
      style: {
        fontSize: 11,
        padding: '4px 8px'
      }
    })), cov ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 10
      }
    }, cov.rows.map(r => /*#__PURE__*/React.createElement("button", {
      key: r.g,
      type: "button",
      onClick: () => openNew(day, 'principal', r.g),
      title: "Agregar ejercicio de " + r.g,
      style: {
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 11,
        fontWeight: 700,
        padding: '3px 9px',
        borderRadius: 9999,
        background: r.actual >= r.planned ? cbColors.ok50 : cbColors.amber100,
        color: r.actual >= r.planned ? cbColors.ok700 : cbColors.amber700
      }
    }, r.g, " ", r.actual, "/", r.planned, " +"))) : null, day.exercises.filter(dx => dx.section === 'calentamiento').length > 0 ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: cbColors.zinc400,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        marginBottom: 6
      }
    }, "Calentamiento"), day.exercises.filter(dx => dx.section === 'calentamiento').map((dx, idx, arr) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: dx.id
    }, blockHeaderFor(day, dx, idx, arr), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 0',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontSize: 13
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 600
      }
    }, dx.name), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500
      }
    }, dx.sets, "\xD7", dx.reps, " \xB7 ", dx.restSec, "s")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement("button", {
      'aria-label': 'Editar ' + dx.name,
      onClick: () => editar(day, dx),
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'editar', size: 16 })), /*#__PURE__*/React.createElement("button", {
      onClick: () => setDupEx({
        dx,
        day
      }),
      title: "Duplicar a otra sesi\xF3n",
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'copiar', size: 16 })), /*#__PURE__*/React.createElement("button", {
      onClick: () => remove(dx.id),
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'borrar', size: 16 }))))))) : null, day.exercises.filter(dx => dx.section !== 'enfriamiento' && dx.section !== 'calentamiento').length === 0 && day.exercises.filter(dx => dx.section === 'enfriamiento').length === 0 && day.exercises.filter(dx => dx.section === 'calentamiento').length === 0 ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12.5,
        color: cbColors.zinc400,
        padding: '8px 0'
      }
    }, "Sin ejercicios a\xFAn.") : null, day.exercises.filter(dx => dx.section !== 'enfriamiento' && dx.section !== 'calentamiento').map((dx, idx, arr) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: dx.id
    }, blockHeaderFor(day, dx, idx, arr), /*#__PURE__*/React.createElement("div", {
      onDragOver: e => {
        if (dragSrc && dragSrc.dayId === day.id) {
          e.preventDefault();
          if (dragOverId !== dx.id) setDragOverId(dx.id);
        }
      },
      onDragLeave: () => {
        if (dragOverId === dx.id) setDragOverId(null);
      },
      onDrop: e => {
        e.preventDefault();
        dropEx(day, dx);
      },
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 4px',
        marginLeft: -4,
        marginRight: -4,
        borderRadius: 6,
        borderBottom: '1px solid ' + cbColors.zinc100,
        background: dragOverId === dx.id ? cbColors.emerald50 : 'transparent',
        opacity: dragSrc && dragSrc.exId === dx.id ? 0.4 : 1,
        fontSize: 13
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      draggable: true,
      onDragStart: e => {
        setDragSrc({
          dayId: day.id,
          exId: dx.id
        });
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dx.id);
      },
      onDragEnd: () => {
        setDragSrc(null);
        setDragOverId(null);
      },
      title: "Arrastra para reordenar",
      style: {
        cursor: 'grab',
        color: cbColors.zinc300,
        fontSize: 15,
        lineHeight: 1,
        letterSpacing: '-2px',
        flexShrink: 0,
        touchAction: 'none',
        userSelect: 'none'
      }
    }, "\u22EE\u22EE"), /*#__PURE__*/React.createElement("div", { style: { minWidth: 0 } }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 600
      }
    }, dx.name, dayShowsPerf(program, day) && dx.pillar && dx.pillar !== 'hipertrofia' ? /*#__PURE__*/React.createElement("span", {
      style: {
        marginLeft: 6,
        fontSize: 10.5,
        fontWeight: 700,
        background: cbColors.violet100,
        color: cbColors.violet600,
        borderRadius: 6,
        padding: '2px 6px'
      }
    }, PILLAR_LABEL[dx.pillar] || dx.pillar, dx.role ? ' · ' + ROLE_LABEL[dx.role] : '') : null, dx.comboType && dx.comboType !== 'normal' ? /*#__PURE__*/React.createElement("span", {
      style: {
        marginLeft: 6,
        fontSize: 10.5,
        fontWeight: 700,
        background: cbColors.emerald100,
        color: cbColors.emerald700,
        borderRadius: 6,
        padding: '2px 6px'
      }
    }, dx.comboType === 'biserie' ? 'Biserie' : 'Triserie', " ", dx.comboGroup) : null, dx.technique ? /*#__PURE__*/React.createElement("span", {
      style: {
        marginLeft: 6,
        fontSize: 10.5,
        fontWeight: 700,
        background: cbColors.amber100,
        color: cbColors.amber700,
        borderRadius: 6,
        padding: '2px 6px'
      }
    }, TECHNIQUE_LABEL[dx.technique] || dx.technique) : null, dx.velocityZone ? /*#__PURE__*/React.createElement("span", {
      style: {
        marginLeft: 6,
        fontSize: 10.5,
        fontWeight: 700,
        background: cbColors.blue100,
        color: cbColors.blue700,
        borderRadius: 6,
        padding: '2px 6px'
      }
    }, VELOCITY_ZONE_LABEL[dx.velocityZone] || dx.velocityZone, dx.zoneLevel ? ' \xB7 ' + ZONE_LEVEL_LABEL[dx.zoneLevel] : '') : null), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500
      }
    }, dx.pillar === 'sistemas_energeticos' ? energySummary(dx) : [dx.sets, "\xD7", dx.reps, NO_RIR_PILLARS.includes(dx.pillar) ? '' : ' · RIR ' + dx.rir, dx.targetRpe ? ' · RPE ' + dx.targetRpe : '', " \xB7 ", LOAD_LABEL[dx.load] || dx.load, " \xB7 ", dx.restSec, "s desc."]))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4,
        alignItems: 'center',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => moveEx(day, dx, -1),
      disabled: idx === 0,
      style: {
        border: 'none',
        background: 'none',
        cursor: idx === 0 ? 'default' : 'pointer',
        color: idx === 0 ? cbColors.zinc200 : cbColors.zinc400,
        fontSize: 14
      }
    }, "\u2191"), /*#__PURE__*/React.createElement("button", {
      onClick: () => moveEx(day, dx, 1),
      disabled: idx === arr.length - 1,
      style: {
        border: 'none',
        background: 'none',
        cursor: idx === arr.length - 1 ? 'default' : 'pointer',
        color: idx === arr.length - 1 ? cbColors.zinc200 : cbColors.zinc400,
        fontSize: 14
      }
    }, "\u2193"), /*#__PURE__*/React.createElement("button", {
      'aria-label': 'Editar ' + dx.name,
      onClick: () => editar(day, dx),
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'editar', size: 16 })), /*#__PURE__*/React.createElement("button", {
      onClick: () => setDupEx({
        dx,
        day
      }),
      title: "Duplicar a otra sesi\xF3n",
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'copiar', size: 16 })), /*#__PURE__*/React.createElement("button", {
      onClick: () => remove(dx.id),
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'borrar', size: 16 }))), React.createElement("div", { style: { flexBasis: '100%', paddingLeft: 32 } }, loQueHizo(day, dx), day.done ? null : React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4, marginTop: 6 } }, dx.pillar === 'sistemas_energeticos' ? null : ['−', '+'].map((s, i) => React.createElement(React.Fragment, { key: s }, i ? React.createElement("span", { style: { minWidth: 52, textAlign: 'center', fontSize: 13.5, fontWeight: 700, whiteSpace: 'nowrap' } }, dx.sets, dx.sets === 1 ? ' serie' : ' series') : null, React.createElement("button", { disabled: busy, 'aria-label': (i ? 'Una serie más' : 'Una serie menos') + ' en ' + dx.name, onClick: () => masSeries(day, dx, i ? 1 : -1), style: { width: 40, height: 40, borderRadius: 10, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 18, fontWeight: 700, cursor: 'pointer' } }, s))), React.createElement("button", { disabled: busy || !catalog, 'aria-label': 'Cambiar ' + dx.name, onClick: () => setSwapEx({ day, dx }), style: { height: 40, padding: '0 9px', borderRadius: 10, border: '1px solid ' + cbColors.zinc200, background: cbColors.cardBg, color: cbColors.zinc700, fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' } }, 'Cambiar')))))), day.exercises.filter(dx => dx.section === 'enfriamiento').length > 0 ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: cbColors.zinc400,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        marginBottom: 6
      }
    }, "Enfriamiento"), day.exercises.filter(dx => dx.section === 'enfriamiento').map((dx, idx, arr) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: dx.id
    }, blockHeaderFor(day, dx, idx, arr), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 0',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontSize: 13
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 600
      }
    }, dx.name), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500
      }
    }, dx.sets, "\xD7", dx.reps, " \xB7 ", LOAD_LABEL[dx.load] || dx.load, " \xB7 fatiga ", fatigaDe(dx), " \xB7 ", dx.restSec, "s")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, /*#__PURE__*/React.createElement("button", {
      'aria-label': 'Editar ' + dx.name,
      onClick: () => editar(day, dx),
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'editar', size: 16 })), /*#__PURE__*/React.createElement("button", {
      onClick: () => remove(dx.id),
      style: {
        border: 'none',
        background: 'none',
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'borrar', size: 16 }))))))) : null);
  })), editEx && catalog ? /*#__PURE__*/React.createElement(Modal, {
    title: editEx.dx.id ? 'Editar ejercicio' : 'Nuevo ejercicio',
    onClose: () => setEditEx(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setEditEx(null)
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
  }, bloqueRecomendados(), /*#__PURE__*/React.createElement(Field, {
    label: "Ejercicio",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 6,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, dayShowsPerf(program, wk.days.find(d => d.id === editEx.dayId)) ? /*#__PURE__*/React.createElement(Select, {
    value: editEx.pillarFilter || '',
    onChange: e => setEditEx({
      ...editEx,
      pillarFilter: e.target.value
    }),
    options: [['', 'Todos los pilares'], ...PILLAR_ORDER.filter(p => catalog.some(x => pillarOf(x) === p)).map(p => [p, PILLAR_LABEL[p]])],
    style: {
      flex: 1,
      fontSize: 12
    }
  }) : null, dayShowsPerf(program, wk.days.find(d => d.id === editEx.dayId)) ? /*#__PURE__*/React.createElement(Select, {
    value: editEx.roleFilter || '',
    onChange: e => setEditEx({
      ...editEx,
      roleFilter: e.target.value
    }),
    options: [['', 'Todos los roles'], ...ROLE_ORDER.map(r => [r, ROLE_LABEL[r]])],
    style: {
      flex: 1,
      fontSize: 12
    }
  }) : null, /*#__PURE__*/React.createElement(Select, {
    value: editEx.muscleFilter || '',
    onChange: e => setEditEx({
      ...editEx,
      muscleFilter: e.target.value
    }),
    options: [['', 'Todos los grupos'], ...[...new Set(catalog.map(x => x.muscle_group))].sort().map(g => [g, g])],
    style: {
      flex: 1,
      fontSize: 12
    }
  }), /*#__PURE__*/React.createElement(TextInput, {
    value: editEx.search || '',
    onChange: e => setEditEx({
      ...editEx,
      search: e.target.value
    }),
    placeholder: "Buscar ejercicio…",
    style: {
      flex: 1,
      fontSize: 12
    }
  }), plannedGroupsFor({
    dayIndex: editEx.dayIndex
  }).length ? /*#__PURE__*/React.createElement(Btn, {
    size: "sm",
    variant: "ghost",
    onClick: () => setShowAll(!showAll)
  }, showAll ? 'Solo plan del día' : 'Ver todos') : null), /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.exerciseId,
    onChange: e => elegirEjercicio(CB.byId(catalog, e.target.value)),
    options: (() => {
      const base = (showAll ? catalog : filteredCatalog({
        dayIndex: editEx.dayIndex
      })).filter(x => !editEx.muscleFilter || x.muscle_group === editEx.muscleFilter).filter(x => !editEx.pillarFilter || pillarOf(x) === editEx.pillarFilter).filter(x => !editEx.roleFilter || x.default_role === editEx.roleFilter);
      const ql = (editEx.search || '').trim().toLowerCase();
      const matched = ql ? base.filter(x => x.name.toLowerCase().includes(ql)) : base;
      const rank = name => {
        const n = name.toLowerCase();
        if (n === ql) return 0;
        if (n.startsWith(ql)) return 1;
        return 2;
      };
      const sorted = ql ? [...matched].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name)) : matched;
      const ya = x => { const t = veSemana ? yaEsta(movs, x, editEx.dayIndex, z => z.dx.id === editEx.dx.id) : ''; return t ? ' · ' + t : ''; };
      const opts = sorted.map(x => [x.id, x.name + ' · ' + x.muscle_group + ' · ' + LOAD_LABEL[loadOf(x)] + ya(x)]);
      // Si el ejercicio ya elegido queda fuera de la lista al cambiar un filtro (grupo, pilar o
      // texto de búsqueda) DESPUÉS de haberlo seleccionado, un <select> nativo controlado por
      // React no tiene ningún <option> con ese value -- el navegador entonces MUESTRA el primer
      // elemento de la lista nueva como si estuviera elegido, pero el estado (y lo que se guarda
      // al dar "Guardar") sigue siendo el ejercicio anterior. Resultado: se ve un ejercicio en la
      // pantalla y se agrega otro distinto. Para que eso no pueda pasar, el ejercicio ya elegido
      // siempre se incluye en la lista aunque no cumpla el filtro actual.
      if (editEx.dx.exerciseId && !opts.some(o => o[0] === editEx.dx.exerciseId)) {
        const cur = CB.byId(catalog, editEx.dx.exerciseId);
        if (cur) opts.unshift([cur.id, '✓ ' + cur.name + ' · ' + cur.muscle_group + ' · ' + LOAD_LABEL[loadOf(cur)] + ' (ya elegido, fuera de este filtro)']);
      }
      return opts;
    })()
  }), !showAll && plannedGroupsFor({
    dayIndex: editEx.dayIndex
  }).length ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc500,
      marginTop: 4
    }
  }, "Mostrando solo ", plannedGroupsFor({
    dayIndex: editEx.dayIndex
  }).join(', '), " (lo planeado en Dosificaci\xF3n para este d\xEDa).") : null), !verTipo ? React.createElement(EnlaceExtra, { onClick: () => setEditEx({ ...editEx, mas: true }), style: { gridColumn: '1/-1' } }, 'Más opciones: tipo de ejercicio y % de 1RM') : /*#__PURE__*/React.createElement(Field, {
    label: "Pilar",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.pillar || 'hipertrofia',
    onChange: e => setEditEx({
      ...editEx,
      mas: true,
      dx: {
        ...editEx.dx,
        pillar: e.target.value
      }
    }),
    options: PILLAR_ORDER.map(p => [p, PILLAR_LABEL[p]])
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc400,
      marginTop: 4
    }
  }, "Normalmente se toma del cat\xE1logo, pero lo puedes cambiar aqu\xED para ESTE d\xEDa -- por ejemplo, para marcar un ejercicio de cardio como \"Sistemas energ\xE9ticos\" y que aparezcan el sistema/cualidad y el timer de intervalos."), PILLAR_GUIDELINE[editEx.dx.pillar] && (editEx.dx.pillar !== 'fuerza' || dayShowsPerf(program, wk.days.find(d => d.id === editEx.dayId))) ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.emerald700,
      background: cbColors.emerald50,
      borderRadius: 8,
      padding: '6px 10px',
      marginTop: 6
    }
  }, "Gu\xEDa: ", PILLAR_GUIDELINE[editEx.dx.pillar]) : null, macroFase && MACRO_FASE_PILLAR_GUIDE[editEx.dx.pillar] && MACRO_FASE_PILLAR_GUIDE[editEx.dx.pillar][macroFase] ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.violet600,
      background: cbColors.violet100,
      borderRadius: 8,
      padding: '6px 10px',
      marginTop: 6
    }
  }, MACRO_FASE_PILLAR_GUIDE[editEx.dx.pillar][macroFase], editEx.dx.pillar === 'fuerza' && CB.byId(catalog, editEx.dx.exerciseId) && CB.byId(catalog, editEx.dx.exerciseId).movement_category ? /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 4, fontStyle: 'italic' }
  }, "Patr\xF3n de este ejercicio: ", CB.byId(catalog, editEx.dx.exerciseId).movement_category, macroFase === 'rendimiento' && CB.byId(catalog, editEx.dx.exerciseId).movement_category !== 'H\xEDbrido' ? ' -- considera uno h\xEDbrido/cuerpo completo si buscas m\xE1s especificidad.' : '') : null) : null), editEx.dx.pillar === 'sistemas_energeticos' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Field, {
    label: "Sistema energ\xE9tico"
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.energySystem || '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        energySystem: e.target.value || null
      }
    }),
    options: [['', 'Elegir…'], ...ENERGY_SYSTEM_ORDER.map(s => [s, ENERGY_SYSTEM_LABEL[s]])]
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Cualidad"
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.energyQuality || '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        energyQuality: e.target.value || null
      }
    }),
    options: [['', 'Elegir…'], ...ENERGY_QUALITY_ORDER.map(q => [q, ENERGY_QUALITY_LABEL[q]])]
  })), macroFase && MACRO_FASE_ENERGY_SUGGESTIONS[macroFase] ? /*#__PURE__*/React.createElement("div", {
    style: { gridColumn: '1/-1', display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: -4, marginBottom: 2 }
  }, MACRO_FASE_ENERGY_SUGGESTIONS[macroFase].map(s => /*#__PURE__*/React.createElement("button", {
    key: s.label,
    type: "button",
    onClick: () => setEditEx({ ...editEx, dx: { ...editEx.dx, energySystem: s.energySystem, energyQuality: s.energyQuality } }),
    title: "Sugerido para semana " + MACRO_FASE_LABEL[macroFase],
    style: { border: '1px dashed ' + cbColors.violet500, background: cbColors.cardBg, color: cbColors.violet600, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 9999 }
  }, s.label))) : null, editEx.dx.energySystem && editEx.dx.energyQuality ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      fontSize: 11.5,
      color: cbColors.emerald700,
      background: cbColors.emerald50,
      borderRadius: 8,
      padding: '6px 10px',
      marginTop: -4
    }
  }, "Gu\xEDa: ", ENERGY_GUIDE[editEx.dx.energySystem][editEx.dx.energyQuality]) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Duraci\xF3n (min)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.durationMin ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        durationMin: e.target.value
      }
    }),
    placeholder: "ej. 20"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 2
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      fontWeight: 700,
      color: cbColors.zinc500
    }
  }, "Timer de intervalos"), editEx.dx.energySystem && editEx.dx.energyQuality ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => {
      const d = DEFAULT_INTERVALS[editEx.dx.energySystem][editEx.dx.energyQuality];
      setEditEx({
        ...editEx,
        dx: {
          ...editEx.dx,
          intervalRounds: d.rounds,
          intervalWorkSec: d.workSec,
          intervalRestSec: d.restSec
        }
      });
    },
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.emerald600,
      fontSize: 11.5,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Sugerir seg\xFAn sistema") : null), /*#__PURE__*/React.createElement(Field, {
    label: "Vueltas"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.intervalRounds ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        intervalRounds: e.target.value
      }
    }),
    placeholder: "ej. 6"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Trabajo (seg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.intervalWorkSec ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        intervalWorkSec: e.target.value
      }
    }),
    placeholder: "ej. 20"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Descanso entre vueltas (seg)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.intervalRestSec ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        intervalRestSec: e.target.value
      }
    }),
    placeholder: "ej. 60"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      fontSize: 11,
      color: cbColors.zinc400,
      marginTop: -4
    }
  }, "Si lo dejas vac\xEDo (Vueltas, Trabajo y Descanso), el paciente no ver\xE1 bot\xF3n de timer para este ejercicio -- solo texto. La descripci\xF3n libre (variante, se\xF1as, etc.) va en Notas, abajo.")) : null, CB.byId(catalog, editEx.dx.exerciseId) && CB.byId(catalog, editEx.dx.exerciseId).velocity_category && (verVelocidad || editEx.dx.velocityZone) ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Field, {
    label: "Zona de velocidad (VBT)",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.velocityZone || '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        velocityZone: e.target.value || null,
        zoneLevel: e.target.value ? (editEx.dx.zoneLevel || 'general') : null
      }
    }),
    options: [['', 'Sin zona asignada'], ...velocityZones.map(z => [z.id, z.name])]
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc400,
      marginTop: 4
    }
  }, "Determina la velocidad objetivo, % de carga, reps y p\xE9rdida de velocidad m\xE1xima que se muestran al paciente. Si el paciente no tiene c\xF3mo medir velocidad, igual sirve para el % de carga, reps y RIR.")), macroFase && MACRO_FASE_VELOCITY_SUGGESTIONS[macroFase] ? /*#__PURE__*/React.createElement("div", {
    style: { gridColumn: '1/-1', display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: -6, marginBottom: 2 }
  }, MACRO_FASE_VELOCITY_SUGGESTIONS[macroFase].map(s => /*#__PURE__*/React.createElement("button", {
    key: s.label,
    type: "button",
    onClick: () => setEditEx({ ...editEx, dx: { ...editEx.dx, velocityZone: s.velocityZone, zoneLevel: s.zoneLevel } }),
    title: "Sugerido para semana " + MACRO_FASE_LABEL[macroFase],
    style: { border: '1px dashed ' + cbColors.violet500, background: cbColors.cardBg, color: cbColors.violet600, cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 9999 }
  }, s.label))) : null, editEx.dx.velocityZone ? /*#__PURE__*/React.createElement(Field, {
    label: "Nivel"
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.zoneLevel || 'general',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        zoneLevel: e.target.value
      }
    }),
    options: [['general', 'General'], ['especifico', 'Espec\xEDfico'], ['rendimiento', 'Rendimiento']]
  })) : null, editEx.dx.velocityZone ? (() => {
    const z = velocityZones.find(vz => vz.id === editEx.dx.velocityZone);
    if (!z) return null;
    const ex = CB.byId(catalog, editEx.dx.exerciseId);
    const cat = ex ? ex.velocity_category : null;
    const prefix = cat === 'empuje' ? 'push' : cat === 'inferior' ? 'lower' : 'pull';
    const fmtRange = (min, max) => min != null && max != null ? min + '\u2013' + max : min != null ? '\u2265' + min : max != null ? '\u2264' + max : '--';
    const vmpTxt = fmtRange(z['vmp_' + prefix + '_min'], z['vmp_' + prefix + '_max']) + ' m/s';
    const loadTxt = fmtRange(z.load_pct_min, z.load_pct_max) + '%';
    const repsTxt = fmtRange(z.reps_min, z.reps_max);
    const level = editEx.dx.zoneLevel || 'general';
    const vlossField = level === 'especifico' ? 'specific' : level === 'rendimiento' ? 'performance' : 'general';
    const vlossTxt = fmtRange(z['vloss_' + vlossField + '_min'], z['vloss_' + vlossField + '_max']) + '%';
    const rirTxt = z.rir_min != null ? '\u2265' + z.rir_min + ' RIR' : 'N/A (a esta velocidad el RIR no es un buen proxy)';
    const vol = z.total_volume && z.total_volume[level] || [];
    const volTxt = vol.length === 3 ? vol[0] + '\u2013' + vol[1] + '\u2013' + vol[2] : '--';
    return /*#__PURE__*/React.createElement("div", {
      style: {
        gridColumn: '1/-1',
        fontSize: 11.5,
        color: cbColors.zinc700,
        background: cbColors.zinc50,
        borderRadius: 8,
        padding: '8px 10px',
        marginTop: -4,
        lineHeight: 1.6
      }
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("b", null, "VMP objetivo: "), vmpTxt, !cat ? ' (el ejercicio no tiene categor\xEDa de movimiento asignada)' : ''), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("b", null, "Carga: "), loadTxt, " de 1RM \xB7 ", repsTxt, " reps/serie"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("b", null, "P\xE9rdida de velocidad m\xE1x.: "), vlossTxt, " \xB7 ", rirTxt), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("b", null, "Volumen total por sesi\xF3n (min\u2013t\xEDpico\u2013max): "), volTxt));
  })() : null) : null, dayShowsPerf(program, wk.days.find(d => d.id === editEx.dayId)) && COUNTABLE_PILLARS.includes(editEx.dx.pillar) ? /*#__PURE__*/React.createElement(Field, {
    label: "Rol en la sesi\xF3n",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.role || '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        role: e.target.value || null
      }
    }),
    options: [['', 'Sin rol'], ...ROLE_ORDER.map(r => [r, ROLE_LABEL[r]])]
  })) : null, PILLAR_SET_REP[editEx.dx.pillar] ? /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        sets: PILLAR_SET_REP[editEx.dx.pillar].sets,
        reps: PILLAR_SET_REP[editEx.dx.pillar].reps
      }
    }),
    style: {
      gridColumn: '1/-1',
      border: 'none',
      background: 'none',
      color: cbColors.emerald700,
      fontSize: 11.5,
      fontWeight: 700,
      cursor: 'pointer',
      fontFamily: 'inherit',
      padding: 0,
      textAlign: 'left',
      marginBottom: -4
    }
  }, "Usar sugerido (" + PILLAR_SET_REP[editEx.dx.pillar].sets + " series \xD7 " + PILLAR_SET_REP[editEx.dx.pillar].reps + " reps)") : null, verCompetencias && COUNTABLE_PILLARS.includes(editEx.dx.pillar) && daysToNextEvent != null && daysToNextEvent >= 0 && daysToNextEvent <= 28 ? (() => {
    const weeksOut = Math.min(4, Math.max(0, Math.round(daysToNextEvent / 7)));
    const pct = TAPER_SET_REDUCTION_BY_WEEKS_OUT[weeksOut];
    const curSets = parseInt(editEx.dx.sets) || 0;
    const taperSets = Math.max(1, Math.round(curSets * (1 - pct)));
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setEditEx({ ...editEx, dx: { ...editEx.dx, sets: taperSets } }),
      title: "Faltan " + daysToNextEvent + " días para el evento -- taper",
      style: {
        gridColumn: '1/-1',
        border: 'none',
        background: 'none',
        color: cbColors.red700,
        fontSize: 11.5,
        fontWeight: 700,
        cursor: 'pointer',
        fontFamily: 'inherit',
        padding: 0,
        textAlign: 'left',
        marginBottom: -4
      }
    }, "Taper -- faltan " + daysToNextEvent + " días: reducir a " + taperSets + " series (-" + Math.round(pct * 100) + "%)");
  })() : null, verTipo && PERIODIZATION_PILLARS.includes(editEx.dx.pillar) ? (() => {
    const modelKey = editEx.periodModel || '';
    const model = PERIODIZATION_MODELS[modelKey];
    const weekIdx = wk.week - 1;
    const weekData = model && model.weeks[weekIdx];
    const e1rm = bestE1rmByExercise[editEx.dx.exerciseId];
    const sugKg = model && weekData && !weekData.test && weekData.pct != null && e1rm ? roundToPlate(e1rm * weekData.pct / 100) : null;
    return /*#__PURE__*/React.createElement("div", {
      style: { gridColumn: '1/-1' }
    }, /*#__PURE__*/React.createElement(Field, {
      label: "Calculadora de periodizaci\xF3n (opcional)"
    }, /*#__PURE__*/React.createElement(Select, {
      value: modelKey,
      onChange: e => setEditEx({ ...editEx, periodModel: e.target.value || null }),
      options: [['', 'Sin modelo'], ...Object.entries(PERIODIZATION_MODELS).map(([k, m]) => [k, m.label])]
    })), model ? /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 11.5, color: cbColors.zinc700, background: cbColors.zinc50, borderRadius: 8, padding: '8px 10px', marginTop: -4, marginBottom: 4, lineHeight: 1.6 }
    }, weekIdx >= model.weeks.length ? /*#__PURE__*/React.createElement("div", null, "Semana " + wk.week + " fuera de la tabla de este modelo (solo cubre " + model.weeks.length + " semanas en la fuente).") : weekData.test ? /*#__PURE__*/React.createElement("div", null, "Semana " + wk.week + ": semana de prueba (test de 1RM) seg\xFAn este modelo" + (weekData.pct != null ? " -- referencia " + weekData.sets + "\xD7" + weekData.reps + " @ " + weekData.pct + "%" : "") + ".") : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("b", null, "Semana " + wk.week + " \xB7 " + model.label + ": "), weekData.sets + "\xD7" + weekData.reps + (weekData.pct != null ? " @ " + weekData.pct + "%" : " (sin % definido en la fuente para esta semana)")), e1rm ? /*#__PURE__*/React.createElement("div", null, "e1RM registrado: " + Math.round(e1rm * 10) / 10 + " kg" + (sugKg != null ? " → sugerido ≈ " + sugKg + " kg" : "")) : /*#__PURE__*/React.createElement("div", {
      style: { color: cbColors.zinc400 }
    }, "Este paciente a\xFAn no tiene e1RM registrado para este ejercicio -- registra al menos una sesi\xF3n para poder sugerir un peso."), sugKg != null ? /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setEditEx({ ...editEx, suyo: true, dx: { ...editEx.dx, sets: weekData.sets, reps: String(weekData.reps), weightRef: sugKg } }),
      style: { border: 'none', background: 'none', color: cbColors.emerald700, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: 0, marginTop: 4 }
    }, "Usar esta sugerencia (" + weekData.sets + "\xD7" + weekData.reps + " @ " + sugKg + " kg)") : null)) : null);
  })() : null, /*#__PURE__*/React.createElement(Field, {
    label: "Series"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.sets,
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        sets: e.target.value
      }
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Reps objetivo"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: editEx.dx.reps,
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        reps: e.target.value
      }
    })
  })), !NO_RIR_PILLARS.includes(editEx.dx.pillar) ? /*#__PURE__*/React.createElement(Field, {
    label: "RIR objetivo"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.rir,
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        rir: e.target.value
      }
    })
  })) : null, /*#__PURE__*/React.createElement(Field, {
    label: "RPE objetivo (opcional)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.targetRpe ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        targetRpe: e.target.value
      }
    }),
    step: "0.5",
    placeholder: "ej. 8"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Carga"
  }, /*#__PURE__*/React.createElement(Select, {
    value: editEx.dx.load,
    onChange: e => {
      const _l = e.target.value;
      setEditEx({
        ...editEx,
        dx: {
          ...editEx.dx,
          load: _l,
          reps: LOAD_PRESET[_l].reps,
          rir: LOAD_PRESET[_l].rir
        }
      });
    },
    options: [['pesada', 'Pesada · 5–10 reps'], ['moderada', 'Moderada · 10–15 reps'], ['ligera', 'Ligera · 15–20 reps']]
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Descanso (seg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.restSec,
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        restSec: e.target.value
      }
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Carga de referencia (kg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.weightRef ?? '',
    onChange: e => setEditEx({
      ...editEx,
      suyo: true,
      dx: {
        ...editEx.dx,
        weightRef: e.target.value
      }
    })
  }), React.createElement("div", { style: { fontSize: 12.5, color: cbColors.zinc600, lineHeight: 1.4, marginTop: 5 } }, editEx.suyo && Number(editEx.dx.weightRef) > 0 ? 'Le sale este peso.' : 'Si no la cambias, le sale lo último que levantó.')), /*#__PURE__*/React.createElement(Field, {
    label: "Tipo de serie / técnica",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      flexWrap: 'wrap',
      alignItems: 'center'
    }
  }, SERIES_TYPE_OPTIONS.map(opt => {
    const active = (editEx.dx.technique || editEx.dx.comboType || 'normal') === opt.key;
    return /*#__PURE__*/React.createElement("button", {
      key: opt.key,
      type: "button",
      onClick: () => {
        if (opt.combo) {
          setEditEx({
            ...editEx,
            dx: {
              ...editEx.dx,
              comboType: opt.key,
              comboGroup: opt.key === 'normal' ? null : (editEx.dx.comboGroup || 'A'),
              technique: null,
              techniquePauseSec: null,
              techniqueRounds: null,
              techniqueMiniReps: null,
              techniqueDropPct: null,
              notes: ponerNota(editEx.dx.notes, NOTA_ULTIMA, false)
            }
          });
        } else {
          const d = TECHNIQUE_DEFAULTS[opt.key];
          setEditEx({
            ...editEx,
            dx: {
              ...editEx.dx,
              comboType: 'normal',
              comboGroup: null,
              technique: opt.key,
              // Cada técnica entra con sus propios valores; tocar la que ya está no borra tus ajustes
              ...(editEx.dx.technique === opt.key ? {} : {
                techniquePauseSec: d.pauseSec || null, techniqueRounds: d.rounds, techniqueMiniReps: null, techniqueDropPct: d.dropPct || null,
                notes: ponerNota(editEx.dx.notes, NOTA_ULTIMA, TECNICAS[opt.key].ultimo)
              })
            }
          });
        }
      },
      style: {
        border: '1.5px solid ' + (active ? cbColors.emerald500 : cbColors.zinc200),
        background: active ? cbColors.emerald50 : cbColors.cardBg,
        borderRadius: 10,
        padding: '7px 14px',
        fontSize: 13,
        fontWeight: 600,
        cursor: 'pointer',
        color: active ? cbColors.emerald700 : cbColors.zinc500,
        fontFamily: 'inherit'
      }
    }, opt.label);
  }), editEx.dx.comboType && editEx.dx.comboType !== 'normal' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500
    }
  }, "Grupo:"), /*#__PURE__*/React.createElement(Select, {
    options: ['A', 'B', 'C', 'D', 'E', 'F'],
    value: editEx.dx.comboGroup || 'A',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        comboGroup: e.target.value
      }
    }),
    style: {
      width: 70
    }
  })) : null), editEx.dx.comboType && editEx.dx.comboType !== 'normal' ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc400,
      marginTop: 4
    }
  }, "Asigna el mismo grupo (A, B…) a los ejercicios que van juntos sin descanso entre ellos.") : null, editEx.dx.technique ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      flexWrap: 'wrap',
      marginTop: 8
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Pausa (seg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.techniquePauseSec ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        techniquePauseSec: e.target.value
      }
    }),
    placeholder: "ej. 15"
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Rondas extra"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.techniqueRounds ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        techniqueRounds: e.target.value
      }
    }),
    placeholder: "ej. 3"
  })), editEx.dx.technique === 'dropset' ? /*#__PURE__*/React.createElement(Field, {
    label: "% reducción de peso"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: editEx.dx.techniqueDropPct ?? '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        techniqueDropPct: e.target.value
      }
    }),
    placeholder: "ej. 20"
  })) : null, /*#__PURE__*/React.createElement(Field, {
    label: "Reps por mini-serie"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: editEx.dx.techniqueMiniReps || '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        techniqueMiniReps: e.target.value
      }
    }),
    placeholder: "5 o más"
  }))) : null, React.createElement(GuiaTecnica, { dx: editEx.dx, fase: (program.weeks.find(w => w.week === week) || {}).phase, nivel: program.level, onNotes: notes => setEditEx({ ...editEx, dx: { ...editEx.dx, notes } }) })), /*#__PURE__*/React.createElement(Field, {
    label: "Notas de t\xE9cnica",
    style: {
      gridColumn: '1/-1'
    }
  }, EJ_PATRON[editEx.dx.exerciseId] === 'Sentadilla' ? React.createElement("label", { style: { display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, fontSize: 13.5 } }, React.createElement("input", { type: 'checkbox', checked: esParcial(editEx.dx.notes), onChange: e => setEditEx({ ...editEx, dx: { ...editEx.dx, notes: ponerParcial(editEx.dx.notes, e.target.checked) } }), style: { width: 20, height: 20 } }), 'Sentadilla en rango parcial (suma menos a glúteo y aductores)') : null, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: editEx.dx.notes || '',
    onChange: e => setEditEx({
      ...editEx,
      dx: {
        ...editEx.dx,
        notes: e.target.value
      }
    })
  }))), err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null) : null, dupEx ? /*#__PURE__*/React.createElement(Modal, {
    title: 'Duplicar "' + dupEx.dx.name + '"',
    onClose: () => setDupEx(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setDupEx(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: duplicateEx,
      disabled: busy || !dupEx.targetDayId
    }, busy ? 'Copiando…' : 'Duplicar aquí'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 10
    }
  }, "Elige la sesi\xF3n (d\xEDa) donde quieres copiar este ejercicio:"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6
    }
  }, wk.days.map(d => /*#__PURE__*/React.createElement("button", {
    key: d.id,
    onClick: () => setDupEx({
      ...dupEx,
      targetDayId: d.id
    }),
    style: {
      textAlign: 'left',
      padding: '9px 13px',
      borderRadius: 10,
      border: '1px solid ' + (dupEx.targetDayId === d.id ? cbColors.emerald500 : cbColors.zinc200),
      background: dupEx.targetDayId === d.id ? cbColors.emerald50 : cbColors.cardBg,
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: dupEx.targetDayId === d.id ? 700 : 500,
      fontFamily: 'inherit',
      color: cbColors.zinc600
    }
  }, d.name, d.id === dupEx.day.id ? ' (esta misma sesión)' : '')))) : null, bulkWarmup && catalog ? /*#__PURE__*/React.createElement(Modal, {
    title: 'Agregar calentamiento',
    onClose: () => setBulkWarmup(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setBulkWarmup(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveBulkWarmup,
      disabled: bulkBusy || !bulkWarmup.selected.size
    }, bulkBusy ? 'Agregando…' : 'Agregar' + (bulkWarmup.selected.size ? ' (' + bulkWarmup.selected.size + ')' : '')))
  }, React.createElement("div", { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10, fontSize: 13.5 } }, 'Plantilla:', Object.keys(CALENT).map(k => React.createElement(Btn, { key: k, size: 'sm', variant: 'secondary', style: { minHeight: 44 }, onClick: () => setBulkWarmup({ ...bulkWarmup, muscleFilter: '', search: '', selected: new Set(armarCalentamiento(k, catalog.filter(x => !excluded.includes(x.id)), true).map(x => x.id)) }) }, CALENT[k].label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 10,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: bulkWarmup.muscleFilter || '',
    onChange: e => setBulkWarmup({
      ...bulkWarmup,
      muscleFilter: e.target.value
    }),
    options: [['', 'Grupos de calentamiento'], ...[...new Set(catalog.map(x => x.muscle_group))].sort().map(g => [g, g])],
    style: {
      flex: 1,
      fontSize: 12
    }
  }), /*#__PURE__*/React.createElement(TextInput, {
    value: bulkWarmup.search || '',
    onChange: e => setBulkWarmup({
      ...bulkWarmup,
      search: e.target.value
    }),
    placeholder: "Buscar ejercicio…",
    style: {
      flex: 1,
      fontSize: 12
    }
  })), (() => {
    const warmupGroups = CALENT_GRUPOS;
    const ql = (bulkWarmup.search || '').trim().toLowerCase();
    const base = bulkWarmup.muscleFilter ? catalog.filter(x => x.muscle_group === bulkWarmup.muscleFilter) : !ql ? catalog.filter(x => warmupGroups.includes(x.muscle_group) || bulkWarmup.selected.has(x.id)) : catalog;
    const filtered = ql ? base.filter(x => x.name.toLowerCase().includes(ql)) : base;
    const sorted = [...filtered].sort((a, b) => bulkWarmup.selected.has(b.id) - bulkWarmup.selected.has(a.id) || a.name.localeCompare(b.name));
    if (!sorted.length) return /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        textAlign: 'center',
        color: cbColors.zinc400,
        fontSize: 13
      }
    }, "Sin resultados.");
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxHeight: 320,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 4
      }
    }, sorted.map(ex => {
      const checked = bulkWarmup.selected.has(ex.id);
      return /*#__PURE__*/React.createElement("label", {
        key: ex.id,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 9px',
          borderRadius: 8,
          background: checked ? cbColors.emerald50 : 'transparent',
          cursor: 'pointer',
          fontSize: 13
        }
      }, /*#__PURE__*/React.createElement("input", {
        type: "checkbox",
        checked: checked,
        onChange: () => toggleBulkWarmup(ex.id)
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontWeight: checked ? 700 : 500
        }
      }, ex.name), /*#__PURE__*/React.createElement("span", {
        style: {
          color: cbColors.zinc400,
          fontSize: 11.5
        }
      }, ex.muscle_group));
    }));
  })(), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc500,
      marginTop: 8
    }
  }, "Se agregan con 1 serie de 30 seg y 30 seg de descanso -- puedes ajustar cada uno despu\xE9s abri\xE9ndolo individualmente.")) : null, bulkPillar && catalog ? /*#__PURE__*/React.createElement(Modal, {
    title: 'Agregar ' + bulkPillar.groupId + ' \xB7 ' + bulkPillar.groupLabel,
    onClose: () => setBulkPillar(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setBulkPillar(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveBulkPillar,
      disabled: bulkBusy || !bulkPillar.selected.size
    }, bulkBusy ? 'Agregando…' : 'Agregar' + (bulkPillar.selected.size ? ' (' + bulkPillar.selected.size + ')' : '')))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 10,
      flexWrap: 'wrap'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    value: bulkPillar.muscleFilter || '',
    onChange: e => setBulkPillar({
      ...bulkPillar,
      muscleFilter: e.target.value
    }),
    options: [['', 'Todos los grupos musculares'], ...[...new Set(catalog.map(x => x.muscle_group))].sort().map(g => [g, g])],
    style: {
      flex: 1,
      fontSize: 12
    }
  }), /*#__PURE__*/React.createElement(TextInput, {
    value: bulkPillar.search || '',
    onChange: e => setBulkPillar({
      ...bulkPillar,
      search: e.target.value
    }),
    placeholder: "Buscar ejercicio…",
    style: {
      flex: 1,
      fontSize: 12
    }
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc500,
      margin: '0 0 10px'
    }
  }, "Por defecto solo se muestra lo ya etiquetado como ", bulkPillar.groupLabel, " -- usa el grupo muscular o busca por nombre para traer cualquier otro ejercicio del cat\xE1logo (se guarda como ", bulkPillar.groupLabel, " aunque sea de otro grupo)."), (() => {
    const ql = (bulkPillar.search || '').trim().toLowerCase();
    const byPillar = catalog.filter(x => bulkPillar.pillars.includes(x.pillar));
    const base = bulkPillar.muscleFilter ? catalog.filter(x => x.muscle_group === bulkPillar.muscleFilter) : ql ? catalog : byPillar.length ? byPillar : catalog;
    const filtered = ql ? base.filter(x => x.name.toLowerCase().includes(ql)) : base;
    const sorted = [...filtered].sort((a, b) => bulkWarmup.selected.has(b.id) - bulkWarmup.selected.has(a.id) || a.name.localeCompare(b.name));
    if (!sorted.length) return /*#__PURE__*/React.createElement("div", {
      style: {
        padding: 16,
        textAlign: 'center',
        color: cbColors.zinc400,
        fontSize: 13
      }
    }, "Sin resultados.");
    return /*#__PURE__*/React.createElement("div", {
      style: {
        maxHeight: 320,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 4
      }
    }, sorted.map(ex => {
      const checked = bulkPillar.selected.has(ex.id);
      return /*#__PURE__*/React.createElement("label", {
        key: ex.id,
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 9px',
          borderRadius: 8,
          background: checked ? cbColors.emerald50 : 'transparent',
          cursor: 'pointer',
          fontSize: 13
        }
      }, /*#__PURE__*/React.createElement("input", {
        type: "checkbox",
        checked: checked,
        onChange: () => toggleBulkPillar(ex.id)
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontWeight: checked ? 700 : 500
        }
      }, ex.name), /*#__PURE__*/React.createElement("span", {
        style: {
          color: cbColors.zinc400,
          fontSize: 11.5
        }
      }, ex.muscle_group));
    }));
  })(), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: cbColors.zinc500,
      marginTop: 8
    }
  }, "Se agregan con los valores por defecto de cada ejercicio (3 series) -- puedes ajustar cada uno despu\xE9s abri\xE9ndolo individualmente.")) : null, dupWarmup ? /*#__PURE__*/React.createElement(Modal, {
    title: 'Duplicar ' + (dupWarmup.group ? dupWarmup.group.label + ' (' + dupWarmup.group.id + ')' : 'calentamiento') + ' de "' + dupWarmup.day.name + '"',
    onClose: () => setDupWarmup(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setDupWarmup(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: duplicateWarmupBlock,
      disabled: dupWarmupBusy || !dupWarmup.targetDayId
    }, dupWarmupBusy ? 'Copiando…' : 'Duplicar aquí'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 10
    }
  }, "Elige la sesi\xF3n (d\xEDa) donde quieres copiar los ", dupWarmup.day.exercises.filter(dx => dupWarmup.group ? dupWarmup.group.pillars.includes(dx.pillar) : dx.section === 'calentamiento').length, " ejercicios de ", dupWarmup.group ? dupWarmup.group.label.toLowerCase() : 'calentamiento', ":"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 6
    }
  }, wk.days.map(d => /*#__PURE__*/React.createElement("button", {
    key: d.id,
    onClick: () => setDupWarmup({
      ...dupWarmup,
      targetDayId: d.id
    }),
    style: {
      textAlign: 'left',
      padding: '9px 13px',
      borderRadius: 10,
      border: '1px solid ' + (dupWarmup.targetDayId === d.id ? cbColors.emerald500 : cbColors.zinc200),
      background: dupWarmup.targetDayId === d.id ? cbColors.emerald50 : cbColors.cardBg,
      cursor: 'pointer',
      fontSize: 13,
      fontWeight: dupWarmup.targetDayId === d.id ? 700 : 500,
      fontFamily: 'inherit',
      color: cbColors.zinc600
    }
  }, d.name, d.id === dupWarmup.day.id ? ' (esta misma sesión)' : '')))) : null);
}

/* ── Dosificación de volumen (basado en tu Excel VOLUMEN DE ENTRENAMIENTO) ── */
// Eficiencia volumétrica -- cuántas series adicionales por semana hacen falta
// para el siguiente incremento detectable de hipertrofia. Fuente: Pelland,
// Remmert, Robinson, Hinson & Zourdos (2026), "The Resistance Training Dose
// Response: Meta-Regressions Exploring the Effects of Weekly Volume and
// Frequency on Muscle Hypertrophy and Strength Gains", Sports Medicine 56(2).
// Solo referencia -- no cambia los rangos de Prioridad ni el estado "en rango".
const EFFICIENCY_TIERS = [{
  max: 4,
  short: 'MED',
  label: 'Dosis m\xEDnima efectiva'
}, {
  max: 10,
  short: 'Alta',
  label: 'Eficiencia alta (≈6 series extra por el siguiente incremento)'
}, {
  max: 18,
  short: 'Intermedia',
  label: 'Eficiencia intermedia (≈8.5 series extra por el siguiente incremento)'
}, {
  max: 29,
  short: 'Baja',
  label: 'Eficiencia baja (≈10.75 series extra por el siguiente incremento)'
}, {
  max: 42,
  short: 'M\xEDnima',
  label: 'Eficiencia m\xEDnima (≈12.5 series extra por el siguiente incremento)'
}, {
  max: Infinity,
  short: 'Incierto',
  label: 'Retorno incierto por encima de 43 series/semana'
}];
const efficiencyTier = v => !v ? null : EFFICIENCY_TIERS.find(t => v <= t.max);
const VOL_PRIORITY = {
  'Máxima': {
    min: 18,
    max: 32
  },
  'Primaria': {
    min: 12,
    max: 24
  },
  'Secundaria': {
    min: 6,
    max: 16
  },
  'Terciaria': {
    min: 2,
    max: 3
  },
  'Mantenimiento': {
    min: 1,
    max: 2
  },
  '—': {
    min: 0,
    max: 0
  }
};
const VOL_GROUPS = ['Cuádriceps', 'Isquiotibiales', 'Glúteo', 'Pantorrilla', 'Aductores', 'Pecho', 'Espalda', 'Deltoide anterior', 'Deltoide lateral', 'Deltoide posterior', 'Bíceps', 'Tríceps', 'Abdomen'];
const PHASES = ['introduccion', 'acumulacion', 'base', 'mantenimiento', 'competitivo', 'descarga']; // deben coincidir EXACTO con el check constraint de program_weeks.phase en Supabase
// 'base' y 'competitivo' agregados 2026-12-20 -- el modelo real de microciclo
// (Jay Ehrenstein/Apeks, "Periodización - Estrategias de planificación", pág.
// 17) tiene 6 tipos, no 4: Introductorio/Desarrollo(=acumulacion)/Impacto
// (=mantenimiento)/Base/Recuperación(=descarga)/Competitivo. "Base" = semana
// estable de mantenimiento (sin progresión, a diferencia de acumulación).
// "Competitivo" = semana que contiene el evento/competencia (ver pág. 22:
// patrón real recuperación→carga→pre-afinamiento→competencia).
// "Base" y "Competitivo" son del modelo de preparación física: en hipertrofia solo sale la que una semana ya tenga puesta
const PHASES_HIP = ['introduccion', 'acumulacion', 'mantenimiento', 'descarga'];
const fasesPara = (conDeporte, actual) => PHASES.filter(f => conDeporte || f === actual || PHASES_HIP.includes(f));
const PHASE_LABEL = {
  'introduccion': 'Introducción',
  'acumulacion': 'Acumulación',
  'base': 'Base',
  'mantenimiento': 'Mantenimiento e intensificación',
  'competitivo': 'Competitivo',
  'descarga': 'Descarga',
  '': 'Sin fase'
};
const PHASE_ABBR = {
  'introduccion': 'INTRO',
  'acumulacion': 'ACUM',
  'base': 'BASE',
  'mantenimiento': 'MANT · INTENS',
  'competitivo': 'COMP',
  'descarga': 'DESCARGA',
  '': '—'
};
/* Mismo campo `phase`/PHASES de arriba (microciclo dentro de un bloque),
   pero con la terminología real de Alto Rendimiento/Híbrido (programas con
   macro_fase, ver MACRO_FASE_GUIDELINE) en vez de la de hipertrofia --
   "Mantenimiento" no aplica ahí, es "Impacto", y el material del usuario
   trae duración típica (2-3 semanas de Acumulación, 1 de Impacto) dentro de
   cada bloque de 2-6 semanas. NO cambia el valor guardado en DB (sigue
   siendo 'mantenimiento' por el check constraint) -- solo la etiqueta que
   ve el coach, igual que showsPerfTools decide qué herramientas mostrar. */
const PHASE_LABEL_PERF = {
  'introduccion': 'Introducción',
  'acumulacion': 'Acumulación (2-3 semanas)',
  'base': 'Base (mantenimiento estable)',
  'mantenimiento': 'Impacto (1 semana)',
  'competitivo': 'Competitivo (semana de evento)',
  'descarga': 'Descarga',
  '': 'Sin fase'
};
const PHASE_ABBR_PERF = {
  'introduccion': 'INTRO',
  'acumulacion': 'ACUM',
  'base': 'BASE',
  'mantenimiento': 'IMPACTO',
  'competitivo': 'COMP',
  'descarga': 'DESCARGA',
  '': '—'
};
const PHASE_COLOR = {
  'introduccion': '#0EA5E9',
  'acumulacion': '#10B981',
  'base': '#64748B',
  'mantenimiento': '#F59E0B',
  'competitivo': '#DC2626',
  'descarga': '#8B5CF6',
  '': '#A1A1AA'
};
const RIR_BY_PHASE = {
  'introduccion': {
    P: '4-5',
    I: '3-4',
    A: '2-3'
  },
  'acumulacion': {
    P: '4-5',
    I: '3-4',
    A: '2-3'
  },
  // Base: misma carga relativa que acumulación, sin progresión semana a
  // semana (se mantiene estable en vez de subir).
  'base': {
    P: '4-5',
    I: '3-4',
    A: '2-3'
  },
  'mantenimiento': {
    P: '2-3',
    I: '1-2',
    A: '0-1'
  },
  // Competitivo: mismo RIR alto (fresco) que descarga -- es la semana del
  // evento, no se busca fatiga nueva.
  'competitivo': {
    P: '4-6',
    I: '4-5',
    A: '3-4'
  },
  'descarga': {
    P: '4-6',
    I: '4-5',
    A: '3-4'
  }
};
/* Directriz extra para el microciclo Competitivo (pág. 22 del material):
   patrón real día-por-día de una semana que contiene el evento --
   Recuperación → Carga → Pre-afinamiento → Competencia. Puramente
   informativo (texto), el coach sigue acomodando los días a mano según la
   fecha real del evento en Calendario/sport_events -- no se auto-asigna
   nada a ningún día. */
/* Fases del modelo volumétrico de hipertrofia. Fuente: el documento del propio coach
   "Modelo Volumétrico de Hipertrofia" (Drive). "Intensificación" no es una fase aparte: es lo que
   pasa dentro de Mantenimiento (volumen fijo, cada semana más cerca del fallo). */
const PHASE_GUIDELINE_HIP = {
  introduccion: 'Introducción: pocas series para probar ejercicios y acostumbrar al músculo. Pasa a acumulación cuando bajen las molestias iniciales (1 a 4 semanas; menos con más experiencia).',
  acumulacion: 'Acumulación: las series suben poco a poco y el RIR promedio se queda igual. Si el progreso se estanca 2 semanas seguidas, pasa a mantenimiento.',
  mantenimiento: 'Mantenimiento e intensificación: las series ya no suben y cada semana se entrena más cerca del fallo. En avanzados cabe un sobrealcance funcional corto (rest-pause, myo-reps o dropset). Si el rendimiento cae claramente, pasa a descarga.',
  descarga: 'Descarga: baja las series de 30 a 70% y la carga de 10 a 30% para quitar fatiga antes del siguiente bloque.'
};
/* Punto de partida sugerido por prioridad; el coach lo cambia en "Prioridades y volumen". Inicio de 6 a 8 series
   semanales (su indicación, 31 dic 2026) y Mantenimiento en 2, porque una sola serie saca de onda al cliente (1 ene
   2027). El tope es el máximo de VOL_PRIORITY. */
const VOL_FASES_DEFAULT = {
  'Máxima': { start: 8, step: 2 },
  'Primaria': { start: 8, step: 2 },
  'Secundaria': { start: 6, step: 1 },
  'Terciaria': { start: 2, step: 0 },
  'Mantenimiento': { start: 2, step: 0 },
  '—': { start: 0, step: 0 }
};
const DELOAD_PCT_DEFAULT = 50;
// Introducción 1 · acumulación el resto · mantenimiento 2 (1 si el bloque es corto o de rendimiento) · descarga 1.
// Más de 8 semanas de hipertrofia se parte en bloques de unas 6, cada uno con su descarga.
const fasesSugeridas = (n, perf) => {
  const blocks = perf || n <= 8 ? 1 : Math.round(n / 6);
  return repartirSeries(n, blocks).flatMap(len => fasesDeBloque(len, perf));
};
const fasesDeBloque = (n, perf) => Array.from({ length: n }, (_, i) => {
  const mant = perf || n < 6 ? 1 : 2;
  if (i === 0) return 'introduccion';
  if (i === n - 1) return 'descarga';
  return i >= n - 1 - mant && n > 3 ? 'mantenimiento' : 'acumulacion';
});
// Series por semana de un grupo. Una introducción después de otra fase arranca otro bloque, que
// empieza un escalón arriba del anterior.
const seriesPorFase = (fases, { start, step, max }, deloadPct) => {
  let cur = start;
  let prev = null;
  let block = -1;
  return fases.map(f => {
    if (f === 'introduccion' && prev !== 'introduccion') {
      block += 1;
      cur = Math.max(start, Math.min(max, start + step * block));
    } else if (f === 'acumulacion') cur = Math.max(cur, Math.min(max, cur + step));
    prev = f;
    return f === 'descarga' || f === 'competitivo' ? cur > 0 ? Math.max(1, Math.round(cur * (1 - deloadPct / 100))) : 0 : cur;
  });
};
// 13 series en 3 días -> 5, 4, 4
const repartirSeries = (total, n) => Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0));
// Lleva la suma de series de un día al objetivo, de una en una; mínimo 1 y máximo 6 por ejercicio.
const ajustarSeries = (sets, target) => {
  const out = sets.slice();
  let diff = target - out.reduce((a, b) => a + b, 0);
  while (diff !== 0) {
    const cand = out.map((v, i) => i).filter(i => diff > 0 ? out[i] < 6 : out[i] > 1);
    if (!cand.length) break;
    const pick = cand.reduce((a, b) => diff > 0 ? out[b] < out[a] ? b : a : out[b] >= out[a] ? b : a);
    out[pick] += diff > 0 ? 1 : -1;
    diff += diff > 0 ? -1 : 1;
  }
  return out;
};
/* ── Un solo plan de series ──
   El plan de un músculo es m[semana][sesión]: sus series, o null si esa semana no tiene esa sesión. La tabla de
   Dosificación y la ventana "Prioridades y volumen" leen y cambian la misma matriz con estas funciones; por eso
   enseñan el mismo número. Nada de esto toca los ejercicios: eso lo hace "Pasar series a los ejercicios". */
const sumaFila = f => f.reduce((a, v) => a + (v || 0), 0);
const esSuave = f => f === 'descarga' || f === 'competitivo';
const sesionesDe = program => {
  const out = {};
  program.weeks.forEach(w => w.days.forEach(d => { if (!out[d.dayIndex]) out[d.dayIndex] = { k: d.dayIndex, name: d.name, tipo: d.sessionType }; }));
  return Object.values(out).sort((a, b) => a.k - b.k);
};
// Sin número planeado, cuenta las series de los ejercicios que ese día ya tiene.
const planDeMusculo = (program, dayPlan, ses, g) => program.weeks.map(w => ses.map(s => {
  const day = w.days.find(d => d.dayIndex === s.k);
  if (!day) return null;
  const pl = dayPlan[w.week + '-' + s.k];
  return pl && pl[g] != null ? pl[g] : day.exercises.reduce((a, dx) => a + (dx.group === g ? dx.sets || 0 : 0), 0);
}));
// Regresa dayPlan con la matriz nueva de un músculo. Las semanas que no cambiaron se quedan como estaban.
const ponerPlan = (dayPlan, program, ses, g, antes, m) => {
  const out = { ...dayPlan };
  m.forEach((f, i) => {
    if (f.every((v, k) => v === antes[i][k])) return;
    f.forEach((v, k) => { const key = program.weeks[i].week + '-' + ses[k].k; if (v != null) out[key] = { ...(out[key] || {}), [g]: v }; });
  });
  return out;
};
// Lleva una semana a `total`, de una serie en una: agrega donde hay menos y quita donde hay más. `usa` = sesiones donde va.
const moverSeries = (fila, total, usa) => {
  const en = fila.map((v, k) => k).filter(k => fila[k] != null && (usa ? usa.includes(k) : fila[k] > 0));
  const out = fila.map((v, k) => v == null ? null : en.includes(k) ? v : 0);
  let falta = en.length ? total - sumaFila(out) : 0;
  while (falta) {
    const k = en.reduce((a, b) => falta > 0 ? out[b] < out[a] ? b : a : out[b] >= out[a] ? b : a);
    out[k] += Math.sign(falta);
    falta -= Math.sign(falta);
  }
  return out;
};
// Una descarga sale de la última semana normal: baja `pct` y deja al menos `min` series por sesión (o las que tenga, si son menos).
const DESCARGA_MIN_DEFAULT = 2;
const minDescarga = () => { try { return parseInt(localStorage.getItem('cb_min_descarga')) || DESCARGA_MIN_DEFAULT; } catch (e) { return DESCARGA_MIN_DEFAULT; } };
const normalAntes = (fases, i) => { let j = i - 1; while (j >= 0 && esSuave(fases[j])) j--; return j; };
const filaDescarga = (ref, hay, { pct, min }) => {
  const base = ref.map((v, k) => hay[k] == null ? null : v || 0);
  const n = sumaFila(ref);
  return moverSeries(base, Math.min(n, Math.max(Math.round(n * (1 - pct / 100)), base.reduce((a, v) => a + Math.min(min, v || 0), 0), 1)));
};
// Series de cada semana desde i0, con v en i0. El bloque que sigue empieza un escalón arriba de como empezó este (`inicio`).
const progresionDesde = (fases, i0, v, { step, max }, inicio = v) => {
  const b = bloquesDe(fases);
  let cur = v;
  return fases.map((f, i) => {
    if (i > i0 && b[i] !== b[i - 1]) cur = Math.max(1, Math.min(max, inicio + step * (b[i] - b[i0])));
    else if (i > i0 && f === 'acumulacion') cur = Math.max(cur, Math.min(max, cur + step));
    return i < i0 ? null : cur;
  });
};
/* Cambia un músculo en la semana i0 y, con `seguir`, en las que siguen. cambio = { total } o { di, v } (una sesión).
   Las semanas siguientes suben o bajan lo mismo, así conservan su progresión; si llevaban siempre el mismo número, toman el
   nuevo; las descargas se vuelven a calcular. Sin plan, o con `formula`, toma la progresión de las fases (`deCero`: no mira
   cómo empezó el bloque). */
const cambiarSeries = (m, i0, cambio, { fases, step = 0, max = 0, pct = DELOAD_PCT_DEFAULT, min = DESCARGA_MIN_DEFAULT, seguir, usa, formula, deCero }) => {
  const T = m.map(sumaFila);
  const di = cambio.di;
  const porDia = di != null;
  const nuevo = porDia ? cambio.v : cambio.total;
  const antes = porDia ? m[i0][di] || 0 : T[i0];
  const deFases = formula || T.slice(i0).every(t => !t);
  const usadas = i => m[i].map((v, k) => v > 0 ? k : -1).filter(k => k >= 0);
  const conSeries = T.map((_, i) => i).sort((a, b) => (a < i0) - (b < i0) || a - b).find(i => T[i]);
  const van = i => usa || (T[i] ? usadas(i) : porDia ? [di] : conSeries == null ? [] : usadas(conSeries));
  const out = m.slice();
  out[i0] = porDia ? m[i0].map((v, k) => k === di ? nuevo : v) : moverSeries(m[i0], nuevo, van(i0));
  if (!seguir || esSuave(fases[i0])) return out;
  const v = sumaFila(out[i0]);
  const tope = Math.max(max, v);
  const bloque = bloquesDe(fases);
  const ini = T[bloque.indexOf(bloque[i0])];
  const prog = progresionDesde(fases, i0, v, { step, max: tope }, !deCero && ini && T[i0] ? Math.max(1, ini + v - T[i0]) : v);
  const despues = m.map((_, i) => i).filter(i => i > i0);
  const celda = i => porDia ? m[i][di] || 0 : T[i];
  const normales = despues.filter(i => !esSuave(fases[i]) && T[i]);
  const plano = normales.length > 0 && normales.every(i => celda(i) === celda(normales[0])) && (!step || celda(normales[0]) <= antes);
  const sigue = i => {
    const t = celda(i);
    if (nuevo === antes && !(plano && nuevo)) return t; // regresó al número que tenía: nada se mueve
    if (!nuevo || T[i0] && !T[i]) return 0;
    if (plano) return nuevo;
    if (!antes) return t || nuevo;
    if (!t) return 0;
    const d = nuevo - antes;
    if (d < 0) return Math.max(Math.min(t, nuevo), t + d);
    return Math.max(t, Math.min(t + d, t + Math.max(0, tope - T[i])), !porDia && bloque[i] === bloque[i0] ? nuevo : 0);
  };
  despues.filter(i => !esSuave(fases[i])).forEach(i => {
    if (deFases) out[i] = moverSeries(m[i], v && prog[i], van(i));
    else if (!porDia) out[i] = moverSeries(m[i], sigue(i), van(i));
    else if (m[i][di] != null) { const x = sigue(i); out[i] = m[i].map((y, k) => k === di ? x : y); }
  });
  despues.filter(i => esSuave(fases[i])).forEach(i => {
    const j = normalAntes(fases, i);
    if (!v) out[i] = m[i].map(x => x == null ? null : 0);
    else if (deFases) out[i] = filaDescarga(out[j], m[i], { pct, min });
    else if (T[i0] && !T[i] || out[j].every((x, k) => x === m[j][k])) return; // en descarga no lo llevaba, o su bloque no cambió
    else if (T[i] >= T[j] && T[i] !== sumaFila(filaDescarga(m[j], m[i], { pct, min }))) out[i] = moverSeries(m[i], sumaFila(out[j]), van(i)); // esa descarga no bajaba series: sigue igual
    else out[i] = filaDescarga(out[j], m[i], { pct, min });
  });
  return out;
};
// ¿El plan lleva la progresión de sus fases? Las descargas solo cuentan si traen de más.
const sigueFases = (m, i0, o) => {
  const f = cambiarSeries(m, i0, { total: sumaFila(m[i0]) }, { ...o, seguir: true, formula: true });
  return m.every((x, i) => i <= i0 || (esSuave(o.fases[i]) ? sumaFila(x) <= sumaFila(f[i]) : sumaFila(x) === sumaFila(f[i])));
};
// Lo que sube por semana, leído del plan; si no se ve, lo propio de la prioridad.
const pasoDe = (m, i0, fases, porDefecto) => {
  const i = fases.findIndex((f, k) => k > i0 && f === 'acumulacion' && !esSuave(fases[k - 1]));
  const d = i < 0 ? 0 : sumaFila(m[i]) - sumaFila(m[i - 1]);
  return d > 0 && d <= 6 ? d : porDefecto;
};
// Cuánto baja la descarga que ya trae la tabla: el porcentaje que más se repite. Si no se ve, el de siempre.
const pctDescargaDe = (planes, fases) => {
  const casos = planes.flatMap(m => fases.map((f, i) => [m[normalAntes(fases, i)], m[i], f]).filter(([ref, fila, f]) => esSuave(f) && ref && sumaFila(fila) && sumaFila(fila) < sumaFila(ref)));
  const van = pct => casos.filter(([ref, fila]) => [1, 2].some(min => sumaFila(filaDescarga(ref, fila, { pct, min })) === sumaFila(fila))).length;
  return [DELOAD_PCT_DEFAULT, 40, 60, 30, 70].reduce((a, p) => van(p) > van(a) ? p : a);
};
// El número que más se repite; si empatan, el menor.
const moda = (l, empate) => { const n = {}; l.forEach(v => { n[v] = (n[v] || 0) + 1; }); return +Object.keys(n).sort((a, b) => n[b] - n[a] || (+b === empate) - (+a === empate) || a - b)[0]; };
// RIR entero de una semana: el más holgado del rango, salvo la última semana seguida de mantenimiento.
const rirDeSemana = (fases, i, level) => {
  const rg = RIR_BY_PHASE[fases[i]] && RIR_BY_PHASE[fases[i]][level];
  if (!rg) return null;
  const [lo, hi] = rg.split('-').map(Number);
  return fases[i] === 'mantenimiento' && fases[i + 1] !== 'mantenimiento' ? lo : hi;
};
/* RIR por carga dentro de la fase: la pesada conserva más repeticiones en reserva que la ligera. Sale del rango de
   RIR_BY_PHASE; el escalón entre cargas es criterio práctico. En descarga las tres llevan el más holgado. */
const rirPorCarga = (fases, i, level, load) => {
  const rg = RIR_BY_PHASE[fases[i]] && RIR_BY_PHASE[fases[i]][level];
  if (!rg) return null;
  const [lo, hi] = rg.split('-').map(Number);
  if (fases[i] === 'descarga' || fases[i] === 'competitivo') return hi;
  if (fases[i] === 'mantenimiento') return fases[i + 1] !== 'mantenimiento' ? load === 'pesada' ? hi : lo : load === 'ligera' ? lo : hi;
  return load === 'pesada' ? hi : load === 'ligera' ? Math.max(0, lo - 1) : lo;
};
const rirDe = (fases, i, level, load, r = leerReceta()) => r.rirCarga ? rirPorCarga(fases, i, level, load) : rirDeSemana(fases, i, level);
// Número de bloque (desde 0) de cada semana: una introducción después de otra fase abre un bloque nuevo.
const bloquesDe = fases => { let b = 0; return fases.map((f, i) => i && f === 'introduccion' && fases[i - 1] !== 'introduccion' ? ++b : b); };
/* Reparto de cargas por bloque, en % de las series de la semana [pesada, moderada, ligera]. Criterio práctico del
   material de Azael: de 5 a 30 repeticiones crecen parecido si la serie queda cerca del fallo (Lopez 2021). */
const CARGAS_BLOQUE = [[30, 50, 20], [30, 40, 30], [20, 40, 40], [20, 40, 40]];
const cargasDeBloque = n => CARGAS_BLOQUE[Math.min(CARGAS_BLOQUE.length, Math.max(1, n)) - 1];
const PROPOSITO_BLOQUE = ['Explorar: poco volumen para ver qué ejercicios le funcionan', 'Subir lo que sí le funcionó', 'Empujar los músculos rezagados', 'Seguir con los rezagados o reforzar sus fortalezas'];
const CARGAS = ['pesada', 'moderada', 'ligera'];
/* Cambia la carga de algunos ejercicios hasta acercarse al reparto del bloque. items = [{ key, di, sets, tipo, load }].
   Solo un multiarticular puede ir a pesada y solo un aislado a ligera; no junta más pesados que el máximo por día.
   Entre dos cambios iguales, pone lo pesado al inicio de la semana y lo ligero al final. */
const repartirCargas = (items, meta, maxPesadas) => {
  const cur = items.map(x => ({ ...x }));
  const total = cur.reduce((a, x) => a + x.sets, 0);
  const error = () => CARGAS.reduce((a, c, k) => a + Math.abs(cur.reduce((s, x) => s + (x.load === c ? x.sets : 0), 0) - meta[k] * total / 100), 0);
  for (let n = 0; n < 60; n++) {
    const base = error();
    let best = null;
    cur.forEach(x => CARGAS.forEach(c => {
      if (x.fijo || c === x.load || c === 'pesada' && (x.tipo !== 'M' || cur.filter(y => y.di === x.di && y.load === 'pesada').length >= maxPesadas) || c === 'ligera' && x.tipo !== 'A') return;
      const old = x.load;
      x.load = c;
      const e = error() + (c === 'pesada' ? x.di * 0.01 : c === 'ligera' ? -x.di * 0.01 : 0);
      x.load = old;
      if (e < base - 0.5 && (!best || e < best.e)) best = { e, x, c };
    }));
    if (!best) break;
    best.x.load = best.c;
  }
  return Object.fromEntries(cur.map(x => [x.key, x.load]));
};
const pctCargas = items => { const t = items.reduce((a, x) => a + x.sets, 0); return CARGAS.map(c => t ? Math.round(100 * items.reduce((a, x) => a + (x.load === c ? x.sets : 0), 0) / t) : 0); };
/* Avisos para cambiar de fase, con lo que el atleta registró. Umbrales PROPUESTOS, sin validar por Azael.
   Compara el mejor 1RM estimado de cada ejercicio (peso, repeticiones y RIR) contra su mejor semana anterior. */
const AVISO_FASE = { estancado: 1, caida: -5 }; // %
const progresoDeBloque = (logs, desde = 1) => {
  const ex = {};
  (logs || []).filter(l => l.week_number >= desde).forEach(l => (l.sets || []).forEach(s => {
    const kg = parseFloat(s.weight_kg), reps = parseInt(s.reps);
    if (!(kg > 0) || !(reps > 0)) return;
    const e = ex[s.exercise_id] = ex[s.exercise_id] || { id: s.exercise_id, name: s.exercises && s.exercises.name || s.exercise_id, g: s.exercises && s.exercises.muscle_group || '', wk: {}, dif: [] };
    e.wk[l.week_number] = Math.max(e.wk[l.week_number] || 0, kg * (1 + (reps + (parseInt(s.rir) || 0)) / 30));
    const rx = l.rxByExercise && l.rxByExercise[s.exercise_id];
    if (rx && rx.rir != null && s.rir != null) e.dif.push(s.rir - rx.rir);
  }));
  return Object.values(ex).map(e => {
    const ws = Object.keys(e.wk).map(Number).sort((a, b) => a - b);
    const cambio = {};
    ws.slice(1).forEach(w => { cambio[w] = 100 * (e.wk[w] / Math.max(...ws.filter(z => z < w).map(z => e.wk[z])) - 1); });
    return { ...e, ws, cambio, total: ws.length > 1 ? 100 * (e.wk[ws[ws.length - 1]] / e.wk[ws[0]] - 1) : null, difRir: e.dif.length ? e.dif.reduce((a, b) => a + b, 0) / e.dif.length : null };
  });
};
const leerFase = (program, logs, curWeek) => {
  const fases = program.weeks.map(w => w.phase || '');
  const i = Math.max(0, program.weeks.findIndex(w => w.week === curWeek));
  let ini = i;
  while (ini > 0 && !(fases[ini] === 'introduccion' && fases[ini - 1] !== 'introduccion')) ini--;
  // Las semanas de descarga no se comparan: ahí se baja el peso a propósito
  const baja = program.weeks.filter((w, k) => fases[k] === 'descarga' || fases[k] === 'competitivo').map(w => w.week);
  const ejercicios = progresoDeBloque((logs || []).filter(l => !baja.includes(l.week_number)), program.weeks[ini].week);
  const semanas = [...new Set(ejercicios.flatMap(e => e.ws))].sort((a, b) => a - b).slice(-2);
  const media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
  const musculos = [...new Set(ejercicios.map(e => e.g))].map(g => {
    const v = semanas.map(w => media(ejercicios.filter(e => e.g === g && e.cambio[w] != null).map(e => e.cambio[w])));
    return { g, v, estancado: v.length === 2 && v.every(x => x != null && x <= AVISO_FASE.estancado) };
  }).filter(m => m.v.some(x => x != null));
  const ult = semanas[1];
  const lista = ejercicios.filter(e => ult && e.cambio[ult] != null);
  const caida = lista.length >= 3 ? media(lista.map(e => e.cambio[ult])) : null;
  const quietos = musculos.filter(m => m.estancado);
  const fase = fases[i];
  let paso = null;
  if (['acumulacion', 'mantenimiento'].includes(fase) && caida != null && caida <= AVISO_FASE.caida) paso = 'descarga';
  else if (fase === 'acumulacion' && musculos.length && quietos.length >= musculos.length / 2) paso = 'mantenimiento';
  return { fase, ejercicios, musculos, quietos, caida, paso, semanas };
};
// Fases que quedarían si el coach acepta el aviso: cambia de la semana que sigue en adelante
const fasesConPaso = (program, curWeek, paso) => {
  const fases = program.weeks.map(w => w.phase || 'acumulacion');
  const n = program.weeks.findIndex(w => w.week === curWeek) + 1;
  if (paso === 'mantenimiento') {
    for (let k = n; k < fases.length && fases[k] === 'acumulacion'; k++) fases[k] = 'mantenimiento';
    return fases;
  }
  const resto = fases.length - n - 1;
  return [...fases.slice(0, n), ...(n < fases.length ? ['descarga'] : []), ...(resto > 0 ? resto === 1 ? ['introduccion'] : fasesDeBloque(resto, false) : [])];
};
/* Fatiga según el sistema del coach: carga pesada (5 a 10 reps) = alta, moderada (10 a 15) = media y
   ligera (15 a 20) = baja. Sale de las repeticiones programadas; si no se pueden leer, de la carga. */
const FATIGA_POR_CARGA = { pesada: 'alta', moderada: 'media', ligera: 'baja' };
/* Dos formas de marcarla, a elección del coach (se guarda en la receta):
   'carga' = su sistema, por repeticiones promedio, con cortes editables.
   'ejercicio' = multiarticular y cercanía al fallo (RIR 1 o menos). La dirección tiene respaldo
   (Refalo 2023, 10.1186/s40798-023-00554-y; Cowley 2026, 10.1080/02640414.2026.2703381); los tres
   escalones son una guía práctica, no un corte probado. */
// El número de bloque es de cada programa. Se guarda en el equipo del coach; si falta, es el 1.
const leerProg = id => { try { return JSON.parse(localStorage.getItem('cb_prog_' + id) || '{}'); } catch (e) { return {}; } };
const ponerProg = (id, patch) => { try { localStorage.setItem('cb_prog_' + id, JSON.stringify({ ...leerProg(id), ...patch })); } catch (e) {} };
const bloqueIniDe = id => leerProg(id).bloqueIni || 1;
const leerReceta = () => { try { return { ...RECETA_DEFAULT, ...JSON.parse(localStorage.getItem('cb_receta_sesion') || '{}') }; } catch (e) { return { ...RECETA_DEFAULT }; } };
const fatigaDe = (x, r = leerReceta()) => {
  const c = x && EJ_CLASE[x.exerciseId || x.id];
  if (r.modo === 'ejercicio' && c) {
    const cerca = x.rir != null && x.rir !== '' && +x.rir <= 1;
    return c.tipo === 'M' ? cerca ? 'alta' : 'media' : cerca ? 'media' : 'baja';
  }
  const n = x && x.reps && !/seg|min|["']/i.test(x.reps) && String(x.reps).match(/\d+(\.\d+)?/g);
  if (n) {
    const avg = n.reduce((a, v) => a + +v, 0) / n.length;
    return avg < r.altaHasta + 1 ? 'alta' : avg < r.mediaHasta + 1 ? 'media' : 'baja';
  }
  return FATIGA_POR_CARGA[x && x.load || 'moderada'];
};
/* EJ_MULTI, EJ_INDIRECTO, EJ_CLASE y rangoIds viven en ui_compartida.js, para que coach y atleta vean lo mismo. */
const RECETA_DEFAULT = { multiMin: 2, multiMax: 3, aisMin: 2, aisMax: 3, maxAlta: 2, indirecta: 0.5, modo: 'carga', altaHasta: 9, mediaHasta: 14, verFrac: true, descontar: true, orden: 'multi', cargas: true, rirCarga: true, descPeso: 20 };
/* Series fraccionadas: cada serie suma completa a su músculo principal y una fracción a los secundarios.
   exs = [{ id, sets }]. Los rangos por prioridad cuentan directas más indirectas (Azael, 31 dic 2026).
   Sentadilla en rango parcial (`parcial`): glúteo y aductores suman la mitad de lo que sumarían, porque crecieron
   menos que con la completa (Kubo 2019, 10.1007/s00421-019-04181-y; la mitad exacta es criterio práctico). */
const RANGO_PARCIAL = 'Rango parcial.';
const esParcial = notes => /rango parcial/i.test(notes || '');
const ponerParcial = (notes, si) => { const n = (notes || '').replace(/\s*rango parcial\.?/i, '').trim(); return si ? (n ? n + ' ' : '') + RANGO_PARCIAL : n; };
const seriesIndirectas = (exs, peso) => {
  const out = {};
  exs.forEach(x => ((EJ_CLASE[x.id] || {}).indirecto || []).forEach(g => { out[g] = (out[g] || 0) + (x.sets || 0) * peso * (x.parcial && EJ_PATRON[x.id] === 'Sentadilla' ? 0.5 : 1); }));
  return out;
};
/* PATRONES, EJ_PATRON, patronDe, PIEZAS y esPotencia viven en ui_compartida.js: también los usa el atleta. */
const paraHipertrofia = x => !esPotencia(x) && (!!EJ_CLASE[x.id] || ['hipertrofia', 'accesorios', 'fuerza'].includes(x.pillar || 'hipertrofia'));
// Solo se proponen si el músculo se quedaría vacío: su objetivo principal es otro, o son más de acondicionamiento
const ULTIMA_OPCION = rangoIds('6,8,18,19,21,25,83,86,88,92,95,102,104,112,117,140-142,182-184');
// Movimientos que aparecen más de una vez en una lista de ejercicios
const movimientosRepetidos = exs => {
  const by = {};
  exs.forEach(x => { const m = patronDe(x); if (m) (by[m] = by[m] || []).push(x.name); });
  return Object.keys(by).filter(m => by[m].length > 1).map(m => m.toLowerCase() + ' (' + by[m].join(' y ') + ')');
};
/* ── Toda la semana: qué movimientos ya están y cuál conviene ──
   Pedido de Azael (1 ene 2027): si un día ya hay sentadilla, otro día recomendar prensa o algo así, o un aislado de
   extensión, no otra sentadilla. Aquí van los movimientos de cada músculo, en el orden en que se recomiendan. Salen de la
   función del músculo (su material de anatomía) y de las piezas; el orden es PROPUESTA, la corrige Azael.
   Solo recomienda y avisa: repetir a propósito se puede. */
const ORDEN_MOVIMIENTOS = {
  'Cuádriceps': ['Sentadilla', 'Prensa', 'Zancada o subida al banco', 'Extensión de rodilla'],
  'Isquiotibiales': ['Bisagra de cadera', 'Curl femoral sentado', 'Curl femoral acostado o de pie'],
  'Glúteo': ['Empuje de cadera', 'Patada de glúteo', 'Abducción de cadera', 'Bisagra de cadera', 'Zancada o subida al banco'],
  'Pantorrilla': ['Talones de pie', 'Talones sentado'],
  'Aductores': ['Aducción de cadera'],
  'Pecho': ['Press horizontal', 'Press inclinado', 'Aperturas de pecho', 'Fondos'],
  'Espalda': ['Jalón o dominada', 'Remo', 'Pull over'],
  'Deltoide anterior': ['Press vertical', 'Elevación frontal'],
  'Deltoide lateral': ['Elevación lateral'],
  'Deltoide posterior': ['Apertura posterior', 'Jalón al rostro', 'Rotación externa'],
  'Bíceps': ['Curl de bíceps', 'Curl martillo o prono', 'Curl predicador', 'Curl con brazo atrás'],
  'Tríceps': ['Extensión sobre la cabeza', 'Extensión en polea', 'Press cerrado', 'Extensión acostado'],
  'Abdomen': ['Crunch', 'Elevación de piernas', 'Plancha o rueda', 'Oblicuos']
};
const ordenDe = g => ORDEN_MOVIMIENTOS[g] || [];
const LUGAR_EJ = {}; // id -> lugar dentro de su movimiento
Object.keys(PATRONES).forEach(k => rangoIds(PATRONES[k]).forEach((id, i) => { LUGAR_EJ[id] = i; }));
// Entre dos opciones iguales gana la que va antes en esas listas, no la primera del abecedario
const lugarDe = (g, x) => { const i = ordenDe(g).indexOf(patronDe(x)); return (i < 0 ? 35 : i) * 0.2 + (LUGAR_EJ[x.id] == null ? 20 : LUGAR_EJ[x.id]) * 0.005; };
const esPrincipal = dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento';
// Los ejercicios puestos en una semana, cada uno con su día. Sin calentamiento ni enfriamiento.
const puestosEn = days => days.flatMap(d => d.exercises.filter(esPrincipal).map(dx => ({ id: dx.exerciseId, name: dx.name, group: dx.group, pillar: dx.pillar, di: d.dayIndex, dia: d.name, day: d, dx })));
// { movimiento: [ejercicios] }. Los saltos y lanzamientos no cuentan: no son el mismo trabajo.
const porMovimiento = exs => {
  const out = {};
  exs.forEach(x => { const m = esPotencia(x) ? null : patronDe(x); if (m) (out[m] = out[m] || []).push(x); });
  return out;
};
const diasDe = (exs, menos) => [...new Map(exs.filter(x => x.di !== menos).sort((a, b) => a.di - b.di).map(x => [x.di, x.dia])).values()];
const conY = l => l.length > 1 ? l.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1] : l[0] || '';
// Letrero de un ejercicio: '' si su movimiento no está en la semana. `menos` dice cuál no contar (el que se va a cambiar).
const REPITE = 'repite movimiento';
const yaEsta = (movs, x, di, menos) => {
  const usos = (movs[patronDe(x)] || []).filter(z => !(menos && menos(z)));
  return esPotencia(x) || !usos.length ? '' : usos.some(z => z.di === di) ? REPITE : 'ya está en ' + conY(diasDe(usos));
};
/* Opciones de un músculo para un día, juntas por movimiento. `dx` es el ejercicio que se va a cambiar, si lo hay.
   estado: 'libre' no está en la semana; 'otroDia' ya está otro día; 'otro' no es de los movimientos del músculo o no se
   reconoce; 'sesion' ya está en esta misma sesión. Dentro de cada movimiento van al final los que ya se usan en la
   semana: si toca repetir sentadilla, que sea otra variante. */
const opcionesDeMusculo = ({ catalog, g, day, puestos, dx }) => {
  const otros = puestos.filter(x => !dx || !x.dx || x.dx.id !== dx.id);
  const semana = porMovimiento(otros);
  const yo = dx ? { id: dx.exerciseId, name: dx.name, group: dx.group } : null;
  const mio = yo && patronDe(yo);
  // Al cambiar uno se prefiere el mismo tipo; al agregar, un aislado si el músculo ya tiene su multiarticular en esta sesión
  const tipo = yo ? (EJ_CLASE[yo.id] || {}).tipo : otros.some(x => x.di === day.dayIndex && x.group === g && (EJ_CLASE[x.id] || {}).tipo === 'M') ? 'A' : '';
  const aqui = otros.filter(x => x.di === day.dayIndex).map(x => x.id), ids = otros.map(x => x.id);
  const grupos = {};
  catalog.filter(x => x.muscle_group === g && !esPotencia(x) && !aqui.includes(x.id) && !(yo && x.id === yo.id)).forEach(x => { const m = patronDe(x) || ''; (grupos[m] = grupos[m] || []).push(x); });
  const RANGO = { libre: 0, otroDia: 1, otro: 2, sesion: 3 };
  return Object.keys(grupos).map(m => {
    const usos = semana[m] || [], dias = diasDe(usos, day.dayIndex);
    const exs = grupos[m].map(x => [x, lugarDe(g, x) + (ids.includes(x.id) ? 3 : 0) + (ULTIMA_OPCION.includes(x.id) ? 9 : 0)]).sort((a, b) => a[1] - b[1] || a[0].name.localeCompare(b[0].name)).map(z => z[0]);
    const estado = usos.some(x => x.di === day.dayIndex) ? 'sesion' : !ordenDe(g).includes(m) ? 'otro' : dias.length ? 'otroDia' : 'libre';
    return { m, exs, dias, estado, tipo: (EJ_CLASE[exs[0].id] || {}).tipo || '' };
  }).sort((a, b) => RANGO[a.estado] - RANGO[b.estado] || a.dias.length - b.dias.length || (b.m === mio) - (a.m === mio) || (tipo ? (b.tipo === tipo) - (a.tipo === tipo) : 0) || ordenDe(g).indexOf(a.m) - ordenDe(g).indexOf(b.m));
};
// Uno por movimiento, solo de los que no se repiten en la semana
const recomendados = (grupos, excluded = []) => grupos.filter(o => o.estado === 'libre').map(o => o.exs.find(x => !excluded.includes(x.id) && !ULTIMA_OPCION.includes(x.id))).filter(Boolean);
/* Movimientos que un músculo trae en dos o más días cuando tiene otro sin usar. Si no hay otro (elevación lateral), no
   dice nada. El cambio se propone en el último de esos días que siga sin registrar. */
const repetidosEnSemana = ({ puestos, catalog, excluded, avisar }) => [...new Set(puestos.map(x => x.group))].flatMap(g => {
  const movs = porMovimiento(puestos.filter(x => x.group === g && avisar(x.day)));
  return Object.keys(movs).filter(m => diasDe(movs[m]).length > 1).map(m => {
    const cual = movs[m].filter(x => !x.day.done).sort((a, b) => b.di - a.di).map(x => ({ x, ops: recomendados(opcionesDeMusculo({ catalog, g, day: x.day, puestos, dx: x.dx }), excluded) })).find(z => z.ops.length);
    return cual ? { m, donde: movs[m], ...cual } : null;
  }).filter(Boolean);
});
/* Escoge los ejercicios de un día. need = [{ g, sets }] en orden de prioridad, con las series de la
   semana más alta. Los multiarticulares van a los músculos de mayor prioridad hasta el máximo de la
   receta; el resto se cubre con aislados. Nunca repite movimiento ni usa potencia: si ya no hay otro
   movimiento, pone menos ejercicios y las series se quedan en los elegidos (o el músculo queda vacío y
   se avisa). Las series por músculo nunca se cambian por la receta. */
// En prioridad máxima entra al menos un aislado además del multiarticular, con menos series por ejercicio
// De 1 a 3 ejercicios por músculo en una sesión (criterio práctico del material de Azael)
const cuantosEjercicios = (sets, maxima) => Math.min(3, maxima ? Math.max(Math.min(2, sets), Math.ceil(sets / 2)) : Math.max(1, Math.ceil(sets / 3)));
const armarDia = ({ need, byGroup, receta, used, clase = EJ_CLASE, yaMulti = 0, yaAlta = 0, yaPatron = [] }) => {
  const picks = [];
  let multi = yaMulti, alta = yaAlta;
  const pats = new Set(yaPatron);
  const slots = need.map(n => ({ ...n, n: 0, left: cuantosEjercicios(n.sets, n.maxima) }));
  // Cuántas veces está ese movimiento en la semana. Si lo puso otro músculo (step up de glúteo, búlgara de cuádriceps) cuenta un tercio
  const usos = (g, x) => { const m = patronDe(x), mio = used['mov:' + g + m] || 0; return mio + ((used['mov:' + m] || 0) - mio) / 3; };
  const libres = (s, tipo, cualquiera) => (byGroup[s.g] || []).filter(x => paraHipertrofia(x) && patronDe(x) && !pats.has(patronDe(x)) && (cualquiera || (clase[x.id] || {}).tipo === tipo && !ULTIMA_OPCION.includes(x.id) && !(fatigaDe(x, receta) === 'alta' && alta >= receta.maxAlta)));
  const take = (s, tipo, cualquiera) => {
    // Entre días también varía el movimiento: si el lunes hubo jalón, el jueves prefiere remo
    const score = x => (used[x.id] || 0) * 10 + usos(s.g, x) * 6 + lugarDe(s.g, x) + (ULTIMA_OPCION.includes(x.id) ? 25 : 0) + (clase[x.id] ? 0 : 5) - (tipo === 'M' ? { alta: 2, media: 1, baja: 0 }[fatigaDe(x, receta)] : 0);
    const ex = libres(s, tipo, cualquiera).sort((a, b) => score(a) - score(b))[0];
    if (!ex) return false;
    const t = (clase[ex.id] || {}).tipo || null;
    picks.push({ g: s.g, ex, tipo: t, por: (s.maxima && t === 'A' ? 'Aislado extra por prioridad máxima en ' : s.n ? 'Otro movimiento para ' : 'Principal para ') + s.g.toLowerCase() });
    pats.add(patronDe(ex));
    contarUso(used, ex, s.g);
    if (t === 'M') multi++;
    if (fatigaDe(ex, receta) === 'alta') alta++;
    s.left--;
    s.n++;
    return true;
  };
  /* Los multiarticulares son pocos por sesión y no deben dejar a nadie con el mismo aislado toda la semana. Máxima
     conserva el suyo mientras no lo repita; luego va primero el músculo que sin él repetiría un movimiento de otro día, y
     cede el que ya tuvo el suyo y tiene un aislado sin usar. Si hay empate manda la prioridad. */
  const menos = (s, tipo) => Math.min(9, ...libres(s, tipo).map(x => usos(s.g, x)));
  const gana = s => (s.maxima && menos(s, 'M') < 1 ? 99 : 0) + menos(s, 'A') - menos(s, 'M');
  const cede = s => new Set(libres(s, 'A').filter(x => usos(s.g, x) < menos(s, 'M')).map(patronDe)).size >= s.left;
  const cabe = () => multi < receta.multiMax;
  const fila = slots.map(s => ({ s, v: gana(s), cede: cede(s) })).sort((a, b) => b.v - a.v);
  fila.forEach(z => { if (!z.cede && cabe() && z.s.left) take(z.s, 'M'); });
  // Para llegar al mínimo de la receta, antes un multiarticular que no repita, aunque sea el segundo del músculo
  const fresco = () => slots.find(s => s.left && menos(s, 'M') < 1);
  while (multi < receta.multiMin && fresco()) take(fresco(), 'M');
  fila.forEach(z => { if (multi < receta.multiMin && z.s.left) take(z.s, 'M'); });
  // El resto, con el movimiento menos usado en la semana: un aislado, u otro multiarticular si todavía cabe en la receta
  slots.forEach(s => { while (s.left && (cabe() && menos(s, 'M') < menos(s, 'A') ? take(s, 'M') : take(s, 'A') || cabe() && take(s, 'M'))); });
  // Un músculo que se quedaría vacío sí puede pasarse de la receta (se avisa), pero no repetir movimiento
  slots.forEach(s => { if (!s.n) take(s, 'M') || take(s, null, true); });
  const lugar = k => need.findIndex(n => n.g === k.g);
  const porPrioridad = receta.orden === 'prioridad' ? k => lugar(k) * 10 : () => 0;
  const rank = k => { const c = clase[k.ex.id]; return porPrioridad(k) + (!c ? 9 : (c.tipo === 'M' ? 0 : 4) + { alta: 0, media: 1, baja: 2 }[fatigaDe(k.ex, receta)]); };
  return picks.map((k, i) => ({ ...k, i })).sort((a, b) => rank(a) - rank(b) || lugar(a) - lugar(b) || a.i - b.i);
};
// Suma un ejercicio a la cuenta de la semana: por ejercicio, por movimiento y por movimiento en su músculo
const contarUso = (used, x, g) => {
  const m = esPotencia(x) ? null : patronDe(x);
  [x.id, ...(m ? ['mov:' + m, 'mov:' + g + m] : [])].forEach(k => { used[k] = (used[k] || 0) + 1; });
};
window.CB_RECETA = { puestosEn, opcionesDeMusculo, recomendados, repetidosEnSemana, patronDe, esPotencia, movimientosRepetidos, PATRONES, seriesIndirectas, leerReceta, EJ_CLASE, fatigaDe, armarDia, RECETA_DEFAULT };
/* Tipos de día del coach y los músculos que entran en cada uno. El reparto anterior/posterior es
   PROPUESTA pendiente de validar por él. 'libre' no propone nada: el coach pone los músculos. */
const MUSC_PUSH = ['Pecho', 'Deltoide anterior', 'Deltoide lateral', 'Tríceps'];
const MUSC_PULL = ['Espalda', 'Deltoide posterior', 'Bíceps'];
const MUSC_PIERNA = ['Cuádriceps', 'Isquiotibiales', 'Glúteo', 'Pantorrilla', 'Aductores', 'Abdomen'];
const TIPO_DIA = {
  prioridades: [...MUSC_PIERNA, ...MUSC_PUSH, ...MUSC_PULL],
  full: [...MUSC_PIERNA, ...MUSC_PUSH, ...MUSC_PULL],
  superior: [...MUSC_PUSH, ...MUSC_PULL],
  inferior: MUSC_PIERNA,
  push: MUSC_PUSH,
  pull: MUSC_PULL,
  pierna: MUSC_PIERNA,
  anterior: ['Cuádriceps', 'Aductores', 'Pecho', 'Deltoide anterior', 'Deltoide lateral', 'Bíceps', 'Abdomen'],
  posterior: ['Isquiotibiales', 'Glúteo', 'Pantorrilla', 'Espalda', 'Deltoide posterior', 'Tríceps'],
  libre: []
};
const TIPO_DIA_LABEL = { prioridades: 'Prioridades', full: 'Full body', superior: 'Superior', inferior: 'Inferior', push: 'Push', pull: 'Pull', pierna: 'Pierna', anterior: 'Anterior', posterior: 'Posterior', libre: 'Libre' };
const DIVISIONES = {
  'Por prioridades': ['prioridades'],
  'Superior / Inferior': ['superior', 'inferior'],
  'Push / Pull / Legs': ['push', 'pull', 'pierna'],
  'Anterior / Posterior': ['anterior', 'posterior'],
  'Cuerpo completo': ['full']
};
const tipoDeDia = name => {
  const n = (name || '').toLowerCase();
  const rules = [[/prioridad/, 'prioridades'], [/^d[ií]a [a-f]$|completo|full/, 'full'], [/superior|torso/, 'superior'], [/inferior/, 'inferior'], [/empuje|push/, 'push'], [/jal[oó]n|pull/, 'pull'], [/pierna/, 'pierna'], [/^anterior/, 'anterior'], [/^posterior/, 'posterior']];
  const r = rules.find(([re]) => re.test(n));
  return r ? r[1] : 'libre';
};
// Superior, Inferior, Superior -> Superior A, Inferior, Superior B
const nombresPorTipo = types => types.map((t, i) => {
  const same = types.map((x, k) => x === t ? k : -1).filter(k => k >= 0);
  return TIPO_DIA_LABEL[t] + (same.length > 1 ? ' ' + 'ABCDEFG'[same.indexOf(i)] : '');
});
// Días por semana como máximo, según la prioridad. Criterio práctico (material de Azael): a igual volumen los
// estudios no muestran ventaja clara de más días (Schoenfeld 2019, 10.1080/02640414.2018.1555906).
const TOPE_DIAS = { 'Máxima': 4, 'Primaria': 3, 'Secundaria': 2, 'Terciaria': 1, 'Mantenimiento': 1 };
// Días para un músculo, de los que le tocan: con al menos 2 series por sesión y sin pasar del tope de días de su prioridad.
// Conserva primero los que ya usa; si faltan, escoge los menos cargados y más separados. pico = series de su semana más alta.
const diasPara = (caben, prioridad, pico, carga, usa = []) => {
  const n = Math.min(caben.length, Math.max(1, Math.floor(pico / 2)), TOPE_DIAS[prioridad] || 1);
  const days = usa.filter(i => caben.includes(i)).slice(0, n);
  const gap = i => days.length ? Math.min(...days.map(d => Math.abs(d - i))) : 0;
  while (days.length < n) days.push(caben.filter(i => !days.includes(i)).sort((a, b) => carga[a] - carga[b] || gap(b) - gap(a) || a - b)[0]);
  return days.sort((a, b) => a - b);
};
// En qué días va cada músculo según el tipo de cada día.
const diasPorDivision = (types, groups, priorityOf, peak) => {
  const order = ['Máxima', 'Primaria', 'Secundaria', 'Terciaria', 'Mantenimiento'];
  const load = types.map(() => 0);
  const out = {};
  groups.slice().sort((a, b) => order.indexOf(priorityOf(a)) - order.indexOf(priorityOf(b))).forEach(g => {
    if (!peak[g]) { out[g] = []; return; }
    const days = diasPara(types.map((t, i) => i).filter(i => (TIPO_DIA[types[i]] || []).includes(g)), priorityOf(g), peak[g], load);
    repartirSeries(peak[g], days.length || 1).forEach((s, k) => { if (days[k] != null) load[days[k]] += s; });
    out[g] = days;
  });
  return out;
};
// Días donde suele ir cada grupo según el nombre de la sesión. Solo prellena; el coach lo cambia.
const diasSugeridos = (group, names) => {
  const piernas = ['Cuádriceps', 'Isquiotibiales', 'Glúteo', 'Pantorrilla', 'Aductores'].includes(group);
  const empuje = ['Pecho', 'Deltoide anterior', 'Deltoide lateral', 'Tríceps'].includes(group);
  const jalon = ['Espalda', 'Deltoide posterior', 'Bíceps'].includes(group);
  return names.map((raw, i) => {
    const n = (raw || '').toLowerCase();
    const hit = /^d[ií]a [a-f]$/.test(n) || /completo|full/.test(n) || piernas && /pierna|inferior/.test(n) || group === 'Glúteo' && /gl[uú]teo/.test(n) || (empuje || jalon) && /torso|superior/.test(n) || empuje && /empuje|push/.test(n) || jalon && /jal[oó]n|pull/.test(n) || group === 'Pecho' && /pecho/.test(n) || group === 'Espalda' && /espalda/.test(n) || group.startsWith('Deltoide') && /hombro/.test(n) || (group === 'Bíceps' || group === 'Tríceps') && /brazo/.test(n) || group === 'Abdomen' && /pierna|inferior/.test(n) || /prioridad/.test(n) || TIPO_DIA[/^anterior/.test(n) ? 'anterior' : /^posterior/.test(n) ? 'posterior' : 'libre'].includes(group);
    return hit ? i : -1;
  }).filter(i => i >= 0);
};
/* Reglas para mover el plan. Las usan la ventana "Prioridades y volumen" y la tabla de Dosificación, por eso el mismo cambio
   da lo mismo en los dos lados. `e` es un borrador { fases, pct, min, types, split, arr, rows } y rows[g] lleva la prioridad,
   las series con las que arranca, lo que sube por semana, su tope, sus días y su plan `m`. `ref` es el plan del que parte al
   mover el arranque: así + y − regresan al mismo lugar. */
const ORDEN_PRIORIDAD = Object.keys(VOL_PRIORITY);
const reglasDelPlan = ({ groups, ses, base, hoy }) => {
  const names = ses.map(s => s.name);
  const vacio = m => m.slice(hoy).every(f => !sumaFila(f));
  // Primera semana que se puede mover: la actual, o la que sigue si la actual es descarga.
  const semanaIni = e => { const i = e.fases.findIndex((f, k) => k >= hoy && !esSuave(f)); return i < 0 ? hoy : i; };
  const opciones = (e, r, mas) => ({ fases: e.fases, step: r.step, max: r.max, pct: e.pct, min: e.min, seguir: true, ...mas });
  const deTabla = (e, g, priority) => {
    const m = base[g], i0 = semanaIni(e);
    return { priority, step: pasoDe(m, i0, e.fases, VOL_FASES_DEFAULT[priority].step), max: Math.max(VOL_PRIORITY[priority].max, ...m.slice(i0).map(sumaFila)), start: sumaFila(m[i0]), days: ses.map((_, di) => di).filter(di => m.some((f, i) => i >= hoy && f[di] > 0)), m, ref: m, manual: false };
  };
  // Con cuántas series arranca una prioridad: el número que más llevan sus músculos. Si empatan o no tiene ninguno, el que
  // puso el coach, o lo sugerido: con Pecho en 2 y Bíceps en 1, Mantenimiento dice 2.
  const arranqueDe = (e, k) => {
    const idea = e.arr[k] || VOL_FASES_DEFAULT[k].start;
    const s = groups.filter(g => e.rows[g].priority === k && e.rows[g].start > 0).map(g => e.rows[g].start);
    return s.length ? moda(s, idea) : idea;
  };
  // Conserva los días que ya usa y agrega o quita según su prioridad, con al menos 2 series en cada uno.
  const escogerDias = (e, g, r) => {
    const i0 = semanaIni(e);
    const usa = e.split ? [] : r.days.slice().sort((a, b) => (r.m[i0][b] || 0) - (r.m[i0][a] || 0));
    const nombre = e.split ? [] : diasSugeridos(g, names);
    const caben = ses.map((_, di) => di).filter(di => e.types[di] !== 'deporte' && (usa.includes(di) || nombre.includes(di) || (TIPO_DIA[e.types[di]] || []).includes(g)));
    const carga = ses.map((_, di) => groups.reduce((a, x) => a + (x === g ? 0 : Math.max(...e.rows[x].m.map(f => f[di] || 0))), 0));
    return diasPara(caben, r.priority, Math.max(...progresionDesde(e.fases, i0, r.start, r)), carga, usa);
  };
  const conFormula = (e, r, mas) => { const m = cambiarSeries(r.m, semanaIni(e), { total: r.start }, opciones(e, r, { formula: true, usa: r.days, ...mas })); return { ...r, m, ref: m }; };
  const conInicio = (e, g, v) => {
    const r = { ...e.rows[g], start: v };
    if (v && !r.days.length) r.days = escogerDias(e, g, r);
    r.m = cambiarSeries(r.ref, semanaIni(e), { total: v }, opciones(e, r, vacio(r.ref) ? { usa: r.days } : null));
    return r;
  };
  // Toma el arranque de su prioridad nueva. Si sube de prioridad no le baja las series que ya llevaba.
  const conPrioridad = (e, g, k) => {
    if (k === '—') return deTabla(e, g, k);
    const r = e.rows[g], arranque = arranqueDe(e, k);
    const sube = ORDEN_PRIORIDAD.indexOf(k) < ORDEN_PRIORIDAD.indexOf(r.priority);
    const q = { ...r, priority: k, step: VOL_FASES_DEFAULT[k].step, max: VOL_PRIORITY[k].max, start: sube ? Math.max(arranque, Math.min(r.start, VOL_PRIORITY[k].max)) : arranque };
    if (!r.manual || !r.days.length) q.days = escogerDias(e, g, q);
    return conFormula(e, q, { deCero: true });
  };
  const conDias = (e, r, days, manual) => {
    const q = { ...r, days: days.slice().sort((a, b) => a - b), manual };
    if (!q.days.length) return q; // conserva su número hasta que elija otro día
    if (vacio(r.m)) return conFormula(e, q);
    const agrega = q.days.some(d => !r.days.includes(d));
    const m = r.m.map((f, i) => i < hoy ? f : moverSeries(agrega ? f.map(v => v == null ? null : 0) : f, sumaFila(f), q.days));
    return { ...q, m, ref: m };
  };
  const inicial = (fases, fasesHoy, prioridadDe) => {
    const e = { fases, pct: pctDescargaDe(groups.map(g => base[g]), fasesHoy), min: minDescarga(), types: ses.map(s => s.tipo === 'deporte' ? 'deporte' : tipoDeDia(s.name)), split: false, rename: false, arr: {}, rows: {} };
    groups.forEach(g => { e.rows[g] = deTabla(e, g, prioridadDe(g)); });
    return e;
  };
  return { vacio, semanaIni, opciones, arranqueDe, escogerDias, conFormula, conInicio, conPrioridad, conDias, inicial };
};
// "Pecho, Bíceps y Espalda"; con muchos, "Pecho, Bíceps, Espalda y 4 más"
const enLista = (l, n = 4) => l.length > n ? l.slice(0, n - 1).join(', ') + ' y ' + (l.length - n + 1) + ' más' : l.join(', ').replace(/, ([^,]*)$/, ' y $1');
window.CB_FASES = { fasesSugeridas, seriesPorFase, repartirSeries, ajustarSeries, rirDeSemana, rirPorCarga, repartirCargas, pctCargas, bloquesDe, leerFase, fasesConPaso, diasSugeridos, tipoDeDia, nombresPorTipo, diasPorDivision, cambiarSeries, moverSeries, filaDescarga, sigueFases };
const PHASE_GUIDELINE = {
  competitivo: 'Semana de COMPETENCIA -- patrón real de microciclo competitivo: Recuperación (1-2 días, tras el último estímulo fuerte) → Carga (1-2 días, el estímulo más exigente de la semana, lo más lejos posible de la competencia) → Pre-afinamiento (1-2 días, bajando volumen mientras se mantiene la intensidad) → Competencia. Acomoda los días más exigentes lejos de la fecha real del evento (Calendario) y deja los últimos 1-2 días como pre-afinamiento.'
};
/* ── Fase macro (capacidad/rendimiento/específico) -- Modelos de
   periodización y programación, Jay Ehrenstein/Apeks Performance Institute.
   Independiente de PHASES (microciclo introducción→acumulación→mantenimiento
   →descarga dentro de CADA bloque de capacidad o rendimiento). El coach la
   asigna a mano, igual que PHASES -- la app solo muestra la directriz. */
/* Dosis de pliométricos/balísticos (único par de pilares con rangos
   numéricos claros en el material): frecuencia (sesiones/semana),
   volumen por sesión (contactos/lanzamientos = series × repeticiones) y,
   para balísticos, un tope semanal explícito (<240). "Repeticiones" se
   guarda como texto libre (ej. "4-6") -- se parsea tomando el promedio de
   los números encontrados, que es una aproximación razonable para esta
   alerta, no un conteo exacto. */
const PERF_VOL_PILLARS = ['pliometria', 'balisticos'];
const PERF_FREQ_RANGE = {
  pliometria: { min: 2, max: 4 },
  balisticos: { min: 1, max: 4 }
};
const PERF_SESSION_RANGE = {
  pliometria: { min: 20, max: 60 },
  balisticos: { min: 50, max: 60 }
};
const PERF_WEEK_CAP = {
  balisticos: 240
};
/* Volumen INICIAL de referencia (material del usuario, "Entrenamiento de Fuerza
   y Potencia Parte 2" -- Jay Ehrenstein/Apeks): punto de partida, no el PERF_
   SESSION_RANGE de arriba (ese es el recomendado general ya usado en las
   alertas de Dosificación). Puramente informativo -- no hay un campo
   estructurado de "experiencia" en el expediente, así que se muestran las 3
   bandas completas y el coach elige cuál aplica a este atleta. */
const PLIO_VOLUME_BY_EXPERIENCE = [
  { label: 'Principiante (sin experiencia)', min: 80, max: 100 },
  { label: 'Intermedio (algo de experiencia)', min: 100, max: 120 },
  { label: 'Avanzado (considerable experiencia)', min: 120, max: 140 }
];
const POTENCIA_VOLUME_BY_MODALIDAD = [
  { label: 'Modalidad de un solo esfuerzo (ej. un salto, un lanzamiento)', min: 1, max: 2 },
  { label: 'Modalidad de esfuerzos múltiples (ej. arrancada, cargada, tirones)', min: 3, max: 5 }
];
function parseRepsAvg(reps) {
  if (!reps) return 0;
  const nums = String(reps).match(/\d+(\.\d+)?/g);
  if (!nums || !nums.length) return 0;
  const vals = nums.map(Number);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}
function pillarContactsForDay(day, pillar) {
  return day.exercises.filter(dx => dx.pillar === pillar).reduce((a, dx) => a + (dx.sets || 0) * parseRepsAvg(dx.reps), 0);
}
/* Aviso de dosis por sesión (pliométricos/balísticos) -- aparece en la
   tarjeta del día en Programa, igual de informativo que el resto (no
   bloquea nada). Rojo = más del rango recomendado, gris = menos (podría
   ser intencional, ej. sesión ligera), verde = dentro del rango. */
function renderDoseAlerts(day) {
  const rows = [];
  PERF_VOL_PILLARS.forEach(pillar => {
    const contacts = pillarContactsForDay(day, pillar);
    if (!contacts) return;
    const range = PERF_SESSION_RANGE[pillar];
    const label = pillar === 'pliometria' ? 'contactos' : 'lanzamientos';
    const estado = contacts < range.min ? 'bajo' : contacts > range.max ? 'alto' : 'ok';
    const bg = estado === 'alto' ? cbColors.red100 : estado === 'bajo' ? cbColors.zinc100 : cbColors.ok50;
    const color = estado === 'alto' ? cbColors.red700 : estado === 'bajo' ? cbColors.zinc500 : cbColors.ok700;
    const expTitle = pillar === 'pliometria' ? 'Volumen inicial por experiencia (contactos/sesión): ' + PLIO_VOLUME_BY_EXPERIENCE.map(e => e.label + ' ' + e.min + '-' + e.max).join(' · ') : undefined;
    rows.push(React.createElement("span", {
      key: pillar,
      title: expTitle,
      style: { fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 9999, background: bg, color: color, marginRight: 6 }
    }, PILLAR_LABEL[pillar] + ': ~' + Math.round(contacts) + ' ' + label + ' (recomendado ' + range.min + '-' + range.max + ')'));
  });
  const potenciaSeries = day.exercises.filter(dx => dx.pillar === 'potencia').reduce((a, dx) => a + (dx.sets || 0), 0);
  if (potenciaSeries) {
    rows.push(React.createElement("span", {
      key: 'potencia',
      title: POTENCIA_VOLUME_BY_MODALIDAD.map(m => m.label + ': ' + m.min + '-' + m.max + ' series').join(' · '),
      style: { fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 9999, background: cbColors.zinc100, color: cbColors.zinc500, marginRight: 6 }
    }, PILLAR_LABEL.potencia + ': ' + potenciaSeries + ' series (ref. 1-2 esfuerzo único · 3-5 esfuerzos múltiples)'));
  }
  if (!rows.length) return null;
  return React.createElement("div", { style: { marginBottom: 6 } }, rows);
}
const MACRO_FASE_OPTS = [
  ['', '— Sin asignar —'],
  ['capacidad', 'Capacidad'],
  ['rendimiento', 'Rendimiento'],
  ['especifico_fase1', 'Específico · Fase 1'],
  ['especifico_fase2', 'Específico · Fase 2'],
  ['especifico_fase3', 'Específico · Fase 3 (puesta a punto)'],
  ['transicion', 'Transición']
];
const MACRO_FASE_LABEL = {
  '': 'Sin asignar',
  capacidad: 'Capacidad',
  rendimiento: 'Rendimiento',
  especifico_fase1: 'Específico · Fase 1',
  especifico_fase2: 'Específico · Fase 2',
  especifico_fase3: 'Específico · Fase 3',
  transicion: 'Transición'
};
const MACRO_FASE_GUIDELINE = {
  capacidad: 'Periodo preparatorio de desarrollo, bloque de CAPACIDAD: pilares fisiológicos/neuromusculares generales, menor especificidad. Pliométricos de ciclo lento (control neuromuscular, absorción/tolerancia tisular) 2x/sem. Fuerza general empuje-jalón 3-4x/sem con estabilidad y rotación de tronco. Sistemas energéticos variados en circuito 4x/sem. Base aeróbica y potencia anaeróbica aláctica. Bloques de 2-6 semanas, estrategia de SATURACIÓN (acumular carga). Microciclo interno: introducción → acumulación (2-3 sem) → impacto/mantenimiento (1 sem) → descarga.',
  rendimiento: 'Periodo preparatorio de desarrollo, bloque de RENDIMIENTO: transferencia de fuerza a potencia/velocidad específica del deporte -- el atleta debe estar listo para las exigencias de un campamento. Pliométricos de ciclo rápido y reactivos (incl. unilateral) 2-3x/sem. Fuerza con restricciones técnicas específicas al deporte (cuerpo completo) 3-4x/sem. Sistemas energéticos con mayor especificidad 4x/sem. Fuerza-velocidad, velocidad-fuerza, recuperación oxidativa. Bloques de 2-6 semanas, estrategia de RECUPERACIÓN (bajar fatiga). Se cicla indefinidamente con Capacidad (1-3 bloques) hasta 8-14 semanas antes de la fecha de competencia, momento en que se transiciona al periodo específico.',
  especifico_fase1: 'Periodo específico de adaptación, FASE 1 -- Resistencia específica (8-14 semanas antes del evento). Acondicionamiento: umbral anaeróbico/potencia anaeróbica láctica, capacidad anaeróbica, recuperación glucolítica. Fuerza: resistencia a la fuerza específica. Complementa -- no sustituye -- el trabajo técnico/táctico del deporte. Considerar periodización diariamente ondulada (rotar énfasis potencia/resistencia-fuerza/fuerza máxima entre sesiones, ver guía de sesión en Programa).',
  especifico_fase2: 'Periodo específico de adaptación, FASE 2 -- Velocidad y potencia específica (6-8 semanas antes del evento). Énfasis neuromuscular: potencia máxima, velocidad máxima, potencia anaeróbica máxima, capacidad anaeróbica láctica. Pliométricos a esfuerzos máximos de explosividad (multi-plano), usualmente en días de sparring. Fuerza: modalidades de contraste fuerza/potencia, cuerpo completo.',
  especifico_fase3: 'Periodo específico de adaptación, FASE 3 -- Puesta a punto / taper (últimos 7-14 días antes del evento). Reducir volumen de entrenamiento 30-60%, sesiones reducidas ~1/3. Eliminar entrenamiento de fuerza pesado. Mantener potencia máxima y potencia anaeróbica máxima (pliométricos/lanzamientos con 10-20% menos volumen que fases 1-2). Cardio de baja intensidad acorde al corte de peso. Prioridad: llegar fresco al evento, no la fatiga de entrenar.',
  transicion: 'Periodo de TRANSICIÓN: el enlace entre este macrociclo y el siguiente. Se usa justo después de una competencia -- induce la recuperación del estrés de entrenamiento y de lesiones acumuladas. Reducción sustancial del volumen e intensidad, solo lo necesario para mantener las capacidades físicas básicas (no busca progreso, busca recuperar). Dura típicamente 2-6 semanas. Al terminar, se reinicia el ciclo con un nuevo bloque de Capacidad.'
};
/* ── Alerta de taper (material del usuario "Periodización - Estrategias de
   planificación", Jay Ehrenstein/Apeks): puramente informativo, se activa
   solo por la fecha ya guardada en sport_events -- nunca reduce series/
   carga solo, nunca escribe nada. Ventana de 1-4 semanas antes del evento
   (8-14 días es lo más típico según la fuente) -- fuera de esa ventana no
   se muestra nada. Complementa (no repite) la directriz ya escrita a mano
   en MACRO_FASE_GUIDELINE.especifico_fase3 para quien SÍ marcó esa semana
   como tal -- esta alerta aparece aunque la semana no tenga macro_fase
   asignada todavía, para avisar con tiempo. */
const TAPER_GENERAL_GUIDE = 'Reduce el volumen de entrenamiento 41-60% respecto al previo al taper (hasta 60-90% si el atleta llega muy fatigado de antes). Mantén la intensidad moderada-alta -- no la bajes. Mantén la frecuencia de sesiones en ≥80% de la previa. Duración típica 1-4 semanas, siendo 8-14 días lo más usado.';
const TAPER_TYPE_GUIDE = {
  escalonado: 'Escalonado: recorte inmediato y grande de volumen (50-80% menos) de golpe, sostenido hasta el evento.',
  lineal: 'Lineal: el volumen baja de forma gradual y estable semana a semana.',
  exponencial_lenta: 'Exponencial lenta: baja rápido al inicio y luego se estabiliza -- mantiene intensidad/frecuencia altas más tiempo (la más usada por defecto).',
  exponencial_rapida: 'Exponencial rápida: baja aún más rápido -- útil si el atleta llega muy fatigado y hay que disipar carga con urgencia.'
};
const daysUntil = dateIso => Math.round((new Date(dateIso + 'T00:00:00') - new Date(CB.TODAY + 'T00:00:00')) / 86400000);
/* Calculadora de taper (exercise editor): reduce SOLO las series del
   ejercicio que ya tiene el coach cargadas, según cuántos días faltan para
   el evento -- no inventa un %1RM nuevo por semana (las tablas del material
   son un ejemplo ilustrativo de un solo ejercicio a lo largo de 9-10
   semanas, no una curva genérica aplicable a cualquier programa). Usa
   directamente el rango real de TAPER_GENERAL_GUIDE (reducir volumen
   41-60%, hasta 60-90% si llega muy fatigado) escalado por cercanía al
   evento -- entre más cerca, mayor reducción, llegando al rango completo
   en la última semana. Un solo clic, el coach puede seguir ajustando a
   mano después -- no es idempotente a propósito (como PILLAR_SET_REP). */
const TAPER_SET_REDUCTION_BY_WEEKS_OUT = { 4: 0.10, 3: 0.25, 2: 0.40, 1: 0.50, 0: 0.50 };
/* ── Modelo de planificación (nivel programa completo) -- documenta cuál de
   los 3 modelos del material se está siguiendo. El coach lo marca a mano;
   es puramente informativo, no cambia qué fases puede elegir en
   MacroFaseCard ni calcula nada solo. */
const MODEL_OPTS = [
  ['', '— Sin asignar —'],
  ['tradicional', 'Tradicional'],
  ['corto_plazo', 'Combate a corto plazo'],
  ['alto_rendimiento', 'Alto rendimiento']
];
const MODEL_GUIDELINE = {
  tradicional: 'Modelo TRADICIONAL: capacidad → rendimiento → periodo específico de adaptación, cada etapa una sola vez y en secuencia. Usar exclusivamente con atletas de menor desarrollo de capacidades físicas y/o con evento competitivo establecido con tiempo significativo. Periodización secuencial: intervalos de tiempo específicos enfocados a metas delimitadas, con incremento de intensidad concurrente a reducción de volumen.',
  corto_plazo: 'Modelo de COMBATE A CORTO PLAZO: no hay tiempo para bloques secuenciales de capacidad/rendimiento -- se entra directo al periodo preparatorio de desarrollo con periodización diariamente ondulada (rotar énfasis potencia/resistencia-fuerza/fuerza máxima entre sesiones) seguido del periodo específico de adaptación. Usar cuando el aviso del combate es corto.',
  alto_rendimiento: 'Modelo de ALTO RENDIMIENTO: cicla capacidad ↔ rendimiento de forma indefinida (1-3 bloques de 2-6 semanas cada uno) durante el periodo preparatorio de desarrollo, fuera de campamento, hasta 8-14 semanas antes de la fecha de competencia acordada -- ahí se transiciona al periodo específico de adaptación (fases 1-2-3). Es el modelo más completo, para atletas ya desarrollados sin evento inmediato.'
};
const LEVELS = {
  P: 'Principiante',
  I: 'Intermedio',
  A: 'Avanzado'
};
const LOAD_PRESET = {
  pesada: {
    reps: '5–10',
    rir: 4
  },
  moderada: {
    reps: '10–15',
    rir: 3
  },
  ligera: {
    reps: '15–20',
    rir: 2
  }
};
const LOAD_LABEL = {
  pesada: 'Pesada',
  moderada: 'Moderada',
  ligera: 'Ligera'
};
const loadOf = ex => ex && ex.load || 'moderada';
/* ── Alto rendimiento: pilares (ortogonal al grupo muscular de hipertrofia) ── */
const GOAL_OPTS = [{
  id: 'hipertrofia',
  label: CB_PERFILES.hipertrofia.nombre,
  sub: 'Series por músculo, carga, RIR y RPE',
  icon: 'entreno',
  color: cbColors.ok700,
  bg: cbColors.ok50
}, {
  id: 'rendimiento',
  label: 'Alto rendimiento',
  sub: 'Movilidad, potencia, fuerza, sistemas energéticos…',
  icon: 'rayo',
  color: cbColors.violet600,
  bg: cbColors.violet100
}, {
  id: 'hibrido',
  label: 'Híbrido',
  sub: 'Unos días hipertrofia, otros preparación física',
  icon: 'cambiar',
  color: cbColors.amber700,
  bg: cbColors.amber100
}];
// Programas "híbrido" tienen acceso a AMBOS juegos de herramientas
// (Dosificación por grupo muscular Y pilares/rol de rendimiento) para que
// el coach evalúe, día por día y ejercicio por ejercicio, cuál usar --
// no hay un modo fijo por día, el pilar de cada ejercicio ya es individual.
const showsPerfTools = program => program.goal === 'rendimiento' || program.goal === 'hibrido';
// Para híbrido, el modelo de rendimiento (pilar/rol/presupuesto/escalera)
// solo se muestra en los días que el coach marcó como "preparación física"
// en Calendario -- si todavía no se ha marcado nada, Programa se ve como
// hipertrofia normal en vez de mostrar el modelo de rendimiento en los 7 días.
const dayShowsPerf = cbDiaRendimiento; // la misma regla que usa la app del paciente
const PILLAR_ORDER = ['calidad_tejido', 'movilidad', 'activacion', 'core', 'balance', 'pliometria', 'balisticos', 'potencia', 'fuerza', 'accesorios', 'hipertrofia', 'sistemas_energeticos', 'recuperacion', 'estiramientos'];
/* Componentes de la sesión (C1-C7, documento del usuario "Componentes de la
   sesión de entrenamiento"): agrupa los pilares existentes en el orden real
   en que debe fluir una sesión de Alto rendimiento/híbrido. hipertrofia
   queda fuera a propósito -- es el sistema de grupo muscular aparte, no
   forma parte de esta estructura. Puramente informativo (encabezados
   visuales), el coach sigue ordenando/editando los ejercicios igual que
   siempre. */
const SESSION_BLOCK_OF_PILLAR = {
  calidad_tejido: { id: 'C1', label: 'Calidad de tejido' },
  activacion: { id: 'C2', label: 'Activación' },
  core: { id: 'C2', label: 'Activación' },
  balance: { id: 'C2', label: 'Activación' },
  movilidad: { id: 'C3', label: 'Movilidad' },
  pliometria: { id: 'C4', label: 'Potencia' },
  balisticos: { id: 'C4', label: 'Potencia' },
  potencia: { id: 'C5', label: 'Fuerza' },
  fuerza: { id: 'C5', label: 'Fuerza' },
  accesorios: { id: 'C5', label: 'Fuerza' },
  sistemas_energeticos: { id: 'C6', label: 'Sistemas energéticos' },
  recuperacion: { id: 'C7', label: 'Recuperación' },
  estiramientos: { id: 'C7', label: 'Recuperación' }
};
// Botones rápidos de "agregar varios" por bloque (misma lógica del botón
// "🔥 Calentamiento" pero para el bloque principal) -- uno por cada bloque de
// SESSION_BLOCK_OF_PILLAR, EXCEPTO C5 Fuerza (ya tiene sus propios botones de
// rol -- Fundamental/Suplementario/Accesorio mayor/Accesorio secundario).
const PILLAR_QUICK_GROUPS = (() => {
  const byBlock = {};
  Object.keys(SESSION_BLOCK_OF_PILLAR).forEach(pillar => {
    const blk = SESSION_BLOCK_OF_PILLAR[pillar];
    if (blk.id === 'C5') return;
    (byBlock[blk.id] = byBlock[blk.id] || { id: blk.id, label: blk.label, pillars: [] }).pillars.push(pillar);
  });
  return Object.values(byBlock).sort((a, b) => a.id.localeCompare(b.id));
})();
// Bloques que además del botón "+ agregar varios" tienen botón 📋 "duplicar todo el bloque
// a otra sesión" (mismo mecanismo que ya existía solo para calentamiento) -- Activación (C2),
// Movilidad (C3) y Potencia (C4), a petición del usuario.
const DUPLICABLE_BLOCK_IDS = ['C2', 'C3', 'C4'];
const NO_RIR_PILLARS = ['movilidad', 'activacion', 'core', 'balance'];
/* ── Dosificación por combate: presupuesto de ejercicios (no volumen) ── */
/* Basado en el documento real del usuario ("Sistema de programación -
   Atletas de combate", pestaña Niveles): C5 Fuerza clasifica cada ejercicio
   en 4 clases, no 3. Potencia/Balísticos/Pliométricos también entran cuando
   se usan como movimiento compuesto de sesión completa (ej. "Swing",
   "Tirón colgado") -- por eso se cuentan igual que fuerza/accesorios. */
const COUNTABLE_PILLARS = ['fuerza', 'potencia', 'accesorios', 'hipertrofia', 'pliometria', 'balisticos'];
const ROLE_ORDER = ['fundamental', 'suplemental', 'asistencia_mayor', 'asistencia_secundaria'];
const ROLE_LABEL = {
  fundamental: 'Fundamental',
  suplemental: 'Suplemental',
  asistencia_mayor: 'Asistencia mayor',
  asistencia_secundaria: 'Asistencia secundaria'
};
/* Plantilla sugerida (editable) -- se agranda el total de ejercicios
   agregando más asistencia, igual que en la escalera de 7 niveles real. */
const ROLE_TEMPLATE = {
  3: { fundamental: 1, suplemental: 1, asistencia_mayor: 1, asistencia_secundaria: 0 },
  5: { fundamental: 1, suplemental: 2, asistencia_mayor: 1, asistencia_secundaria: 1 },
  7: { fundamental: 1, suplemental: 2, asistencia_mayor: 2, asistencia_secundaria: 2 }
};
/* Escalera real de 7 niveles (pestaña "Niveles" del documento del usuario):
   para cada semana de 3 o 4 días, qué REGIÓN (Completo/Inferior/Superior)
   y qué CLASE le toca a cada nivel (1-7), por posición del día (Día I, II...).
   Guía de referencia -- no auto-asigna ejercicios, el coach sigue elige. */
const NIVEL_LADDER = {
  2: [
    { nivel: 1, region: ['Completo', 'Completo'], clase: 'Fundamental' },
    { nivel: 2, region: ['Inferior', 'Inferior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 3, region: ['Superior', 'Superior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 4, region: ['Completo', 'Completo'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 5, region: ['Inferior', 'Inferior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 6, region: ['Superior', 'Superior'], clase: 'Asistencia mayor o secundaria' },
    { nivel: 7, region: ['Completo', 'Completo'], clase: 'Asistencia mayor o secundaria' }
  ],
  5: [
    { nivel: 1, region: ['Completo', 'Inferior', 'Completo', 'Superior', 'Completo'], clase: 'Fundamental' },
    { nivel: 2, region: ['Inferior', 'Superior', 'Inferior', 'Completo', 'Inferior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 3, region: ['Superior', 'Completo', 'Superior', 'Inferior', 'Superior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 4, region: ['Completo', 'Inferior', 'Completo', 'Superior', 'Completo'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 5, region: ['Inferior', 'Superior', 'Inferior', 'Completo', 'Inferior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 6, region: ['Superior', 'Completo', 'Superior', 'Inferior', 'Superior'], clase: 'Asistencia mayor o secundaria' },
    { nivel: 7, region: ['Completo', 'Inferior', 'Completo', 'Superior', 'Completo'], clase: 'Asistencia mayor o secundaria' }
  ],
  3: [
    { nivel: 1, region: ['Completo', 'Inferior', 'Superior'], clase: 'Fundamental' },
    { nivel: 2, region: ['Inferior', 'Superior', 'Completo'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 3, region: ['Superior', 'Completo', 'Inferior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 4, region: ['Completo', 'Inferior', 'Superior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 5, region: ['Inferior', 'Superior', 'Completo'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 6, region: ['Superior', 'Completo', 'Inferior'], clase: 'Asistencia mayor o secundaria' },
    { nivel: 7, region: ['Completo', 'Inferior', 'Superior'], clase: 'Asistencia mayor o secundaria' }
  ],
  4: [
    { nivel: 1, region: ['Completo', 'Inferior', 'Completo', 'Superior'], clase: 'Fundamental o suplemental' },
    { nivel: 2, region: ['Inferior', 'Superior', 'Inferior', 'Completo'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 3, region: ['Superior', 'Completo', 'Superior', 'Inferior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 4, region: ['Completo', 'Inferior', 'Completo', 'Superior'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 5, region: ['Inferior', 'Superior', 'Inferior', 'Completo'], clase: 'Suplemental o asistencia mayor' },
    { nivel: 6, region: ['Superior', 'Completo', 'Superior', 'Inferior'], clase: 'Asistencia secundaria' },
    { nivel: 7, region: ['Completo', 'Inferior', 'Completo', 'Superior'], clase: 'Asistencia secundaria' }
  ]
};
/* Movimiento sugerido por nivel, según el TIPO de sesión de ese día esa semana
   (mismo documento, pestaña "Niveles" -- tablas "Sesión Cuerpo Completo/
   Inferior/Superior"). El tipo de sesión de un día es la región que le toca
   al nivel 1 (el Fundamental) ese día esa semana -- ya la calcula ladderFor().
   Puramente informativo, el coach sigue eligiendo el ejercicio real. */
const NIVEL_MOVIMIENTO = {
  Completo: [
    'Fundamental',
    'Bilateral estático',
    'Horizontal o vertical - balance',
    'Extensión bilateral, unilateral y/o hibrido',
    'Horizontal, vertical o hibrido unilateral (H a V o V a H) opuesto a nivel 4 de sesión Inferior',
    'Extensión o flexión del codo, muñeca',
    'Movimiento unilateral con mancuerna o pesa rusa'
  ],
  Inferior: [
    'Fundamental',
    'Horizontal o vertical - balance',
    'Por arriba de la cabeza, extensión o hibrido CP/CP, CP/CI, CI/CP',
    'Horizontal, vertical o hibrido (H a V o V a H)',
    'Horizontal o vertical - balance',
    'Movimiento unilateral con mancuerna o pesa rusa',
    'Extensión o flexión cadera, rodilla, tobillo'
  ],
  Superior: [
    'Fundamental',
    'Jalón y recepción bilateral, jerk (opción unilateral), o extensión bilateral',
    'Bi o unilateral estático, vertical u horizontal',
    'Horizontal o vertical - balance',
    'Cualquier variante unilateral',
    'Extensión o flexión cadera, rodilla, tobillo',
    'Rotación del hombro'
  ]
};
/* Categorías de movimiento por región (mismo documento, "Categorías de
   Movimiento") -- catálogo de referencia para elegir QUÉ TIPO de ejercicio
   buscar en cada región de la escalera de niveles. Puramente informativo,
   el coach sigue eligiendo el ejercicio real del catálogo. */
const MOVEMENT_CATEGORIES = {
  Completo: [
    { categoria: 'Jalón · completo y recepción', ejemplos: 'Hang clean, Power snatch' },
    { categoria: 'Jalón · unilateral', ejemplos: 'Split clean' },
    { categoria: 'Jalón · extensión', ejemplos: 'Peso muerto, Jalón de potencia' },
    { categoria: 'Empuje', ejemplos: 'Push press, Push press con mancuerna' },
    { categoria: 'Empuje · unilateral', ejemplos: 'Push press a una sola mano' },
    { categoria: 'Empuje · jerks', ejemplos: 'Split jerk, Push jerk' },
    { categoria: 'Híbridos', ejemplos: 'Hang clean/jerk, Snatch/overhead squat' }
  ],
  Inferior: [
    { categoria: 'Estático · bilateral', ejemplos: 'Sentadilla trasera' },
    { categoria: 'Estático · unilateral', ejemplos: 'Sentadilla split' },
    { categoria: 'Horizontal (al frente/atrás)', ejemplos: 'Desplante lateral, desplante transversal' },
    { categoria: 'Vertical (arriba/abajo, step up)', ejemplos: 'Step up lateral, step up transversal' },
    { categoria: 'Cadena posterior · rodilla flexionada', ejemplos: 'GHR' },
    { categoria: 'Cadena posterior · rodilla extendida', ejemplos: 'Extensión de cadera' },
    { categoria: 'Flexión de rodilla', ejemplos: '' },
    { categoria: 'Extensión de rodilla', ejemplos: '' },
    { categoria: 'Híbrido', ejemplos: 'Reverencia con barra/sentadilla trasera, sentadilla frontal/push press' }
  ],
  Superior: [
    { categoria: 'Horizontal · empuje', ejemplos: 'Press de banca (bilateral), press de banca inclinado con mancuerna (unilateral)' },
    { categoria: 'Horizontal · jalón', ejemplos: 'Remo invertido (bilateral), remo a un solo brazo (unilateral)' },
    { categoria: 'Vertical · empuje', ejemplos: 'Press de hombro con barra (bilateral), press de hombro con mancuerna (unilateral)' },
    { categoria: 'Vertical · jalón', ejemplos: 'Dominada (bilateral), pull down a un solo brazo (unilateral)' },
    { categoria: 'Extensión', ejemplos: 'Push down (bilateral), extensión de tríceps con mancuerna (unilateral)' },
    { categoria: 'Flexión', ejemplos: 'Curl de bíceps con barra (bilateral), curl de bíceps con mancuerna (unilateral)' },
    { categoria: 'Rotación de hombro', ejemplos: 'Rotación externa con banda, rotación interna con banda' },
    { categoria: 'Híbrido', ejemplos: 'Press de hombro/overhead squat, remo al mentón/press de hombro' }
  ]
};
function renderMovementCategories(ladder) {
  const regions = [];
  ladder.forEach(row => { if (!regions.includes(row.region)) regions.push(row.region); });
  const blocks = regions.map(region => {
    const cats = MOVEMENT_CATEGORIES[region] || [];
    const rows = [];
    cats.forEach((c, i) => {
      const text = c.ejemplos ? (c.categoria + ': ' + c.ejemplos) : c.categoria;
      rows.push(React.createElement("div", {
        key: i,
        style: { fontSize: 10.5, color: cbColors.zinc600, marginBottom: 1 }
      }, text));
    });
    const header = React.createElement("div", {
      key: 'h',
      style: { fontSize: 10.5, fontWeight: 700, color: cbColors.zinc500, marginBottom: 2 }
    }, region);
    return React.createElement("div", {
      key: region,
      style: { marginTop: 6 }
    }, [header].concat(rows));
  });
  return React.createElement("div", { key: 'cats-panel' }, blocks);
}
const PILLAR_LABEL = {
  calidad_tejido: 'Calidad de tejido',
  movilidad: 'Movilidad',
  activacion: 'Activación',
  core: 'Core',
  balance: 'Balance',
  pliometria: 'Pliométricos',
  balisticos: 'Balísticos',
  potencia: 'Potencia',
  fuerza: 'Fuerza',
  accesorios: 'Accesorios',
  hipertrofia: 'Hipertrofia',
  sistemas_energeticos: 'Sistemas energéticos',
  recuperacion: 'Recuperación',
  estiramientos: 'Estiramientos'
};
const pillarOf = ex => ex && ex.pillar || 'hipertrofia';
/* Directrices por pilar (material del usuario, capítulos C2-Activación,
   C3-Movilidad, C4-Potencia -- pelota medicinal y saltos). Mismo patrón que
   ENERGY_GUIDE más abajo: puramente informativo junto al selector de pilar,
   no cambia nada solo. */
const PILLAR_GUIDELINE = {
  movilidad: 'Fundamento: desarrollo de la movilidad en distintas posiciones de estabilidad. Rango de movimiento ↔ rango de control. Progresión sugerida: tobillo → cuádriceps → isquiosurales → cadera → torácica → glenohumeral. 1-2 series, 6-8 repeticiones, pausas de 1-3s en posición de elongación, baja intensidad. Considerar áreas de dificultad/lesión y relevancia técnico-deportiva -- se puede trabajar en circuito.',
  activacion: 'Patrones: escapular (retracción/rotación I-E) → tronco (anti-extensión/anti-rotación/anti-flexión lateral) → glúteo (extensión/rotación I-E/abducción). Fijación proximal, transferencia energética, estabilidad. 1-3 series, 8-20 repeticiones, 15-30s, baja intensidad -- es el movimiento fundamental de la sesión.',
  balisticos: 'Fundamento: control, absorción y transferencia energética. Lanzamientos (pelota medicinal / slam ball): postura (arrodillado/semi-arrodillado/base/split/unilateral) × dirección (lineal/rotación perpendicular/rotación paralela) × iniciación (fija/contramovimiento/continua) × carga (fija con pelota medicinal o reactiva con slam ball). 1-4x/semana, 50-60 lanzamientos por sesión (<240/semana), 1-3 series x 8-10 repeticiones, 3-5 posturas, 1-2 iniciaciones y 1-2 direcciones por sesión. Cuidar trabajo técnico-deportivo, área de trabajo, reactividad y posición de inicio.',
  pliometria: 'Tipos de salto: Jump (despegue de ambos pies a uno o dos pies), Bound (despegue de un pie al opuesto), Hop (despegue de un pie al mismo pie). Dirección lineal/lateral/rotacional (vertical = buscar altura, horizontal = buscar distancia). Iniciación de menor a mayor intensidad: fijo → contramovimiento → doble contacto → continuo. Frecuencia 2-4x/semana, volumen 20-60 contactos/sesión, 2-3 series x 4-6 repeticiones, variando 2-4 tipos de movimiento, 1-2 direcciones y 2-3 iniciaciones por sesión.',
  fuerza: 'Clasificación en 4 clases (C5 Fuerza, "Sistema de programación - Atletas de combate"): Fundamental = mayor fuerza/potencia/velocidad que el atleta puede expresar, compuesto, bilateral. Suplementario = compuesto, bilateral, capacidad moderada (normalmente variante del fundamental). Accesorio mayor = compuesto, bilateral o unilateral, capacidad baja. Accesorio secundario = aislado, bilateral o unilateral, capacidad baja. El presupuesto por clase según la semana ya lo marca la escalera de 7 niveles en la tarjeta de cada día (región Completo/Inferior/Superior). Marca la clase de este ejercicio en el campo "Rol" de abajo.',
  potencia: 'Movimientos derivados de levantamiento olímpico (arrancada, cargada, tirones y sus variantes). Volumen según modalidad: 1-2 series si es de un solo esfuerzo (ej. un salto cargado, un lanzamiento), 3-5 series si es de esfuerzos múltiples/repetidos (ej. series de arrancada o cargada). Prioriza calidad técnica sobre fatiga -- suele ir al inicio de la sesión, antes de fuerza máxima. Puedes usar la calculadora de periodización de abajo para sugerir %1RM/carga según la semana del bloque.'
};
/* Sub-directriz por bloque Capacidad/Rendimiento (misma tabla "Periodo
   preparatorio de desarrollo" que ya alimenta MACRO_FASE_GUIDELINE,
   fila por pilar en vez de resumen general) -- se muestra ADEMÁS de
   PILLAR_GUIDELINE cuando la semana ya tiene macro_fase asignada. Solo
   capacidad/rendimiento tienen esta fila a nivel pilar en el material (los
   específico_faseN y transición no desglosan por pilar). Puramente
   informativo -- pliométricos/balísticos no se pueden filtrar por catálogo
   (sin esa sub-etiqueta todavía), así que es texto, no un botón de
   sugerencia como en fuerza/potencia o sistemas energéticos. */
const MACRO_FASE_PILLAR_GUIDE = {
  pliometria: {
    capacidad: 'Bloque CAPACIDAD (2x/sem): medios de ciclo de estiramiento LENTOS, enfatizados al control neuromuscular y a la absorción/tolerancia de los tejidos.',
    rendimiento: 'Bloque RENDIMIENTO (2-3x/sem): medios de ciclo de estiramiento RÁPIDOS por contactos moderados -- integra cargas de estiramiento, reactividad, movimientos continuos y variantes a una sola pierna.'
  },
  balisticos: {
    capacidad: 'Bloque CAPACIDAD (2x/sem): énfasis a la estabilidad y absorción desde distintas y múltiples posiciones.',
    rendimiento: 'Bloque RENDIMIENTO (2x/sem): énfasis a la estabilidad en contra de velocidades aumentadas y propulsión -- lanzamientos mixtos, más reactividad, considera trabajo en pareja.'
  },
  fuerza: {
    capacidad: 'Bloque CAPACIDAD (3-4x/sem): configuraciones de empuje-jalón con intensidad relativa a la meta principal -- integra trabajo de estabilidad y rotación de tronco.',
    rendimiento: 'Bloque RENDIMIENTO (3-4x/sem): configuración de cuerpo completo (compuestos/hídridos) con restricciones técnicas de ejecución establecidas por la especificidad del deporte.'
  }
};
/* Series/reps sugeridos por pilar (mismas directrices de PILLAR_GUIDELINE,
   resumidas a un valor concreto para precargar el formulario). "Series" es
   un número único en el formulario -- se eligió un valor representativo
   del rango cuando la directriz es un rango (ej. 1-2 series -> 2). El
   coach hace clic en "Usar sugerido" para llenarlo; nunca se precarga
   solo. Fuerza no tiene series/reps fijos (depende de la clase/rol), se
   deja fuera. */
const PILLAR_SET_REP = {
  movilidad: { sets: 2, reps: '6-8' },
  activacion: { sets: 2, reps: '8-20' },
  balisticos: { sets: 2, reps: '8-10' },
  pliometria: { sets: 3, reps: '4-6' }
};
/* Calculadora de periodización (material del usuario, "Entrenamiento de Fuerza y
   Potencia Parte 1" -- Jay Ehrenstein/Apeks): 3 modelos de 9 semanas, cada uno con
   series/reps/%1RM por semana. El coach elige modelo + aplica a la semana actual
   del programa; el %1RM se multiplica por el mejor e1RM (Epley) que el paciente ya
   tiene registrado para ESE ejercicio (bestE1rmByExercise) para sugerir un peso en
   kg. Es una sugerencia que el coach aplica con un clic a sets/reps/weightRef --
   nunca se autocompletan las 9 semanas solas (ver duplicateWarmupBlock/"Clonar a
   las semanas siguientes" -- el usuario ya rechazó la progresión 100% automática).
   La semana 5 de "Lineal tradicional" se deja sin %1RM a propósito: la fuente
   original no trae ese dato (probable semana de descarga sin porcentaje definido).
   Solo aplica a pilares que se cargan como %1RM de barra (fuerza/potencia/
   accesorios) -- ver PERIODIZATION_PILLARS. */
const PERIODIZATION_MODELS = {
  lineal_tradicional: {
    label: 'Lineal tradicional',
    weeks: [{ sets: 4, reps: 10, pct: 65 }, { sets: 4, reps: 10, pct: 66 }, { sets: 3, reps: 8, pct: 75 }, { sets: 3, reps: 8, pct: 75 }, { sets: 3, reps: 6, pct: null }, { sets: 3, reps: 6, pct: 82 }, { sets: 3, reps: 5, pct: 84 }, { sets: 3, reps: 5, pct: 86 }, { sets: 3, reps: 3, pct: 92, test: true }]
  },
  lineal_bloque: {
    label: 'Lineal en bloque',
    weeks: [{ sets: 4, reps: 10, pct: 63 }, { sets: 4, reps: 10, pct: 66 }, { sets: 4, reps: 10, pct: 69 }, { sets: 5, reps: 5, pct: 78 }, { sets: 4, reps: 5, pct: 81 }, { sets: 3, reps: 5, pct: 84 }, { sets: 3, reps: 3, pct: 90 }, { sets: 2, reps: 3, pct: 93 }, { sets: null, reps: null, pct: null, test: true }]
  },
  ondulado: {
    label: 'Ondulado',
    weeks: [{ sets: 4, reps: 10, pct: 63 }, { sets: 4, reps: 10, pct: 66 }, { sets: 3, reps: 5, pct: 80 }, { sets: 3, reps: 5, pct: 83 }, { sets: 4, reps: 7, pct: 72 }, { sets: 4, reps: 7, pct: 75 }, { sets: 3, reps: 3, pct: 90 }, { sets: 2, reps: 3, pct: 93 }, { sets: null, reps: null, pct: null, test: true }]
  }
};
const PERIODIZATION_PILLARS = ['fuerza', 'potencia', 'accesorios'];
// Redondea al incremento de disco más práctico para cargar en barra (2.5 kg).
const roundToPlate = kg => Math.round(kg / 2.5) * 2.5;
const VELOCITY_ZONE_LABEL = {
  velocidad: 'Velocidad',
  potencia_velocidad: 'Potencia-Velocidad',
  potencia: 'Potencia'
};
const ZONE_LEVEL_LABEL = {
  general: 'General',
  especifico: 'Espec\xEDfico',
  rendimiento: 'Rendimiento'
};
/* Sistemas energéticos reales (Sesión 4 del curso de prep. física del
   usuario): 3 sistemas × 2 cualidades, con guía de referencia (duración e
   intensidad típicas) -- no obliga nada, es solo para orientar al coach. */
const ENERGY_SYSTEM_ORDER = ['alactico', 'lactico', 'aerobico'];
const ENERGY_SYSTEM_LABEL = {
  alactico: 'Aláctico (fosfato)',
  lactico: 'Láctico (glucolítico)',
  aerobico: 'Aeróbico (oxidativo)'
};
const ENERGY_QUALITY_ORDER = ['potencia', 'capacidad'];
const ENERGY_QUALITY_LABEL = {
  potencia: 'Potencia',
  capacidad: 'Capacidad'
};
/* Sugerencias por bloque de periodización macro (Capacidad/Rendimiento,
   material del usuario "Modelo de periodización de alto rendimiento" y
   "Periodo preparatorio de desarrollo" -- ver MACRO_FASE_GUIDELINE para el
   texto completo del bloque). Capacidad = fuerza máxima/hipertrofia límite,
   sin zona de velocidad (usa la calculadora %1RM de PERIODIZATION_MODELS en
   su lugar). Rendimiento = transferencia a fuerza-velocidad/potencia
   máxima/velocidad-fuerza -- mapeado a las 3 zonas reales de
   `velocity_zones` (no hay una zona "fuerza-velocidad" separada en la
   fuente, así que se usa la más cercana al extremo de fuerza/velocidad de
   cada una). Solo botones de sugerencia -- nunca se preseleccionan solos,
   el coach sigue eligiendo con un clic como en la calculadora de
   periodización. */
const MACRO_FASE_VELOCITY_SUGGESTIONS = {
  capacidad: [{ label: 'Fuerza máxima (sin zona de velocidad)', velocityZone: null, zoneLevel: null }],
  rendimiento: [{ label: 'Fuerza-velocidad', velocityZone: 'potencia', zoneLevel: 'rendimiento' }, { label: 'Potencia máxima', velocityZone: 'potencia_velocidad', zoneLevel: 'rendimiento' }, { label: 'Velocidad-fuerza', velocityZone: 'velocidad', zoneLevel: 'rendimiento' }]
};
const MACRO_FASE_ENERGY_SUGGESTIONS = {
  capacidad: [{ label: 'Capacidad aeróbica', energySystem: 'aerobico', energyQuality: 'capacidad' }, { label: 'Potencia anaeróbica aláctica', energySystem: 'alactico', energyQuality: 'potencia' }],
  rendimiento: [{ label: 'Potencia anaeróbica aláctica', energySystem: 'alactico', energyQuality: 'potencia' }, { label: 'Capacidad anaeróbica láctica', energySystem: 'lactico', energyQuality: 'capacidad' }]
};
const energySummary = dx => {
  const parts = [];
  if (dx.energySystem) parts.push(ENERGY_SYSTEM_LABEL[dx.energySystem]);
  if (dx.energyQuality) parts.push(ENERGY_QUALITY_LABEL[dx.energyQuality]);
  parts.push(dx.durationMin ? dx.durationMin + ' min' : 'sin duración definida');
  return parts.join(' · ');
};
const ENERGY_GUIDE = {
  alactico: {
    potencia: 'Máxima intensidad · esfuerzos de ~6-10s',
    capacidad: 'Máxima sostenida · hasta ~35s'
  },
  lactico: {
    potencia: 'Submáxima alta · esfuerzos de ~40-60s',
    capacidad: 'Submáxima · hasta ~2 min'
  },
  aerobico: {
    potencia: 'Submáxima media-baja · esfuerzos de varios minutos',
    capacidad: 'Baja intensidad · hasta 3-4 horas'
  }
};
/* Punto de partida para el timer de intervalos según sistema × cualidad --
   son valores de referencia editables, NO la receta exacta de la
   certificación del usuario; el coach los ajusta en cada caso. */
const TECHNIQUE_LABEL = { rest_pause: 'Rest-pause', myo_reps: 'Myo-reps', cluster: 'Cluster', dropset: 'Dropset' };
const TECHNIQUE_DEFAULTS = {
  rest_pause: { pauseSec: 15, rounds: 2 },
  myo_reps: { pauseSec: 20, rounds: 3 },
  cluster: { pauseSec: 15, rounds: 2 },
  dropset: { pauseSec: 0, rounds: 2, dropPct: 20 }
};
// Un solo selector para "tipo de serie" (normal/biserie/triserie, que viven en
// comboType) y "técnica de intensificación" (rest-pause/myo-reps/cluster/dropset,
// que viven en technique) -- antes eran dos controles separados y el coach no
// encontraba las técnicas porque esperaba verlas junto a Normal/Biserie/Triserie.
const SERIES_TYPE_OPTIONS = [
  { key: 'normal', label: '1️⃣ Normal', combo: true },
  { key: 'biserie', label: '2️⃣ Biserie', combo: true },
  { key: 'triserie', label: '3️⃣ Triserie', combo: true },
  { key: 'rest_pause', label: 'Rest-pause', combo: false },
  { key: 'myo_reps', label: 'Myo-reps', combo: false },
  { key: 'cluster', label: 'Cluster', combo: false },
  { key: 'dropset', label: 'Dropset', combo: false }
];
const DEFAULT_INTERVALS = {
  alactico: {
    potencia: { rounds: 8, workSec: 8, restSec: 30 },
    capacidad: { rounds: 6, workSec: 20, restSec: 60 }
  },
  lactico: {
    potencia: { rounds: 5, workSec: 45, restSec: 120 },
    capacidad: { rounds: 4, workSec: 90, restSec: 90 }
  },
  aerobico: {
    potencia: { rounds: 4, workSec: 180, restSec: 90 },
    capacidad: { rounds: 1, workSec: 600, restSec: 0 }
  }
};
const GROUP_META = {
  'Cuádriceps': {
    region: 'Tren inferior',
    patron: 'Pierna',
    cadena: 'Anterior'
  },
  'Isquiotibiales': {
    region: 'Tren inferior',
    patron: 'Pierna',
    cadena: 'Posterior'
  },
  'Glúteo': {
    region: 'Tren inferior',
    patron: 'Pierna',
    cadena: 'Posterior'
  },
  'Pantorrilla': {
    region: 'Tren inferior',
    patron: 'Pierna',
    cadena: 'Posterior'
  },
  'Aductores': {
    region: 'Tren inferior',
    patron: 'Pierna',
    cadena: 'Anterior'
  },
  'Pecho': {
    region: 'Tren superior',
    patron: 'Empuje',
    cadena: 'Anterior'
  },
  'Deltoide anterior': {
    region: 'Tren superior',
    patron: 'Empuje',
    cadena: 'Anterior'
  },
  'Deltoide lateral': {
    region: 'Tren superior',
    patron: 'Abducción',
    cadena: 'Lateral'
  },
  'Deltoide posterior': {
    region: 'Tren superior',
    patron: 'Jalón',
    cadena: 'Posterior'
  },
  'Tríceps': {
    region: 'Tren superior',
    patron: 'Empuje',
    cadena: 'Posterior'
  },
  'Espalda': {
    region: 'Tren superior',
    patron: 'Jalón',
    cadena: 'Posterior'
  },
  'Bíceps': {
    region: 'Tren superior',
    patron: 'Jalón',
    cadena: 'Anterior'
  },
  'Abdomen': {
    region: 'Core',
    patron: 'Core',
    cadena: 'Anterior'
  },
  'Core': {
    region: 'Core',
    patron: 'Core',
    cadena: 'Posterior'
  }
};
// Descanso sugerido por región muscular -- tren inferior recupera más lento (sentadilla,
// peso muerto, etc.) que tren superior/core. Pedido del coach: 120s inferior, 90s superior
// (y se deja igual para Core, que entra en el mismo rango que superior).
const restSecForExercise = ex => ex && GROUP_META[ex.muscle_group] && GROUP_META[ex.muscle_group].region === 'Tren inferior' ? 120 : 90;
const GROUP_BY = {
  muscle: {
    label: 'Grupo muscular',
    cat: g => g,
    order: VOL_GROUPS
  },
  region: {
    label: 'Tren sup./inf.',
    cat: g => (GROUP_META[g] || {}).region || 'Otro',
    order: ['Tren superior', 'Tren inferior', 'Core']
  },
  patron: {
    label: 'Empuje/Jalón/Pierna',
    cat: g => (GROUP_META[g] || {}).patron || 'Otro',
    order: ['Empuje', 'Jalón', 'Pierna', 'Core']
  },
  cadena: {
    label: 'Anterior/Posterior',
    cat: g => (GROUP_META[g] || {}).cadena || 'Otro',
    order: ['Anterior', 'Posterior']
  }
};
function TrainHistory({
  client
}) {
  const d = CB.db;
  const logs = d.workoutLogs.filter(l => l.clientId === client.id).sort((a, b) => a.date < b.date ? 1 : -1);
  const [open, setOpen] = React.useState(null);
  return /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 13.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Fecha', 'Sesión', 'Semana', 'Series', 'Tonelaje', 'Duración', 'Notas', ''].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '12px 16px',
      fontSize: 11,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '1px solid ' + cbColors.zinc200
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, logs.map(l => {
    const sets = d.setLogs.filter(s => s.workoutLogId === l.id);
    const ton = Math.round(sets.reduce((a, s) => a + s.weightKg * s.reps, 0));
    const isOpen = open === l.id;
    return /*#__PURE__*/React.createElement(React.Fragment, {
      key: l.id
    }, /*#__PURE__*/React.createElement("tr", {
      onClick: () => setOpen(isOpen ? null : l.id),
      style: {
        cursor: 'pointer'
      },
      onMouseEnter: e => e.currentTarget.style.background = cbColors.zinc50,
      onMouseLeave: e => e.currentTarget.style.background = 'transparent'
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 600
      }
    }, CB.fmtDate(l.date)), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, l.dayName), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement(Badge, {
      tone: "neutral"
    }, "S", l.week)), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, sets.length), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 700
      }
    }, ton.toLocaleString(), " kg"), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        color: cbColors.zinc500
      }
    }, l.durationMin, " min"), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        color: cbColors.amber,
        maxWidth: 200,
        fontSize: 12.5
      }
    }, l.notes || ''), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '10px 16px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        color: cbColors.zinc400
      }
    }, isOpen ? '▴' : '▾')), isOpen ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
      colSpan: 8,
      style: {
        padding: '4px 16px 14px 16px',
        background: cbColors.zinc50,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: 14,
        paddingTop: 8
      }
    }, [...new Set(sets.map(s => s.exerciseId))].map(exId => {
      const ex = CB.byId(d.exercises, exId);
      const exSets = sets.filter(s => s.exerciseId === exId);
      return /*#__PURE__*/React.createElement("div", {
        key: exId,
        style: {
          fontSize: 12.5
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          fontWeight: 700,
          marginBottom: 2
        }
      }, ex.name), /*#__PURE__*/React.createElement("div", {
        style: {
          color: cbColors.zinc500
        }
      }, exSets.map(s => `${s.weightKg}×${s.reps}`).join(' · ')));
    })))) : null);
  }))));
}

/* ── Hábitos ── */
function DTHabitos({
  client,
  coachId,
  refresh
}) {
  const [catalog, setCatalog] = React.useState(null);
  const [assigns, setAssigns] = React.useState(null);
  const [logs, setLogs] = React.useState([]);
  const [err, setErr] = React.useState('');
  const load = () => {
    window.CBS.listAssignedHabits(client.id).then(setAssigns);
    window.CBS.listHabitLogs(client.id, CB.addDays(CB.TODAY, -13)).then(setLogs);
  };
  React.useEffect(() => {
    window.CBS.listHabits().then(setCatalog);
    load();
  }, [client.id]);
  if (catalog === null || assigns === null) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 28,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  const assignedIds = new Set(assigns.map(a => a.habitId));
  const toggle = h => {
    setErr('');
    window.CBS.toggleHabitAssignment(client.id, coachId, h.id, assignedIds.has(h.id)).then(res => {
      if (res.error) {
        setErr(res.error);
        return;
      }
      load();
    });
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
      gap: 14
    }
  }, err ? /*#__PURE__*/React.createElement("div", {
    style: {
      gridColumn: '1/-1',
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 12.5,
      padding: '8px 12px',
      borderRadius: 10
    }
  }, err, " ", /*#__PURE__*/React.createElement("button", {
    onClick: () => setErr(''),
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.red700,
      fontWeight: 700,
      cursor: 'pointer',
      marginLeft: 6
    }
  }, "\u2715")) : null, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "H\xE1bitos asignados"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 8
    }
  }, catalog.map(h => {
    const on = assignedIds.has(h.id);
    return /*#__PURE__*/React.createElement("div", {
      key: h.id,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 12px',
        borderRadius: 12,
        background: on ? cbColors.emerald50 : cbColors.zinc50,
        border: '1px solid ' + (on ? cbColors.emerald100 : cbColors.zinc100)
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.emerald700
      }
    }, cbE(CbIcon, { name: habitIconName(h), size: 20 })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 600,
        fontSize: 13.5
      }
    }, h.name), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11.5,
        color: cbColors.zinc500
      }
    }, h.type === 'numeric' ? `Meta ${Number(h.target).toLocaleString()} ${h.unit}` : 'Sí/No diario')), /*#__PURE__*/React.createElement("button", {
      onClick: () => toggle(h),
      role: "switch",
      "aria-checked": on,
      style: {
        width: 42,
        height: 24,
        borderRadius: 9999,
        border: 'none',
        cursor: 'pointer',
        background: on ? cbColors.sel : cbColors.zinc300,
        position: 'relative',
        transition: 'background .2s'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        position: 'absolute',
        top: 3,
        left: on ? 21 : 3,
        width: 18,
        height: 18,
        borderRadius: 9999,
        background: '#fff',
        transition: 'left .2s'
      }
    })));
  }))), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Cumplimiento \u2014 \xFAltimos 14 d\xEDas"), !assigns.length ? /*#__PURE__*/React.createElement(Empty, {
    icon: 'ok',
    title: "Sin h\xE1bitos asignados"
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, assigns.map(a => {
    const h = a.habit;
    const cells = [];
    for (let i = 13; i >= 0; i--) {
      const date = CB.addDays(CB.TODAY, -i);
      const log = logs.find(l => l.habit_assignment_id === a.id && l.date === date);
      const ok = log && (h.type === 'numeric' ? log.value >= h.target : log.done);
      cells.push(/*#__PURE__*/React.createElement("div", {
        key: i,
        title: date + (log && h.type === 'numeric' ? ': ' + log.value : ''),
        style: {
          flex: 1,
          aspectRatio: '1',
          borderRadius: 6,
          background: ok ? cbColors.ok500 : log ? cbColors.ok100 : cbColors.zinc100
        }
      }));
    }
    return /*#__PURE__*/React.createElement("div", {
      key: a.id
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        fontWeight: 600,
        marginBottom: 5
      }
    }, h.name), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 4
      }
    }, cells));
  }))));
}

/* ── Progreso (vista coach) ── */
function DTPhotoViewer({
  client
}) {
  const [photos, setPhotos] = React.useState(null);
  const [dateA, setDateA] = React.useState(null);
  const [dateB, setDateB] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listProgressPhotoRecords(client.id).then(async records => {
      if (!records.length) {
        setPhotos([]);
        return;
      }
      const paths = records.map(r => r.storage_path);
      const {
        data: signed
      } = await window.CB_SUPA.storage.from('progress-photos').createSignedUrls(paths, 3600);
      const urlMap = {};
      (signed || []).forEach(s => {
        if (s.signedUrl) urlMap[s.path] = s.signedUrl;
      });
      const ps = records.map(r => ({
        ...r,
        url: urlMap[r.storage_path] || null
      }));
      setPhotos(ps);
      const dates = [...new Set(ps.map(p => p.date))].sort();
      setDateA(dates[0] || null);
      setDateB(dates[dates.length - 1] || null);
    });
  }, [client.id]);
  if (photos === null) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Cargando\u2026");
  if (!photos.length) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "El paciente a\xFAn no ha subido fotos de progreso.");
  const dates = [...new Set(photos.map(p => p.date))].sort();
  const angles = ['Frente', 'Lado', 'Espalda'];
  const getPhoto = (date, angle) => photos.find(p => p.date === date && p.angle === angle);
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12,
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha A (antes)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: dates.map(d => [d, CB.fmtDate(d, {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })]),
    value: dateA || '',
    onChange: e => setDateA(e.target.value)
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Fecha B (despu\xE9s)"
  }, /*#__PURE__*/React.createElement(Select, {
    options: dates.map(d => [d, CB.fmtDate(d, {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })]),
    value: dateB || '',
    onChange: e => setDateB(e.target.value)
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: 10
    }
  }, angles.map(angle => {
    const pA = getPhoto(dateA, angle);
    const pB = getPhoto(dateB, angle);
    return /*#__PURE__*/React.createElement("div", {
      key: angle
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 11,
        fontWeight: 700,
        color: cbColors.zinc400,
        textAlign: 'center',
        marginBottom: 6,
        textTransform: 'uppercase',
        letterSpacing: '0.05em'
      }
    }, angle), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 4
      }
    }, [pA, pB].map((p, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        borderRadius: 10,
        overflow: 'hidden',
        background: cbColors.zinc100,
        aspectRatio: '3/4',
        position: 'relative'
      }
    }, p && p.url ? /*#__PURE__*/React.createElement("img", {
      src: p.url,
      alt: angle,
      style: {
        width: '100%',
        height: '100%',
        objectFit: 'cover'
      },
      loading: "lazy"
    }) : /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: cbColors.zinc300,
        fontSize: 22
      }
    }, cbE(CbIcon, { name: 'persona', size: 26 })), /*#__PURE__*/React.createElement("span", {
      style: {
        position: 'absolute',
        bottom: 4,
        left: 4,
        background: 'rgba(0,0,0,0.5)',
        color: '#fff',
        fontSize: 9,
        padding: '1px 6px',
        borderRadius: 9999
      }
    }, i === 0 ? 'A' : 'B')))));
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11.5,
      color: cbColors.zinc400,
      marginTop: 10
    }
  }, photos.length, " foto", photos.length !== 1 ? 's' : '', " en total \xB7 ", dates.length, " fecha", dates.length !== 1 ? 's' : ''));
}
/* ── Resumen semanal de entrenamiento (comparar semanas sin entrar sesión por sesión) ── */
function WeeklyTrainingSummary({
  program
}) {
  const [logs, setLogs] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listWorkoutLogs(program.id).then(setLogs);
  }, [program.id]);
  if (logs === null) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026"));
  if (!logs.length) return /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Resumen semanal de entrenamiento"), /*#__PURE__*/React.createElement(Empty, {
    icon: 'calendario',
    title: "A\xFAn no hay sesiones registradas",
    sub: "En cuanto el paciente registre entrenamientos, aqu\xED podr\xE1s comparar todas sus semanas de un vistazo."
  }));

  // Recorrer en orden cronológico para detectar PRs (mejor e1RM histórico por ejercicio)
  const sortedAsc = [...logs].sort((a, b) => new Date(a.date) - new Date(b.date));
  const bestE1rm = {};
  const byWeek = {};
  sortedAsc.forEach(l => {
    const w = l.week_number;
    if (w == null) return;
    if (!byWeek[w]) byWeek[w] = {
      week: w,
      sessions: 0,
      tonnage: 0,
      sets: 0,
      rirSum: 0,
      rirCount: 0,
      rpeSum: 0,
      rpeCount: 0,
      prs: 0
    };
    byWeek[w].sessions += 1;
    if (l.session_rpe != null) {
      byWeek[w].rpeSum += l.session_rpe;
      byWeek[w].rpeCount += 1;
    }
    (l.sets || []).forEach(s => {
      if (s.weight_kg != null && s.reps != null) {
        byWeek[w].tonnage += s.weight_kg * s.reps;
        const e1rm = s.weight_kg * (1 + s.reps / 30);
        if (!bestE1rm[s.exercise_id] || e1rm > bestE1rm[s.exercise_id]) {
          bestE1rm[s.exercise_id] = e1rm;
          byWeek[w].prs += 1;
        }
      }
      if (s.reps != null) byWeek[w].sets += 1;
      if (s.rir != null) {
        byWeek[w].rirSum += s.rir;
        byWeek[w].rirCount += 1;
      }
    });
  });
  const weeks = Object.keys(byWeek).map(Number).sort((a, b) => b - a); // más reciente primero
  const planned = program.daysPerWeek || null;
  const thStyle = {
    textAlign: 'left',
    fontSize: 11,
    fontWeight: 700,
    color: cbColors.zinc400,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    padding: '8px 10px',
    borderBottom: '1px solid ' + cbColors.zinc100
  };
  const tdStyle = {
    padding: '10px 10px',
    fontSize: 13,
    borderBottom: '1px solid ' + cbColors.zinc100,
    whiteSpace: 'nowrap'
  };
  return /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Resumen semanal de entrenamiento"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      marginBottom: 10
    }
  }, "Compara todas las semanas de un vistazo, sin entrar sesi\xF3n por sesi\xF3n."), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse'
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "Semana"), /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "Adherencia"), /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "PRs"), /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "Tonelaje"), /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "Series"), /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "RIR prom."), /*#__PURE__*/React.createElement("th", {
    style: thStyle
  }, "RPE sesi\xF3n"))), /*#__PURE__*/React.createElement("tbody", null, weeks.map(w => {
    const d = byWeek[w];
    const adherenceColor = !planned ? cbColors.zinc500 : d.sessions >= planned ? cbColors.ok600 : d.sessions >= planned - 1 ? cbColors.amber : cbColors.red;
    return /*#__PURE__*/React.createElement("tr", {
      key: w
    }, /*#__PURE__*/React.createElement("td", {
      style: { ...tdStyle,
        fontWeight: 700
      }
    }, "S", w), /*#__PURE__*/React.createElement("td", {
      style: { ...tdStyle,
        color: adherenceColor,
        fontWeight: 700
      }
    }, d.sessions, planned ? '/' + planned : ''), /*#__PURE__*/React.createElement("td", {
      style: tdStyle
    }, d.prs > 0 ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.violet500,
        fontWeight: 700
      }
    }, d.prs, d.prs === 1 ? " récord" : " récords") : /*#__PURE__*/React.createElement("span", {
      style: {
        color: cbColors.zinc300
      }
    }, "\u2014")), /*#__PURE__*/React.createElement("td", {
      style: tdStyle
    }, (d.tonnage / 1000).toFixed(1), "t"), /*#__PURE__*/React.createElement("td", {
      style: tdStyle
    }, d.sets), /*#__PURE__*/React.createElement("td", {
      style: tdStyle
    }, d.rirCount ? (d.rirSum / d.rirCount).toFixed(1) : "\u2014"), /*#__PURE__*/React.createElement("td", {
      style: tdStyle
    }, d.rpeCount ? (d.rpeSum / d.rpeCount).toFixed(1) : "\u2014"));
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10.5,
      color: cbColors.zinc400,
      marginTop: 8
    }
  }, "PRs = ejercicios donde se super\xF3 el 1RM estimado hist\xF3rico del paciente esa semana (incluye la primera vez que se registra un ejercicio)."));
}
function DTProgreso({
  client,
  coachId
}) {
  const [weights, setWeights] = React.useState(null);
  const [tape, setTape] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const [program, setProgram] = React.useState(undefined);
  React.useEffect(() => {
    window.CBS.getActiveProgram(client.id).then(setProgram);
  }, [client.id]);
  const fields = [['waist', 'Cintura'], ['hip', 'Cadera'], ['arm', 'Brazo'], ['thigh', 'Muslo (punto medio)'], ['neck', 'Cuello'], ['calf', 'Pantorrilla'], ['visceral_fat', 'Grasa visceral'], ['body_fat_pct', '% grasa corporal'], ['muscle_mass', 'Masa muscular (kg)']];
  const saveMeasurements = async () => {
    setSaving(true);
    const patch = Object.fromEntries(fields.map(f => [f[0], parseFloat(form[f[0]]) || null]));
    await window.CBS.logMeasurements(client.id, coachId, CB.TODAY, patch);
    setSaving(false);
    setForm(null);
    window.CBS.listMeasurements(client.id).then(d => setTape([...d].sort((a, b) => a.date > b.date ? 1 : -1)));
  };
  React.useEffect(() => {
    window.CBS.listWeights(client.id).then(setWeights);
    window.CBS.listMeasurements(client.id).then(d => setTape([...d].sort((a, b) => a.date > b.date ? 1 : -1)));
  }, [client.id]);
  const loading = weights === null || tape === null;

  // Promedio semanal desde los datos reales
  const weekly = React.useMemo(() => {
    if (!weights) return [];
    const byWeek = {};
    weights.forEach(s => {
      const d = new Date(s.date + 'T12:00:00');
      const day = d.getDay() === 0 ? 6 : d.getDay() - 1;
      const monday = new Date(d);
      monday.setDate(d.getDate() - day);
      const key = monday.toISOString().slice(0, 10);
      if (!byWeek[key]) byWeek[key] = {
        weekStart: key,
        vals: []
      };
      byWeek[key].vals.push(s.weightKg);
    });
    return Object.values(byWeek).map(w => ({
      weekStart: w.weekStart,
      avg: Math.round(w.vals.reduce((a, b) => a + b, 0) / w.vals.length * 10) / 10
    })).sort((a, b) => a.weekStart > b.weekStart ? 1 : -1);
  }, [weights]);
  const first = weights && weights[0];
  const last = weights && weights[weights.length - 1];
  const firstTape = tape && tape[0];
  const lastTape = tape && tape[tape.length - 1];
  if (loading) return /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 32,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026");
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Stat, {
    icon: 'peso',
    value: last ? last.weightKg + ' kg' : '—',
    label: "Peso actual"
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'progreso',
    value: first && last ? Math.round((last.weightKg - first.weightKg) * 10) / 10 + ' kg' : '—',
    label: "Cambio total"
  }), /*#__PURE__*/React.createElement(Stat, {
    icon: 'peso',
    value: lastTape && lastTape.waist ? lastTape.waist + ' cm' : '—',
    label: "Cintura actual"
  })), program === undefined ? null : program ? /*#__PURE__*/React.createElement(WeeklyTrainingSummary, {
    program: program
  }) : /*#__PURE__*/React.createElement(Card, {
    pad: 14
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Resumen semanal de entrenamiento"), /*#__PURE__*/React.createElement(Empty, {
    icon: 'entreno',
    title: "Sin programa de entrenamiento asignado",
    sub: "En cuanto le asignes un programa y empiece a registrar sesiones, aqu\xED ver\xE1s el resumen semana a semana."
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
      gap: 14
    }
  }, /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Peso promedio semanal"), weekly.length ? /*#__PURE__*/React.createElement(LineChart, {
    data: weekly.map(w => ({
      x: CB.fmtDate(w.weekStart),
      y: w.avg
    })),
    height: 180
  }) : /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin registros de peso a\xFAn"), weights.length > 1 ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10,
      fontSize: 12.5,
      color: cbColors.zinc500
    }
  }, weights.length, " registros \xB7 Primer pesaje: ", CB.fmtDate(first.date)) : null), /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      onClick: () => setForm({})
    }, "+ Registrar medidas")
  }, "Medidas corporales"), form ? /*#__PURE__*/React.createElement(Modal, {
    title: "Medidas de hoy",
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveMeasurements,
      disabled: saving
    }, saving ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, fields.map(f => /*#__PURE__*/React.createElement(Field, {
    key: f[0],
    label: f[1]
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.5",
    value: form[f[0]] || '',
    onChange: e => setForm({
      ...form,
      [f[0]]: e.target.value
    })
  }))))) : null, tape.length ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12.5
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Fecha', ...fields.map(f => f[1])].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '6px 8px',
      color: cbColors.zinc400,
      fontSize: 11,
      borderBottom: '2px solid ' + cbColors.zinc100
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, tape.map((r, i) => /*#__PURE__*/React.createElement("tr", {
    key: r.id,
    style: {
      background: i === tape.length - 1 ? cbColors.emerald50 : 'transparent'
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      padding: '6px 8px',
      fontWeight: 600,
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, CB.fmtDate(r.date)), fields.map(f => /*#__PURE__*/React.createElement("td", {
    key: f[0],
    style: {
      padding: '6px 8px',
      borderBottom: '1px solid ' + cbColors.zinc100
    }
  }, r[f[0]] ?? '—', i > 0 && r[f[0]] != null && tape[i - 1][f[0]] != null ? /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 4
    }
  }, /*#__PURE__*/React.createElement(Delta, {
    now: r[f[0]],
    prev: tape[i - 1][f[0]],
    invert: true
  })) : null))))))), tape.length > 1 && firstTape && lastTape && firstTape.waist && lastTape.waist ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.emerald700,
      fontWeight: 600,
      marginTop: 8
    }
  }, "Cintura: ", firstTape.waist > lastTape.waist ? '−' : '+', Math.abs(Math.round((lastTape.waist - firstTape.waist) * 10) / 10), " cm desde el inicio ") : null) : /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Sin medidas registradas a\xFAn"))), /*#__PURE__*/React.createElement(Card, {
    style: {
      background: cbColors.zinc50
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Fotos de progreso"), /*#__PURE__*/React.createElement(DTPhotoViewer, {
    client: client
  })), program === undefined ? null : /*#__PURE__*/React.createElement(DTFitnessTests, {
    client: client,
    coachId: coachId,
    goal: program && program.goal
  }));
}

/* ── Batería de pruebas físicas (MMA Batería de Pruebas, Jay Ehrenstein /
   Apeks Performance) -- 7 bloques en el mismo orden del material. El
   registro es del lado del coach (sesión de testing supervisada), igual
   que ya pasa con logMeasurements. El radar de perfil usa RadarChart con
   perAxisScale (cada eje normaliza contra su propio normativo, ver "UI
   compartida") y solo se muestra cuando hay >=3 pruebas con normativo
   profesional Y con al menos un resultado del paciente -- crece solo con
   más filas en fitness_test_norms, sin tocar este componente. */
function DTFitnessTests({
  client,
  coachId,
  goal
}) {
  const [encendida, setEncendida] = React.useState(() => extrasDe(client.id).includes('pruebas'));
  const [tests, setTests] = React.useState(null);
  const [norms, setNorms] = React.useState(null);
  const [results, setResults] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const reloadResults = () => window.CBS.listFitnessTestResults(client.id).then(setResults);
  React.useEffect(() => {
    window.CBS.listFitnessTests().then(setTests);
    window.CBS.listFitnessTestNorms().then(setNorms);
    reloadResults();
  }, [client.id]);
  const loading = tests === null || norms === null || results === null;
  const ver = cbPerfilIncluye(goal, 'pruebas') || encendida || !!(results && results.length);
  if (!ver) return results === null || goal ? null : React.createElement(EnlaceExtra, { onClick: () => { guardarExtras(client.id, [...extrasDe(client.id), 'pruebas']); setEncendida(true); } }, 'Registrar pruebas físicas');
  if (loading) return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Batería de pruebas físicas"), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 24,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…"));
  const sortedTests = [...tests].sort((a, b) => fitnessTestCategoryOrder(a.category) - fitnessTestCategoryOrder(b.category) || a.name.localeCompare(b.name));
  const latestByTest = {};
  results.forEach(r => {
    if (!latestByTest[r.test_id]) latestByTest[r.test_id] = r;
  });
  const normProByTest = {};
  norms.forEach(n => {
    if (n.level === 'profesional') normProByTest[n.test_id] = n.value;
  });
  const axes = sortedTests.filter(t => latestByTest[t.id] && normProByTest[t.id] != null).map(t => ({
    label: t.name,
    value: latestByTest[t.id].value,
    target: normProByTest[t.id]
  }));
  const grouped = [];
  fitnessTestCategoriesList().forEach(([catId, catLabel]) => {
    const catTests = sortedTests.filter(t => t.category === catId);
    if (catTests.length) grouped.push([catId, catLabel, catTests]);
  });
  const saveResult = async () => {
    if (!form.test_id || !form.test_date || !form.value) return;
    setSaving(true);
    await window.CBS.logFitnessTestResult(client.id, coachId, form.test_id, form.test_date, parseFloat(form.value), form.notes || null);
    setSaving(false);
    setForm(null);
    reloadResults();
  };
  return /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, {
    right: /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      onClick: () => setForm({
        test_id: sortedTests[0] && sortedTests[0].id,
        test_date: CB.TODAY,
        value: '',
        notes: ''
      })
    }, "+ Registrar resultado")
  }, "Batería de pruebas físicas"), form ? /*#__PURE__*/React.createElement(Modal, {
    title: "Registrar resultado",
    onClose: () => setForm(null),
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "outline",
      onClick: () => setForm(null)
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: saveResult,
      disabled: saving || !form.test_id || !form.test_date || !form.value
    }, saving ? 'Guardando…' : 'Guardar'))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Prueba"
  }, /*#__PURE__*/React.createElement(Select, {
    value: form.test_id,
    onChange: e => setForm({
      ...form,
      test_id: e.target.value
    }),
    options: sortedTests.map(t => [t.id, fitnessTestCategoryLabel(t.category) + ' · ' + t.name + ' (' + t.unit + ')'])
  })), (sortedTests.find(t => t.id === form.test_id) || {}).protocol ? /*#__PURE__*/React.createElement("p", {
    style: {
      margin: '6px 2px 0 2px',
      fontSize: 12.5,
      color: cbColors.zinc500
    }
  }, "\u{1F4CB} ", sortedTests.find(t => t.id === form.test_id).protocol) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: "Fecha"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: form.test_date,
    onChange: e => setForm({
      ...form,
      test_date: e.target.value
    })
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Valor"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.01",
    value: form.value,
    onChange: e => setForm({
      ...form,
      value: e.target.value
    })
  }))), /*#__PURE__*/React.createElement(Field, {
    label: "Notas"
  }, /*#__PURE__*/React.createElement(TextArea, {
    rows: 2,
    value: form.notes,
    onChange: e => setForm({
      ...form,
      notes: e.target.value
    })
  })))) : null, axes.length >= 3 ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'center',
      margin: '8px 0 16px'
    }
  }, /*#__PURE__*/React.createElement(RadarChart, {
    axes: axes,
    perAxisScale: true,
    width: 280,
    height: 280
  })) : null, grouped.map(([catId, catLabel, catTests]) => /*#__PURE__*/React.createElement("div", {
    key: catId,
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: cbColors.zinc500,
      marginBottom: 6,
      textTransform: 'uppercase',
      letterSpacing: '0.02em'
    }
  }, catLabel), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 4
    }
  }, catTests.map(t => {
    const latest = latestByTest[t.id];
    return /*#__PURE__*/React.createElement("div", {
      key: t.id,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 13,
        padding: '5px 0',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, /*#__PURE__*/React.createElement("span", null, t.name), /*#__PURE__*/React.createElement("span", {
      style: {
        fontWeight: 600,
        color: latest ? cbColors.zinc900 : cbColors.zinc300
      }
    }, latest ? latest.value + ' ' + t.unit + ' · ' + CB.fmtDate(latest.test_date) : '—'));
  })))));
}

/* ── Seguimiento (check-ins + chat) ── */
const CHECKIN_QUESTIONS_COACH = [{
  key: 'energia',
  label: 'Energía',
  bad: false
}, {
  key: 'adhNutri',
  label: 'Apego nutrición',
  bad: false
}, {
  key: 'adhEntreno',
  label: 'Apego entreno',
  bad: false
}, {
  key: 'sueno',
  label: 'Sueño',
  bad: false
}, {
  key: 'animo',
  label: 'Ánimo',
  bad: false
}, {
  key: 'motivacion',
  label: 'Motivación',
  bad: false
}, {
  key: 'digestion',
  label: 'Digestión',
  bad: false
}, {
  key: 'fatiga',
  label: 'Fatiga',
  bad: true
}, {
  key: 'hambre',
  label: 'Hambre',
  bad: true
}];
function checkinFlagsCoach(s) {
  const f = [];
  if (s.fatiga >= 4) f.push('fatiga alta');
  if (s.hambre >= 4) f.push('hambre/antojos altos');
  if (s.sueno <= 2) f.push('sueño bajo');
  if (s.adhNutri <= 2) f.push('apego nutricional bajo');
  if (s.adhEntreno <= 2) f.push('apego al entreno bajo');
  if (s.animo <= 2) f.push('ánimo bajo');
  if (s.energia <= 2) f.push('energía baja');
  return f;
}
function DTSeguimiento({
  client,
  coachId,
  refresh
}) {
  const [todosCk, setTodosCk] = React.useState(null);
  const checkins = todosCk && todosCk.filter(c => c.actual); // los del bloque activo
  const deAntes = (todosCk || []).filter(c => !c.actual);
  const [verAntes, setVerAntes] = React.useState(false);
  const [msgs, setMsgs] = React.useState(null);
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [adj, setAdj] = React.useState({});
  const [openCk, setOpenCk] = React.useState({}); // check-ins abiertos; los ya revisados empiezan cerrados
  const [ajuste, setAjuste] = React.useState(null); // el plan que se está ajustando desde un check-in, con lo que escribió el coach
  const [aplicado, setAplicado] = React.useState(null); // lo último que se aplicó, para poder deshacerlo
  const [ocupado, setOcupado] = React.useState(''); // 'abrir' | 'deshacer'
  const bottomRef = React.useRef(null);
  // Solo se mueve la caja del chat: antes se movía la página entera y, al entrar a revisar
  // un check-in, la pantalla brincaba hasta los mensajes.
  const scrollBottom = () => setTimeout(() => {
    const box = bottomRef.current && bottomRef.current.parentNode;
    if (!box) return;
    box.scrollTop = box.scrollHeight;
    if (window.__cbSegFocus === 'mensajes') box.scrollIntoView({ block: 'center' });
    window.__cbSegFocus = null;
  }, 50);
  const loadCheckins = () => window.CBS.listCheckins(client.id).then(setTodosCk);
  React.useEffect(() => {
    loadCheckins();
    // Carga inicial de mensajes
    window.CBS.listMessages(client.id).then(m => {
      setMsgs(m);
      scrollBottom();
      window.CBS.markMessagesRead(client.id, coachId);
    });
    // Suscripción en tiempo real
    const channel = window.CB_SUPA.channel('chat-coach-' + client.id).on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: 'patient_id=eq.' + client.id
    }, payload => {
      setMsgs(prev => prev ? [...prev, payload.new] : [payload.new]);
      scrollBottom();
      if (payload.new.sender_id !== coachId) window.CBS.markMessagesRead(client.id, coachId);
    }).subscribe();
    return () => window.CB_SUPA.removeChannel(channel);
  }, [client.id]);
  const send = () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    window.CBS.sendMessage(client.id, coachId, coachId, text.trim()).then(() => {
      setText('');
      setBusy(false);
    });
  };
  const deleteMsg = id => {
    if (!window.confirm('¿Eliminar este mensaje? Esta acción no se puede deshacer.')) return;
    window.CBS.deleteMessage(id).then(res => {
      if (res.error) {
        alert('No se pudo eliminar: ' + res.error);
        return;
      }
      setMsgs(prev => (prev || []).filter(x => x.id !== id));
    });
  };
  /* ── Del check-in al plan ──
     Lee los cuadros de calorías y pasos y abre la ventana con el antes y el después de cada platillo. */
  const calDe = c => ((adj[c.id] || {}).cal ?? c.coach_adj_nutrition ?? '').trim();
  const ponerEnPlan = async (x, a) => {
    const res = await window.CBS.cambiarPlanActivo(client.id, coachId, x.plan, a);
    if (!res.error) { setAplicado({ ...x, a }); setAjuste(null); }
    return res;
  };
  const aplicarAlPlan = async c => {
    const kcal = cbLeerAjusteKcal(calDe(c)), leidos = cbLeerPasos((adj[c.id] || {}).pasos ?? c.coach_adj_steps ?? ''), pasos = leidos.pasos;
    const errores = [kcal.error, leidos.error].filter(Boolean);
    if (errores.length) return alert(errores.join('\n\n') + '\n\nNo se cambió nada en el plan.');
    if (!kcal.delta && !pasos) return alert('Escribe primero el ajuste de calorías o pasos antes de aplicar.');
    setOcupado('abrir');
    const res = await window.CBS.planParaAjustar(client.id);
    setOcupado('');
    if (res.error) return alert(res.error + ' No se cambió nada.');
    const { plan } = res, x = { ...res, c, cal: calDe(c), pasos, antes: plan.kcal || 2000, peso: +c.weight || client.weightKg || null };
    if (kcal.delta) return setAjuste({ ...x, kcal: Math.max(1000, x.antes + kcal.delta) });
    if (!window.confirm('¿Aplicar esto al plan activo?\n\nPasos: ' + (plan.steps ? cbMiles(plan.steps) : 'sin meta') + ' → ' + cbMiles(pasos) + ' al día')) return;
    const hecho = await ponerEnPlan(x, { meta: { steps: pasos } });
    if (hecho.error) alert(hecho.error);
  };
  const aplicarPlatillos = ({ meta, meals, porciones, n }) => {
    const { plan, antes, pasos } = ajuste, campo = plan.calc && (plan.calc.formula === 'kcal/día (manual)' ? 'manualKcal' : 'adjustKcal');
    // El cambio también queda en la calculadora del plan: si no, al moverla después se perdía.
    const calc = campo ? { calc: { ...cbConPorcentajes(plan.calc, meta), [campo]: (parseInt(plan.calc[campo]) || 0) + meta.kcal - antes } } : {};
    return ponerEnPlan({ ...ajuste, n }, { meta: { ...meta, ...calc, ...(pasos ? { steps: pasos } : {}) }, meals, porciones });
  };
  const deshacerAplicado = async () => {
    const { plan, a } = aplicado;
    setOcupado('deshacer');
    const res = await window.CBS.cambiarPlanActivo(client.id, coachId, { ...plan, meals: a.meals || plan.meals, porciones: a.porciones || plan.porciones },
      { meta: Object.fromEntries(Object.keys(a.meta).map(k => [k, plan[k] ?? null])), meals: a.meals && plan.meals, porciones: a.porciones && plan.porciones });
    setOcupado('');
    if (res.error) return alert(res.error);
    setAplicado(null);
  };
  const saveAdj = c => {
    const patch = adj[c.id] || {}, cal = calDe(c);
    // El paciente lee el ajuste: si dice "-150" y el plan sigue igual, se contradicen.
    if (cbAjustesVisibles(Date.now()) && cal !== (c.coach_adj_nutrition || '').trim() && cbLeerAjusteKcal(cal).delta && !(aplicado && aplicado.c.id === c.id && aplicado.cal === cal)
      && !window.confirm('Escribiste "' + cal + '" en calorías y todavía no se lo aplicas al plan. Si guardas así, ' + client.name.split(' ')[0] + ' lee el ajuste, pero sus platillos siguen con las mismas cantidades.\n\n¿Guardar de todos modos?')) return;
    window.CBS.saveCheckinAdjustments(c.id, {
      coach_adj_nutrition: patch.cal ?? c.coach_adj_nutrition ?? '',
      coach_adj_steps: patch.pasos ?? c.coach_adj_steps ?? '',
      coach_adj_cardio: patch.cardio ?? c.coach_adj_cardio ?? '',
      coach_adj_training: patch.ent ?? c.coach_adj_training ?? '',
      coach_feedback: patch.fb ?? c.coach_feedback ?? ''
    }).then(res => {
      if (res.error) {
        alert(res.error);
        return;
      }
      setAdj({
        ...adj,
        [c.id]: undefined
      });
      loadCheckins();
    });
  };
  const scoreColor = (v, invert) => v == null ? cbColors.zinc300 : (invert ? v <= 2 : v >= 4) ? cbColors.ok600 : v === 3 ? cbColors.amber : cbColors.red;
  const ventanaAjuste = !ajuste ? null : cbE(AjustarPlatillos, {
    meta: { kcal: ajuste.antes, protein: ajuste.plan.protein, carbs: ajuste.plan.carbs, fat: ajuste.plan.fat }, kcal: ajuste.kcal, minimo: 1000, peso: ajuste.peso, soloMeta: true, nota: 'Al ajustar se guarda en su plan, y ' + client.name.split(' ')[0] + ' lo ve en Nutrición.',
    extra: ajuste.pasos ? 'Pasos: ' + (ajuste.plan.steps ? cbMiles(ajuste.plan.steps) : 'sin meta') + ' → ' + cbMiles(ajuste.pasos) + ' al día.' : null,
    meals: ajuste.plan.meals, menus: ajuste.menus, porId: ajuste.porId, porciones: ajuste.plan.porciones, onAplicar: aplicarPlatillos, onClose: () => setAjuste(null)
  });
  const barraAplicado = !aplicado ? null : cbE(BarraDeshacer, {
    texto: cbE(React.Fragment, null, cbE("b", null, 'Plan actualizado. '), [aplicado.a.meta.kcal ? cbMiles(aplicado.antes) + ' → ' + cbMiles(aplicado.a.meta.kcal) + ' kcal' : '', aplicado.n ? aplicado.n + (aplicado.n === 1 ? ' platillo ajustado' : ' platillos ajustados') : '',
      aplicado.pasos ? cbMiles(aplicado.pasos) + ' pasos al día' : ''].filter(Boolean).join(' · ') + '.'),
    ocupada: ocupado === 'deshacer', onDeshacer: deshacerAplicado, onCerrar: () => setAplicado(a => a && { ...a, cerrada: true })
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 14
    }
  }, ventanaAjuste, aplicado && !aplicado.cerrada ? barraAplicado : null, checkins && checkins.length >= 2 ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(SectionTitle, null, "Tendencias \xB7 \xFAltimas ", Math.min(checkins.length, 12), " semanas"), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, [{
    key: 'energia',
    label: 'Energía',
    bad: false
  }, {
    key: 'adhNutri',
    label: 'Nutrición',
    bad: false
  }, {
    key: 'adhEntreno',
    label: 'Entreno',
    bad: false
  }, {
    key: 'sueno',
    label: 'Sueño',
    bad: false
  }, {
    key: 'fatiga',
    label: 'Fatiga',
    bad: true
  }].map(q => {
    const sorted = [...checkins].sort((a, b) => a.week_number - b.week_number).slice(-12);
    const vals = sorted.map(c => c.scores[q.key]);
    const avg = vals.filter(v => v != null).reduce((a, b) => a + b, 0) / (vals.filter(v => v != null).length || 1);
    const trend = vals.length >= 2 ? vals[vals.length - 1] - vals[0] : 0;
    const trendBad = q.bad ? trend > 0 : trend < 0;
    const trendGood = q.bad ? trend < 0 : trend > 0;
    return /*#__PURE__*/React.createElement("div", {
      key: q.key,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 80,
        fontSize: 12,
        fontWeight: 600,
        color: cbColors.zinc600,
        flexShrink: 0
      }
    }, q.label), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        display: 'flex',
        gap: 3,
        alignItems: 'flex-end',
        height: 32
      }
    }, sorted.map((c, i) => {
      const v = c.scores[q.key];
      const h = v != null ? v / 5 * 100 : 10;
      const col = v == null ? cbColors.zinc100 : (q.bad ? v <= 2 : v >= 4) ? cbColors.ok500 : v === 3 ? cbColors.amber : cbColors.red;
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        title: `Sem ${c.week_number}: ${v ?? '—'}`,
        style: {
          flex: 1,
          height: h + '%',
          borderRadius: 4,
          background: col,
          minHeight: 4
        }
      });
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 28,
        textAlign: 'right',
        fontSize: 13,
        fontWeight: 700,
        color: trendGood ? cbColors.ok600 : trendBad ? cbColors.red : cbColors.zinc400
      }
    }, trend > 0 ? '↑' : trend < 0 ? '↓' : '→', Math.abs(Math.round(trend * 10) / 10)), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 28,
        textAlign: 'right',
        fontSize: 11.5,
        color: cbColors.zinc400
      }
    }, Math.round(avg * 10) / 10));
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      marginLeft: 90,
      gap: 3,
      marginTop: 4
    }
  }, [...checkins].sort((a, b) => a.week_number - b.week_number).slice(-12).map((c, i) => /*#__PURE__*/React.createElement("div", {
    key: i,
    style: {
      flex: 1,
      fontSize: 9,
      color: cbColors.zinc400,
      textAlign: 'center'
    }
  }, "S", c.week_number)))))) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(min(360px, 100%), 1fr))',
      gap: 14,
      alignItems: 'start'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: '0 0 0 2px'
    }
  }, "Check-ins semanales"), checkins && checkins.length ? /*#__PURE__*/React.createElement(Card, {
    pad: 0
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: 'auto'
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      width: '100%',
      borderCollapse: 'collapse',
      fontSize: 12
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Sem.', 'Peso', 'Energ\u00EDa', 'Nutrici\u00F3n', 'Entreno', 'Sue\u00F1o', 'Fatiga', ''].map(h => /*#__PURE__*/React.createElement("th", {
    key: h,
    style: {
      textAlign: 'left',
      padding: '8px 10px',
      fontSize: 10.5,
      color: cbColors.zinc400,
      textTransform: 'uppercase',
      borderBottom: '1px solid ' + cbColors.zinc200
    }
  }, h)))), /*#__PURE__*/React.createElement("tbody", null, [...checkins].sort((a, b) => b.week_number - a.week_number).map(c => {
    const pending = c.status === 'submitted';
    return /*#__PURE__*/React.createElement("tr", {
      key: c.id,
      onClick: () => {
        setOpenCk(o => ({ ...o, [c.id]: true }));
        const el = document.getElementById('checkin-card-' + c.id);
        if (el) el.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      },
      style: {
        cursor: 'pointer',
        background: pending ? cbColors.amber100 + '55' : 'transparent'
      },
      onMouseEnter: e => e.currentTarget.style.background = cbColors.zinc50,
      onMouseLeave: e => e.currentTarget.style.background = pending ? cbColors.amber100 + '55' : 'transparent'
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        fontWeight: 700,
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, "S", c.week_number), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 600
      }
    }, c.weight ?? "\u2014"), [['energia', false], ['adhNutri', false], ['adhEntreno', false], ['sueno', false], ['fatiga', true]].map(([key, bad]) => /*#__PURE__*/React.createElement("td", {
      key: key,
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100,
        fontWeight: 700,
        color: scoreColor(c.scores[key], bad)
      }
    }, c.scores[key] ?? "\u2014")), /*#__PURE__*/React.createElement("td", {
      style: {
        padding: '7px 10px',
        borderBottom: '1px solid ' + cbColors.zinc100
      }
    }, pending ? /*#__PURE__*/React.createElement(Badge, {
      tone: "warning",
      dot: true
    }, "Pendiente") : /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "Revisado")));
  }))))) : null, checkins === null ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando\u2026")) : null, checkins && !checkins.length && !deAntes.some(c => c.status === 'submitted') ? /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Empty, {
    icon: 'checkin',
    title: deAntes.length ? "Sin check-ins en este bloque" : "Sin check-ins todav\xEDa",
    sub: "Aparecer\xE1n aqu\xED en cuanto el cliente env\xEDe el primero desde su app."
  })) : null, [...deAntes.filter(c => c.status === 'submitted'), ...(checkins || []), ...(verAntes ? deAntes.filter(c => c.status !== 'submitted') : [])].map(c => {
    const pending = c.status === 'submitted';
    const flags = checkinFlagsCoach(c.scores);
    const a = adj[c.id] || {};
    const open = openCk[c.id] ?? (pending || !!adj[c.id]);
    return /*#__PURE__*/React.createElement("div", {
      key: c.id,
      id: 'checkin-card-' + c.id
    }, /*#__PURE__*/React.createElement(Card, {
      pad: 16,
      style: pending ? {
        border: '1.5px solid ' + cbColors.amber
      } : null
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 14
      }
    }, "Semana ", c.week_number, " \xB7 ", CB.fmtDate(c.week_date), c.actual ? null : cbE("span", { style: { fontWeight: 500, color: cbColors.zinc500 } }, " \xB7 bloque anterior")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, pending ? /*#__PURE__*/React.createElement(Badge, {
      tone: "warning",
      dot: true
    }, "Pendiente de revisar") : /*#__PURE__*/React.createElement(Badge, {
      tone: "success"
    }, "Revisado"), /*#__PURE__*/React.createElement("span", {
      onClick: () => {
        if (!window.confirm(`¿Borrar el check-in de la Semana ${c.week_number}? Esta acción no se puede deshacer.`)) return;
        window.CBS.deleteCheckin(c.id).then(res => {
          if (res.error) {
            alert('No se pudo borrar: ' + res.error);
            return;
          }
          setTodosCk(prev => (prev || []).filter(x => x.id !== c.id));
        });
      },
      title: "Borrar check-in",
      style: {
        padding: 6,
        cursor: 'pointer',
        color: cbColors.zinc400,
        fontSize: 15
      }
    }, cbE(CbIcon, { name: 'borrar', size: 16 })))), cbE(Btn, {
      size: "sm", variant: "ghost", onClick: () => setOpenCk(o => ({ ...o, [c.id]: !open })), style: { padding: "4px 0", color: cbColors.emerald700 }
    }, open ? "Ocultar detalle" : "Ver detalle y ajustes"), !open ? null : cbE(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 6,
        marginBottom: 8
      }
    }, CHECKIN_QUESTIONS_COACH.map(q => /*#__PURE__*/React.createElement("div", {
      key: q.key,
      style: {
        fontSize: 11.5,
        background: cbColors.zinc50,
        borderRadius: 8,
        padding: '5px 8px'
      }
    }, q.label, " ", /*#__PURE__*/React.createElement("b", {
      style: {
        color: scoreColor(c.scores[q.key], q.bad)
      }
    }, c.scores[q.key] ?? '—')))), c.weight ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12.5,
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("b", null, c.weight, " kg")) : null, flags.length ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.amber700,
        background: cbColors.amber100,
        borderRadius: 8,
        padding: '6px 10px',
        marginBottom: 8
      }
    }, flags.join(' · ')) : null, c.patient_difficult ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        background: cbColors.zinc50,
        borderRadius: 10,
        padding: '8px 12px',
        marginBottom: 6,
        color: cbColors.zinc600
      }
    }, /*#__PURE__*/React.createElement("b", null, "Lo m\xE1s dif\xEDcil:"), " ", c.patient_difficult) : null, c.patient_comment ? /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 13,
        background: cbColors.zinc50,
        borderRadius: 10,
        padding: '8px 12px',
        marginBottom: 8,
        color: cbColors.zinc600
      }
    }, "\u201C", c.patient_comment, "\u201D") : null, cbE("div", { style: { fontSize: 12.5, fontWeight: 600, color: cbColors.zinc600, margin: '12px 0 8px' } }, cbAjustesVisibles(Date.now()) ? 'Al guardar, ' + client.name.split(' ')[0] + ' lee estos cinco cuadros en su pantalla de Hoy.' : null), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 8,
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement(Field, {
      label: "Ajuste calor\xEDas/nutrici\xF3n"
    }, /*#__PURE__*/React.createElement(TextInput, {
      value: a.cal ?? c.coach_adj_nutrition ?? '',
      placeholder: 'Ej. -150',
      onChange: e => setAdj({
        ...adj,
        [c.id]: {
          ...a,
          cal: e.target.value
        }
      })
    })), /*#__PURE__*/React.createElement(Field, {
      label: "Ajuste pasos/NEAT"
    }, /*#__PURE__*/React.createElement(TextInput, {
      value: a.pasos ?? c.coach_adj_steps ?? '',
      placeholder: 'Ej. 9000',
      onChange: e => setAdj({
        ...adj,
        [c.id]: {
          ...a,
          pasos: e.target.value
        }
      })
    })), /*#__PURE__*/React.createElement(Field, {
      label: "Ajuste cardio"
    }, /*#__PURE__*/React.createElement(TextInput, {
      value: a.cardio ?? c.coach_adj_cardio ?? '',
      onChange: e => setAdj({
        ...adj,
        [c.id]: {
          ...a,
          cardio: e.target.value
        }
      })
    })), /*#__PURE__*/React.createElement(Field, {
      label: "Ajuste entreno"
    }, /*#__PURE__*/React.createElement(TextInput, {
      value: a.ent ?? c.coach_adj_training ?? '',
      onChange: e => setAdj({
        ...adj,
        [c.id]: {
          ...a,
          ent: e.target.value
        }
      })
    }))), /*#__PURE__*/React.createElement(Field, {
      label: "Feedback general"
    }, /*#__PURE__*/React.createElement(TextArea, {
      rows: 2,
      value: a.fb ?? c.coach_feedback ?? '',
      onChange: e => setAdj({
        ...adj,
        [c.id]: {
          ...a,
          fb: e.target.value
        }
      })
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 8,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      disabled: !!ocupado,
      onClick: () => aplicarAlPlan(c)
    }, ocupado === 'abrir' ? 'Abriendo…' : 'Aplicar al plan activo'), /*#__PURE__*/React.createElement(Btn, {
      size: "sm",
      onClick: () => saveAdj(c)
    }, pending ? 'Guardar y marcar revisado' : 'Guardar cambios')))));
  }), deAntes.some(c => c.status !== 'submitted') ? cbE(Btn, {
    size: 'sm', variant: 'outline', onClick: () => setVerAntes(v => !v), style: { alignSelf: 'flex-start' }
  }, verAntes ? 'Ocultar los de bloques anteriores' : 'Ver los de bloques anteriores (' + deAntes.filter(c => c.status !== 'submitted').length + ')') : null), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(SectionTitle, {
    style: {
      margin: '0 0 12px 2px'
    }
  }, "Mensajes", /*#__PURE__*/React.createElement("span", {
    style: {
      marginLeft: 8,
      width: 8,
      height: 8,
      borderRadius: 9999,
      background: cbColors.ok500,
      display: 'inline-block',
      verticalAlign: 'middle'
    },
    title: "Tiempo real"
  })), /*#__PURE__*/React.createElement(Card, {
    pad: 0,
    style: {
      display: 'flex',
      flexDirection: 'column',
      height: 480
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1,
      overflowY: 'auto',
      padding: 16,
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, msgs === null ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13
    }
  }, "Cargando\u2026") : null, msgs && !msgs.length ? /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      color: cbColors.zinc400,
      fontSize: 13,
      marginTop: 20
    }
  }, "A\xFAn no hay mensajes con este cliente.") : null, (msgs || []).map(m => {
    const mine = m.sender_id === coachId;
    return /*#__PURE__*/React.createElement("div", {
      key: m.id,
      style: {
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: '82%'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        background: mine ? cbColors.sel : cbColors.zinc100,
        color: mine ? '#fff' : cbColors.zinc900,
        padding: '9px 13px',
        borderRadius: mine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
        fontSize: 13.5
      }
    }, m.body), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: 10.5,
        color: cbColors.zinc400,
        marginTop: 3,
        textAlign: mine ? 'right' : 'left'
      }
    }, cbLocalDateTime(m.created_at), /*#__PURE__*/React.createElement("span", {
      onClick: () => deleteMsg(m.id),
      title: "Eliminar mensaje",
      style: {
        display: 'inline-block',
        verticalAlign: 'middle',
        marginLeft: 8,
        cursor: 'pointer',
        color: cbColors.zinc400
      }
    }, cbE(CbIcon, { name: 'borrar', size: 16 }))));
  }), /*#__PURE__*/React.createElement("div", {
    ref: bottomRef
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      padding: 12,
      borderTop: '1px solid ' + cbColors.zinc100
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    placeholder: "Mensaje para el cliente\u2026",
    value: text,
    onChange: e => setText(e.target.value),
    onKeyDown: e => e.key === 'Enter' && send(),
    style: {
      borderRadius: 9999
    }
  }), /*#__PURE__*/React.createElement(Btn, {
    onClick: send,
    disabled: busy
  }, "Enviar"))))));
}
Object.assign(window, {
  ClientDetail
});
/* Expediente deportivo (PAR-Q+ / preparticipación) -- SI_NO_OPTS/LESION_OPTS/
   NIVEL_DEPORTIVO_OPTS ya están declaradas en el chunk "UI compartida"
   (7976e917), que carga antes que este -- no volver a declararlas aquí
   (rompe toda la app con "Identifier ... has already been declared", todos
   los chunks comparten el mismo scope global). */
/* ── De lo que marcó el cliente a prioridades ──
   PROPUESTA pendiente de validar por el coach: lo que más quiere = Primaria, lo que también le gustaría = Secundaria y lo demás
   = Terciaria. Máxima nunca sale de aquí: es para bloques posteriores y la pone él. El número dice cuántos escalones abajo
   va cada músculo de esa zona: en hombros, el lateral lleva la prioridad, el posterior uno menos y el anterior queda en
   Terciaria porque ya trabaja en los empujes. Solo es el punto de partida de "Prioridades y volumen": nada se guarda sin él. */
const ZONA_MUSCULOS = {
  hombros: { 'Deltoide lateral': 0, 'Deltoide posterior': 1, 'Deltoide anterior': 2 }, brazos: { 'Bíceps': 0, 'Tríceps': 0 }, pecho: { 'Pecho': 0 }, espalda: { 'Espalda': 0 }, abdomen: { 'Abdomen': 0 },
  gluteos: { 'Glúteo': 0 }, pierna_frente: { 'Cuádriceps': 0 }, pierna_atras: { 'Isquiotibiales': 0 }, pierna_interior: { 'Aductores': 0 }, pantorrillas: { 'Pantorrilla': 0 }
};
const ESCALON_PRIORIDAD = ['Primaria', 'Secundaria', 'Terciaria'];
const prioridadesDeInteres = v => {
  const { mas, tambien } = leerInteres(v);
  if (!mas.length && !tambien.length) return null;
  const out = Object.fromEntries(VOL_GROUPS.map(g => [g, 'Terciaria']));
  [mas, tambien].forEach((zonas, i) => zonas.forEach(z => Object.entries(ZONA_MUSCULOS[z]).forEach(([g, baja]) => { out[g] = ESCALON_PRIORIDAD[Math.min(2, i + baja)]; })));
  return out;
};
// Quien llenó su expediente antes de los botones solo escribió texto: se buscan ahí las zonas, en el orden en que las puso.
// Con un "no", un "menos" o una molestia no se interpreta nada. El texto siempre se enseña junto.
const ZONA_PALABRAS = {
  hombros: /\b(hombros?|deltoides?|tren superior)\b/, brazos: /\b(brazos?|biceps(?! femoral)|triceps)\b/, pecho: /\b(pechos?|pectoral(es)?|tren superior)\b/, espalda: /\b(espalda|dorsal(es)?|tren superior)\b/, abdomen: /\b(abdomen|abdominal(es)?|abs)\b/,
  gluteos: /\b(gluteos?|pompas|pompis|nalgas?|tren inferior)\b/, pierna_frente: /\b(piernas?|cuadriceps|tren inferior)\b/, pierna_atras: /\b(piernas?|femoral(es)?|isquios?|isquiotibial(es)?|tren inferior)\b/, pierna_interior: /\b(entrepierna|aductor(es)?|(pierna|muslo|cara|parte) (interior|interna|interno))\b/, pantorrillas: /\b(pantorrillas?|chamorros?|gemelos?)\b/
};
const interesDeTexto = texto => {
  const t = (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\b(no|ni|sin|menos|excepto|salvo|evit\w*|tampoco|nada|lesion\w*|lastim\w*|dolor\w*|duele\w*|molest\w*)\b/.test(t)) return null;
  const zonas = Object.keys(ZONA_PALABRAS).map(z => [z, t.search(ZONA_PALABRAS[z])]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  return zonas.length ? { mas: zonas.slice(0, TOPE_ZONAS.mas), tambien: zonas.slice(TOPE_ZONAS.mas, TOPE_ZONAS.mas + TOPE_ZONAS.tambien) } : null;
};
// Todo lo que el panel necesita saber de la sección "Entrenamiento" del expediente
const interesDelExpediente = entrenamiento => {
  const e = entrenamiento || {}, texto = (e.prioridad_muscular || '').trim();
  const contesto = !!interesTexto(e.musculos_interes);
  const v = contesto ? e.musculos_interes : interesDeTexto(texto);
  return { texto, dice: interesTexto(v), deTexto: !contesto && !!v, parejo: leerInteres(v).parejo, prioridades: prioridadesDeInteres(v) };
};
// Si tarda, el panel sigue sin él
const cargarInteres = patientId => Promise.race([
  leerExpediente(patientId).then(({ rec, error }) => error ? { error: true } : interesDelExpediente(rec.entrenamiento)),
  new Promise(r => setTimeout(r, 5000, { error: true }))
]);
/* ── Arriba de "Prioridades y volumen": qué quiere el cliente y de dónde salió ── */
function AvisoInteres({ interes, groups, rows, onAssign, onRetry }) {
  const h = React.createElement;
  const [vacia] = React.useState(() => groups.every(g => rows[g].priority === '—')); // como abrió: así el aviso no aparece ni se quita a media tarea
  const { error, texto, dice, deTexto, parejo, prioridades } = interes;
  if (!vacia && !prioridades && !parejo && !texto) return null;
  const puestas = !!prioridades && groups.every(g => rows[g].priority === prioridades[g]);
  const cita = texto ? '“' + texto + '”' : '';
  const titulo = error ? 'No pude leer su expediente' : puestas ? 'Prioridades puestas según su expediente' : prioridades || parejo || texto ? 'Lo que dice su expediente' : 'Su expediente no dice qué quiere trabajar';
  const cuerpo = error ? 'Revisa tu conexión, o elige tú las prioridades.'
    : prioridades ? (deTexto ? 'Escribió: ' + cita + '. Lo entendí así. ' : '') + prioridadesTexto(prioridades) + (cita && !deTexto ? ' Con sus palabras: ' + cita + '.' : '')
    : parejo ? dice + (cita ? ' Con sus palabras: ' + cita + '.' : '') + ' Elige tú las prioridades o usa una plantilla.'
    : texto ? 'Escribió: ' + cita + '. Elige tú las prioridades.' : 'Si lo marcas en su pestaña Expediente, aquí salen puestas.';
  const boton = error ? ['Reintentar', onRetry] : puestas ? ['Empezar de cero', () => onAssign(Object.fromEntries(groups.map(g => [g, '—'])))] : prioridades ? ['Poner estas prioridades', () => onAssign(prioridades)] : null;
  return h("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px', fontSize: 13.5, lineHeight: 1.5, color: cbColors.zinc600, background: cbColors.zinc50, border: '1px solid ' + cbColors.zinc200, borderRadius: 12, padding: '10px 14px', marginBottom: 12 } }, h("div", { role: 'status', style: { flex: '1 1 260px', overflowWrap: 'anywhere' } }, h("div", { style: { fontSize: 14.5, fontWeight: 700, color: cbColors.zinc900 } }, titulo), cuerpo), boton ? h(Btn, { size: 'sm', variant: 'outline', style: { minHeight: 44 }, onClick: boton[1] }, boton[0]) : null);
}
const prioridadesTexto = map => ['Primaria', 'Secundaria'].map(k => [k, VOL_GROUPS.filter(g => map[g] === k)]).filter(x => x[1].length).map(([k, gs]) => k + ': ' + juntarConY(gs) + '.').join(' ') + ' Lo demás, en Terciaria.';
const EXPEDIENTE_SECTIONS = [{
  key: 'bioquimicos',
  title: 'B · Bioquímicos',
  fields: [{
    key: 'fecha_estudio',
    label: 'Fecha del estudio'
  }, {
    key: 'glucosa',
    label: 'Glucosa'
  }, {
    key: 'colesterol_total',
    label: 'Colesterol total'
  }, {
    key: 'hdl',
    label: 'HDL'
  }, {
    key: 'ldl',
    label: 'LDL'
  }, {
    key: 'trigliceridos',
    label: 'Triglicéridos'
  }, {
    key: 'hba1c',
    label: 'Hemoglobina glucosilada'
  }, {
    key: 'otros_estudios',
    label: 'Otros estudios relevantes',
    textarea: true
  }]
}, {
  key: 'clinicos',
  title: 'C · Clínicos',
  fields: [{
    key: 'antecedentes_patologicos',
    label: 'Antecedentes patológicos personales',
    textarea: true
  }, {
    key: 'antecedentes_heredofamiliares',
    label: 'Antecedentes heredofamiliares',
    textarea: true
  }, {
    key: 'medicamentos_actuales',
    label: 'Medicamentos actuales',
    textarea: true
  }, {
    key: 'alergias_medicas',
    label: 'Alergias médicas',
    textarea: true
  }, {
    key: 'cirugias_previas',
    label: 'Cirugías previas',
    textarea: true
  }, {
    key: 'sintomas_gi',
    label: 'Síntomas gastrointestinales',
    textarea: true
  }]
}, {
  key: 'dieteticos',
  title: 'D · Dietéticos',
  fields: [{
    key: 'alergias_alimentarias',
    label: 'Alergias / intolerancias alimentarias',
    textarea: true
  }, {
    key: 'alimentos_le_gustan',
    label: 'Alimentos que le gustan',
    textarea: true
  }, {
    key: 'alimentos_no_le_gustan',
    label: 'Alimentos que no le gustan / no consume',
    textarea: true
  }, {
    key: 'comidas_al_dia',
    label: 'Número de comidas al día actual'
  }, {
    key: 'quien_cocina',
    label: '¿Quién cocina / dónde come normalmente?'
  }, {
    key: 'consumo_agua',
    label: 'Consumo de agua actual (aprox.)'
  }, {
    key: 'suplementos_actuales',
    label: 'Suplementos actuales',
    textarea: true
  }, {
    key: 'recordatorio_24h',
    label: 'Recordatorio de 24 horas — qué come en un día típico (desayuno, colaciones, comida, cena, con horarios si los recuerda)',
    textarea: true,
    rows: 6
  }]
}, {
  key: 'estilo_vida',
  title: 'E · Estilo de vida',
  fields: [{
    key: 'actividad_fisica_actual',
    label: 'Actividad física actual (fuera del gym)',
    textarea: true
  }, {
    key: 'horas_sueno',
    label: 'Horas de sueño promedio'
  }, {
    key: 'nivel_estres',
    label: 'Nivel de estrés percibido'
  }, {
    key: 'tabaco',
    label: 'Tabaco'
  }, {
    key: 'alcohol',
    label: 'Alcohol'
  }, {
    key: 'ocupacion_horario',
    label: 'Ocupación y horario laboral',
    textarea: true
  }]
}, {
  key: 'salud_deportiva',
  title: 'Salud deportiva (PAR-Q+)',
  fields: [{
    key: 'banderas_dolor_pecho',
    label: '¿Dolor en el pecho al hacer esfuerzo físico?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_mareo_desmayo',
    label: '¿Se marea, pierde el equilibrio o se desmaya con el esfuerzo?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_corazon_presion',
    label: '¿Le han diagnosticado un problema del corazón o presión arterial alta?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_hueso_articulacion',
    label: '¿Tiene algún problema óseo o articular que empeore con el ejercicio?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_medicamento',
    label: '¿Toma actualmente algún medicamento por alguna condición médica?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_otra_razon',
    label: '¿Alguna otra razón médica para no hacer ejercicio sin supervisión?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_detalle',
    label: 'Si respondió "Sí" a alguna de las anteriores, explique',
    textarea: true
  }, {
    key: 'lesion_tobillo_pie',
    label: 'Lesiones · tobillo / pie',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_rodilla',
    label: 'Lesiones · rodilla',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_cadera',
    label: 'Lesiones · cadera',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_espalda_baja',
    label: 'Lesiones · espalda baja',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_espalda_alta_hombro',
    label: 'Lesiones · espalda alta / hombro',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_codo_muneca',
    label: 'Lesiones · codo / muñeca',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesion_cuello',
    label: 'Lesiones · cuello',
    select: true,
    options: LESION_OPTS
  }, {
    key: 'lesiones_detalle',
    label: 'Detalle de lesiones activas o resueltas (cuándo, cómo ocurrió, tratamiento, limitación actual)',
    textarea: true
  }, {
    key: 'anos_entrenando',
    label: 'Años entrenando de forma constante'
  }, {
    key: 'deportes_practica',
    label: 'Deporte(s) que practica o va a practicar',
    textarea: true
  }, {
    key: 'nivel_deportivo',
    label: 'Nivel deportivo',
    select: true,
    options: NIVEL_DEPORTIVO_OPTS
  }, {
    key: 'consentimiento_acepta',
    label: '¿Declara que la información de este expediente es verídica y que entiende los riesgos del entrenamiento físico?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'consentimiento_fecha',
    label: 'Fecha'
  }]
}, {
  key: 'entrenamiento',
  title: 'Entrenamiento · gustos y prioridades',
  fields: [{
    key: 'experiencia_previa',
    label: 'Experiencia previa entrenando',
    textarea: true
  }, {
    key: 'actividades_le_gustan',
    label: 'Actividades que le gustan (pesas, cardio, funcional, deportes…)',
    textarea: true
  }, {
    key: 'actividades_evita',
    label: 'Actividades que NO le gustan / evita',
    textarea: true
  }, {
    key: 'prioridad_principal',
    label: 'Prioridad principal (ej. fuerza, estética, salud, rendimiento, rehabilitación)'
  }, {
    key: 'prioridad_muscular',
    label: 'Grupos musculares que quiere priorizar / desarrollar más',
    textarea: true,
    rows: 3,
    musculos: true
  }, {
    key: 'lesiones_limitaciones',
    label: 'Lesiones o limitaciones físicas',
    textarea: true
  }, {
    key: 'dias_disponibles',
    label: 'Días y horarios disponibles para entrenar'
  }, {
    key: 'lugar_entrenamiento',
    label: 'Lugar / equipo disponible (gym completo, casa, poco equipo…)'
  }]
}];

function DTExpediente({
  client,
  coachId
}) {
  const [data, setData] = React.useState(null); // null = cargando
  const [savedAt, setSavedAt] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  // Paciente "solo entrenamiento" -- no se le pide/muestra nada de nutrición.
  // Las demás secciones se dejan (bioquímicos/clínicos/estilo de vida también
  // importan para entrenar seguro). Nunca se borran datos ya guardados.
  const visibleSections = EXPEDIENTE_SECTIONS.filter(s => !(client.services === 'entreno' && s.key === 'dieteticos'));
  const tocado = React.useRef({}); // solo lo que cambió aquí
  const armar = (rec, cambios) => ({ ...unirExpediente(rec, EXPEDIENTE_SECTIONS.map(s => s.key), cambios), notas_generales: cambios.notas_generales ?? (rec.notas_generales || '') });
  const cargar = () => {
    setData(null);
    leerExpediente(client.id).then(({ rec, error }) => setData(error ? 'error' : armar(rec, {})));
  };
  React.useEffect(cargar, [client.id]);
  const updateField = (sectionKey, fieldKey, value) => {
    tocado.current = { ...tocado.current, [sectionKey]: { ...tocado.current[sectionKey], [fieldKey]: value } };
    setData(prev => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [fieldKey]: value
      }
    }));
  };
  const save = async () => {
    setBusy(true);
    setErr('');
    const { rec, error } = await leerExpediente(client.id);
    const res = error ? { error: SIN_GUARDAR } : await window.CBS.saveClinicalRecord(client.id, coachId, armar(rec, tocado.current));
    setBusy(false);
    if (res.error) {
      setErr(res.error);
      return;
    }
    setData(armar(rec, tocado.current)); // si el cliente llenó algo mientras tanto, aquí aparece
    setSavedAt(Date.now());
  };
  const exportPDF = () => {
    const limpio = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'); // lo escribe el cliente: va como texto, nunca como código
    const sectionHtml = s => {
      const val = f => [f.musculos ? interesTexto((data[s.key] || {}).musculos_interes) : '', (data[s.key] || {})[f.key]].filter(Boolean).join(' ') || '—';
      const rows = s.fields.map(f => `<div class="row"><span class="lbl">${f.label}</span><span class="val">${limpio(val(f))}</span></div>`).join('');
      return `<h2>${s.title}</h2><div class="section">${rows}</div>`;
    };
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Expediente clínico · ${limpio(client.name)}</title>
    <style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:780px;margin:0 auto;padding:32px;color:#111}
    h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:20px 0 8px;color:#065F46;border-bottom:2px solid #D1FAE5;padding-bottom:4px}
    .meta{font-size:12.5px;color:#6B7280;margin-bottom:16px}
    .section{border:1px solid #E5E7EB;border-radius:10px;overflow:hidden}
    .row{display:flex;justify-content:space-between;gap:16px;padding:7px 12px;font-size:12.5px;border-top:1px dashed #F3F4F6}
    .row:first-child{border-top:none}.lbl{color:#6B7280;flex-shrink:0}.val{text-align:right;font-weight:600}
    @media print{body{padding:12px}}</style></head><body>
    <h1>Expediente clínico</h1>
    <div class="meta">${limpio(client.name)} · Generado el ${CB.fmtDate(CB.TODAY)}</div>
    ${visibleSections.map(sectionHtml).join('')}
    ${data.notas_generales ? `<h2>Notas generales</h2><div class="section"><div class="row"><span class="val" style="text-align:left">${limpio(data.notas_generales)}</span></div></div>` : ''}
    <p style="font-size:11px;color:#9CA3AF;margin-top:32px;text-align:center">Corbella Balance · Generado el ${CB.fmtDate(CB.TODAY)}</p>
    </body></html>`;
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };
  if (data === null) {
    return React.createElement(Card, null, React.createElement("div", {
      style: {
        padding: 28,
        textAlign: 'center',
        color: cbColors.zinc400
      }
    }, "Cargando…"));
  }
  if (data === 'error') return React.createElement(ExpedienteSinLeer, { onRetry: cargar });
  const renderField = (sectionKey, f) => {
    const value = (data[sectionKey] && data[sectionKey][f.key]) || '';
    if (f.musculos && client.services !== 'nutricion') {
      const { prioridades, deTexto } = interesDelExpediente(data[sectionKey]);
      return React.createElement(MusculosInteres, {
        key: f.key, coach: true, value: data[sectionKey].musculos_interes, onChange: v => updateField(sectionKey, 'musculos_interes', v), texto: value, onTexto: t => updateField(sectionKey, f.key, t)
      }, prioridades ? React.createElement("div", { role: 'status', style: { fontSize: 13, lineHeight: 1.5, color: cbColors.zinc600, background: cbColors.zinc50, borderRadius: 10, padding: '9px 12px' } }, React.createElement("b", null, deTexto ? 'Por lo que escribió, al programar salen puestas: ' : 'Al programar salen puestas: '), prioridadesTexto(prioridades)) : null);
    }
    const input = f.textarea ? React.createElement(TextArea, {
      value: value,
      rows: f.rows || 2,
      onChange: e => updateField(sectionKey, f.key, e.target.value)
    }) : f.select ? React.createElement(Select, {
      options: f.options,
      value: value,
      onChange: e => updateField(sectionKey, f.key, e.target.value)
    }) : React.createElement(TextInput, {
      value: value,
      onChange: e => updateField(sectionKey, f.key, e.target.value)
    });
    return React.createElement(Field, {
      key: f.key,
      label: f.label,
      style: f.textarea ? {
        gridColumn: '1/-1'
      } : null
    }, input);
  };
  const verEstudioSubido = async () => {
    const info = data.bioquimicos && data.bioquimicos.archivo_url;
    if (!info) return;
    const res = await window.CBS.getSignedLabResultUrl(info);
    if (res.error || !res.url) {
      alert('No se pudo abrir el archivo: ' + (res.error || ''));
      return;
    }
    window.open(res.url, '_blank');
  };
  const renderSection = s => {
    const archivoPaciente = s.key === 'bioquimicos' && data.bioquimicos && data.bioquimicos.archivo_url;
    const archivoBtn = archivoPaciente ? React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      style: {
        marginBottom: 12
      },
      onClick: verEstudioSubido
    }, 'Ver estudio subido por el paciente (' + (data.bioquimicos.archivo_nombre || 'archivo') + ')') : null;
    return React.createElement(Card, {
      key: s.key,
      style: {
        marginBottom: 14
      }
    }, React.createElement(SectionTitle, null, s.title), archivoBtn, React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 12
      }
    }, s.fields.map(f => renderField(s.key, f))));
  };
  const header = React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
      flexWrap: 'wrap',
      gap: 8
    }
  }, React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      margin: 0
    }
  }, "Formato ABCDE de valoración nutricional, más gustos y prioridades de entrenamiento. Se guarda como un solo expediente por paciente (se actualiza, no se acumulan copias). Las medidas antropométricas (A) viven en la pestaña \"Progreso\", con historial y gráficas mes a mes."), React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, React.createElement(Btn, {
    size: "sm",
    variant: "outline",
    onClick: exportPDF
  }, "PDF"), React.createElement(Btn, {
    size: "sm",
    onClick: save,
    disabled: busy
  }, busy ? 'Guardando…' : savedAt && Date.now() - savedAt < 4000 ? '✓ Guardado' : 'Guardar expediente')));
  const notesCard = React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, React.createElement(SectionTitle, null, "Notas generales"), React.createElement(TextArea, {
    value: data.notas_generales || '',
    rows: 3,
    placeholder: "Cualquier otra observación relevante que no encaje arriba…",
    onChange: e => {
      const notas_generales = e.target.value;
      tocado.current = { ...tocado.current, notas_generales };
      setData(prev => ({ ...prev, notas_generales }));
    }
  }));
  return React.createElement("div", null, header, err ? React.createElement("div", {
    style: {
      marginBottom: 14,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 12.5,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null, visibleSections.map(renderSection), notesCard);
}
function DTProgramosAnteriores({
  client,
  borradores,
  onAbrir,
  onActivar,
  onBorrado
}) {
  const [programs, setPrograms] = React.useState(null);
  const [openId, setOpenId] = React.useState(null);
  const [openProgram, setOpenProgram] = React.useState(null);
  const [loadingOpen, setLoadingOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState(null);
  React.useEffect(() => {
    window.CBS.listPrograms(client.id).then(setPrograms);
  }, [client.id]);
  const handleDeleteProgram = async p => {
    if (!window.confirm(`¿Borrar "${p.name}" (${p.weeks_total} semanas, empezó ${CB.fmtDate(p.start_date)}) para siempre? Se perderá todo su historial de sesiones registradas. Esta acción no se puede deshacer.`)) return;
    setDeletingId(p.id);
    const res = await window.CBS.deleteProgram(p.id);
    setDeletingId(null);
    if (res.error) {
      alert('No se pudo borrar: ' + res.error);
      return;
    }
    setPrograms(prev => prev.filter(x => x.id !== p.id));
    onBorrado(p.id);
  };
  const openDetail = async id => {
    setOpenId(id);
    setLoadingOpen(true);
    const full = await window.CBS.getProgramById(id, client.id);
    setOpenProgram(full);
    setLoadingOpen(false);
  };
  const exportOldProgramPDF = prog => {
    const secLabel = {
      calentamiento: 'Calentamiento',
      principal: 'Principal',
      enfriamiento: 'Enfriamiento'
    };
    const exRow = dx => `<div class="ex-row"><span>${dx.name}</span><span>${dx.sets}×${dx.reps}${dx.rir != null ? ' · RIR ' + dx.rir : ''} · ${LOAD_LABEL[dx.load] || dx.load || ''} · ${dx.restSec || 60}s desc.</span></div>`;
    const dayBlock = day => {
      const warm = day.exercises.filter(dx => dx.section === 'calentamiento');
      const main = day.exercises.filter(dx => dx.section !== 'calentamiento' && dx.section !== 'enfriamiento');
      const cool = day.exercises.filter(dx => dx.section === 'enfriamiento');
      return `<div class="day"><div class="day-hdr">${day.name}</div>
      ${warm.length ? `<div class="sec-lbl">${secLabel.calentamiento}</div>${warm.map(exRow).join('')}` : ''}
      ${main.length ? main.map(exRow).join('') : '<div class="ex-row" style="color:#9CA3AF">Sin ejercicios.</div>'}
      ${cool.length ? `<div class="sec-lbl">${secLabel.enfriamiento}</div>${cool.map(exRow).join('')}` : ''}
      </div>`;
    };
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Rutina (archivo) · ${client.name}</title>
    <style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:780px;margin:0 auto;padding:32px;color:#111}
    h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 8px;color:#065F46;border-bottom:2px solid #D1FAE5;padding-bottom:4px}
    .meta{font-size:13px;color:#6B7280;margin-bottom:16px}
    .day{margin-bottom:14px;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden}
    .day-hdr{background:#F9FAFB;padding:10px 14px;font-weight:700;font-size:14px}
    .sec-lbl{padding:6px 14px 0 14px;font-size:11px;font-weight:700;color:#6B7280}
    .ex-row{display:flex;justify-content:space-between;padding:6px 14px;font-size:12.5px;border-top:1px dashed #F3F4F6}
    @media print{body{padding:12px}}</style></head><body>
    <h1>Rutina de entrenamiento (archivo)</h1>
    <div class="meta">${client.name} · ${prog.name} · Programa anterior</div>
    ${prog.weeks.map(w => `<h2>Semana ${w.week}</h2>${w.days.map(dayBlock).join('')}`).join('')}
    </body></html>`;
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };
  if (programs === null) {
    return React.createElement(Card, null, React.createElement("div", {
      style: {
        padding: 28,
        textAlign: 'center',
        color: cbColors.zinc400
      }
    }, "Cargando…"));
  }
  if (!programs.length) {
    return React.createElement(Card, null, React.createElement(Empty, {
      icon: 'expediente',
      title: "Todavía no hay programas anteriores",
      sub: "En cuanto crees un programa nuevo para este paciente, el anterior queda guardado aquí — nunca se borra solo."
    }));
  }
  const renderProgramCard = p => {
    const esBorrador = borradores.some(b => b.id === p.id);
    const badge = p.status === 'active' ? React.createElement(Badge, {
      tone: "success"
    }, "Activo actualmente") : esBorrador ? React.createElement(Badge, {
      tone: "warning"
    }, "Borrador") : React.createElement(Badge, {
      tone: "neutral"
    }, "Archivado");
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
        fontSize: 14.5
      }
    }, p.name), badge);
    const meta = React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc500
      }
    }, p.weeks_total, esBorrador ? " semanas · Empieza " : " semanas · Empezó ", CB.fmtDate(p.start_date));
    const btn = React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => esBorrador ? onAbrir(p.id) : openDetail(p.id),
      style: {
        marginTop: 10
      }
    }, esBorrador ? "Abrir borrador" : "Ver detalle →");
    const actBtn = p.status === 'active' || esBorrador ? null : React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => onActivar(p),
      style: {
        marginTop: 10,
        marginLeft: 8
      }
    }, "Volver a activar");
    const delBtn = p.status === 'active' ? null : React.createElement(Btn, {
      size: "sm",
      variant: "outline",
      onClick: () => handleDeleteProgram(p),
      disabled: deletingId === p.id,
      style: {
        marginTop: 10,
        marginLeft: 8,
        color: cbColors.red,
        borderColor: cbColors.red
      }
    }, deletingId === p.id ? 'Borrando…' : 'Borrar');
    return React.createElement(Card, {
      key: p.id,
      pad: 14
    }, head, meta, btn, actBtn, delBtn);
  };
  const renderDayReadOnly = day => {
    const exRows = day.exercises.map(dx => React.createElement("div", {
      key: dx.id,
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 12.5,
        padding: '5px 0',
        borderTop: '1px dashed ' + cbColors.zinc100
      }
    }, React.createElement("span", null, dx.name), React.createElement("span", {
      style: {
        color: cbColors.zinc500
      }
    }, dx.sets, "×", dx.reps, dx.rir != null ? ' · RIR ' + dx.rir : '')));
    return React.createElement("div", {
      key: day.id,
      style: {
        border: '1px solid ' + cbColors.zinc100,
        borderRadius: 10,
        padding: '10px 12px',
        marginBottom: 8
      }
    }, React.createElement("div", {
      style: {
        fontWeight: 700,
        fontSize: 13,
        marginBottom: 4
      }
    }, day.name), day.exercises.length ? exRows : React.createElement("div", {
      style: {
        fontSize: 12,
        color: cbColors.zinc400
      }
    }, "Sin ejercicios."));
  };
  // Mismo cálculo que la pestaña "Dosificación" para el programa activo — series
  // totales y promedio semanal por grupo muscular, para poder comparar bloques.
  const volumeSummary = prog => {
    const weeks = prog.weeks.map(w => w.week);
    const byGW = {};
    prog.weeks.forEach(w => w.days.forEach(day => day.exercises.forEach(dx => {
      if (!dx.group) return;
      byGW[dx.group] = byGW[dx.group] || {};
      byGW[dx.group][w.week] = (byGW[dx.group][w.week] || 0) + (dx.sets || 0);
    })));
    return VOL_GROUPS.map(g => {
      const total = weeks.reduce((a, w) => a + ((byGW[g] && byGW[g][w]) || 0), 0);
      return {
        group: g,
        total,
        avg: weeks.length ? Math.round(total / weeks.length * 10) / 10 : 0
      };
    }).filter(x => x.total > 0);
  };
  const renderVolumeTable = prog => {
    const rows = volumeSummary(prog);
    if (!rows.length) return null;
    return React.createElement(Card, {
      style: {
        marginBottom: 16,
        background: cbColors.zinc50
      }
    }, React.createElement(SectionTitle, null, "Volumen (series por grupo muscular)"), React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
        gap: 8
      }
    }, rows.map(r => React.createElement("div", {
      key: r.group,
      style: {
        background: cbColors.cardBg,
        border: '1px solid ' + cbColors.zinc100,
        borderRadius: 10,
        padding: '8px 10px'
      }
    }, React.createElement("div", {
      style: {
        fontSize: 11,
        color: cbColors.zinc500
      }
    }, r.group), React.createElement("div", {
      style: {
        fontSize: 15,
        fontWeight: 800,
        color: cbColors.emerald700
      }
    }, r.avg, React.createElement("span", {
      style: {
        fontSize: 10.5,
        fontWeight: 500,
        color: cbColors.zinc400
      }
    }, " series/sem"))))));
  };
  const modal = openId ? React.createElement(Modal, {
    title: (openProgram && openProgram.name) || 'Programa',
    onClose: () => {
      setOpenId(null);
      setOpenProgram(null);
    },
    width: 640,
    footer: openProgram ? React.createElement(Btn, {
      variant: "outline",
      onClick: () => exportOldProgramPDF(openProgram)
    }, "PDF") : null
  }, loadingOpen || !openProgram ? React.createElement("div", {
    style: {
      padding: 20,
      textAlign: 'center',
      color: cbColors.zinc400
    }
  }, "Cargando…") : React.createElement("div", null, renderVolumeTable(openProgram), openProgram.weeks.map(w => React.createElement("div", {
    key: w.id,
    style: {
      marginBottom: 16
    }
  }, React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 13.5,
      color: cbColors.emerald700,
      marginBottom: 8
    }
  }, "Semana ", w.week), w.days.map(renderDayReadOnly))))) : null;
  return React.createElement("div", null, React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      marginBottom: 14
    }
  }, "Cada vez que creas un programa nuevo, el anterior se guarda aquí — nunca se borra solo. Úsalo para ver qué le funcionó antes a este paciente."), React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
      gap: 12
    }
  }, programs.map(renderProgramCard)), modal);
}
