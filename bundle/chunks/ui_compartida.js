function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* CORBELLA BALANCE — UI compartida (componentes + gráficas SVG) */

/* Cómo se reparten los colores de la marca (rojo, negro y blanco):
   marca = rojo lleno: la C, el botón principal y la pestaña activa. Nunca en letra chica sobre negro.
   sel = negro: los demás botones y lo seleccionado. Los "emerald" son hoy los negros y grises de acento.
   ok* = verde: hecho o va bien. red* = alerta, siempre con icono o palabra. */
const CB_LIGHT_COLORS = {
  marca: '#C8102E', sel: '#27272A',
  ok50: '#ECFDF5', ok100: '#D1FAE5', ok200: '#A7F3D0', ok300: '#6EE7B7', ok500: '#10B981', ok600: '#047857', ok700: '#047857',
  emerald50: '#F4F4F5',
  emerald100: '#E4E4E7',
  emerald300: '#A1A1AA',
  emerald500: '#27272A',
  emerald600: '#27272A',
  emerald700: '#18181B',
  emerald900: '#18181B',
  violet100: '#EDE9FE',
  violet500: '#8B5CF6',
  violet600: '#7C3AED',
  zinc50: '#FAFAFA',
  zinc100: '#F4F4F5',
  zinc200: '#E4E4E7',
  zinc300: '#D4D4D8',
  zinc400: '#73737B',
  zinc500: '#606068',
  zinc600: '#4C4C54',
  zinc700: '#3F3F46',
  zinc900: '#18181B',
  amber: '#F59E0B',
  amber100: '#FEF3C7',
  amber300: '#FDE68A',
  amber700: '#92400E',
  blue: '#3B82F6',
  blue100: '#DBEAFE',
  blue300: '#BFDBFE',
  blue700: '#1D4ED8',
  red: '#EF4444',
  red100: '#FEE2E2',
  red300: '#FECACA',
  red700: '#B91C1C',
  violet300: '#DDD6FE',
  orange: '#F97316',
  cardBg: '#fff',
  cardBorder: '1px solid transparent',
  cardShadow: '0 2px 8px rgba(0,0,0,0.06)',
  inputBg: '#fff',
  modalBg: '#fff' // siempre sólido: cardBg es translúcido en Pulso/Constelación
};
const CB_DARK_COLORS = {
  marca: '#C8102E', sel: '#55555D', fondo: '#121214', cta: '#29292E',
  ok50: '#173C2D', ok100: '#1F4A38', ok200: '#2C6B50', ok300: '#4FBE86', ok500: '#22C98D', ok600: '#4ADE9F', ok700: '#6EE7B7',
  emerald50: '#29292E',
  emerald100: '#36363C',
  emerald300: '#8E8E96',
  emerald500: '#D4D4D8',
  emerald600: '#E4E4E7',
  emerald700: '#F1F1F3',
  emerald900: '#29292E',
  violet100: '#2E2350',
  violet500: '#A78BFA',
  violet600: '#C4B5FD',
  zinc50: '#17171A',
  zinc100: '#26262A',
  zinc200: '#333339',
  zinc300: '#48484F',
  zinc400: '#96969F',
  zinc500: '#ACACB4',
  zinc600: '#BDBDC4',
  zinc700: '#D6D6DB',
  zinc900: '#F4F4F5',
  amber: '#F5B942',
  amber100: '#4A3510',
  amber300: '#8A6416',
  amber700: '#FCD34D',
  blue: '#60A5FA',
  blue100: '#1E3A5F',
  blue300: '#3B6EA8',
  blue700: '#93C5FD',
  red: '#F87171',
  red100: '#4A1F1F',
  red300: '#8A3A3A',
  red700: '#FCA5A5',
  violet300: '#5B4B9E',
  orange: '#FB923C',
  cardBg: '#1D1D21',
  cardBorder: '1px solid rgba(255,255,255,0.08)',
  cardShadow: 'none',
  inputBg: '#1D1D21',
  modalBg: '#1D1D21'
};
// Identidades visuales opcionales (independientes del tema claro/oscuro) — el
// paciente las elige en el switch junto al botón de tema. Ambas son de fondo
// oscuro a propósito: el efecto de brillo que las define no se lee sobre
// blanco, así que si el paciente tiene modo claro activo simplemente no
// aplican (ver applyCbStyle) y sigue viendo CB_LIGHT_COLORS de siempre.
// Pulso: negro cálido, tarjetas de vidrio y un resplandor rojo suave. El acento
// de letra y gráficas es rosado claro: no se confunde con el rojo de alerta.
const CB_STYLE_PULSO = {
  marca: '#C8102E', sel: '#6E2B36', fondo: '#120D0F', cta: 'linear-gradient(135deg, #4A1420 0%, #22151A 78%)',
  ok50: '#173C2D', ok100: '#1F4A38', ok200: '#2C6B50', ok300: '#4FBE86', ok500: '#22C98D', ok600: '#4ADE9F', ok700: '#6EE7B7',
  emerald50: '#2C1B20', emerald100: '#3C232A', emerald300: '#B56A76',
  emerald500: '#F2B3BC', emerald600: '#F2C4CB', emerald700: '#FBDDE1', emerald900: '#2C1B20',
  zinc50: '#171113', zinc100: '#271D20', zinc200: '#35282C', zinc300: '#4D3B40',
  zinc400: '#A08F94', zinc500: '#B3A3A8', zinc600: '#C6B8BC', zinc700: '#DDD2D5', zinc900: '#F7F1F2',
  amber: '#F5B942', amber100: '#4A3510', amber300: '#8A6416', amber700: '#FCD34D',
  blue: '#60A5FA', blue100: '#1E3A5F', blue300: '#3B6EA8', blue700: '#93C5FD',
  orange: '#FB923C',
  cardBg: 'rgba(38,27,31,.78)', cardBorder: '1px solid rgba(255,190,200,.13)',
  cardShadow: 'none', inputBg: 'rgba(24,17,19,.75)',
  modalBg: '#1E1619'
};
// Constelación: negro puro de noche, líneas finas plateadas y esquinas marcadas.
const CB_STYLE_CONSTELACION = {
  marca: '#C8102E', sel: '#4B4E57', fondo: '#08080A', cta: '#17181C',
  ok50: '#173C2D', ok100: '#1F4A38', ok200: '#2C6B50', ok300: '#4FBE86', ok500: '#22C98D', ok600: '#4ADE9F', ok700: '#6EE7B7',
  emerald50: '#1B1C21', emerald100: '#2A2C33', emerald300: '#8B8F9B',
  emerald500: '#DCDEE5', emerald600: '#E3E5EA', emerald700: '#F3F4F7', emerald900: '#1B1C21',
  zinc50: '#0D0E11', zinc100: '#1C1D22', zinc200: '#2A2C32', zinc300: '#43464F',
  zinc400: '#9295A0', zinc500: '#A7AAB4', zinc600: '#BBBEC7', zinc700: '#D5D7DD', zinc900: '#F4F5F7',
  amber: '#F5B942', amber100: '#4A3510', amber300: '#8A6416', amber700: '#FCD34D',
  blue: '#60A5FA', blue100: '#1E3A5F', blue300: '#3B6EA8', blue700: '#93C5FD',
  orange: '#FB923C',
  cardBg: 'rgba(18,19,23,.86)', cardBorder: '1px solid rgba(220,224,235,.16)',
  cardShadow: 'none', inputBg: 'rgba(11,12,15,.8)',
  modalBg: '#131418'
};
const CB_STYLES = { pulso: CB_STYLE_PULSO, constelacion: CB_STYLE_CONSTELACION };
// Objeto mutable: Card/Btn/inputs y todo lo demás leen cbColors.X en cada render,
// así que cambiar sus valores (ver applyCbTheme) repinta toda la app del cliente
// sin tener que tocar cada pantalla — el panel del coach nunca llama a esto, se
// queda siempre en la paleta clara de arriba.
const cbColors = Object.assign({}, CB_LIGHT_COLORS);
function applyCbTheme(theme) {
  Object.assign(cbColors, theme === 'dark' ? CB_DARK_COLORS : CB_LIGHT_COLORS);
}
// Estilo activo ('', 'pulso' o 'constelacion') como variable mutable, igual
// que cbColors -- así CNutrition/CHome pueden leerla directo en cada render
// (sin que haya que pasarla como prop) para decidir si dibujan el anillo
// clásico o el diagrama orbital de Constelación.
let cbActiveStyle = '';
// Se llama después de applyCbTheme en cada cambio de tema o de estilo — si hay
// un estilo elegido (y el tema es oscuro) lo superpone; si no, se queda con lo
// que puso applyCbTheme. También pinta document.body para las reglas CSS de
// bordes/tipografía/esquinas que viven en index.html (ver data-cb-style).
function applyCbStyle(style, theme) {
  const active = style && theme === 'dark' ? CB_STYLES[style] : null;
  if (active) Object.assign(cbColors, active);
  cbActiveStyle = active ? style : '';
  try {
    document.body.setAttribute('data-cb-style', active ? style : '');
  } catch (e) {}
}
function Btn({
  children,
  variant = 'primary',
  size = 'md',
  onClick,
  disabled,
  style,
  type,
  title
}) {
  const pal = {
    primary: {
      background: cbColors.sel,
      color: '#fff',
      border: '1px solid transparent'
    },
    secondary: {
      background: cbColors.emerald50,
      color: cbColors.emerald700,
      border: '1px solid ' + cbColors.emerald100
    },
    outline: {
      background: cbColors.cardBg,
      color: cbColors.zinc700,
      border: '1px solid ' + cbColors.zinc300
    },
    ghost: {
      background: 'transparent',
      color: cbColors.zinc600,
      border: '1px solid transparent'
    },
    danger: {
      background: cbColors.red100,
      color: cbColors.red700,
      border: '1px solid transparent'
    },
    accent: {
      background: cbColors.violet500,
      color: '#fff',
      border: '1px solid transparent'
    }
  }[variant];
  const sz = {
    sm: '6px 14px',
    md: '9px 18px',
    lg: '12px 24px'
  }[size];
  const fs = {
    sm: 12.5,
    md: 13.5,
    lg: 15
  }[size];
  return /*#__PURE__*/React.createElement("button", {
    type: type || 'button',
    onClick: onClick,
    disabled: disabled,
    title: title,
    className: 'cb-btn',
    style: {
      ...pal,
      padding: sz,
      fontSize: fs,
      fontWeight: 600,
      borderRadius: 9999,
      cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.5 : 1,
      fontFamily: 'inherit',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      whiteSpace: 'nowrap',
      transition: 'filter .15s, transform .1s ease',
      ...style
    },
    onMouseEnter: e => !disabled && (e.currentTarget.style.filter = 'brightness(0.95)'),
    onMouseLeave: e => {
      e.currentTarget.style.filter = 'none';
      e.currentTarget.style.transform = 'none';
    },
    onMouseDown: e => !disabled && (e.currentTarget.style.transform = 'scale(0.96)'),
    onMouseUp: e => e.currentTarget.style.transform = 'none'
  }, children);
}
function Badge({
  children,
  tone = 'neutral',
  dot
}) {
  const pal = {
    success: [cbColors.ok100, cbColors.ok700],
    warning: [cbColors.amber100, cbColors.amber700],
    error: [cbColors.red100, cbColors.red700],
    info: [cbColors.blue100, cbColors.blue700],
    accent: [cbColors.violet100, cbColors.violet600],
    neutral: [cbColors.zinc100, cbColors.zinc600],
    primary: [cbColors.emerald50, cbColors.emerald700]
  }[tone] || [cbColors.zinc100, cbColors.zinc600];
  return /*#__PURE__*/React.createElement("span", {
    style: {
      background: pal[0],
      color: pal[1],
      fontSize: 11.5,
      fontWeight: 600,
      padding: '3px 10px',
      borderRadius: 9999,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      whiteSpace: 'nowrap'
    }
  }, dot ? /*#__PURE__*/React.createElement("span", {
    style: {
      width: 6,
      height: 6,
      borderRadius: 9999,
      background: pal[1]
    }
  }) : null, children);
}
function Card({
  children,
  style,
  onClick,
  id,
  pad = 20
}) {
  return /*#__PURE__*/React.createElement("div", {
    id: id,
    onClick: onClick,
    className: 'cb-card',
    style: {
      background: cbColors.cardBg,
      border: cbColors.cardBorder,
      borderRadius: 18,
      boxShadow: cbColors.cardShadow,
      padding: pad,
      cursor: onClick ? 'pointer' : 'default',
      transition: 'transform .15s ease, box-shadow .15s ease',
      ...style
    },
    onMouseEnter: onClick ? e => {
      e.currentTarget.style.transform = 'translateY(-2px)';
    } : undefined,
    onMouseLeave: onClick ? e => {
      e.currentTarget.style.transform = 'none';
    } : undefined
  }, children);
}
function SectionTitle({
  children,
  right,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      margin: '0 0 12px 0',
      ...style
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      fontSize: 15,
      fontWeight: 700,
      color: cbColors.zinc900,
      margin: 0
    }
  }, children), right || null);
}
function Avatar({
  text,
  size = 36,
  tone = 'emerald'
}) {
  const bg = tone === 'violet' ? cbColors.violet100 : cbColors.emerald100;
  const fg = tone === 'violet' ? cbColors.violet600 : cbColors.emerald700;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: size,
      height: size,
      borderRadius: 9999,
      background: bg,
      color: fg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 700,
      fontSize: size * 0.38,
      flexShrink: 0
    }
  }, text);
}
// Botón de campana para activar notificaciones push — mismo componente para el
// panel del coach y la app del paciente (cada quien se suscribe con su propio userId,
// que es profiles.id, funciona igual para ambos roles).
// ID del único coach de esta app -- las cuentas autogestionadas quedan
// vinculadas a él para efectos de organización, aunque él nunca les arme el plan.
const CB_SELF_MANAGED_COACH_ID = '29e3fed0-eb0d-4912-b6b2-9a9b6879d399';

/* ── Expediente deportivo (PAR-Q+ / preparticipación) -- opciones compartidas.
   Mismos keys que la versión del coach (EXPEDIENTE_SECTIONS en el chunk
   "expediente de cliente") para que el dato quede en el mismo lugar del
   JSON sin importar quién lo llenó primero. ── */
const SI_NO_OPTS = [['', '— Sin responder —'], ['si', 'Sí'], ['no', 'No']];
const LESION_OPTS = [['', '— Sin responder —'], ['sin_lesion', 'Sin lesión'], ['resuelta', 'Resuelta'], ['activa', 'Activa']];
const NIVEL_DEPORTIVO_OPTS = [['', '— Sin responder —'], ['amateur', 'Amateur'], ['semi_profesional', 'Semi-profesional'], ['profesional', 'Profesional']];

/* ── Qué quiere trabajar la persona ──
   Marca zonas con palabras de todos los días y se guarda tal cual en clinical_records.entrenamiento.musculos_interes:
   { mas: [...], tambien: [...] } o { parejo: true }. Aquí no se guardan prioridades: las saca el panel al programar
   (prioridadesDeInteres), así un cambio en la equivalencia no obliga a preguntar otra vez. */
const ZONAS_CUERPO = { hombros: 'Hombros', brazos: 'Brazos', pecho: 'Pecho', espalda: 'Espalda', abdomen: 'Abdomen', gluteos: 'Glúteos', pierna_frente: 'Piernas (frente)', pierna_atras: 'Piernas (atrás)', pierna_interior: 'Piernas (interior)', pantorrillas: 'Pantorrillas' };
// Con 3 y 4 zonas nunca se pasan los límites por bloque del coach: 4 músculos en Primaria y 6 en Secundaria
const TOPE_ZONAS = { mas: 3, tambien: 4 };
const leerInteres = v => {
  const o = v && typeof v === 'object' ? v : {};
  const lista = (k, fuera) => Object.keys(ZONAS_CUERPO).filter(z => Array.isArray(o[k]) && o[k].includes(z) && !fuera.includes(z)).slice(0, TOPE_ZONAS[k]);
  const mas = lista('mas', []);
  const tambien = lista('tambien', mas);
  return { mas, tambien, parejo: !!o.parejo && !mas.length && !tambien.length };
};
const juntarConY = l => l.length > 1 ? l.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1] : l[0] || '';
// Lo que marcó, en una línea: "Lo que más quiere: Espalda y Glúteos. También: Hombros."
const interesTexto = v => {
  const { mas, tambien, parejo } = leerInteres(v);
  const n = l => juntarConY(l.map(z => ZONAS_CUERPO[z]));
  return parejo ? 'Todo parejo, sin preferencia.' : [mas.length ? 'Lo que más quiere: ' + n(mas) + '.' : '', tambien.length ? 'También: ' + n(tambien) + '.' : ''].filter(Boolean).join(' ');
};
function MusculosInteres({ value, onChange, texto, onTexto, coach, children }) {
  const h = React.createElement;
  const v = leerInteres(value);
  const opcion = on => ({ minHeight: 48, padding: '6px 12px', borderRadius: 12, border: '2px solid ' + (on ? cbColors.sel : cbColors.zinc200), background: on ? cbColors.sel : 'transparent', color: on ? '#fff' : cbColors.zinc700, fontFamily: 'inherit', fontSize: 15, fontWeight: 600, lineHeight: 1.25, textAlign: 'left', cursor: 'pointer' });
  const tocar = (k, z) => {
    const sin = l => l.filter(x => x !== z);
    onChange(v[k].includes(z) ? { mas: v.mas, tambien: v.tambien, [k]: sin(v[k]) } : { mas: sin(v.mas), tambien: sin(v.tambien), [k]: [...sin(v[k]), z] });
  };
  const grupo = (k, titulo, ayuda, zonas) => {
    const lleno = v[k].length >= TOPE_ZONAS[k];
    return h("div", { role: 'group', 'aria-label': titulo }, h("div", { style: { fontSize: 15, fontWeight: 700, lineHeight: 1.35, color: cbColors.zinc900 } }, titulo), h("div", { role: 'status', style: { fontSize: 13, lineHeight: 1.45, color: cbColors.zinc500, margin: '2px 0 8px' } }, lleno ? 'Ya elegiste ' + TOPE_ZONAS[k] + '. Toca una marcada para quitarla.' : ayuda), h("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 } }, zonas.map(z => {
      const on = v[k].includes(z), tope = !on && lleno;
      return h("button", { key: z, type: 'button', 'aria-pressed': on, 'aria-disabled': tope || undefined, onClick: () => tope || tocar(k, z), style: { ...opcion(on), ...(tope ? { opacity: .45, cursor: 'default' } : null) } }, ZONAS_CUERPO[z]);
    })));
  };
  const todas = Object.keys(ZONAS_CUERPO);
  return h("div", { style: { display: 'flex', flexDirection: 'column', gap: 14, gridColumn: '1/-1', margin: '4px 0' } },
    h("div", null, grupo('mas', coach ? 'Qué músculos quiere trabajar más' : '¿Qué parte del cuerpo quieres trabajar más?', 'Elige hasta ' + TOPE_ZONAS.mas + '.', todas), h("button", {
      type: 'button', 'aria-pressed': v.parejo, onClick: () => onChange(v.parejo ? { mas: [], tambien: [] } : { parejo: true }), style: { ...opcion(v.parejo), width: coach ? 'auto' : '100%', marginTop: 8, textAlign: 'center' }
    }, 'Todo parejo, sin preferencia')),
    v.mas.length || v.tambien.length ? grupo('tambien', coach ? 'Qué más le gustaría mejorar' : '¿Y qué más te gustaría mejorar?', 'Elige hasta ' + TOPE_ZONAS.tambien + ', o déjalo así.', todas.filter(z => !v.mas.includes(z))) : null,
    coach || !(v.mas.length || v.tambien.length) ? null : h("div", { style: { fontSize: 13, lineHeight: 1.45, color: cbColors.zinc500 } }, 'Lo demás también se entrena, con menos series. Tu coach lo revisa antes de armar tu plan.'),
    children,
    h(Field, { label: coach ? 'Con sus palabras' : 'Si quieres, cuéntale más a tu coach' }, h(TextArea, { value: texto, rows: 2, onChange: e => onTexto(e.target.value) })));
}
/* Leer y guardar el expediente sin perder nada. getClinicalRecord regresa null si no hay expediente y también si falló la
   lectura: con una falla el formulario salía vacío y al guardar borraba lo que ya había. Al guardar se vuelve a leer y solo
   se ponen encima los campos que se tocaron, así el coach y el cliente pueden tenerlo abierto a la vez. */
const leerExpediente = async patientId => {
  try {
    const { data, error } = await window.CB_SUPA.from('clinical_records').select('*').eq('patient_id', patientId).maybeSingle();
    return { rec: data || {}, error };
  } catch (e) { return { rec: {}, error: e }; }
};
const unirExpediente = (rec, secciones, tocado) => Object.fromEntries(secciones.map(k => [k, { ...(rec[k] || {}), ...(tocado[k] || {}) }]));
const SIN_GUARDAR = 'No se guardó. Revisa tu conexión e intenta de nuevo; lo que escribiste sigue aquí.';
function ExpedienteSinLeer({ onRetry }) {
  return React.createElement(Card, null, React.createElement("div", { role: 'alert', style: { padding: '20px 8px', textAlign: 'center', fontSize: 14.5, lineHeight: 1.5, color: cbColors.zinc600 } }, 'No se pudo abrir el expediente. Revisa tu conexión: no se ha borrado nada.', React.createElement("div", { style: { marginTop: 14 } }, React.createElement(Btn, { variant: 'outline', style: { minHeight: 44 }, onClick: onRetry }, 'Reintentar'))));
}
const PATIENT_EXPEDIENTE_SECTIONS = [{
  key: 'clinicos',
  title: 'Datos clínicos',
  fields: [{
    key: 'antecedentes_patologicos',
    label: 'Antecedentes patológicos personales (enfermedades que tenga o haya tenido)',
    textarea: true
  }, {
    key: 'antecedentes_heredofamiliares',
    label: 'Antecedentes heredofamiliares (enfermedades en papás, hermanos, abuelos)',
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
    label: 'Síntomas gastrointestinales (si tiene)',
    textarea: true
  }]
}, {
  key: 'dieteticos',
  title: 'Hábitos de alimentación',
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
    label: 'Cuéntanos qué comes en un día típico: desayuno, colaciones, comida y cena (con horarios si los recuerdas)',
    textarea: true,
    rows: 6
  }]
}, {
  key: 'estilo_vida',
  title: 'Estilo de vida',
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
  title: 'Salud deportiva (cuestionario de seguridad)',
  fields: [{
    key: 'banderas_dolor_pecho',
    label: '¿Sientes dolor en el pecho cuando haces esfuerzo físico?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_mareo_desmayo',
    label: '¿Te mareas, pierdes el equilibrio o te desmayas con el esfuerzo?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_corazon_presion',
    label: '¿Te han diagnosticado algún problema del corazón o presión arterial alta?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_hueso_articulacion',
    label: '¿Tienes algún problema óseo o articular que empeore con el ejercicio?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_medicamento',
    label: '¿Tomas actualmente algún medicamento por alguna condición médica?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_otra_razon',
    label: '¿Alguna otra razón médica por la que no deberías hacer ejercicio sin supervisión?',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'banderas_detalle',
    label: 'Si respondiste "Sí" a alguna de las anteriores, cuéntanos un poco más',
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
    label: 'Cuéntanos de tus lesiones activas o resueltas (cuándo pasó, cómo, tratamiento, si te limita actualmente)',
    textarea: true
  }, {
    key: 'anos_entrenando',
    label: '¿Cuántos años llevas entrenando de forma constante?'
  }, {
    key: 'deportes_practica',
    label: '¿Qué deporte(s) practicas o vas a practicar?',
    textarea: true
  }, {
    key: 'nivel_deportivo',
    label: 'Tu nivel deportivo',
    select: true,
    options: NIVEL_DEPORTIVO_OPTS
  }, {
    key: 'consentimiento_acepta',
    label: 'Declaro que la información de este expediente es verídica y que entiendo los riesgos del entrenamiento físico',
    select: true,
    options: SI_NO_OPTS
  }, {
    key: 'consentimiento_fecha',
    label: 'Fecha'
  }]
}, {
  key: 'entrenamiento',
  title: 'Entrenamiento — gustos y prioridades',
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
    label: '¿Qué grupos musculares te gustaría priorizar o desarrollar más?',
    textarea: true,
    rows: 3,
    musculos: true // botones de zonas (MusculosInteres) más este texto; solo texto si no entrena con el coach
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

function SelfSignupOnboarding({
  authUser,
  coached,
  onDone,
  onLogout
}) {
  const [step, setStep] = React.useState('ficha'); // 'ficha' | 'expediente'
  const [f, setF] = React.useState({
    name: '',
    sex: '', // la persona lo elige: nunca se supone
    birth_date: '',
    height_cm: '',
    weight_kg: '',
    goal: 'Déficit moderado',
    activity_level: 'Moderado'
  });
  const [exp, setExp] = React.useState({
    clinicos: {},
    dieteticos: {},
    estilo_vida: {},
    salud_deportiva: {},
    entrenamiento: {}
  });
  const [labFile, setLabFile] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [faltaSexo, setFaltaSexo] = React.useState(0);
  const set = k => e => setF({
    ...f,
    [k]: e.target.value
  });
  const setExpField = (sectionKey, fieldKey) => e => setExp(prev => ({
    ...prev,
    [sectionKey]: {
      ...prev[sectionKey],
      [fieldKey]: e.target.value
    }
  }));
  // Pacientes "self_managed" (armar su propio plan) siguen con el flujo
  // corto de siempre -- el expediente a distancia es para pacientes
  // "coached" que su coach va a revisar y aprobar.
  const saveSelfManaged = async () => {
    if (!f.name.trim()) return setErr('Escribe tu nombre');
    setBusy(true);
    setErr('');
    await window.CB_SUPA.from('profiles').upsert({
      id: authUser.id,
      email: authUser.email,
      full_name: f.name.trim(),
      role: 'patient'
    });
    const {
      error
    } = await window.CB_SUPA.from('patients').insert({
      id: authUser.id,
      coach_id: CB_SELF_MANAGED_COACH_ID,
      account_mode: 'self_managed',
      approval_status: 'pending',
      sex: f.sex,
      birth_date: f.birth_date || null,
      height_cm: parseFloat(f.height_cm) || null,
      weight_kg: parseFloat(f.weight_kg) || null,
      goal: f.goal,
      activity_level: f.activity_level,
      status: 'active',
      start_date: CB.TODAY,
      services: 'ambos'
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    try {
      localStorage.removeItem('cb_signup_intent');
    } catch (e) {}
    onDone();
  };
  const goNext = () => {
    if (!f.name.trim()) return setErr('Escribe tu nombre');
    setErr('');
    if (!f.sex) return setFaltaSexo(n => n + 1);
    if (coached) setStep('expediente');else saveSelfManaged();
  };
  const finishCoached = async () => {
    setBusy(true);
    setErr('');
    await window.CB_SUPA.from('profiles').upsert({
      id: authUser.id,
      email: authUser.email,
      full_name: f.name.trim(),
      role: 'patient'
    });
    let labPath = null;
    if (labFile) {
      const up = await window.CBS.uploadLabResultFile(authUser.id, labFile);
      if (up.error) {
        setBusy(false);
        setErr('No se pudo subir tu estudio: ' + up.error);
        return;
      }
      labPath = up.path;
    }
    const {
      error: pErr
    } = await window.CB_SUPA.from('patients').upsert({
      id: authUser.id,
      coach_id: CB_SELF_MANAGED_COACH_ID,
      account_mode: 'coached',
      approval_status: 'pending',
      sex: f.sex,
      birth_date: f.birth_date || null,
      height_cm: parseFloat(f.height_cm) || null,
      weight_kg: parseFloat(f.weight_kg) || null,
      goal: f.goal,
      activity_level: f.activity_level,
      status: 'active',
      start_date: CB.TODAY,
      services: 'ambos'
    }, {
      onConflict: 'id'
    });
    if (pErr) {
      setBusy(false);
      setErr(pErr.message);
      return;
    }
    const sections = {
      clinicos: exp.clinicos || {},
      dieteticos: exp.dieteticos || {},
      estilo_vida: exp.estilo_vida || {},
      salud_deportiva: exp.salud_deportiva || {},
      entrenamiento: exp.entrenamiento || {},
      bioquimicos: labPath ? {
        archivo_url: labPath,
        archivo_nombre: labFile.name
      } : {}
    };
    const {
      error: cErr
    } = await window.CB_SUPA.from('clinical_records').upsert({
      patient_id: authUser.id,
      coach_id: CB_SELF_MANAGED_COACH_ID,
      ...sections,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'patient_id'
    });
    setBusy(false);
    if (cErr) {
      setErr('Tu ficha se guardó, pero no se pudo guardar tu expediente: ' + cErr.message);
      return;
    }
    try {
      localStorage.removeItem('cb_signup_intent');
    } catch (e) {}
    onDone();
  };
  const renderExpField = (sectionKey, fld) => {
    const value = (exp[sectionKey] && exp[sectionKey][fld.key]) || '';
    if (fld.musculos) return React.createElement(MusculosInteres, {
      key: fld.key,
      value: exp[sectionKey] && exp[sectionKey].musculos_interes,
      onChange: v => setExpField(sectionKey, 'musculos_interes')({ target: { value: v } }),
      texto: value,
      onTexto: t => setExpField(sectionKey, fld.key)({ target: { value: t } })
    });
    const input = fld.textarea ? React.createElement(TextArea, {
      value: value,
      rows: fld.rows || 2,
      onChange: setExpField(sectionKey, fld.key)
    }) : fld.select ? React.createElement(Select, {
      options: fld.options,
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    }) : React.createElement(TextInput, {
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    });
    return React.createElement(Field, {
      key: fld.key,
      label: fld.label
    }, input);
  };
  const renderExpSection = s => React.createElement(Card, {
    key: s.key,
    style: {
      marginBottom: 14
    }
  }, React.createElement(SectionTitle, null, s.title), React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, s.fields.map(fld => renderExpField(s.key, fld))));
  const fichaCard = /*#__PURE__*/React.createElement(Card, null, /*#__PURE__*/React.createElement(Field, {
    label: "Tu nombre"
  }, /*#__PURE__*/React.createElement(TextInput, {
    value: f.name,
    onChange: set('name'),
    placeholder: "Nombre completo"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 12,
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement(ElegirSexo, {
    value: f.sex,
    onChange: sex => setF({ ...f, sex }),
    falta: faltaSexo,
    alto: 46,
    style: { gridColumn: '1/-1' }
  }), /*#__PURE__*/React.createElement(Field, {
    label: "Fecha de nacimiento",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: f.birth_date,
    onChange: set('birth_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatura (cm)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "number",
    value: f.height_cm,
    onChange: set('height_cm')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Peso actual (kg)"
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "number",
    value: f.weight_kg,
    onChange: set('weight_kg')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Objetivo",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Déficit leve', 'Déficit moderado', 'Déficit agresivo', 'Mantenimiento', 'Recomposición', 'Ganancia muscular'],
    value: f.goal,
    onChange: set('goal')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Nivel de actividad",
    style: {
      gridColumn: '1/-1'
    }
  }, /*#__PURE__*/React.createElement(Select, {
    options: ['Sedentario', 'Ligero', 'Moderado', 'Alto', 'Muy activo'],
    value: f.activity_level,
    onChange: set('activity_level')
  }))));
  const bioquimicosCard = /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Estudios de laboratorio (opcional)"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      margin: '0 0 10px'
    }
  }, "Si tienes an\xE1lisis de sangre recientes (glucosa, colesterol, etc.), sube el PDF o una foto aqu\xED. Si no los tienes a la mano, puedes omitir esto — tu coach te puede pedir que los subas despu\xE9s."), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "application/pdf,image/*",
    onChange: e => setLabFile(e.target.files[0] || null)
  }), labFile ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.emerald900,
      marginTop: 8
    }
  }, "📎 ", labFile.name) : null);
  const errBox = err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null;
  const body = step === 'ficha' ? /*#__PURE__*/React.createElement(React.Fragment, null, fichaCard, errBox, /*#__PURE__*/React.createElement(Btn, {
    onClick: goNext,
    disabled: busy,
    style: {
      width: '100%',
      justifyContent: 'center',
      marginTop: 16
    }
  }, busy ? 'Creando tu cuenta…' : coached ? 'Siguiente →' : 'Empezar')) : /*#__PURE__*/React.createElement(React.Fragment, null, PATIENT_EXPEDIENTE_SECTIONS.map(renderExpSection), bioquimicosCard, errBox, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 10,
      marginTop: 4
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "outline",
    onClick: () => setStep('ficha'),
    disabled: busy
  }, "← Atr\xE1s"), /*#__PURE__*/React.createElement(Btn, {
    onClick: finishCoached,
    disabled: busy,
    style: {
      flex: 1,
      justifyContent: 'center'
    }
  }, busy ? 'Enviando…' : 'Enviar a mi coach ✓')));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 460,
      margin: '0 auto',
      minHeight: '100vh',
      background: cbColors.zinc50,
      padding: '32px 20px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 22
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 52,
      height: 52,
      borderRadius: 16,
      background: cbColors.marca,
      color: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: 24,
      marginBottom: 10
    }
  }, "C"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '0 0 4px',
      fontSize: 19
    }
  }, step === 'ficha' ? 'Vamos a armar tu cuenta' : 'Tu expediente inicial'), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, step === 'ficha' ? (coached ? "Unos datos básicos para empezar — después te vamos a pedir tu expediente inicial, así tu coach no tiene que preguntártelo en persona." : "Unos datos básicos para empezar -- tú armas tu propio plan a partir de aquí.") : "Contesta lo que puedas — no hay respuestas incorrectas. Tu coach va a revisar todo esto antes de armarte tu plan.")), body, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n")));
}

function FillExpedienteGate({
  client,
  onDone,
  onLogout
}) {
  const [exp, setExp] = React.useState({
    clinicos: {},
    dieteticos: {},
    estilo_vida: {},
    salud_deportiva: {},
    entrenamiento: {}
  });
  const [loaded, setLoaded] = React.useState(false);
  const [labFile, setLabFile] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  // Fecha de nacimiento, talla y peso -- si la cuenta la creó el coach
  // directamente, el paciente nunca pasó por la "ficha" donde se pide esto,
  // así que se le pregunta aquí (precargado si ya lo tenía).
  const [perfil, setPerfil] = React.useState({
    birth_date: client.birth_date || '',
    height_cm: client.height_cm != null ? String(client.height_cm) : '',
    weight_kg: client.weight_kg != null ? String(client.weight_kg) : ''
  });
  const setPerfilField = k => e => setPerfil(prev => ({ ...prev, [k]: e.target.value }));
  const SECCIONES = Object.keys(exp);
  const tocado = React.useRef({}); // solo lo que cambió aquí
  const cargar = () => {
    setLoaded(false);
    leerExpediente(client.id).then(({ rec, error }) => {
      if (!error) setExp(unirExpediente(rec, SECCIONES, {}));
      setLoaded(error ? 'error' : true);
    });
  };
  React.useEffect(cargar, [client.id]);
  const setExpField = (sectionKey, fieldKey) => e => {
    const value = e.target.value;
    tocado.current = { ...tocado.current, [sectionKey]: { ...tocado.current[sectionKey], [fieldKey]: value } };
    setExp(prev => ({ ...prev, [sectionKey]: { ...prev[sectionKey], [fieldKey]: value } }));
  };
  const renderExpField = (sectionKey, fld) => {
    const value = (exp[sectionKey] && exp[sectionKey][fld.key]) || '';
    if (fld.musculos && client.services !== 'nutricion') return React.createElement(MusculosInteres, {
      key: fld.key,
      value: exp[sectionKey] && exp[sectionKey].musculos_interes,
      onChange: v => setExpField(sectionKey, 'musculos_interes')({ target: { value: v } }),
      texto: value,
      onTexto: t => setExpField(sectionKey, fld.key)({ target: { value: t } })
    });
    const input = fld.textarea ? React.createElement(TextArea, {
      value: value,
      rows: fld.rows || 2,
      onChange: setExpField(sectionKey, fld.key)
    }) : fld.select ? React.createElement(Select, {
      options: fld.options,
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    }) : React.createElement(TextInput, {
      value: value,
      onChange: setExpField(sectionKey, fld.key)
    });
    return React.createElement(Field, {
      key: fld.key,
      label: fld.label
    }, input);
  };
  const renderExpSection = s => React.createElement(Card, {
    key: s.key,
    style: {
      marginBottom: 14
    }
  }, React.createElement(SectionTitle, null, s.title), React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, s.fields.map(fld => renderExpField(s.key, fld))));
  // Paciente "solo entrenamiento" -- no se le pide nada de nutrición. Las
  // demás secciones se dejan (clínicos/estilo de vida/salud deportiva
  // también importan para entrenar seguro).
  const visibleSections = PATIENT_EXPEDIENTE_SECTIONS.filter(s => !(client.services === 'entreno' && s.key === 'dieteticos'));
  const finish = async () => {
    setBusy(true);
    setErr('');
    let labPath = null;
    if (labFile) {
      const up = await window.CBS.uploadLabResultFile(client.id, labFile);
      if (up.error) {
        setBusy(false);
        setErr('No se pudo subir tu estudio: ' + up.error);
        return;
      }
      labPath = up.path;
    }
    const resPerfil = await window.CBS.updatePatientAntropometricos(perfil.birth_date, perfil.height_cm, perfil.weight_kg);
    if (resPerfil.error) {
      setBusy(false);
      setErr(resPerfil.error);
      return;
    }
    const { rec, error } = await leerExpediente(client.id);
    if (error) {
      setBusy(false);
      setErr(SIN_GUARDAR);
      return;
    }
    const sections = unirExpediente(rec, SECCIONES, tocado.current);
    if (labPath) sections.bioquimicos = {
      archivo_url: labPath,
      archivo_nombre: labFile.name
    };
    const res = await window.CBS.saveClinicalRecord(client.id, client.coach_id, sections);
    if (res.error) {
      setBusy(false);
      setErr(res.error);
      return;
    }
    const res2 = await window.CBS.markExpedienteSubmitted(client.id);
    setBusy(false);
    if (res2.error) {
      setErr(res2.error);
      return;
    }
    onDone();
  };
  const outerStyle = {
    maxWidth: 460,
    margin: '0 auto',
    minHeight: '100vh',
    background: cbColors.zinc50,
    padding: '32px 20px'
  };
  if (!loaded) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        ...outerStyle,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: cbColors.zinc400,
        fontSize: 13.5
      }
    }, "Cargando…");
  }
  if (loaded === 'error') return React.createElement("div", { style: outerStyle }, React.createElement(ExpedienteSinLeer, { onRetry: cargar }));
  const perfilCard = /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Datos personales"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, /*#__PURE__*/React.createElement(Field, {
    label: 'Fecha de nacimiento' + (CB.ageFrom(perfil.birth_date) != null ? ' · ' + CB.ageFrom(perfil.birth_date) + ' años' : '')
  }, /*#__PURE__*/React.createElement(TextInput, {
    type: "date",
    value: perfil.birth_date,
    onChange: setPerfilField('birth_date')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Estatura (cm)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    value: perfil.height_cm,
    onChange: setPerfilField('height_cm')
  })), /*#__PURE__*/React.createElement(Field, {
    label: "Peso (kg)"
  }, /*#__PURE__*/React.createElement(NumInput, {
    step: "0.1",
    value: perfil.weight_kg,
    onChange: setPerfilField('weight_kg')
  }))));
  const bioquimicosCard = /*#__PURE__*/React.createElement(Card, {
    style: {
      marginBottom: 14
    }
  }, /*#__PURE__*/React.createElement(SectionTitle, null, "Estudios de laboratorio (opcional)"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12.5,
      color: cbColors.zinc500,
      margin: '0 0 10px'
    }
  }, "Si tienes an\xE1lisis de sangre recientes (glucosa, colesterol, etc.), sube el PDF o una foto aqu\xED. Si no los tienes a la mano, puedes omitir esto — tu coach te puede pedir que los subas despu\xE9s."), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "application/pdf,image/*",
    onChange: e => setLabFile(e.target.files[0] || null)
  }), labFile ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: cbColors.emerald900,
      marginTop: 8
    }
  }, "📎 ", labFile.name) : null);
  const errBox = err ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14,
      background: cbColors.red100,
      color: cbColors.red700,
      fontSize: 13,
      padding: '9px 13px',
      borderRadius: 12
    }
  }, err) : null;
  return /*#__PURE__*/React.createElement("div", {
    style: outerStyle
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginBottom: 22
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 52,
      height: 52,
      borderRadius: 16,
      background: cbColors.marca,
      color: '#fff',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 800,
      fontSize: 24,
      marginBottom: 10
    }
  }, "C"), /*#__PURE__*/React.createElement("h2", {
    style: {
      margin: '0 0 4px',
      fontSize: 19
    }
  }, "Tu coach pidi\xF3 tu expediente"), /*#__PURE__*/React.createElement("p", {
    style: {
      margin: 0,
      fontSize: 13,
      color: cbColors.zinc500
    }
  }, "Contesta lo que puedas — no hay respuestas incorrectas. Esto ayuda a tu coach a armarte tu plan sin tener que preguntarte todo en persona.")), perfilCard, visibleSections.map(renderExpSection), bioquimicosCard, errBox, /*#__PURE__*/React.createElement(Btn, {
    onClick: finish,
    disabled: busy,
    style: {
      width: '100%',
      justifyContent: 'center',
      marginTop: 4
    }
  }, busy ? 'Enviando…' : 'Enviar a mi coach ✓'), /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      marginTop: 16
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    style: {
      border: 'none',
      background: 'none',
      color: cbColors.zinc400,
      fontSize: 12.5,
      cursor: 'pointer',
      fontFamily: 'inherit'
    }
  }, "Cerrar sesi\xF3n")));
}


// Renglón de menú (hoja del paciente). Es función porque cbColors cambia con el tema.
function cbMenuRowStyle() {
  return { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 54, padding: 0, border: 'none', borderBottom: '1px solid ' + cbColors.zinc100, background: 'none', color: cbColors.zinc900, fontSize: 16, fontWeight: 600, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' };
}
function PushBell({
  userId,
  row
}) {
  const [status, setStatus] = React.useState('checking');
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    setStatus(window.CBS.pushPermissionStatus());
  }, []);
  if (status === 'unsupported') return null; // navegador viejo o Safari sin PWA instalada — no mostramos nada, no hay nada que el usuario pueda hacer
  const activar = async () => {
    // OJO: antes también se saltaba esto si status === 'granted' -- pero ese
    // status es el permiso del NAVEGADOR (persiste para siempre en cuanto se
    // concede una vez), no si la suscripción de verdad quedó guardada en
    // push_subscriptions. Si el guardado falló (ej. permisos de la tabla) el
    // botón se quedaba mostrando "activado" para siempre sin forma de
    // reintentar. Ahora siempre reintenta el guardado al dar clic -- es
    // seguro repetirlo (upsert por endpoint).
    if (busy) return;
    setBusy(true);
    const {
      error
    } = await window.CBS.enablePushNotifications(userId);
    setBusy(false);
    setStatus(window.CBS.pushPermissionStatus());
    if (error) alert('No se pudieron activar las notificaciones: ' + error);
  };
  const label = status === 'granted' ? 'Notificaciones activadas' : status === 'denied' ? 'Notificaciones bloqueadas — actívalas desde los ajustes del navegador' : 'Activar notificaciones';
  if (row) return /*#__PURE__*/React.createElement("button", {
    onClick: activar,
    disabled: status === 'denied' || busy,
    style: { ...cbMenuRowStyle(), cursor: status === 'denied' ? 'default' : 'pointer' }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: 'campana', color: cbColors.emerald700 }), /*#__PURE__*/React.createElement("span", { style: { flex: 1 } }, "Notificaciones", status === 'denied' ? /*#__PURE__*/React.createElement("span", {
    style: { display: 'block', fontSize: 13, fontWeight: 500, color: cbColors.zinc600 }
  }, "Bloqueadas. Actívalas en los ajustes de tu navegador.") : null), status === 'denied' ? null : /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 14, fontWeight: 500, color: cbColors.zinc600 }
  }, busy ? 'Activando…' : status === 'granted' ? 'Activadas' : 'Activar'));
  return /*#__PURE__*/React.createElement("button", {
    onClick: activar,
    title: label,
    disabled: status === 'denied' || busy,
    style: {
      border: '1px solid ' + cbColors.zinc200,
      background: status === 'granted' ? cbColors.ok50 : 'transparent',
      color: status === 'granted' ? cbColors.ok700 : cbColors.zinc600,
      borderRadius: 9999,
      width: 36,
      height: 36,
      padding: 0,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: status === 'denied' ? 'default' : 'pointer',
      fontSize: 15,
      opacity: status === 'denied' ? 0.5 : 1
    }
  }, /*#__PURE__*/React.createElement(CbIcon, { name: status === 'granted' ? 'campana' : 'campanaOff', size: 17 }));
}
function PBar({
  value,
  max = 100,
  color = cbColors.emerald500,
  height = 8
}) {
  const pct = Math.max(0, Math.min(100, max ? value / max * 100 : 0));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: cbColors.zinc100,
      borderRadius: 9999,
      height,
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: pct + '%',
      height: '100%',
      background: color,
      borderRadius: 9999,
      transition: 'width .4s ease'
    }
  }));
}
function Ring({
  value,
  max,
  size = 96,
  stroke = 9,
  color = cbColors.emerald500,
  label,
  sub
}) {
  const r = (size - stroke) / 2,
    c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      width: size,
      height: size,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size
  }, /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: cbColors.zinc100,
    strokeWidth: stroke
  }), /*#__PURE__*/React.createElement("circle", {
    cx: size / 2,
    cy: size / 2,
    r: r,
    fill: "none",
    stroke: color,
    strokeWidth: stroke,
    strokeLinecap: "round",
    strokeDasharray: c,
    strokeDashoffset: c * (1 - pct),
    transform: `rotate(-90 ${size / 2} ${size / 2})`,
    style: {
      transition: 'stroke-dashoffset .5s ease'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: size * 0.2,
      fontWeight: 800,
      color: cbColors.zinc900,
      lineHeight: 1
    }
  }, label), sub ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: size * 0.105,
      color: cbColors.zinc500,
      marginTop: 2
    }
  }, sub) : null));
}
function Stat({
  icon,
  value,
  label,
  tone,
  delta,
  deltaColor // sin él, el cambio sale en gris: no todo lo que sube es malo ni todo lo que baja es bueno
}) {
  return /*#__PURE__*/React.createElement(Card, {
    pad: 14,
    style: {
      display: 'flex',
      gap: 10,
      alignItems: 'center',
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: 12,
      background: tone || cbColors.emerald50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 19,
      color: cbColors.emerald700,
      flexShrink: 0
    }
  }, cbIconOrText(icon, 20)), /*#__PURE__*/React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 18,
      fontWeight: 800,
      flexWrap: 'wrap',
      color: cbColors.zinc900,
      lineHeight: 1.15,
      display: 'flex',
      alignItems: 'baseline',
      gap: 6
    }
  }, value, delta ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      color: deltaColor || cbColors.zinc500
    }
  }, delta) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: cbColors.zinc500,
      lineHeight: 1.3
    }
  }, label)));
}

/* ── Formularios ── */
function Field({
  label,
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: 'block',
      ...style
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 600,
      color: cbColors.zinc500,
      marginBottom: 5,
      letterSpacing: '0.02em'
    }
  }, label), children);
}
function getInputStyle() {
  return {
    width: '100%',
    boxSizing: 'border-box',
    padding: '9px 13px',
    borderRadius: 12,
    border: '1px solid ' + cbColors.zinc200,
    fontSize: 14,
    fontFamily: 'inherit',
    color: cbColors.zinc900,
    background: cbColors.inputBg,
    outline: 'none'
  };
}
function TextInput(props) {
  return /*#__PURE__*/React.createElement("input", _extends({}, props, {
    style: {
      ...getInputStyle(),
      ...props.style
    }
  }));
}
function NumInput(props) {
  // En una casilla angosta el margen normal más las flechitas de la computadora no dejaban lugar
  // para el número ("30" se veía "3"): menos margen y sin flechitas (se escribe, o hay − y +).
  const angosta = props.style && props.style.width < 80 && !props.style.padding;
  return /*#__PURE__*/React.createElement("input", _extends({
    type: "number",
    className: angosta ? 'cb-sin-flechas' : undefined
  }, props, {
    style: {
      ...getInputStyle(),
      ...(angosta ? { padding: '9px 4px', textAlign: 'center' } : {}),
      ...props.style
    }
  }));
}
function Select({
  options,
  value,
  onChange,
  style,
  'aria-label': ariaLabel
}) {
  return /*#__PURE__*/React.createElement("select", {
    "aria-label": ariaLabel,
    value: value,
    onChange: onChange,
    style: {
      ...getInputStyle(),
      appearance: 'auto',
      ...style
    }
  }, options.map(o => Array.isArray(o) ? /*#__PURE__*/React.createElement("option", {
    key: o[0],
    value: o[0]
  }, o[1]) : /*#__PURE__*/React.createElement("option", {
    key: o,
    value: o
  }, o)));
}
/* Femenino o Masculino, sin nada marcado hasta que alguien lo elige: de esto dependen sus calorías y sus vitaminas.
   `falta` = cuántas veces se quiso seguir sin elegir; cada una lo marca en rojo y lo trae a la vista.
   No va dentro de Field: en un <label>, tocar el título elegiría solo el primer botón. */
const CB_SEXOS = ['Femenino', 'Masculino'];
function ElegirSexo({ value, onChange, falta, alto = 40, style }) {
  const e = React.createElement, caja = React.useRef(null), mal = falta > 0 && !value;
  React.useEffect(() => { if (falta) caja.current.scrollIntoView({ block: 'center' }); }, [falta]);
  return e("div", { ref: caja, role: 'radiogroup', 'aria-label': 'Sexo', style },
    e("div", { style: { fontSize: 12, fontWeight: 600, color: mal ? cbColors.red700 : cbColors.zinc500, marginBottom: 5, letterSpacing: '0.02em' } }, "Sexo"),
    e("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } }, CB_SEXOS.map(s => e("button", {
      key: s, type: 'button', role: 'radio', 'aria-checked': value === s, onClick: () => onChange(s),
      style: { minHeight: alto, padding: '0 10px', borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: value === s ? 700 : 500, border: '2px solid ' + (value === s ? cbColors.emerald500 : mal ? cbColors.red700 : cbColors.zinc200), background: value === s ? cbColors.emerald50 : cbColors.inputBg, color: value === s ? cbColors.emerald700 : cbColors.zinc700 }
    }, s))),
    mal ? e("div", { role: 'alert', style: { fontSize: 12.5, color: cbColors.red700, marginTop: 6 } }, "Elige una de las dos: de esto dependen las calorías.") : null);
}
function TextArea(props) {
  return /*#__PURE__*/React.createElement("textarea", _extends({
    rows: props.rows || 3
  }, props, {
    style: {
      ...getInputStyle(),
      resize: 'vertical',
      ...props.style
    }
  }));
}
function Modal({
  title,
  children,
  onClose,
  width = 560,
  footer
}) {
  const [pos, setPos] = React.useState({
    x: 0,
    y: 0
  });
  const dragRef = React.useRef(null);
  const onDragMove = e => {
    if (!dragRef.current) return;
    if (e.touches) e.preventDefault();
    const point = e.touches ? e.touches[0] : e;
    setPos({
      x: dragRef.current.origX + (point.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (point.clientY - dragRef.current.startY)
    });
  };
  const onDragEnd = () => {
    dragRef.current = null;
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup', onDragEnd);
    document.removeEventListener('touchmove', onDragMove);
    document.removeEventListener('touchend', onDragEnd);
  };
  const onDragStart = e => {
    const point = e.touches ? e.touches[0] : e;
    dragRef.current = {
      startX: point.clientX,
      startY: point.clientY,
      origX: pos.x,
      origY: pos.y
    };
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);
    document.addEventListener('touchmove', onDragMove, {
      passive: false
    });
    document.addEventListener('touchend', onDragEnd);
  };
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClose,
    style: {
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.4)',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    onClick: e => e.stopPropagation(),
    style: {
      background: cbColors.modalBg,
      color: cbColors.zinc900,
      borderRadius: 20,
      width: '100%',
      maxWidth: width,
      maxHeight: '88vh',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
      transform: `translate(${pos.x}px, ${pos.y}px)`
    }
  }, /*#__PURE__*/React.createElement("div", {
    onMouseDown: onDragStart,
    onTouchStart: onDragStart,
    title: "Arrastra para mover esta ventana",
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '18px 24px 12px 24px',
      cursor: 'move',
      userSelect: 'none'
    }
  }, /*#__PURE__*/React.createElement("h3", {
    style: {
      margin: 0,
      fontSize: 17,
      fontWeight: 700
    }
  }, "\u2630\uFE0E ", title), /*#__PURE__*/React.createElement("button", {
    onMouseDown: e => e.stopPropagation(),
    onTouchStart: e => e.stopPropagation(),
    onClick: onClose,
    style: {
      border: 'none',
      background: cbColors.zinc100,
      borderRadius: 9999,
      width: 30,
      height: 30,
      cursor: 'pointer',
      fontSize: 14,
      color: cbColors.zinc600
    }
  }, "\u2715")), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '6px 24px 20px 24px',
      overflowY: 'auto'
    }
  }, children), footer ? /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 24px',
      borderTop: '1px solid ' + cbColors.zinc100,
      display: 'flex',
      flexWrap: 'wrap', // en el celular, con tres botones, el primero se salía de la ventana
      justifyContent: 'flex-end',
      gap: 10
    }
  }, footer) : null));
}
function Tabs({
  tabs,
  active,
  onChange,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 4,
      background: cbColors.zinc100,
      borderRadius: 9999,
      padding: 4,
      overflowX: 'auto',
      maxWidth: '100%',
      ...style
    }
  }, tabs.map(t => /*#__PURE__*/React.createElement("button", {
    key: t.id,
    onClick: () => onChange(t.id),
    style: {
      border: 'none',
      cursor: 'pointer',
      padding: '7px 16px',
      borderRadius: 9999,
      fontSize: 13,
      fontWeight: 600,
      fontFamily: 'inherit',
      whiteSpace: 'nowrap',
      background: active === t.id ? cbColors.cardBg : 'transparent',
      color: active === t.id ? cbColors.zinc900 : cbColors.zinc500,
      boxShadow: active === t.id ? '0 1px 4px rgba(0,0,0,0.08)' : 'none'
    }
  }, t.label)));
}
function Empty({
  icon,
  title,
  sub,
  action
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: 'center',
      padding: '36px 20px',
      color: cbColors.zinc500
    }
  }, icon ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 34,
      marginBottom: 8,
      display: 'flex',
      justifyContent: 'center'
    }
  }, cbIconOrText(icon, 32)) : null, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      color: cbColors.zinc700,
      fontSize: 15
    }
  }, title), sub ? /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 13,
      marginTop: 4,
      maxWidth: 360,
      marginLeft: 'auto',
      marginRight: 'auto'
    }
  }, sub) : null, action ? /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 14
    }
  }, action) : null);
}

/* ── Gráficas SVG ── */
function LineChart({
  data,
  width = 560,
  height = 180,
  color = cbColors.emerald500,
  unit = '',
  goal,
  yFmt
}) {
  if (!data || data.length < 2) return /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDCC8",
    title: "Sin datos suficientes"
  });
  const pad = {
    l: 42,
    r: 10,
    t: 12,
    b: 24
  };
  const xs = data.map((_, i) => i);
  const ys = data.map(d => d.y);
  const ymin = Math.min(...ys, goal ?? Infinity),
    ymax = Math.max(...ys, goal ?? -Infinity);
  const yr = ymax - ymin || 1;
  const fmt = yFmt || (v => Math.round(v * 10) / 10);
  pad.l = Math.max(pad.l, ...[ymin, ymin + yr / 2, ymax].map(v => String(fmt(v)).length * 7.5 + 12));
  const X = i => pad.l + i / (xs.length - 1) * (width - pad.l - pad.r);
  const Y = v => pad.t + (1 - (v - ymin) / yr) * (height - pad.t - pad.b);
  const path = data.map((d, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(d.y).toFixed(1)).join(' ');
  const area = path + ` L${X(xs.length - 1).toFixed(1)},${height - pad.b} L${pad.l},${height - pad.b} Z`;
  const ticks = [ymin, ymin + yr / 2, ymax];
  const lblEvery = Math.ceil(data.length / 6);
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${width} ${height}`,
    style: {
      display: 'block',
      maxWidth: width * 1.25
    }
  }, ticks.map((t, i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement("line", {
    x1: pad.l,
    x2: width - pad.r,
    y1: Y(t),
    y2: Y(t),
    stroke: cbColors.zinc100,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("text", {
    x: pad.l - 7,
    y: Y(t) + 4,
    textAnchor: "end",
    fontSize: "13",
    fill: cbColors.zinc400
  }, fmt(t)))), goal != null ? /*#__PURE__*/React.createElement("line", {
    x1: pad.l,
    x2: width - pad.r,
    y1: Y(goal),
    y2: Y(goal),
    stroke: cbColors.violet500,
    strokeWidth: "1.5",
    strokeDasharray: "5 4"
  }) : null, /*#__PURE__*/React.createElement("path", {
    d: area,
    fill: color,
    opacity: "0.08"
  }), /*#__PURE__*/React.createElement("path", {
    d: path,
    fill: "none",
    stroke: color,
    strokeWidth: "2.5",
    strokeLinecap: "round"
  }), data.map((d, i) => i % lblEvery === 0 && data.length - 1 - i >= lblEvery * 0.7 || i === data.length - 1 ? /*#__PURE__*/React.createElement("text", {
    key: i,
    x: i === data.length - 1 ? width - 2 : X(i),
    y: height - 7,
    textAnchor: i === data.length - 1 ? "end" : "middle",
    fontSize: "13",
    fill: cbColors.zinc400
  }, d.x) : null), /*#__PURE__*/React.createElement("circle", {
    cx: X(xs.length - 1),
    cy: Y(ys[ys.length - 1]),
    r: "4",
    fill: color,
    stroke: cbColors.cardBg,
    strokeWidth: "2"
  }));
}
function BarChart({
  data,
  width = 560,
  height = 180,
  color = cbColors.emerald500,
  highlightLast = true,
  yFmt
}) {
  if (!data || !data.length) return /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDCCA",
    title: "Sin datos"
  });
  const pad = {
    l: 48,
    r: 8,
    t: 14,
    b: 24
  };
  const ymax = Math.max(...data.map(d => d.y)) || 1;
  const bw = (width - pad.l - pad.r) / data.length;
  const Y = v => pad.t + (1 - v / ymax) * (height - pad.t - pad.b);
  const fmt = yFmt || (v => v >= 1000 ? Math.round(v / 100) / 10 + 'k' : Math.round(v));
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${width} ${height}`,
    style: {
      display: 'block',
      maxWidth: width * 1.25
    }
  }, [ymax / 2, ymax].map((t, i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement("line", {
    x1: pad.l,
    x2: width - pad.r,
    y1: Y(t),
    y2: Y(t),
    stroke: cbColors.zinc100
  }), /*#__PURE__*/React.createElement("text", {
    x: pad.l - 7,
    y: Y(t) + 4,
    textAnchor: "end",
    fontSize: "13",
    fill: cbColors.zinc400
  }, fmt(t)))), data.map((d, i) => {
    const last = i === data.length - 1;
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("rect", {
      x: pad.l + i * bw + bw * 0.18,
      width: bw * 0.64,
      y: Y(d.y),
      height: Math.max(2, height - pad.b - Y(d.y)),
      rx: "5",
      fill: d.color || (highlightLast ? last ? color : cbColors.zinc300 : color),
      opacity: d.dim ? 0.35 : 1
    }), /*#__PURE__*/React.createElement("text", {
      x: pad.l + i * bw + bw / 2,
      y: height - 7,
      textAnchor: "middle",
      fontSize: "13",
      fill: cbColors.zinc400
    }, d.x), /*#__PURE__*/React.createElement("text", {
      x: pad.l + i * bw + bw / 2,
      y: Y(d.y) - 5,
      textAnchor: "middle",
      fontSize: "12.5",
      fontWeight: "700",
      fill: cbColors.zinc600
    }, fmt(d.y)));
  }));
}
function RadarChart({
  axes,
  width = 320,
  height = 320,
  color = cbColors.emerald500,
  targetColor = cbColors.violet500,
  perAxisScale = false
}) {
  if (!axes || axes.length < 3) return /*#__PURE__*/React.createElement(Empty, {
    icon: "\uD83D\uDD78\uFE0F",
    title: perAxisScale ? "Se necesitan al menos 3 pruebas con normativo" : "Se necesitan al menos 3 grupos musculares"
  });
  const cx = width / 2,
    cy = height / 2;
  const maxR = Math.min(width, height) / 2 - 44;
  const globalMaxVal = Math.max(1, ...axes.map(a => Math.max(a.value || 0, a.target || 0)));
  // perAxisScale: cada eje normaliza contra su propio m\u00E1ximo (valor vs. normativo),
  // en vez de un maxVal global -- necesario cuando los ejes mezclan unidades
  // distintas (ej. kg/kg relativo vs. m/s), caso de la bater\u00EDa de pruebas f\u00EDsicas.
  // El uso original ("Balance muscular", mismo maxVal global) no cambia.
  const axisMaxFor = i => perAxisScale ? Math.max(1e-6, axes[i].value || 0, axes[i].target || 0) : globalMaxVal;
  const n = axes.length;
  const angleFor = i => -Math.PI / 2 + i * (2 * Math.PI / n);
  const pointFor = (i, val) => {
    const r = Math.max(0, Math.min(1, val / axisMaxFor(i))) * maxR;
    const a = angleFor(i);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const ringLevels = [0.25, 0.5, 0.75, 1];
  const valuePoly = axes.map((a, i) => pointFor(i, a.value || 0)).map(p => p.join(',')).join(' ');
  const hasTargets = axes.some(a => a.target != null);
  const targetPoly = hasTargets ? axes.map((a, i) => pointFor(i, a.target != null ? a.target : 0)).map(p => p.join(',')).join(' ') : null;
  return /*#__PURE__*/React.createElement("svg", {
    width: "100%",
    viewBox: `0 0 ${width} ${height}`,
    style: {
      display: 'block'
    }
  }, ringLevels.map((lvl, i) => /*#__PURE__*/React.createElement("polygon", {
    key: i,
    points: axes.map((a, ai) => {
      const r = lvl * maxR;
      const ang = angleFor(ai);
      return cx + r * Math.cos(ang) + ',' + (cy + r * Math.sin(ang));
    }).join(' '),
    fill: "none",
    stroke: cbColors.zinc100,
    strokeWidth: "1"
  })), axes.map((a, i) => {
    const [x, y] = pointFor(i, axisMaxFor(i));
    return /*#__PURE__*/React.createElement("line", {
      key: i,
      x1: cx,
      y1: cy,
      x2: x,
      y2: y,
      stroke: cbColors.zinc100,
      strokeWidth: "1"
    });
  }), hasTargets ? /*#__PURE__*/React.createElement("polygon", {
    points: targetPoly,
    fill: "none",
    stroke: targetColor,
    strokeWidth: "1.5",
    strokeDasharray: "5 4"
  }) : null, /*#__PURE__*/React.createElement("polygon", {
    points: valuePoly,
    fill: color,
    fillOpacity: "0.22",
    stroke: color,
    strokeWidth: "2"
  }), axes.map((a, i) => {
    const [px, py] = pointFor(i, a.value || 0);
    return /*#__PURE__*/React.createElement("circle", {
      key: i,
      cx: px,
      cy: py,
      r: "3.5",
      fill: color
    });
  }), axes.map((a, i) => {
    const labelR = maxR + 22;
    const ang = angleFor(i);
    const lx = cx + labelR * Math.cos(ang),
      ly = cy + labelR * Math.sin(ang);
    return /*#__PURE__*/React.createElement("text", {
      key: i,
      x: lx,
      y: ly + 4,
      textAnchor: "middle",
      fontSize: "13",
      fontWeight: "700",
      fill: cbColors.zinc600
    }, a.label);
  }), axes.map((a, i) => {
    const [px, py] = pointFor(i, a.value || 0);
    return /*#__PURE__*/React.createElement("text", {
      key: 'v' + i,
      x: px,
      y: py - 8,
      textAnchor: "middle",
      fontSize: "12.5",
      fontWeight: "800",
      fill: color
    }, a.value);
  }));
}

// Los 7 bloques de la batería de pruebas físicas (MMA Batería de Pruebas,
// Jay Ehrenstein / Apeks Performance), en el mismo orden del material.
// Vive aquí (no en cada chunk que la usa) para que coach y paciente nunca
// se desincronicen en orden/etiquetas.
const FITNESS_TEST_CATEGORIES = [['antropometria', 'Antropometría'], ['potencia_anaerobica_alactica', 'Potencia anaeróbica aláctica máxima (MAP)'], ['anaerobico_lactico', 'Potencia/capacidad anaeróbica láctica máxima'], ['aerobico', 'Capacidad aeróbica'], ['fuerza', 'Fuerza'], ['potencia', 'Potencia'], ['velocidad', 'Velocidad']];
function fitnessTestCategoriesList() {
  return FITNESS_TEST_CATEGORIES;
}
function fitnessTestCategoryLabel(category) {
  const found = FITNESS_TEST_CATEGORIES.find(c => c[0] === category);
  return found ? found[1] : category;
}
function fitnessTestCategoryOrder(category) {
  const i = FITNESS_TEST_CATEGORIES.findIndex(c => c[0] === category);
  return i === -1 ? 99 : i;
}
function Spark({
  data,
  width = 90,
  height = 28,
  color = cbColors.emerald500
}) {
  if (!data || data.length < 2) return /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc300,
      fontSize: 11
    }
  }, "\u2014");
  const min = Math.min(...data),
    max = Math.max(...data),
    r = max - min || 1;
  const pts = data.map((v, i) => `${i / (data.length - 1) * width},${2 + (1 - (v - min) / r) * (height - 4)}`).join(' ');
  return /*#__PURE__*/React.createElement("svg", {
    width: width,
    height: height
  }, /*#__PURE__*/React.createElement("polyline", {
    points: pts,
    fill: "none",
    stroke: color,
    strokeWidth: "1.8",
    strokeLinecap: "round"
  }));
}
function Delta({
  now,
  prev,
  invert = false,
  unit = ''
}) {
  if (prev == null || now == null) return /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc400,
      fontSize: 12
    }
  }, "\u2014");
  const d = Math.round((now - prev) * 10) / 10;
  if (d === 0) return /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc400,
      fontSize: 12,
      fontWeight: 600
    }
  }, "\u2192 igual");
  const good = invert ? d < 0 : d > 0;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      color: good ? cbColors.ok600 : cbColors.red,
      fontSize: 12,
      fontWeight: 700
    }
  }, d > 0 ? '▲' : '▼', " ", Math.abs(d), unit);
}
const MACRO_COLORS = {
  protein: '#10B981',
  carbs: '#F59E0B',
  fat: '#8B5CF6',
  kcal: '#EF4444',
  water: '#3B82F6',
  steps: '#F97316'
};
const MICRO_GROUPS = [
  { label: 'Vitaminas', items: [
    ['vitamin_a_mcg', 'Vitamina A', 'mcg'],
    ['vitamin_c_mg', 'Vitamina C', 'mg'],
    ['vitamin_d_mcg', 'Vitamina D', 'mcg'],
    ['vitamin_e_mg', 'Vitamina E', 'mg'],
    ['vitamin_k_mcg', 'Vitamina K', 'mcg'],
    ['vitamin_b1_mg', 'B1 (tiamina)', 'mg'],
    ['vitamin_b2_mg', 'B2 (riboflavina)', 'mg'],
    ['vitamin_b3_mg', 'B3 (niacina)', 'mg'],
    ['vitamin_b6_mg', 'B6', 'mg'],
    ['vitamin_b12_mcg', 'B12', 'mcg'],
    ['folate_mcg', 'Folato', 'mcg']
  ]},
  { label: 'Minerales', items: [
    ['calcium_mg', 'Calcio', 'mg'],
    ['iron_mg', 'Hierro', 'mg'],
    ['magnesium_mg', 'Magnesio', 'mg'],
    ['phosphorus_mg', 'Fósforo', 'mg'],
    ['potassium_mg', 'Potasio', 'mg'],
    ['sodium_mg', 'Sodio', 'mg'],
    ['zinc_mg', 'Zinc', 'mg'],
    ['copper_mg', 'Cobre', 'mg'],
    ['selenium_mcg', 'Selenio', 'mcg']
  ]},
  { label: 'Otros', items: [
    ['fiber_g', 'Fibra', 'g'],
    ['sugar_g', 'Azúcar', 'g'],
    ['cholesterol_mg', 'Colesterol', 'mg'],
    ['saturated_fat_g', 'Grasa saturada', 'g']
  ]}
];
function fmtMicroVal(v) {
  return Math.round(v * 100) / 100;
}
// Metas de referencia DRI (Dietary Reference Intakes, EE.UU./Canadá -- National
// Academies of Sciences, Engineering, and Medicine). Cubre solo los nutrientes
// donde "llegar a la meta" tiene sentido (vitaminas, minerales, fibra); sodio se
// maneja como tope a NO exceder, no como meta a alcanzar; azúcar/colesterol/
// grasa saturada no tienen un valor DRI en gramos absolutos (son % de kcal), así
// que se quedan sin meta.
//
// Verificado (2026-09-19) valor por valor contra las tablas oficiales:
// - Vitaminas: https://www.ncbi.nlm.nih.gov/books/NBK56068/table/summarytables.t2/
// - Minerales: https://www.ncbi.nlm.nih.gov/books/NBK56068/table/summarytables.t3/
// - Sodio/potasio (revisión 2019, reemplaza la tabla de 2005):
//   https://nap.nationalacademies.org/resource/25353/030519DRISodiumPotassium.pdf
// - Fibra (AI, ~14g/1000kcal): reporte IOM 2005 "Dietary Reference Intakes for
//   Energy, Carbohydrate, Fiber, Fat, Fatty Acids, Cholesterol, Protein, and
//   Amino Acids" -- https://www.nationalacademies.org/read/11537/chapter/11
// No hay API pública para estas tablas -- se revisan cada varios años (la
// última fue sodio/potasio en 2019), así que no hace falta automatizar la
// consulta; solo re-verificar aquí si el National Academies publica una
// revisión nueva.
const DRI_BRACKETS = [{
  max: 18,
  label: '14–18'
}, {
  max: 30,
  label: '19–30'
}, {
  max: 50,
  label: '31–50'
}, {
  max: 70,
  label: '51–70'
}, {
  max: 999,
  label: '71+'
}];
const DRI_TABLE = {
  vitamin_a_mcg: { M: [900, 900, 900, 900, 900], F: [700, 700, 700, 700, 700] },
  vitamin_c_mg: { M: [75, 90, 90, 90, 90], F: [65, 75, 75, 75, 75] },
  vitamin_d_mcg: { M: [15, 15, 15, 15, 20], F: [15, 15, 15, 15, 20] },
  vitamin_e_mg: { M: [15, 15, 15, 15, 15], F: [15, 15, 15, 15, 15] },
  vitamin_k_mcg: { M: [75, 120, 120, 120, 120], F: [75, 90, 90, 90, 90] },
  vitamin_b1_mg: { M: [1.2, 1.2, 1.2, 1.2, 1.2], F: [1.0, 1.1, 1.1, 1.1, 1.1] },
  vitamin_b2_mg: { M: [1.3, 1.3, 1.3, 1.3, 1.3], F: [1.0, 1.1, 1.1, 1.1, 1.1] },
  vitamin_b3_mg: { M: [16, 16, 16, 16, 16], F: [14, 14, 14, 14, 14] },
  vitamin_b6_mg: { M: [1.3, 1.3, 1.3, 1.7, 1.7], F: [1.2, 1.3, 1.3, 1.5, 1.5] },
  vitamin_b12_mcg: { M: [2.4, 2.4, 2.4, 2.4, 2.4], F: [2.4, 2.4, 2.4, 2.4, 2.4] },
  folate_mcg: { M: [400, 400, 400, 400, 400], F: [400, 400, 400, 400, 400] },
  calcium_mg: { M: [1300, 1000, 1000, 1000, 1200], F: [1300, 1000, 1000, 1200, 1200] },
  iron_mg: { M: [11, 8, 8, 8, 8], F: [15, 18, 18, 8, 8] },
  magnesium_mg: { M: [410, 400, 420, 420, 420], F: [360, 310, 320, 320, 320] },
  phosphorus_mg: { M: [1250, 700, 700, 700, 700], F: [1250, 700, 700, 700, 700] },
  potassium_mg: { M: [3000, 3400, 3400, 3400, 3400], F: [2300, 2600, 2600, 2600, 2600] },
  zinc_mg: { M: [11, 11, 11, 11, 11], F: [9, 8, 8, 8, 8] },
  copper_mg: { M: [0.89, 0.9, 0.9, 0.9, 0.9], F: [0.89, 0.9, 0.9, 0.9, 0.9] },
  selenium_mcg: { M: [55, 55, 55, 55, 55], F: [55, 55, 55, 55, 55] },
  fiber_g: { M: [38, 38, 38, 30, 30], F: [26, 25, 25, 21, 21] }
};
const SODIUM_CAP_MG = 2300; // tope, no meta -- igual para adultos y adolescentes
const CAP_NUTRIENT_KEYS = ['sodium_mg'];
function driBracketIndex(age) {
  const a = age == null ? 30 : age; // sin edad capturada -> asume adulto promedio en vez de no mostrar meta
  for (let i = 0; i < DRI_BRACKETS.length; i++) {
    if (a <= DRI_BRACKETS[i].max) return i;
  }
  return DRI_BRACKETS.length - 1;
}
// null si no se sabe el sexo: sin él no hay con qué comparar (el hierro, por ejemplo, es 18 mg en mujeres y 8 en hombres).
function driTargetsFor(age, sex) {
  const idx = driBracketIndex(age);
  const sexKey = { Femenino: 'F', Masculino: 'M' }[sex];
  if (!sexKey) return null;
  const out = {};
  Object.keys(DRI_TABLE).forEach(k => out[k] = DRI_TABLE[k][sexKey][idx]);
  out.sodium_mg = SODIUM_CAP_MG;
  return out;
}
/* ── Vitaminas y minerales de unos renglones [{ food, qty en gramos }] ──
   Un alimento sin datos no aporta cero: no se sabe cuánto aporta. `sin` guarda a quiénes les falta cada dato, y ahí la suma es un
   mínimo: sirve para decir que algo ya está cubierto, nunca que falta. Dos cosas sí se saben aunque no haya datos: un aceite no trae
   minerales, fibra ni vitaminas B o C, y 5 g de cualquier cosa casi no mueven la cuenta (menos el sodio, por la sal). */
const CB_MICROS = MICRO_GROUPS.flatMap(g => g.items.map(([k, nombre, unidad]) => ({ k, nombre, unidad })));
const CB_MICROS_DE_LA_GRASA = /^(vitamin_[adek]_|cholesterol|saturated)/;
function cbMicros(filas) {
  const suma = {}, sin = {};
  filas.forEach(({ food, qty }) => {
    if (!food || !(qty > 0)) return;
    CB_MICROS.forEach(({ k }) => {
      const v = (food.micros || {})[k];
      if (typeof v === 'number') suma[k] = (suma[k] || 0) + v * qty / 100;
      else if (!(food.fat >= 95 && !CB_MICROS_DE_LA_GRASA.test(k)) && !(qty <= 5 && k !== 'sodium_mg')) (sin[k] = sin[k] || new Set()).add(food.name);
    });
  });
  return { suma, sin };
}
// Promedio de las opciones de una comida, o suma de las comidas de un día. Lo que le falta a una, le falta al resultado.
function cbJuntarMicros(partes, entre = 1) {
  const suma = {}, sin = {};
  partes.forEach(p => {
    Object.keys(p.suma).forEach(k => { suma[k] = (suma[k] || 0) + p.suma[k] / entre; });
    Object.keys(p.sin).forEach(k => { sin[k] = new Set([...sin[k] || [], ...p.sin[k]]); });
  });
  return { suma, sin };
}
// 'cubierto', 'casi' (70% o más), 'bajo' o 'nose' (no llega, pero faltan datos). El sodio es un tope: 'bien', 'pasado' o 'nose'.
function cbEstadoMicro(k, { suma, sin }, metas) {
  if (!metas || metas[k] == null) return null;
  const pct = Math.round((suma[k] || 0) / metas[k] * 100);
  if (CAP_NUTRIENT_KEYS.includes(k)) return pct > 100 ? 'pasado' : sin[k] ? 'nose' : 'bien';
  return pct >= 100 ? 'cubierto' : sin[k] ? 'nose' : pct >= MICRO_ALERT_THRESHOLD ? 'casi' : 'bajo';
}
// Alimentos por los que no se puede decir si falta algo: "Tilapia, Aguacate y 3 más"
function cbSinDatos(m, metas, claves = CB_MICROS.map(x => x.k)) {
  const n = [...new Set(claves.filter(k => cbEstadoMicro(k, m, metas) === 'nose').flatMap(k => [...m.sin[k]]))];
  return n.length > 6 ? n.slice(0, 5).join(', ') + ' y ' + (n.length - 5) + ' más' : n.join(', ');
}
function MicroPanel({
  micros,
  targets,
  title
}) {
  const [open, setOpen] = React.useState(false);
  const hasAny = Object.keys(micros.suma).length > 0, sinDatos = cbSinDatos(micros, targets);
  return /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 12 }
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setOpen(o => !o),
    style: { background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: cbColors.emerald600, display: 'flex', alignItems: 'center', gap: 4 }
  }, open ? '▾' : '▸', " ", title || 'Micronutrientes'), open ? (hasAny ? /*#__PURE__*/React.createElement("div", {
    style: { marginTop: 10, display: 'flex', flexDirection: 'column', gap: 14 }
  }, targets ? /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11, color: cbColors.zinc400 }
  }, "Metas seg\xFAn edad y sexo (DRI, EE.UU./Canad\xE1)", sinDatos ? ". Estos alimentos no traen todos sus datos: " + sinDatos + ". Donde faltan, la suma dice “al menos”." : null) : null, MICRO_GROUPS.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.label
  }, /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 11, fontWeight: 700, color: cbColors.zinc400, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 6 }
  }, g.label), /*#__PURE__*/React.createElement("div", {
    style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }
  }, g.items.map(([key, label, unit]) => {
    const v = micros.suma[key], t = targets && targets[key], isCap = CAP_NUTRIENT_KEYS.includes(key), falta = !!micros.sin[key];
    const estado = cbEstadoMicro(key, micros, targets);
    const valueColor = { cubierto: cbColors.ok600, bien: cbColors.ok600, casi: cbColors.amber600 || cbColors.amber700, bajo: cbColors.red, pasado: cbColors.red, nose: cbColors.zinc500 }[estado] || cbColors.zinc900;
    return /*#__PURE__*/React.createElement("div", {
      key: key,
      style: { fontSize: 12 }
    }, /*#__PURE__*/React.createElement("div", {
      style: { color: cbColors.zinc400 }
    }, label), /*#__PURE__*/React.createElement("div", {
      style: { fontWeight: 700, color: valueColor }
    }, v != null ? (falta && estado !== 'cubierto' && estado !== 'pasado' ? 'al menos ' : '') + fmtMicroVal(v) + ' ' + unit : falta ? 'sin datos' : '—'), t != null ? /*#__PURE__*/React.createElement("div", {
      style: { fontSize: 10.5, color: cbColors.zinc400 }
    }, isCap ? 'm\xE1x ' : 'meta ', fmtMicroVal(t), " ", unit, v != null ? ' · ' + Math.round(v / t * 100) + '%' + (estado === 'nose' ? ' o más' : '') : '') : null);
  }))))) : /*#__PURE__*/React.createElement("div", {
    style: { fontSize: 12.5, color: cbColors.zinc400, marginTop: 8 }
  }, "Sin datos de micronutrientes para los alimentos de este d\xEDa (agregados a mano o sin match en USDA).")) : null);
}
// Alimentos del propio catálogo más ricos en un nutriente (por 100g) -- se excluye
// la categoría 'otro' (especias, condimentos, bebidas) porque domina cualquier
// ranking por 100g sin ser una sugerencia realista de qué agregar a un plan.
function topFoodsFor(nutrientKey, allFoods, n) {
  return (allFoods || []).filter(f => f.category !== 'otro' && f.micros && typeof f.micros[nutrientKey] === 'number' && f.micros[nutrientKey] > 0).sort((a, b) => b.micros[nutrientKey] - a.micros[nutrientKey]).slice(0, n || 2);
}
const MICRO_ALERT_THRESHOLD = 70;
/* ── Catálogo de alimentos por partes ──
   Primero llegan los de siempre y los que la pantalla ya usa (consultas ligeras: con eso ya se
   trabaja) y después los más de 8,000. suyos = ya llegaron los de siempre. estado: 'cargando' |
   'completo' | 'error'. Con 'error' se sigue con lo que sí llegó, y recargar() vuelve a pedir lo que
   falta. Nunca espera sin fin. */
const CB_ORDEN_ES = new Intl.Collator('es');
function cbUnirAlimentos(antes, nuevos) {
  const porId = new Map((antes || []).map(f => [f.id, f]));
  nuevos.forEach(f => porId.set(f.id, f));
  return [...porId.values()].sort((a, b) => CB_ORDEN_ES.compare(a.name || '', b.name || ''));
}
function useCatalogoAlimentos(ids, activo = true) {
  const [foods, setFoods] = React.useState(null); // null = todavía no llega ninguno
  const [estado, setEstado] = React.useState('cargando');
  const [suyos, setSuyos] = React.useState(false);
  const vivo = React.useRef(true);
  const sumar = nuevos => {
    if (vivo.current && nuevos && nuevos.length) setFoods(antes => cbUnirAlimentos(antes, nuevos));
  };
  const recargar = async () => {
    setEstado('cargando');
    // Si la lista completa se bajó hace poco se usa de inmediato; lo que llegue ahora la corrige.
    const enMemoria = window.CBS.foodsEnMemoria();
    if (enMemoria) {
      sumar(enMemoria);
      setSuyos(true);
    }
    const [base, usados] = await Promise.all([
      window.CBS.loadBaseFoods().then(r => {
        sumar(r.data);
        if (vivo.current && !r.error) setSuyos(true);
        return r;
      }),
      window.CBS.loadFoodsByIds(ids).then(r => { sumar(r.data); return r; })
    ]);
    const r = base.error && !enMemoria ? base : await window.CBS.loadFoods();
    sumar([...r.data, ...base.data, ...usados.data]);
    if (vivo.current) {
      if (!r.error) setFoods(antes => antes || []); // catálogo vacío: ya no está cargando
      setEstado(r.error ? 'error' : 'completo');
    }
    return r;
  };
  React.useEffect(() => {
    vivo.current = true;
    if (activo) recargar();
    return () => { vivo.current = false; };
  }, []);
  return { foods, suyos, estado, sumar, recargar };
}
// Qué falta del catálogo, con botón para volver a pedirlo. Con todo cargado no se ve.
function AvisoCatalogo({ catalogo, style }) {
  const { suyos, estado, recargar } = catalogo;
  if (estado === 'completo') return null;
  const error = estado === 'error';
  return React.createElement("div", {
    role: 'status',
    style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 12.5, marginTop: 6, color: error ? cbColors.red700 : cbColors.zinc500, ...style }
  }, React.createElement("span", null, error ? suyos ? 'Tus alimentos sí cargaron. Faltan los de la base USDA.' : 'No se pudo cargar tu catálogo. Puede ser la conexión.' : suyos ? 'Ya puedes usar tus alimentos. Los de la base USDA siguen cargando…' : 'Cargando tu catálogo…'), error ? React.createElement(Btn, {
    size: 'sm',
    variant: 'outline',
    onClick: () => recargar()
  }, "Reintentar") : null);
}
function MicroAlert({
  micros,
  targets,
  allFoods
}) {
  if (!targets || !Object.keys(micros.suma).length) return null;
  const e = React.createElement, pct = x => Math.round((micros.suma[x.k] || 0) / targets[x.k] * 100);
  const bajos = CB_MICROS.filter(x => targets[x.k] != null && !CAP_NUTRIENT_KEYS.includes(x.k) && pct(x) < MICRO_ALERT_THRESHOLD).sort((a, b) => pct(a) - pct(b));
  const faltan = bajos.filter(x => !micros.sin[x.k]), quiza = bajos.filter(x => micros.sin[x.k]);
  if (!bajos.length) return e("div", {
    style: { marginTop: 12, fontSize: 12.5, color: cbColors.ok600, fontWeight: 600 }
  }, "Cubre las metas de vitaminas y minerales para este cliente");
  const caja = (xs, verbo, borde, fondo, color, nota) => xs.length ? e("div", {
    style: { marginTop: 12, padding: '10px 13px', borderRadius: 10, background: fondo, border: '1px solid ' + borde }
  }, e("div", { style: { fontSize: 12.5, fontWeight: 700, color, marginBottom: 6 } }, `${verbo} ${xs.length} nutriente${xs.length === 1 ? '' : 's'} importante${xs.length === 1 ? '' : 's'}`), nota ? e("div", {
    style: { fontSize: 12, color: cbColors.zinc600, marginBottom: 6 }
  }, nota) : null, e("div", { style: { display: 'flex', flexDirection: 'column', gap: 4 } }, xs.map(x => {
    const suggestions = topFoodsFor(x.k, allFoods, 2);
    return e("div", { key: x.k, style: { fontSize: 12, color: cbColors.zinc700 } }, e("b", null, x.nombre), ` (${nota ? 'al menos ' : ''}${pct(x)}% de la meta)`, suggestions.length ? ' — agrega: ' + suggestions.map(f => f.name + ' (' + fmtMicroVal(f.micros[x.k]) + ' ' + x.unidad + '/100g)').join(', ') : null);
  }))) : null;
  return e(React.Fragment, null,
    caja(faltan, faltan.length === 1 ? 'Falta' : 'Faltan', cbColors.amber200 || '#FDE68A', cbColors.amber100 || '#FEF3C7', cbColors.amber700 || '#B45309'),
    caja(quiza, quiza.length === 1 ? 'Quizá falte' : 'Quizá falten', cbColors.zinc200, cbColors.zinc50, cbColors.zinc900, "No se sabe: estos alimentos no traen todos sus datos y el plan puede tener más. " + cbSinDatos(micros, targets, quiza.map(x => x.k)) + "."));
}
function MacroRow({
  label,
  value,
  target,
  color,
  unit = 'g'
}) {
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 12.5,
      marginBottom: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 600,
      color: cbColors.zinc700
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      color: cbColors.zinc500
    }
  }, /*#__PURE__*/React.createElement("b", {
    style: {
      color: cbColors.zinc900
    }
  }, value), " / ", target, " ", unit)), /*#__PURE__*/React.createElement(PBar, {
    value: value,
    max: target,
    color: color
  }));
}

/* ── Mapa muscular: silueta frente/espalda con el grupo iluminado ── */
function MuscleMap({
  group,
  size = 120
}) {
  const ON = '#10B981',
    OFF = '#E4E4E7',
    ALL = '#6EE7B7';
  const full = group === 'Cuerpo completo' || group === 'Pliometría';
  const none = group === 'Balance' || group === 'Movilidad' || group === 'Estiramiento';
  const on = keys => full ? ALL : none ? OFF : keys.includes(group) ? ON : OFF;
  // Colores por región
  const cPecho = on(['Pecho']);
  const cAbd = on(['Abdomen', 'Core']);
  const cDeltA = on(['Deltoide anterior', 'Deltoide lateral']);
  const cBic = on(['Bíceps']);
  const cCuad = on(['Cuádriceps']);
  const cAduc = on(['Aductores']);
  const cPantF = on(['Pantorrilla']);
  const cEsp = on(['Espalda']);
  const cDeltP = on(['Deltoide posterior', 'Deltoide lateral']);
  const cTri = on(['Tríceps']);
  const cGlut = on(['Glúteo']);
  const cIsq = on(['Isquiotibiales']);
  const cCoreL = on(['Core']);
  const h = size,
    w = size * 1.7;
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 170 100",
    width: w,
    height: h,
    style: {
      display: 'block'
    }
  }, /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("circle", {
    cx: "40",
    cy: "10",
    r: "6",
    fill: OFF
  }), /*#__PURE__*/React.createElement("rect", {
    x: "34",
    y: "17",
    width: "12",
    height: "4",
    rx: "2",
    fill: OFF
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "27",
    cy: "24",
    rx: "5",
    ry: "4",
    fill: cDeltA
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "53",
    cy: "24",
    rx: "5",
    ry: "4",
    fill: cDeltA
  }), /*#__PURE__*/React.createElement("rect", {
    x: "31",
    y: "21",
    width: "18",
    height: "10",
    rx: "4",
    fill: cPecho
  }), /*#__PURE__*/React.createElement("rect", {
    x: "33",
    y: "32",
    width: "14",
    height: "14",
    rx: "3",
    fill: cAbd
  }), /*#__PURE__*/React.createElement("rect", {
    x: "21",
    y: "28",
    width: "6",
    height: "12",
    rx: "3",
    fill: cBic
  }), /*#__PURE__*/React.createElement("rect", {
    x: "53",
    y: "28",
    width: "6",
    height: "12",
    rx: "3",
    fill: cBic
  }), /*#__PURE__*/React.createElement("rect", {
    x: "20",
    y: "41",
    width: "5",
    height: "12",
    rx: "2.5",
    fill: OFF
  }), /*#__PURE__*/React.createElement("rect", {
    x: "55",
    y: "41",
    width: "5",
    height: "12",
    rx: "2.5",
    fill: OFF
  }), /*#__PURE__*/React.createElement("rect", {
    x: "36.5",
    y: "48",
    width: "3.5",
    height: "14",
    rx: "1.7",
    fill: cAduc
  }), /*#__PURE__*/React.createElement("rect", {
    x: "40",
    y: "48",
    width: "3.5",
    height: "14",
    rx: "1.7",
    fill: cAduc
  }), /*#__PURE__*/React.createElement("rect", {
    x: "30",
    y: "48",
    width: "7",
    height: "18",
    rx: "3.5",
    fill: cCuad
  }), /*#__PURE__*/React.createElement("rect", {
    x: "43",
    y: "48",
    width: "7",
    height: "18",
    rx: "3.5",
    fill: cCuad
  }), /*#__PURE__*/React.createElement("rect", {
    x: "31",
    y: "68",
    width: "6",
    height: "14",
    rx: "3",
    fill: cPantF
  }), /*#__PURE__*/React.createElement("rect", {
    x: "43",
    y: "68",
    width: "6",
    height: "14",
    rx: "3",
    fill: cPantF
  }), /*#__PURE__*/React.createElement("text", {
    x: "40",
    y: "96",
    textAnchor: "middle",
    fontSize: "7",
    fill: "#A1A1AA"
  }, "Frente")), /*#__PURE__*/React.createElement("g", {
    transform: "translate(90,0)"
  }, /*#__PURE__*/React.createElement("circle", {
    cx: "40",
    cy: "10",
    r: "6",
    fill: OFF
  }), /*#__PURE__*/React.createElement("rect", {
    x: "34",
    y: "17",
    width: "12",
    height: "4",
    rx: "2",
    fill: OFF
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "27",
    cy: "24",
    rx: "5",
    ry: "4",
    fill: cDeltP
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "53",
    cy: "24",
    rx: "5",
    ry: "4",
    fill: cDeltP
  }), /*#__PURE__*/React.createElement("path", {
    d: "M31 21 h18 v8 l-4 10 h-10 l-4 -10 z",
    fill: cEsp
  }), /*#__PURE__*/React.createElement("rect", {
    x: "35",
    y: "40",
    width: "10",
    height: "6",
    rx: "2",
    fill: cCoreL
  }), /*#__PURE__*/React.createElement("rect", {
    x: "21",
    y: "28",
    width: "6",
    height: "12",
    rx: "3",
    fill: cTri
  }), /*#__PURE__*/React.createElement("rect", {
    x: "53",
    y: "28",
    width: "6",
    height: "12",
    rx: "3",
    fill: cTri
  }), /*#__PURE__*/React.createElement("rect", {
    x: "20",
    y: "41",
    width: "5",
    height: "12",
    rx: "2.5",
    fill: OFF
  }), /*#__PURE__*/React.createElement("rect", {
    x: "55",
    y: "41",
    width: "5",
    height: "12",
    rx: "2.5",
    fill: OFF
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "35.5",
    cy: "50",
    rx: "6",
    ry: "5",
    fill: cGlut
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "44.5",
    cy: "50",
    rx: "6",
    ry: "5",
    fill: cGlut
  }), /*#__PURE__*/React.createElement("rect", {
    x: "30",
    y: "56",
    width: "7",
    height: "12",
    rx: "3.5",
    fill: cIsq
  }), /*#__PURE__*/React.createElement("rect", {
    x: "43",
    y: "56",
    width: "7",
    height: "12",
    rx: "3.5",
    fill: cIsq
  }), /*#__PURE__*/React.createElement("rect", {
    x: "31",
    y: "70",
    width: "6",
    height: "13",
    rx: "3",
    fill: on(['Pantorrilla'])
  }), /*#__PURE__*/React.createElement("rect", {
    x: "43",
    y: "70",
    width: "6",
    height: "13",
    rx: "3",
    fill: on(['Pantorrilla'])
  }), /*#__PURE__*/React.createElement("text", {
    x: "40",
    y: "96",
    textAnchor: "middle",
    fontSize: "7",
    fill: "#A1A1AA"
  }, "Espalda")));
}

/* ── DishIcon: ilustraciones genéricas por tipo de platillo (sin depender de fotos externas) ── */
const DISH_TYPES = [{
  key: 'huevos',
  label: 'Huevos',
  emoji: '🍳'
}, {
  key: 'ensalada',
  label: 'Ensalada',
  emoji: '🥗'
}, {
  key: 'pollo',
  label: 'Pollo/ave',
  emoji: '🍗'
}, {
  key: 'carne',
  label: 'Carne roja',
  emoji: '🥩'
}, {
  key: 'pescado',
  label: 'Pescado/mariscos',
  emoji: '🐟'
}, {
  key: 'cereal',
  label: 'Arroz/cereal',
  emoji: '🍚'
}, {
  key: 'pasta',
  label: 'Pasta',
  emoji: '🍝'
}, {
  key: 'fruta',
  label: 'Fruta',
  emoji: '🍎'
}, {
  key: 'batido',
  label: 'Batido/licuado',
  emoji: '🥤'
}, {
  key: 'sopa',
  label: 'Sopa/caldo',
  emoji: '🍲'
}, {
  key: 'sandwich',
  label: 'Sándwich/wrap',
  emoji: '🥪'
}, {
  key: 'avena',
  label: 'Avena/cereal frío',
  emoji: '🥣'
}];
function dishTypeGuess(name, slot) {
  const n = (name || '').toLowerCase();
  const has = (...words) => words.some(w => n.includes(w));
  if (has('huevo', 'omelette', 'omelet')) return 'huevos';
  if (has('ensalada')) return 'ensalada';
  if (has('pollo', 'pavo', 'pechuga')) return 'pollo';
  if (has('res', 'carne', 'arrachera', 'bistec', 'cerdo')) return 'carne';
  if (has('pescado', 'salmón', 'salmon', 'atún', 'atun', 'camarón', 'camaron', 'tilapia')) return 'pescado';
  if (has('arroz', 'quinoa')) return 'cereal';
  if (has('pasta', 'espagueti', 'spaghetti')) return 'pasta';
  if (has('fruta', 'manzana', 'plátano', 'platano', 'papaya', 'mango')) return 'fruta';
  if (has('batido', 'licuado', 'smoothie', 'shake')) return 'batido';
  if (has('sopa', 'caldo', 'crema de')) return 'sopa';
  if (has('sándwich', 'sandwich', 'wrap', 'torta')) return 'sandwich';
  if (has('avena', 'granola', 'yogurt')) return 'avena';
  if (slot === 'Desayuno') return 'huevos';
  if (slot === 'Colación') return 'fruta';
  return 'pollo';
}
function DishIcon({
  type,
  size = 56
}) {
  const dt = DISH_TYPES.find(d => d.key === type) || DISH_TYPES.find(d => d.key === 'ensalada');
  const bg = {
    huevos: cbColors.amber100,
    ensalada: '#DCFCE7',
    pollo: '#FFEDD5',
    carne: cbColors.red100,
    pescado: cbColors.blue100,
    cereal: '#F5F5F4',
    pasta: '#FEF9C3',
    fruta: '#FCE7F3',
    batido: '#EDE9FE',
    sopa: '#FFE4E6',
    sandwich: '#E0F2FE',
    avena: cbColors.amber100
  }[dt.key] || '#F4F4F5';
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: size,
      height: size,
      borderRadius: size * 0.28,
      background: bg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    },
    title: dt.label
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: size * 0.52,
      lineHeight: 1
    }
  }, dt.emoji));
}

/* ── Porción equivalente ──
   En los alimentos importados de USDA, portion_g es lo que pesa su medida casera (1 taza de arroz = 158 g), no 1
   equivalente (53 g). Para esos, 1 equivalente se calcula con el macro principal de su grupo. En los que capturó el
   coach, y en un importado al que él ya le cambió la porción, se respeta lo que escribió. */
// Macro principal del grupo, gramos de ese macro en 1 equivalente, sus kcal y hasta cuántas kcal se acepta. El tope va
// cerca de la mitad entre dos subgrupos del SMAE: cereal sin grasa (70) y con grasa (115); carne de moderado (75) y alto aporte
// (100); leche semidescremada (110) y entera (150); azúcar sin grasa (40) y con grasa (85).
const CB_EQ = {
  carbohidrato: ['carbs', 15, 70, 95],
  proteina: ['protein', 7, 55, 87],
  lacteo: ['protein', 9, 95, 130],
  grasa: ['fat', 5, 45, 80],
  verdura: ['carbs', 4, 25, 50],
  fruta: ['carbs', 15, 60, 85],
  azucar: ['carbs', 10, 40, 65]
};
const cbSinAcentos = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cbEsImportado = f => /^usda\d/.test(f && f.id || '');
// Un importado que el coach no ha corregido tiene el mismo número en las dos columnas (así lo dejó la importación).
function cbPorcionSinCorregir(f) {
  const porcion = +f.portion_g || 0, medida = +f.household_measure_g || 0;
  return cbEsImportado(f) && !(porcion > 0 && medida > 0 && Math.abs(porcion - medida) > 0.005);
}
// Gramos de 1 equivalente, sin redondear. null = no se puede saber.
function cbGramosEquivalente(f) {
  if (!f) return null;
  const medida = +f.household_measure_g || 0;
  if (!cbPorcionSinCorregir(f)) return +f.portion_g || null;
  const eq = CB_EQ[cbSinAcentos(f.category)];
  const macro = eq ? +f[eq[0]] || 0 : 0;
  if (!(macro > 0)) return null;
  const g = eq[1] / macro * 100;
  // Si una pieza entera queda a menos de 12% de la cuenta, se usa la pieza: 1 huevo (50 g) y no 56 g de huevo.
  return Math.abs(medida - g) <= g * 0.12 && cbMedidaConfiable(f) ? medida : g;
}
// ¿Sirve como equivalente de su grupo? Con la porción calculada no debe pasar del tope de kcal (fuera frituras, tocino,
// pan dulce, leche entera) ni pedir más de 400 g. Lo que capturó el coach siempre sirve: él ya lo decidió.
function cbEquivale(f) {
  const g = cbGramosEquivalente(f);
  if (!g || !cbEsImportado(f)) return !!g;
  const eq = CB_EQ[cbSinAcentos(f.category)];
  return !!eq && g <= 400 && f.kcal * g / 100 <= eq[3];
}
// Gramos que se le proponen al coach para n porciones. Si el alimento no equivale a su grupo se va por calorías: 3
// porciones de proteína en tocino serían 320 kcal; por calorías son 30 g.
function cbGramosParaPorciones(f, n) {
  const uno = cbGramosEquivalente(f), eq = CB_EQ[cbSinAcentos(f && f.category)];
  return uno && eq && !cbEquivale(f) && f.kcal > 0 ? n * eq[2] / f.kcal * 100 : uno ? uno * n : null;
}
// Gramos para pesar en casa: de 5 en 5, y de 1 en 1 si es muy poco (8 g de nuez no son 10).
const cbRedondearG = g => g < 20 ? Math.round(g) : Math.round(g / 5) * 5;

// USDA guardó la medida sin su número ("3 onzas = 85 g" quedó como "onza"), así que solo se enseña cuando el peso
// confirma que es 1: una taza pesa 150 g o más y una cucharada de 12 a 22 g. Lo demás se enseña en gramos.
function cbMedidaConfiable(f) {
  if (!cbEsImportado(f)) return true;
  const g = +f.household_measure_g || 0;
  const unidad = cbSinAcentos(f.household_measure).replace(/^1 /, '').split(/[\s,(]/)[0];
  if (unidad === 'taza') return g >= 150;
  if (unidad === 'cucharada') return g >= 12 && g <= 22;
  return ['rebanada', 'pieza', 'tortilla'].includes(unidad);
}
const CB_FRACCION = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
const CB_NUMERO = { un: 1, una: 1, medio: 0.5, media: 0.5, dos: 2, tres: 3, cuatro: 4 };
// "⅓ taza" -> [0.333, "taza"]; "1 1/2 tazas" -> [1.5, "tazas"]; "taza" -> [1, "taza"]; "al gusto" o "2-3 piezas" -> null
function cbLeerMedida(texto) {
  const t = String(texto || '').trim();
  const m = t.match(/^(?:(\d+(?:[.,]\d+)?)(?![\d\/]))?\s*(?:([¼½¾⅓⅔⅛⅜⅝⅞])|(\d+)\/(\d+))?\s*(.*)$/);
  let n = (m[1] ? parseFloat(m[1].replace(',', '.')) : 0) + (m[2] ? CB_FRACCION[m[2]] : 0) + (m[3] && +m[4] ? m[3] / m[4] : 0);
  let cosa = m[5];
  if (!n) {
    const p = cosa.match(/^(\S+)\s+(.+)$/);
    const escrito = p && CB_NUMERO[cbSinAcentos(p[1])];
    if (escrito) { n = escrito; cosa = p[2]; } else n = 1;
  }
  return !cosa || !/^[a-záéíóúñü]/i.test(cosa) || /^(al|a|lo|libre|cantidad|sin)\b/i.test(cosa) ? null : [n, cosa];
}
// Plural o singular de la medida, sin tocar lo que va después de "de", "con", una coma o un paréntesis
function cbNumeroMedida(cosa, plural) {
  const corte = cosa.search(/\s(?:de|del|con|sin|en|para|por)\s|\s*[,(]/i);
  const frente = corte < 0 ? cosa : cosa.slice(0, corte), resto = corte < 0 ? '' : cosa.slice(corte);
  const una = w => w.length < 3 ? w
    : plural ? /[aeiouáéó]$/i.test(w) ? w + 's' : /ón$/i.test(w) ? w.slice(0, -2) + 'ones' : /z$/i.test(w) ? w.slice(0, -1) + 'ces' : /[dlnr]$/i.test(w) ? w + 'es' : /p$/i.test(w) ? w + 's' : w
    : /(iones|ones)$/i.test(w) ? w.replace(/ones$/i, 'ón') : /(dades|panes)$/i.test(w) ? w.slice(0, -2) : /nueces$/i.test(w) ? w.slice(0, -3) + 'z' : /[aeiou]s$/i.test(w) ? w.slice(0, -1) : w;
  return frente.split(' ').map(una).join(' ') + resto;
}
// La medida casera multiplicada: ("⅓ taza", 8) -> "2⅔ tazas". Da null si al redondear quedaría muy lejos de la cantidad.
function cbMultiplicarMedida(texto, veces) {
  const leida = cbLeerMedida(texto);
  if (!leida) return Math.abs(veces - 1) < 0.05 ? texto : null;
  const real = leida[0] * veces;
  if (Math.abs(veces - 1) < 0.02) return texto.trim().match(/^[a-z]/i) && !/^(un|una|medi[oa]|dos|tres|cuatro)\s/i.test(texto.trim()) ? '1 ' + texto.trim() : texto.trim();
  const cerca = pasos => Math.floor(real) + pasos.reduce((a, b) => Math.abs(b - real % 1) <= Math.abs(a - real % 1) + 1e-9 ? b : a);
  const tercios = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];
  // Hay tazas de ⅓; una pieza o una lata se parten en cuartos, y en tercios si la medida ya viene así o el cuarto queda lejos.
  let n = cerca(real >= 5 ? [0, 1 / 2, 1] : /^tazas?\b/i.test(leida[1]) || leida[0] % 0.25 > 0.01 ? tercios : [0, 1 / 4, 1 / 2, 3 / 4, 1]);
  if (real < 5 && Math.abs(n - real) > real * 0.1) n = cerca(tercios);
  if (n <= 0 || Math.abs(n - real) > real * 0.25) return null;
  const entero = Math.floor(n + 0.001), glifo = Object.keys(CB_FRACCION).find(k => Math.abs(CB_FRACCION[k] - (n - entero)) < 0.001) || '';
  const cosa = cbNumeroMedida(leida[1].replace(/\s*\([^)]*\d[^)]*\)/g, ''), n > 1);
  return (entero || '') + glifo + ' ' + cosa;
}
// Traduce gramos a medida casera ("150 g" -> "3 tortillas") cuando el alimento la tiene.
// Usa household_measure_g (peso REAL del objeto: 1 lata de atún = 100 g) y NO portion_g (1 equivalente = 30 g de atún);
// si no, 175 g de atún salían como "6 latas". Sin household_measure_g cae a portion_g.
function foodMeasureText(food, qty) {
  const base = cbMedidaBase(food);
  return base && cbMultiplicarMedida(base.medida, (parseFloat(qty) || 0) / base.g);
}
// La medida casera de un alimento y lo que pesa: { medida: "1 lata", g: 100 }. null = no la tiene, o no es de fiar.
function cbMedidaBase(food) {
  if (!food || !food.household_measure) return null;
  const importado = cbEsImportado(food), suya = importado && cbMedidaEsPorcion(food);
  const g = !suya && +food.household_measure_g > 0 ? +food.household_measure_g : +food.portion_g;
  if (!(g > 0) || !suya && !cbMedidaConfiable(food)) return null;
  return { medida: importado && !suya ? food.household_measure.split(/[,(]/)[0].trim() : food.household_measure, g };
}
// ¿Se pesa crudo o ya cocido? { estado: la palabra que le queda al alimento ("cruda", "cocidos", "seca"), enNombre } o null. 100 g de
// pollo cocido traen 38% más calorías que 100 g crudos; los de arroz cocido, cerca de la tercera parte. Solo en carnes, pescados y
// cereales: en verdura y fruta casi no cambia la cuenta. Manda lo que diga el nombre. Si no lo dice, se sabe por sus números: estos
// del catálogo del coach son iguales a los de USDA (SR28) en ese estado. Si él cambia las calorías, ya no se supone nada; para
// decirlo o corregirlo, basta con que el nombre diga "crudo" o "cocido".
const CB_SE_PESA = {
  'carne molida 95/5': ['cruda', 137], 'carne molida 90/10': ['cruda', 176], 'muslo de pollo sin piel': ['crudo', 119], 'pollo molido': ['crudo', 143],
  'pavo molido 93/7': ['crudo', 150], 'lomo de cerdo': ['crudo', 143], 'higado de res': ['crudo', 135], 'bacalao': ['crudo', 82], 'merluza': ['cruda', 90],
  'trucha': ['cruda', 141], 'calamar': ['crudo', 92], 'mejillones': ['crudos', 86],
  'pechuga de pavo': ['cocida', 135], 'chuleta de lomo de cerdo': ['cocida', 143], 'filete de res (sirloin)': ['cocido', 183], 'arrachera': ['cocida', 198],
  'cordero': ['cocido', 206], 'tocino': ['cocido', 541], 'edamame': ['cocido', 121], 'elote desgranado': ['cocido', 96]
};
function cbSePesa(food) {
  const grupo = cbSinAcentos(food && food.category), n = cbSinAcentos(food && food.name).trim();
  if (grupo !== 'proteina' && grupo !== 'carbohidrato') return null;
  const cocido = n.match(grupo === 'proteina' ? /\b(cocid|cocinad|asad|rostizad|hervid|hornead|guisad|frit)[oa]s?\b/ : /\b(cocid|cocinad|hervid)[oa]s?\b/);
  const crudo = n.match(/\bcrud[oa]s?\b/), dice = cocido || crudo || n.match(/\bsec[oa]s?\b/), x = CB_SE_PESA[n];
  if (dice) return cocido && crudo ? null : { estado: dice[0], enNombre: true }; // "frijoles secos cocidos" se pesan ya cocidos
  return x && Math.abs(food.kcal - x[1]) < 1 ? { estado: x[0], enNombre: false } : null;
}
const cbYaCocido = food => { const x = cbSePesa(food); return !!x && !/^(crud|sec)/.test(x.estado); };
// "Pésala cruda", "Mídelo ya cocido". null si no se sabe, o si se cuenta por pieza: un huevo o una papa no se pesan.
function cbComoPesar(food, medida) {
  const x = cbSePesa(food), leida = medida && cbLeerMedida(medida);
  if (!x || leida && CB_SE_CUENTA.test(cbSinAcentos(leida[1]))) return null;
  return (medida ? 'Míde' : 'Pésa') + 'l' + x.estado.match(/[oa]s?$/)[0] + (cbYaCocido(food) ? ' ya ' : ' ') + x.estado;
}
// Cuánto comprar: { cuanto: "14 piezas", peso: "700 g" } o { cuanto: "1.4 kg", peso: null }. Las piezas van para arriba (no se
// vende media lata), salvo que pase por nada. Lo muy chico (almendras, fresas) se compra por peso, no contado.
const CB_SE_CUENTA = /^(pieza|lata|rebanada|tortilla|tostada|sobre|barra|barrita|bolsa|bolsita|paquete|huevo|clara|galleta|bolillo|pan|unidad|envase|bote|botella|filete|salchicha)(s|es)?\b/;
function cbCantidadSuper(food, qty) {
  const ml = food.base_unit === 'ml', otra = food.base_unit && !ml && food.base_unit !== 'g';
  const peso = otra ? Math.round(qty * 10) / 10 + ' ' + food.base_unit : qty >= 995 ? Math.round(qty / 100) / 10 + (ml ? ' L' : ' kg') : cbRedondearG(qty) + (ml ? ' ml' : ' g');
  const base = cbMedidaBase(food), leida = base && cbLeerMedida(base.medida), una = leida && base.g / leida[0];
  if (!leida || otra || !CB_SE_CUENTA.test(cbSinAcentos(leida[1])) || una < (cbSinAcentos(food.category) === 'carbohidrato' ? 8 : 20)) return { cuanto: peso, peso: null };
  const n = Math.max(1, Math.ceil(qty / una - 0.1));
  return { cuanto: n + ' ' + cbNumeroMedida(leida[1].replace(/\s*\([^)]*\d[^)]*\)/g, ''), n > 1), peso };
}
// ¿La medida describe 1 porción ("⅓ taza" = 50 g = 1 equivalente) o un objeto de otro peso (1 lata de atún = 100 g)?
// En un importado ya corregido, la medida que escribió el coach empieza con número; la de USDA, no.
function cbMedidaEsPorcion(f) {
  const porcion = +f.portion_g || 0, casa = +f.household_measure_g || 0;
  if (!f.household_measure || !porcion) return false;
  if (cbEsImportado(f)) return !cbPorcionSinCorregir(f) && /^[\d¼½¾⅓⅔⅛⅜⅝⅞]/.test(f.household_measure.trim());
  return !casa || Math.abs(casa - porcion) <= porcion * 0.1;
}
// Cantidad de n equivalentes: { g, unidad, medida }. medida = null cuando solo hay gramos.
function cbCantidadEquivalente(f, n) {
  const uno = cbGramosEquivalente(f);
  if (!uno || !(n > 0)) return null;
  const g = cbRedondearG(uno * n);
  return { g, unidad: f.base_unit === 'ml' ? 'ml' : 'g', medida: cbMedidaEsPorcion(f) ? cbMultiplicarMedida(f.household_measure, n) : foodMeasureText(f, g) };
}
// Al revés: cuántas porciones de su grupo vale una cantidad ("200 g de arroz" -> 4), para ofrecer otros alimentos que valen
// lo mismo. Va por cuartos hasta 2 y por medias después. null = no se puede saber, o es tan poco que no se cambia (sal, ajo).
function cbPorcionesDe(f, g) {
  const una = f && CB_EQ[cbSinAcentos(f.category)] && cbGramosParaPorciones(f, 1);
  const n = una ? g / una : 0, paso = n < 2 ? 0.25 : 0.5;
  return Math.round(n / paso) * paso || null;
}
// Lo que se guarda al editar un importado desde Catálogos. Sin porción escrita, la app la sigue calculando; si el coach
// escribe la suya, se guarda de modo que cbPorcionSinCorregir y cbMedidaEsPorcion la reconozcan.
function cbImportadoPorGuardar(f, antes) {
  if (!antes || !cbEsImportado(f) || !cbPorcionSinCorregir(antes)) return f;
  const escrita = +f.portion_g || 0, casa = +antes.household_measure_g || 0;
  if (!escrita) return { ...f, portion_g: antes.portion_g };
  const texto = (f.household_measure || '').trim(), cambio = texto !== (antes.household_measure || '').trim();
  return {
    ...f,
    portion_g: Math.abs(escrita - casa) <= 0.005 ? casa + 0.01 : escrita,
    household_measure: !cambio ? texto.replace(/^1 /, '') : texto && !/^[\d¼½¾⅓⅔⅛⅜⅝⅞]/.test(texto) ? '1 ' + texto : texto
  };
}
function MenuThumb({
  menu,
  size = 56
}) {
  const [broken, setBroken] = React.useState(false);
  if (menu && menu.image_url && !broken) {
    return /*#__PURE__*/React.createElement("img", {
      src: menu.image_url,
      alt: "",
      style: {
        width: size,
        height: size,
        borderRadius: size * 0.28,
        objectFit: 'cover',
        flexShrink: 0,
        background: '#F4F4F5'
      },
      onError: () => setBroken(true)
    });
  }
  return /*#__PURE__*/React.createElement(DishIcon, {
    type: menu ? menu.dish_type || dishTypeGuess(menu.name, menu.slot) : 'ensalada',
    size: size
  });
}
/* ── Iconos de línea (reemplazan a los emojis en las pantallas del paciente) ── */
const CB_ICONS = {
  hoy: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9a1 1 0 0 0 1 1H9v-6h6v6h2.5a1 1 0 0 0 1-1v-9"/>',
  nutricion: '<path d="M12 21c-4-3-7-6.500-7-10.500A5 5 0 0 1 12 6a5 5 0 0 1 7 4.500C19 14.500 16 18 12 21z"/><path d="M12 6c0-2 1-3.500 2.500-4"/>',
  entreno: '<path d="M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12"/>',
  habitos: '<path d="m4 12 5 5 11-11"/>',
  progreso: '<path d="M4 19V10M11 19V4M18 19v-7"/>',
  armar: '<path d="M14.700 6.300a4 4 0 0 1-5.500 5.400L4.800 16"/><path d="m4.800 16 3.200 3.200 4.900-4.900"/><path d="M17.700 9.300 19 8l-3-3-1.300 1.300"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19.500 7"/>',
  mensaje: '<path d="M4 5.500h16v11h-9l-4 3.500v-3.500H4z"/>',
  racha: '<path d="M12 21c-3.900 0-6.500-2.600-6.500-6.200 0-4.300 4.500-6 4.500-11.300 3.700 1.700 5.200 4.700 4.900 7.300 1-.4 1.600-1.200 1.900-2.200 1.200 1.700 1.700 3.700 1.700 6.200 0 3.600-2.600 6.200-6.500 6.200z"/>',
  gota: '<path d="M12 3.500c4 4.700 6 7.900 6 10.800a6 6 0 0 1-12 0c0-2.900 2-6.100 6-10.800z"/>',
  peso: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10.500a5.500 5.500 0 0 1 8 0M12 12.500l1.500-3"/>',
  luna: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z"/>',
  sol: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2M12 19.500v2M4.200 4.200l1.400 1.400M18.400 18.400l1.400 1.400M2.500 12h2M19.500 12h2M4.200 19.800l1.400-1.400M18.400 5.600l1.400-1.400"/>',
  pasos: '<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 8.500 11 14l3.500 3 1 4M11 14l-2 7M12.500 8.500 9 10.500 8 13.500M12.500 8.500l2.500 3 3 .8"/>',
  hoja: '<path d="M5 19c0-9 5-14 15-14 0 10-5 14.500-12 13M5 19c2-4.500 5-7 9-8.500"/>',
  celular: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M4 4l16 16"/>',
  checkin: '<rect x="5" y="4" width="14" height="17" rx="2.500"/><path d="M9 3v3M15 3v3M9 11h6M9 15h4"/>',
  pago: '<rect x="3" y="5.500" width="18" height="13" rx="2.500"/><path d="M3 10h18"/>',
  ir: '<path d="m9.500 6 6 6-6 6"/>',
  abajo: '<path d="m6 9.500 6 6 6-6"/>',
  arriba: '<path d="m6 14.500 6-6 6 6"/>',
  camara: '<path d="M3.500 7.500h4L9 5h6l1.500 2.500h4v11.500h-17z"/><circle cx="12" cy="13" r="3.500"/>',
  super: '<path d="M3 4.500h2.500l2.300 10.500h9.700l2-7.500H6.200"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16" cy="19" r="1.300"/>',
  huevo: '<path d="M12 3.500c3.500 0 6.500 5.500 6.500 9.800a6.500 6.500 0 0 1-13 0c0-4.300 3-9.800 6.500-9.800z"/><circle cx="12" cy="13.500" r="2.600"/>',
  deshacer: '<path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-1 5"/>',
  trofeo: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 5.500H4.500c0 3 1.200 4.500 3.700 4.800M16 5.500h3.500c0 3-1.200 4.500-3.700 4.800M12 14v3.500M8.500 20h7M9.500 20c0-1.500 1-2.500 2.500-2.500s2.500 1 2.500 2.500"/>',
  meta: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>',
  campana: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',
  estilo: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.600-2.200-.5-1.500.3-2.800 1.900-2.800h2.300a2.700 2.700 0 0 0 2.700-2.700C20.500 7.300 16.700 3.500 12 3.500z"/><path d="M8 11h.01M11 7.500h.01M15.500 8.500h.01"/>',
  salir: '<path d="M10 4.500H5.500v15H10M14 8l4 4-4 4M18 12H9.500"/>',
  foto: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="m4 17 5-5 4 4 2.500-2.500 4.500 4"/><circle cx="15.500" cy="9.500" r="1.200"/>',
  play: '<path d="M8.500 6v12l9.500-6z" fill="currentColor"/>',
  reloj: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  // Panel del coach
  clientes: '<circle cx="9" cy="8" r="3.200"/><path d="M3.500 20c0-3.600 2.500-6 5.500-6s5.500 2.400 5.500 6"/><path d="M16 5.200a3 3 0 0 1 0 5.800M20.500 20c0-3-1.700-5.200-4-5.800"/>',
  persona: '<circle cx="12" cy="8" r="3.700"/><path d="M5 20.500c0-4 3-6.500 7-6.500s7 2.500 7 6.500"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  mas: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  alerta: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17h.01"/>',
  calendario: '<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
  expediente: '<path d="M6 3.500h8l4.500 4.500v12.500H6z"/><path d="M14 3.500V8h4.500M9 12.500h6M9 16h6"/>',
  rayo: '<path d="M13 3 5.500 13.500H12L11 21l7.500-10.500H12z"/>',
  cambiar: '<path d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>',
  editar: '<path d="M4.500 19.500l1-4L16 5l3 3L8.500 18.500zM14 7l3 3"/>',
  borrar: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>',
  copiar: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 5.500v-1h-11v11h1"/>',
  volver: '<path d="M19 12H5.500M11 6l-6 6 6 6"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  campanaOff: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4M4 4l16 16"/>'
};
// Stat y Empty reciben el nombre de un icono de línea; cualquier otro texto se pinta tal cual.
function cbIconOrText(icon, size) {
  return typeof icon === 'string' && CB_ICONS[icon] ? /*#__PURE__*/React.createElement(CbIcon, { name: icon, size: size }) : icon;
}
function CbIcon({ name, size = 22, width = 1.8, color = 'currentColor', style }) {
  return React.createElement("svg", {
    'aria-hidden': true, width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color,
    strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round",
    style: { display: 'block', flexShrink: 0, ...style },
    dangerouslySetInnerHTML: { __html: CB_ICONS[name] || CB_ICONS.meta }
  });
}
// El emoji que el coach eligió para cada hábito se conserva en la base; aquí solo se
// traduce a un icono de línea según el nombre (o el emoji, si el nombre no dice nada).
function habitIconName(habit) {
  const n = ((habit && habit.name || '') + ' ' + (habit && habit.icon || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rules = [
    [/pantalla|celular|telefono|redes|📱|📵/, 'celular'],
    [/dorm|sueno|descans|acost|😴|🛌|🌙|💤/, 'luna'],
    [/agua|hidrat|💧|🥤|🚰/, 'gota'],
    [/pasos|camin|correr|cardio|🚶|🏃|👟/, 'pasos'],
    [/entren|pesas|gimnasio|gym|fuerza|estir|movilidad|🏋|💪|🧘/, 'entreno'],
    [/verdura|ensalada|fibra|vegetal|🥦|🥗|🥬/, 'hoja'],
    [/fruta|🍎|🍏/, 'nutricion'],
    [/protein|huevo|🥚|🍳|🍗/, 'huevo'],
    [/\bsol\b|☀|🌞/, 'sol'],
    [/pesar|bascula|⚖/, 'peso'],
    [/hora|⏰|🕐/, 'reloj']
  ];
  const hit = rules.find(r => r[0].test(n));
  return hit ? hit[1] : 'meta';
}

/* ── Fotos de los menús ── */
// Imágenes generales por tipo de platillo, hechas con la IA de Canva: uso comercial sin crédito.
// Se presentan como "Imagen de referencia", nunca como foto real del platillo, y sus archivos
// conservan la marca que dice que son generadas.
const MENU_PHOTO_KEYS = ['huevos', 'ensalada', 'pollo', 'carne', 'pescado', 'cereal', 'pasta', 'fruta', 'batido', 'sopa', 'sandwich', 'avena', 'tacos'];
// Qué foto general le toca a un menú: primero el tipo que eligió el coach; si no hay, el
// platillo que se nombra PRIMERO ("Ensalada de atún" es ensalada, "Pollo con ensalada" es pollo).
function menuPhotoKey(menu) {
  if (!menu) return 'ensalada';
  if (menu.dish_type && MENU_PHOTO_KEYS.includes(menu.dish_type)) return menu.dish_type;
  const n = (menu.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rules = [
    ['tacos', /\b(taco|tostada|quesadilla|burrito|enchilada|fajita|sope|chilaquil|flauta|enfrijolada|tlacoyo|gordita)/],
    ['batido', /\b(licuado|batido|smoothie|shake|malteada)/],
    ['sopa', /\b(sopa|caldo|pozole|menudo|crema de (?!cacahuate|almendra|mani|avellana))/],
    ['ensalada', /\bensalada/],
    ['sandwich', /\b(sandwich|wrap|torta|pan\b|baguette|hamburguesa|molletes?|bagel)/],
    ['huevos', /\b(huevo|omelet|claras?\b)/],
    ['pasta', /\b(pasta|espagueti|spaghetti|fideo|lasana|macarron)/],
    ['avena', /\b(avena|granola|yogur|cereal)/],
    ['cereal', /\b(arroz|quinoa)/],
    ['pollo', /\b(pollo|pavo|pechuga)/],
    ['pescado', /\b(pescado|salmon|atun|camaron|tilapia|ceviche|sardina|mojarra)/],
    ['carne', /\b(res\b|carne|arrachera|bistec|cerdo|lomo|birria|carnitas|milanesa|picadillo)/],
    ['fruta', /\b(fruta|manzana|platano|papaya|mango|pina\b|sandia|melon|fresa|pera\b)/]
  ];
  // La foto de pescado es una tostada: sirve también para tacos y tostadas del mar.
  if (/\b(taco|tostada|ceviche)/.test(n) && /\b(atun|pescado|camaron|salmon|tilapia|ceviche)/.test(n)) return 'pescado';
  let best = null;
  rules.forEach(([key, re]) => {
    const m = re.exec(n);
    if (m && (!best || m.index < best.at)) best = { key, at: m.index };
  });
  if (best) return best.key;
  return menu.slot === 'Desayuno' ? 'huevos' : menu.slot === 'Colación' ? 'fruta' : 'ensalada';
}
// Foto grande (height) o miniatura (size) de un menú: la que subió el coach o, si no hay o no
// carga, la general de su tipo, que se avisa como "Imagen de referencia".
function MenuPhoto({ menu, height, size, style }) {
  const own = menu && menu.image_url;
  const [failed, setFailed] = React.useState(0);
  const step = own ? failed : failed + 1;
  if (step > 1) return null;
  return React.createElement("div", {
    style: { position: 'relative', flexShrink: 0, overflow: 'hidden', background: cbColors.zinc100, width: size || '100%', height: size || height, borderRadius: size ? 16 : 0, ...style }
  }, React.createElement("img", {
    key: step,
    src: step === 0 ? own : 'bundle/fotos/' + menuPhotoKey(menu) + '.webp',
    alt: size ? '' : step === 0 ? 'Foto de ' + menu.name : 'Imagen de referencia',
    loading: 'lazy',
    decoding: 'async',
    onError: () => setFailed(f => f + 1),
    style: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' }
  }), !size && step === 1 ? React.createElement("span", {
    style: { position: 'absolute', right: 10, bottom: 10, background: 'rgba(12,24,18,.72)', color: '#fff', fontSize: 12, fontWeight: 600, borderRadius: 9999, padding: '4px 10px' }
  }, "Imagen de referencia") : null);
}
/* ── Carga por semana (una sola regla para Analítica, Inicio y Seguimiento) ──
   - Sesión con series pero sin RPE o sin minutos: falta el dato, no es carga cero.
   - Semana que no termina: no se compara con completas (salvo que ya vaya arriba de 1.3, porque solo puede subir).
   - previos: sesiones de otros programas; la semana 1 del programa nuevo no arranca de cero. */
function cbSemanaCompleta(program, logs, w) {
  const suyas = logs.filter(l => l.week_number === w);
  const dias = new Set(suyas.map(l => l.program_day_id).filter(Boolean));
  if (program.daysPerWeek && dias.size >= program.daysPerWeek) return true;
  if (!program.startDate) return logs.some(l => l.week_number > w);
  const hoy = new Date(CB.TODAY);
  if (hoy - new Date(program.startDate) < w * 6048e5) return false;
  // Va atrasado: está haciendo esta semana del programa en estos días.
  const primera = suyas.map(l => l.date).filter(Boolean).sort()[0];
  return !primera || logs.some(l => l.week_number > w) || hoy - new Date(primera) >= 6048e5;
}
// Últimas dos semanas que sí se pueden comparar entre sí: [última, anterior].
function cbSemanasComparables(program, logs, weeks) {
  const c = program ? weeks.filter(w => cbSemanaCompleta(program, logs, w)) : weeks;
  return [c[c.length - 1], c[c.length - 2]];
}
/* Desde cuándo la persona lee los cuatro cuadros de ajustes de su check-in (calorías, pasos, cardio y entrenamiento): día y HORA en que se
   publica. Lo que el coach escribió antes, cuando nadie más lo leía, sigue siendo solo suyo. */
const CB_AJUSTES_VISIBLES_DESDE = '2027-01-09T00:00:00-06:00';
const cbAjustesVisibles = revisado => new Date(revisado) >= new Date(CB_AJUSTES_VISIBLES_DESDE);
// Color del cambio de tonelaje, el mismo en Resumen y en Historial: subir es bueno. En descarga baja a propósito y sale en gris.
function cbColorTonelaje(program, semanas, pct) {
  const descarga = !!program && program.weeks.some(w => w.phase === 'descarga' && semanas.includes(w.week));
  return pct == null || descarga ? cbColors.zinc500 : pct >= 5 ? cbColors.ok600 : pct >= 0 ? cbColors.amber700 : cbColors.red;
}
function cbCargaSemanas(program, logs, previos) {
  const sem = {};
  const sumar = (w, l) => {
    const s = sem[w] = sem[w] || { load: 0, tonnage: 0, faltan: 0, olvidadas: 0 };
    let series = 0;
    (l.sets || l.set_logs || []).forEach(x => {
      if (x.reps != null) series++;
      if (x.weight_kg != null && x.reps != null) s.tonnage += x.weight_kg * x.reps;
    });
    if (l.session_rpe != null && l.duration_min != null) s.load += l.session_rpe * l.duration_min;
    else if (series || l.cardio_min != null || l.session_rpe != null) {
      s.faltan++;
      if (l.date < CB.TODAY) s.olvidadas++; // la de hoy puede seguir abierta
    }
  };
  logs.forEach(l => { if (l.week_number != null) sumar(l.week_number, l); });
  const ultima = Math.max(0, ...Object.keys(sem).map(Number));
  if (program.startDate) (previos || []).forEach(l => {
    const w = Math.floor((new Date(l.date) - new Date(program.startDate)) / 6048e5) + 1;
    if (w <= ultima) sumar(w, l);
  });
  const primera = Math.min(...Object.keys(sem).map(Number));
  const serie = campo => {
    const out = [];
    for (let w = Math.max(1, primera + 3); w <= ultima; w++) {
      const v = k => sem[k] ? sem[k][campo] : 0;
      const faltanAntes = campo === 'load' && [w - 3, w - 2, w - 1].some(k => sem[k] && sem[k].faltan);
      const faltaAqui = campo === 'load' && !!sem[w] && sem[w].faltan > 0;
      const enCurso = !cbSemanaCompleta(program, logs, w);
      const cronica = (v(w - 3) + v(w - 2) + v(w - 1) + v(w)) / 4;
      const razon = cronica > 0 ? Math.round(v(w) / cronica * 100) / 100 : null;
      const parcial = faltaAqui || enCurso;
      if (faltanAntes || razon == null || parcial && razon <= 1.3) out.push({ w, valor: null, motivo: faltanAntes ? 'faltan' : enCurso ? 'en curso' : faltaAqui ? 'faltan' : 'sin carga' });
      else out.push({ w, valor: razon, alMenos: parcial });
    }
    return out;
  };
  // El dato que se enseña: la semana en curso si ya va alta; si no, la última completa.
  const actual = s => s.length && s[s.length - 1].motivo === 'en curso' ? s[s.length - 2] || null : s[s.length - 1] || null;
  const srpe = serie('load'), tonelaje = serie('tonnage');
  return { sem, primera, ultima, srpe, tonelaje, srpeActual: actual(srpe), tonelajeActual: actual(tonelaje) };
}
Object.assign(window, {
  cbColors,
  CbIcon,
  habitIconName,
  MenuPhoto,
  menuPhotoKey,
  cbMenuRowStyle,
  Btn,
  Badge,
  Card,
  SectionTitle,
  Avatar,
  PBar,
  Ring,
  Stat,
  Field,
  TextInput,
  NumInput,
  Select,
  TextArea,
  Modal,
  Tabs,
  Empty,
  LineChart,
  BarChart,
  Spark,
  Delta,
  MACRO_COLORS,
  MacroRow,
  MuscleMap,
  DishIcon,
  DISH_TYPES,
  dishTypeGuess,
  MenuThumb,
  foodMeasureText,
  cbSePesa,
  cbYaCocido,
  cbComoPesar,
  cbCantidadSuper,
  CB_ORDEN_ES,
  cbSinAcentos,
  cbEsImportado,
  cbPorcionSinCorregir,
  cbGramosEquivalente,
  cbGramosParaPorciones,
  cbRedondearG,
  cbImportadoPorGuardar,
  cbEquivale,
  cbCantidadEquivalente,
  cbPorcionesDe,
  CB_MICROS,
  cbMicros,
  cbJuntarMicros,
  cbEstadoMicro,
  cbSinDatos,
  cbSemanaCompleta,
  cbSemanasComparables,
  cbColorTonelaje,
  cbCargaSemanas
});

/* Multiarticular o aislado, por ejercicio del catálogo base (ids e1 a e191). PROPUESTA pendiente de
   validar por el coach. Vive en el código: la base de datos no se toca. Un ejercicio que no aparece
   aquí sale como "sin clasificar" y la receta solo lo usa si no hay otro. */
const rangoIds = txt => txt.split(',').flatMap(x => { const [a, b] = x.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => 'e' + (a + i)); });
const EJ_MULTI = '1-21,25-32,37,38,50-59,71-76,81-97,102,112,118-134,137-139,143-145,165,170,171,175';
// Músculos que también trabajan sin ser el principal
// El empuje de cadera (27-32) no suma a isquiotibiales: casi no crecieron con hip thrust (Plotkin 2023, 10.3389/fphys.2023.1279170)
const EJ_INDIRECTO = [
  ['1-7,20', ['Glúteo', 'Aductores']], ['8-17,21,25,26', ['Glúteo']], ['18,19,137', ['Glúteo', 'Isquiotibiales']], ['37,38', ['Cuádriceps']],
  ['50-59', ['Glúteo']], ['71-76,81-92', ['Tríceps', 'Deltoide anterior']], ['93-97', ['Tríceps', 'Deltoide lateral']], ['102', ['Tríceps', 'Pecho']],
  ['118-134,138,139,143-145', ['Bíceps', 'Deltoide posterior']], ['165,170,171,175', ['Pecho']]
];
const EJ_CLASE = {};
rangoIds('1-191').forEach(id => { EJ_CLASE[id] = { tipo: 'A', indirecto: [] }; });
rangoIds(EJ_MULTI).forEach(id => { EJ_CLASE[id].tipo = 'M'; });
EJ_INDIRECTO.forEach(([ids, gs]) => rangoIds(ids).forEach(id => { EJ_CLASE[id].indirecto = gs; }));

/* Porción del músculo que cada ejercicio enfatiza. PROPUESTA, la corrige Azael.
   Cada renglón: [músculo, porción, ids, respaldo]. Un ejercicio puede salir en varias porciones.
   respaldo: 'crecimiento' = un estudio midió que creció con ese ejercicio o uno equivalente; 'activacion' = solo
   electromiografía (no prueba crecimiento); 'anatomia' = se deduce de por dónde pasa el músculo. */
const PORCIONES = [
  ['Cuádriceps', 'Vastos', '1-7,20,22,23', 'crecimiento'], ['Cuádriceps', 'Vastos', '8-17,21,24-26', 'anatomia'],
  ['Cuádriceps', 'Recto femoral', '22,23', 'crecimiento'], ['Cuádriceps', 'Recto femoral', '24', 'anatomia'],
  ['Isquiotibiales', 'Largos, cruzan cadera y rodilla', '44-47', 'crecimiento'], ['Isquiotibiales', 'Largos, cruzan cadera y rodilla', '43,48-59', 'anatomia'],
  ['Isquiotibiales', 'Cabeza corta del bíceps femoral', '44-47', 'crecimiento'], ['Isquiotibiales', 'Cabeza corta del bíceps femoral', '43,48,49', 'anatomia'],
  ['Glúteo', 'Mayor', '31', 'crecimiento'], ['Glúteo', 'Mayor', '27-30,32,33,36-38,42', 'anatomia'], ['Glúteo', 'Medio y menor', '34,35,39-41', 'anatomia'], ['Glúteo', 'Mayor, fibras superiores', '34,35,39-41', 'anatomia'],
  ['Pantorrilla', 'Gastrocnemio', '61-66', 'crecimiento'], ['Pantorrilla', 'Sóleo', '60-66', 'crecimiento'],
  ['Pecho', 'Clavicular', '72-74', 'activacion'], ['Pecho', 'Clavicular', '79,85,92', 'anatomia'],
  ['Pecho', 'Esternocostal', '71,75,76,81', 'activacion'], ['Pecho', 'Esternocostal', '77,78,80,82-84,86-91', 'anatomia'],
  ['Espalda', 'Dorsal ancho', '145', 'activacion'], ['Espalda', 'Dorsal ancho', '118-136,138,139,143,144', 'anatomia'],
  ['Espalda', 'Trapecio medio y romboides', '145', 'activacion'], ['Espalda', 'Trapecio medio y romboides', '121-126,131-134,138,139,143,144', 'anatomia'], ['Espalda', 'Trapecio alto', '137,140-142', 'anatomia'],
  ['Bíceps', 'Cabeza larga', '146,147,149,151,153,159,161-163', 'anatomia'], ['Bíceps', 'Cabeza corta', '146,147,149,151,154-159,161,164', 'anatomia'], ['Bíceps', 'Braquial', '148,150,152,160', 'anatomia'],
  ['Tríceps', 'Cabeza larga', '168,169,173', 'crecimiento'], ['Tríceps', 'Cabeza larga', '176', 'anatomia'],
  ['Tríceps', 'Lateral y medial', '168,169,172-174', 'crecimiento'], ['Tríceps', 'Lateral y medial', '165-167,170,171,175,176', 'anatomia']
];
const EJ_PORCION = {}; // id -> [{ musculo, porcion, respaldo }]
PORCIONES.forEach(([musculo, porcion, ids, respaldo]) => rangoIds(ids).forEach(id => { (EJ_PORCION[id] = EJ_PORCION[id] || []).push({ musculo, porcion, respaldo }); }));

/* Patrón de movimiento de cada ejercicio (PROPUESTA, la corrige Azael). En una misma sesión no se
   propone dos veces el mismo: abducción en máquina y en polea, o sentadilla Smith y hack, son lo mismo.
   Dentro de cada movimiento van en el orden en que se proponen: primero los más usados. */
const PATRONES = {
  'Sentadilla': '1-3,7,5,4,20,6', 'Zancada o subida al banco': '10,13,15,12,26,11,16,14,38,37,25,21,8', 'Prensa': '9,17', 'Bisagra de cadera': '52,55,57,53,54,56,58,59,50,51,18,19,33,137',
  'Extensión de rodilla': '22-24', 'Empuje de cadera': '31,30,32,27-29', 'Abducción de cadera': '34,35,39-41', 'Patada de glúteo': '36,42',
  'Curl femoral acostado o de pie': '44,45,48,49,43', 'Curl femoral sentado': '46,47', 'Talones de pie': '61-66', 'Talones sentado': '60', 'Aducción de cadera': '67-70',
  'Press horizontal': '71,76,75,81,82,87,84,83,86,88', 'Press inclinado': '72,74,73,85,92', 'Aperturas de pecho': '77-80', 'Fondos': '90,91',
  'Press vertical': '93-97,102', 'Elevación frontal': '100,99,103,101,98', 'Elevación lateral': '105-109,104', 'Jalón al mentón': '112', 'Apertura posterior': '110,111,113-117',
  'Jalón o dominada': '127,129,128,130,118-120', 'Remo': '121-126,131-134,138,139,143-145', 'Pull over': '135,136', 'Encogimiento de hombros': '140-142',
  'Curl de bíceps': '146,147,149,151,159,161', 'Curl martillo o prono': '150,152,160,148', 'Curl predicador': '154-158,164', 'Curl con brazo atrás': '162,163,153',
  'Extensión sobre la cabeza': '168,169,173,176', 'Extensión acostado': '165-167', 'Extensión en polea': '172,174', 'Press cerrado': '175,170,171',
  'Crunch': '177-179,181,182', 'Oblicuos': '186,187,191', 'Elevación de piernas': '180,185', 'Plancha o rueda': '183,184,188-190'
};
const EJ_PATRON = {};
Object.keys(PATRONES).forEach(k => rangoIds(PATRONES[k]).forEach(id => { EJ_PATRON[id] = k; }));
// Ejercicios que Azael agregó después: se reconoce el patrón por el nombre; si no se reconoce, no se proponen solos.
const PATRON_NOMBRE = [
  [/abducci/, 'Abducción de cadera'], [/aducci/, 'Aducción de cadera'], [/patada/, 'Patada de glúteo'], [/hip thrust|puente/, 'Empuje de cadera'],
  [/desplante|zancada|b[uú]lgar|split|step up/, 'Zancada o subida al banco'], [/prensa/, 'Prensa'], [/sentadilla/, 'Sentadilla'],
  [/peso muerto|buenos d[ií]as|rack pull/, 'Bisagra de cadera'], [/extensi[oó]n de (cu[aá]driceps|rodilla)/, 'Extensión de rodilla'], [/femoral.*sentad|sentad.*femoral/, 'Curl femoral sentado'], [/femoral|n[oó]rdico/, 'Curl femoral acostado o de pie'],
  [/talon/, 'Talones de pie'], [/press (militar|de hombro|unilateral landmine)/, 'Press vertical'], [/inclinado/, 'Press inclinado', 'Pecho'], [/press|lagartija/, 'Press horizontal', 'Pecho'], [/apertura|cross ?over/, 'Aperturas de pecho', 'Pecho'],
  [/frontal/, 'Elevación frontal', 'Deltoide anterior'], [/lateral/, 'Elevación lateral', 'Deltoide lateral'], [/face pull|rostro/, 'Jalón al rostro', 'Deltoide posterior'], [/rotaci[oó]n externa/, 'Rotación externa', 'Deltoide posterior'], [/posterior|apertura/, 'Apertura posterior', 'Deltoide posterior'],
  [/dominada|jal[oó]n/, 'Jalón o dominada', 'Espalda'], [/remo/, 'Remo', 'Espalda'], [/pull ?over/, 'Pull over', 'Espalda'],
  [/martillo/, 'Curl martillo o prono', 'Bíceps'], [/predicador/, 'Curl predicador', 'Bíceps'], [/curl/, 'Curl de bíceps', 'Bíceps'], [/nuca|copa/, 'Extensión sobre la cabeza', 'Tríceps'], [/extensi/, 'Extensión en polea', 'Tríceps'],
  [/oblicuo/, 'Oblicuos', 'Abdomen'], [/crunch/, 'Crunch', 'Abdomen'], [/plancha|rueda/, 'Plancha o rueda', 'Abdomen']
];
const patronDe = x => {
  if (EJ_PATRON[x.id]) return EJ_PATRON[x.id];
  const n = (x.name || '').toLowerCase();
  if (/ \+ |con remo/.test(n)) return null;
  const r = PATRON_NOMBRE.find(([re, , g]) => re.test(n) && (!g || g === (x.muscle_group || x.group)));
  return r ? r[1] : null;
};
// Saltos, lanzamientos y levantamientos de potencia: nunca se proponen para sumar series de hipertrofia
const PILAR_POTENCIA = ['pliometria', 'balisticos', 'potencia', 'velocidad', 'agilidad'];
const esPotencia = x => PILAR_POTENCIA.includes(x.pillar) || /salto|saltar|explosiv|pliom|lanzamiento|aterrizaje|\bcargada|arranque|envi[oó]n/i.test(x.name || ''); // \b: "recargada en el rack" no es una cargada

/* Piezas de cada músculo: movimientos distintos que se complementan en la semana. Criterio práctico tomado del
   material de Azael, no un mínimo probado. El generador prefiere completar piezas y el panel dice cuáles faltan. */
const PIEZAS = {
  'Pecho': { 'Press plano o fondos': ['Press horizontal', 'Fondos'], 'Press inclinado': ['Press inclinado'], 'Aperturas': ['Aperturas de pecho'] },
  'Espalda': { 'Jalón o dominada': ['Jalón o dominada'], 'Remo': ['Remo'], 'Pull over': ['Pull over'] },
  'Cuádriceps': { 'Sentadilla o prensa': ['Sentadilla', 'Prensa'], 'A una pierna': ['Zancada o subida al banco'], 'Extensión de rodilla': ['Extensión de rodilla'] },
  'Isquiotibiales': { 'Bisagra de cadera': ['Bisagra de cadera'], 'Curl sentado': ['Curl femoral sentado'], 'Curl acostado o de pie': ['Curl femoral acostado o de pie'] },
  'Glúteo': { 'Empuje de cadera': ['Empuje de cadera'], 'Patada': ['Patada de glúteo'], 'Abducción': ['Abducción de cadera'] },
  'Pantorrilla': { 'De pie': ['Talones de pie'], 'Sentado': ['Talones sentado'] },
  'Tríceps': { 'Press cerrado': ['Press cerrado'], 'Extensión acostado': ['Extensión acostado'], 'Sobre la cabeza': ['Extensión sobre la cabeza'], 'En polea': ['Extensión en polea'] },
  'Bíceps': { 'Curl de pie': ['Curl de bíceps'], 'Predicador': ['Curl predicador'], 'Brazo atrás': ['Curl con brazo atrás'], 'Martillo o prono': ['Curl martillo o prono'] },
  'Deltoide anterior': { 'Press de hombro': ['Press vertical'], 'Elevación frontal': ['Elevación frontal'] },
  'Deltoide lateral': { 'Elevación lateral': ['Elevación lateral'] },
  'Deltoide posterior': { 'Aperturas': ['Apertura posterior'], 'Jalón al rostro': ['Jalón al rostro'], 'Rotación externa': ['Rotación externa'] },
  'Abdomen': { 'Flexión de tronco': ['Crunch'], 'Elevación de piernas': ['Elevación de piernas'] }
};
const piezaDe = (g, patron) => Object.keys(PIEZAS[g] || {}).find(k => PIEZAS[g][k].includes(patron)) || null;

/* Frases que la app guarda dentro de las notas del ejercicio (así no hace falta tocar la base de datos). */
const NOTA_ULTIMA = 'Solo en la última serie.';
const NOTA_PARCIALES = 'Termina con parciales en estiramiento.';
// Lo lleva el ejercicio cuando el coach puso el peso a mano. Sin la marca, ese campo puede traer lo que se levantó al cerrar una sesión.
const NOTA_PESO = 'Peso puesto por tu coach.';
const notaDescarga = pct => 'Descarga: ' + pct + '% menos de peso.';
// En un ejercicio asistido menos kilos es MÁS difícil: ahí no se pide bajar peso
const esAsistido = name => /asistid/i.test(name || '');
const tieneNota = (notes, frase) => (notes || '').toLowerCase().includes(frase.toLowerCase());
const ponerNota = (notes, frase, si) => {
  const n = (notes || '').split(frase).join(' ').replace(/ {2,}/g, ' ').trim();
  return si ? (n ? n + ' ' : '') + frase : n;
};
const pesoDelCoach = dx => tieneNota(dx.notes, NOTA_PESO) && Number(dx.weightRef) > 0 ? Number(dx.weightRef) : null;
const pctDescarga = notes => { const m = /descarga: (\d+)% menos de peso/i.exec(notes || ''); return m ? +m[1] : 0; };
// Una copia no se lleva ni la descarga ni el peso puesto a mano: son de esa semana, no del ejercicio.
const notaAlCopiar = notes => ponerNota((notes || '').replace(/\s*descarga: \d+% menos de peso\.?/i, ''), NOTA_PESO, false);

/* ── Series en palabras: lo leen igual el paciente y el coach ── */
// "8-12" da [8, 12] y "10" da [10, 10]. "30 seg" o "al fallo" no son un número de repeticiones.
const rangoReps = reps => { const m = /^(\d+)(?:\s*(?:-|–|a)\s*(\d+))?$/.exec(String(reps == null ? '' : reps).trim()); return m ? [+m[1], +(m[2] || m[1])] : null; };
const pesoEn = (kg, u) => u === 'lb' ? Math.round(kg * 22.046226218) / 10 : Math.round(kg * 100) / 100;
// "60 kg × 8, 8, 7" si todas van con el mismo peso; si no, "60 × 8, 62.5 × 6 kg". Sin peso, "12, 12, 10 repeticiones".
const textoSeries = (series, u = 'kg') => {
  const l = series.some(s => s.reps != null) ? series.filter(s => s.reps != null) : series;
  const r = s => s.reps == null ? '?' : s.reps;
  if (l.every(s => !s.kg)) return l.map(r).join(', ') + ' repeticiones';
  if (l.every(s => s.kg === l[0].kg)) return pesoEn(l[0].kg, u) + ' ' + u + ' × ' + l.map(r).join(', ');
  return l.map(s => (s.kg ? pesoEn(s.kg, u) : 0) + ' × ' + r(s)).join(', ') + ' ' + u;
};
// Epley, la misma fórmula que ya usan la insignia de primer PR y las gráficas del coach.
const fuerzaDe = s => s.kg > 0 && s.reps > 0 ? s.kg * (1 + s.reps / 30) : 0;
const mejorSerie = series => series.reduce((m, s) => fuerzaDe(s) > fuerzaDe(m || {}) ? s : m, null);
// ¿Subió? Compara serie por serie con la vez pasada: más peso, o más repeticiones con el mismo peso.
const comparaSeries = (hoy, antes) => {
  const kgs = l => l.reduce((m, s) => Math.max(m, s.kg || 0), 0), reps = l => l.reduce((a, s) => a + (s.reps || 0), 0);
  const h = hoy.filter(s => s.reps != null), a = antes.filter(s => s.reps != null).slice(0, h.length);
  if (!h.length || !a.length) return null;
  const dKg = Math.round((kgs(h) - kgs(a)) * 100) / 100, dReps = reps(h) - reps(a);
  return { dKg, dReps, subio: dKg > 0 || dKg === 0 && dReps > 0, igual: dKg === 0 && dReps === 0 };
};

/* Catálogo de series no tradicionales. Fase, nivel, ejercicio y tope de 15% son CRITERIO PRÁCTICO (material de
   Azael, con palabras propias); `estudios` dice qué se ha medido. Para el atleta solo se usa `como`. */
const TECNICAS = {
  rest_pause: {
    label: 'Rest-pause', para: 'Poco tiempo, o una semana fuerte corta.', fases: ['acumulacion', 'mantenimiento'], tipo: 'A', cargas: ['moderada', 'ligera'], ultimo: true,
    cuidado: 'Sube la fatiga rápido. En acumulación déjala a 2 o 3 RIR.',
    estudios: ['Crecimiento parecido a series normales; un estudio halló más solo en muslo.', [['Enes 2021', '10.1139/apnm-2021-0278'], ['Prestes 2019', '10.1519/JSC.0000000000001923']]],
    como: d => 'Haz tu serie normal. Suelta el peso, descansa ' + (d.pausa || 15) + ' segundos y sigue con el mismo peso. Repítelo ' + veces(d.rondas || 2) + '. Si ya no te salen 5 repeticiones, ahí termina.'
  },
  myo_reps: {
    label: 'Myo-reps', para: 'Juntar trabajo en poco tiempo con carga ligera o moderada.', fases: ['acumulacion', 'mantenimiento'], tipo: 'A', cargas: ['moderada', 'ligera'], ultimo: true,
    cuidado: 'Sube la fatiga rápido. En acumulación déjala a 2 o 3 RIR.',
    estudios: ['Mismo músculo y fuerza con cerca de 30% menos volumen de carga, en 22 hombres entrenados.', [['Bradshaw 2026', '10.1519/JSC.0000000000005388']]],
    como: d => 'Haz una primera serie larga. Descansa ' + (d.pausa || 20) + ' segundos y haz una serie cortita de unas 5 repeticiones con el mismo peso. Repítelo ' + veces(d.rondas || 3) + '.'
  },
  cluster: {
    label: 'Cluster', para: 'Conservar técnica y peso cuando el rendimiento cae al final de la acumulación.', fases: ['acumulacion'], tipo: 'M', cargas: ['pesada', 'moderada'], ultimo: false,
    cuidado: 'Alarga la sesión. No la uses como estrategia principal.',
    estudios: ['Crecimiento parecido a igual esfuerzo; solo 10 personas.', [['Vargas-Molina 2025', '10.1007/s00421-025-05712-6']]],
    como: d => 'Parte la serie en ' + ((d.rondas || 2) + 1) + ' bloques con el mismo peso. Descansa ' + (d.pausa || 15) + ' segundos entre cada bloque.'
  },
  dropset: {
    label: 'Drop set', para: 'Poco tiempo, músculos secundarios o terciarios, o molestias con peso alto.', fases: ['acumulacion', 'mantenimiento'], tipo: 'A', cargas: ['moderada', 'ligera'], ultimo: true,
    cuidado: 'Se siente más duro que una serie normal. Va junto a series normales, no solo.',
    estudios: ['Crecimiento parecido en menos tiempo, con más esfuerzo percibido.', [['Sødal 2023', '10.1186/s40798-023-00620-5'], ['Havers 2026', '10.1186/s40798-026-01012-1']]],
    como: d => 'Haz tu serie. Al terminar, baja el peso ' + (d.baja || 20) + '% y sigue sin descansar. Repítelo ' + veces(d.rondas || 2) + '.'
  }
};
const veces = n => n + (+n === 1 ? ' vez' : ' veces');
const PARCIALES_INFO = {
  como: 'Al terminar la serie completa, haz unas repeticiones cortas en la parte donde el músculo está más estirado, sin perder la técnica.',
  para: 'Ejercicios con buen estiramiento, cuando la técnica es buena.',
  estudios: ['Resultado parecido al rango completo: no hay una ventaja clara.', [['Wolf 2025', '10.7717/peerj.18904'], ['Plotkin 2026', '10.1249/MSS.0000000000004183']]]
};
const TOPE_NO_TRADICIONALES = 15; // % de las series de la semana; criterio práctico
// Avisos suaves si la técnica se usa fuera de su lugar. No bloquean nada.
const avisosTecnica = ({ technique, fase, nivel, exerciseId, load }) => {
  const t = TECNICAS[technique];
  if (!t) return [];
  const c = EJ_CLASE[exerciseId];
  return [
    fase && !t.fases.includes(fase) ? 'Se suele usar en ' + t.fases.map(f => ({ acumulacion: 'acumulación', mantenimiento: 'mantenimiento' }[f])).join(' o ') + '; esta semana es de ' + ({ introduccion: 'introducción', descarga: 'descarga', base: 'base', competitivo: 'competencia', mantenimiento: 'mantenimiento', acumulacion: 'acumulación' }[fase] || fase) + '.' : '',
    nivel === 'P' ? 'Está en nivel principiante: casi nunca las necesita.' : '',
    c && c.tipo !== t.tipo ? t.tipo === 'A' ? 'Conviene más en un aislado que en un multiarticular.' : 'Conviene más en un multiarticular que en un aislado.' : '',
    load && !t.cargas.includes(load) ? 'Va mejor con carga ' + t.cargas.join(' o ') + '.' : ''
  ].filter(Boolean);
};

/* ── Perfil del cliente: qué secciones especiales se VEN ──
   Es la modalidad de su programa, que el coach ya elige al crearlo. Solo muestra u oculta: nunca borra
   ni cambia un dato. Una sección se ve si el perfil la incluye, si ya tiene datos o si el coach la
   encendió para esa persona. La base (peso, repeticiones, RIR, RPE, minutos, cuestionario, check-in,
   dolencias, tonelaje) es de todos y no pasa por aquí. */
const CB_PERFILES = {
  hipertrofia: { nombre: 'Hipertrofia y salud', que: 'Series por músculo, carga, RIR y RPE. Sin nada de atletas.', extras: [], ocultos: ['competencias', 'atleta', 'velocidad'] },
  hibrido: { nombre: 'Híbrido', que: 'Lo de hipertrofia, más preparación física, velocidad de barra, pruebas y competencias.', extras: ['pruebas', 'competencias', 'velocidad'] },
  rendimiento: { nombre: 'Alto rendimiento', que: 'Preparación física todos los días, con todo lo anterior y el perfil del atleta.', extras: ['pruebas', 'competencias', 'velocidad', 'atleta'] }
};
const cbPerfil = goal => CB_PERFILES[goal] || CB_PERFILES.hipertrofia;
const cbPerfilIncluye = (goal, extra) => cbPerfil(goal).extras.includes(extra);
// En hipertrofia y salud lo de atletas no sale ni con datos guardados de antes: siguen en la base y se ven al encenderlo en "Perfil".
const cbPerfilOculta = (goal, extra) => (cbPerfil(goal).ocultos || []).includes(extra);
// Días con modelo de rendimiento (pilar y rol): todos en alto rendimiento; en híbrido, solo los de preparación física.
const cbDiaRendimiento = (program, day) => program.goal === 'rendimiento' || (program.goal === 'hibrido' && !!day && day.sessionType === 'preparacion_fisica');
// ¿Tiene al menos un dato guardado? Si no se puede saber (sin señal), contesta que sí: en duda no se esconde nada.
const cbTieneDatos = (tabla, patientId) => Promise.resolve(window.CB_SUPA.from(tabla).select('patient_id').eq('patient_id', patientId).limit(1)).then(({ data, error }) => !!error || !!(data && data.length)).catch(() => true);
