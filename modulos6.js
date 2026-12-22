/* v1.6 · Proyectos de obra e interventoría (selector, creación con la encuesta, usuarios con varios proyectos), permisos con nombres completos,
   "Ver como" por tipo de proyecto, encuesta y reglas, ajustes de la TRD y periodo (rango de fechas) para toda la app. */
(function () {
  'use strict';
  const J = window.JERL, { el, fechaCO } = J;
  const N_PERM = { B: 'Bloqueado – no lo ve', V: 'Ver – solo mirar y descargar', R: 'Registrar – crear, editar borradores y firmar su paso', A: 'Aprobar – todo lo anterior + aprobar con firma y anular' };
  const AYUDA_PERM = 'B = Bloqueado: el módulo no aparece en el menú. · V = Ver: puede abrir y descargar, pero no crear ni cambiar nada. · R = Registrar: crea, edita mientras está en borrador y firma su paso (por ejemplo "Elaboró"). · A = Aprobar: además firma las aprobaciones (por ejemplo "Aprobó") y puede anular con motivo.';
  const MODS = [['inicio', 'Inicio (resumen ejecutivo y alertas)'], ['bitacora', 'Bitácora diaria'], ['fotos', 'Fotos (se toman dentro de cada módulo)'], ['personal', 'Personal y asistencia'], ['cantidades', 'Cantidades y mediciones'],
    ['cronograma', 'Cronograma (fechas reales)'], ['avance', 'Avance, planos, estudios y especificaciones'], ['actas', 'Actas de obra'], ['adicionales', 'Adicionales, no previstos y balance'], ['requisiciones', 'Requisiciones, cotizaciones y proveedores'],
    ['inventario', 'Inventario, traslados y equipos'], ['sst', 'SST'], ['documentos', 'Documentos (repositorio TRD)'], ['admin', 'Administrador'], ['facturas', 'Facturas'], ['caja', 'Caja menor'], ['viajes', 'Control de viajes (volqueta, mixer…)'],
    ['contractual', 'Contractual: contrato, pólizas, permisos y SECOP'], ['correspondencia', 'Correspondencia (oficios enviados y recibidos)'], ['informes', 'Informes (semanal en Excel; mensual y de cierre en Word/PDF)'], ['cierre', 'Cierre del proyecto'],
    ['pagos', 'Pagos, órdenes de pago y retenciones'], ['seguimiento', 'Seguimiento de interventoría (comparativo)'], ['calidad', 'Calidad (ensayos, concretos, aceros, no conformidades)'], ['social', 'Social'], ['ambiental', 'Ambiental'], ['comites', 'Comités y reuniones'], ['subcontratos', 'Subcontratos y actas a contratistas'], ['inventarioGeneral', 'Inventario general de la empresa (todas las obras y bodegas)']];
  J.MODS16 = MODS;
  const DESC_MOD = { inicio: 'Resumen de la obra y las alertas de cada persona.', bitacora: 'Bitácora del día con clima, actividades por frente y fotos.', personal: 'Trabajadores, asistencia diaria, horas y seguridad social.',
    contractual: 'Contrato, actas de inicio, otrosíes, suspensiones, pólizas con sus vencimientos, permisos y control de SECOP.', correspondencia: 'Oficios: el área redacta, el residente revisa, el representante legal firma y el apoyo administrativo envía.',
    pagos: 'Órdenes de pago, retenciones aplicadas contra las pactadas e información financiera.', seguimiento: 'Solo interventoría: lo que reporta el contratista contra lo que verifica la interventoría.',
    cierre: 'Checklist de cierre: actas de recibo y entrega, paz y salvos, pólizas, liquidación y revisión del archivo.', informes: 'Informe semanal, mensual o de cualquier periodo, armado con lo que cargó cada dependencia.',
    calidad: 'Formatos JERL de calidad: vaciados, ensayos, slump, muestras, aceros, esquemas y no conformidades.', social: 'Atención al público, socialización con la comunidad y actas de vecindad.', ambiental: 'Fichas ambientales y seguimiento al plan de manejo.',
    comites: 'Actas de comité de obra y de reunión.', documentos: 'Repositorio por carpetas TRD con checklist, vigencias y formatos.', facturas: 'Facturas de compra y su cruce con requisiciones (avisa por correo al Asistente administrativo).',
    admin: 'Usuarios, proyectos, permisos y configuración.', subcontratos: 'Contratos de JERL con sus contratistas (ítems, anticipo, retegarantía) y las actas de obra que se les pagan.', inventarioGeneral: 'Todos los artículos de JERL en obras, interventorías y bodegas. V = ver todo · R = ingresar y editar artículos · A = además crear bodegas y cargar Excel (encargado de compras).' };
  const rangoTxt = () => J.rangoActivo() ? (J.rango.etiqueta || ((J.rango.desde ? fechaCO(J.rango.desde) : 'inicio') + ' – ' + (J.rango.hasta ? fechaCO(J.rango.hasta) : 'hoy'))) : 'Todo';
  const lunes = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };

  /* ---------------- PERIODO (RANGO DE FECHAS) ---------------- */
  J.elegirRango = async () => {
    const d = { desde: (J.rango || {}).desde || '', hasta: (J.rango || {}).hasta || '', etiqueta: '' }, hoy = J.hoy();
    const iD = J.inp('date', d.desde, v => { d.desde = v; d.etiqueta = ''; }), iH = J.inp('date', d.hasta, v => { d.hasta = v; d.etiqueta = ''; });
    const pre = (et, a, b) => el('button', { type: 'button', class: 'btn sec mini', onclick: () => { d.desde = a; d.hasta = b; d.etiqueta = et; iD.value = a; iH.value = b; } }, et);
    const primero = hoy.slice(0, 8) + '01', mesAnt = (() => { const x = new Date(primero + 'T12:00:00'); x.setMonth(x.getMonth() - 1); return x.toISOString().slice(0, 10); })(), finAnt = (() => { const x = new Date(primero + 'T12:00:00'); x.setDate(0); return x.toISOString().slice(0, 10); })();
    const cont = el('div', { class: 'form' }, el('p', { class: 'ayuda' }, 'El periodo filtra el Inicio (resumen ejecutivo), las listas de todos los módulos, los documentos y los informes. Use un atajo o escriba las fechas y pulse "Aplicar". "Ver todo" quita el filtro y vuelve a mostrar toda la obra (nada se pierde).'),
      el('div', { class: 'barra' }, pre('Hoy', hoy, hoy), pre('Esta semana', lunes(hoy), hoy), pre('Este mes', primero, hoy), pre('Mes anterior', mesAnt, finAnt)),
      el('div', { class: 'fila-in' }, J.campo('Desde (fecha A)', iD, 'Primer día del periodo.'), J.campo('Hasta (fecha B)', iH, 'Último día del periodo.')));
    const r = await J.modal('Periodo (rango de fechas)', cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Ver todo (quitar filtro)', c: 'sec rojo', v: () => { J.ponerRango(null); return 'ok'; } },
      { t: 'Aplicar', v: () => { if (!d.desde && !d.hasta) { J.aviso('Escriba al menos una fecha o use "Ver todo".', 'naranja'); return false; } if (d.desde && d.hasta && d.hasta < d.desde) { J.aviso('La fecha B es anterior a la A.', 'rojo'); return false; }
        J.ponerRango({ desde: d.desde, hasta: d.hasta, etiqueta: d.etiqueta }); return 'ok'; } }]);
    if (r === 'ok') { J._pintarCabecera(); J.ir(location.hash || '#/inicio'); }
  };

  /* ---------------- CABECERA: proyecto actual y periodo ---------------- */
  J._pintarCabecera = () => {
    const pr = J.st.config.proyecto || {}, tipo = (J.vistaComo && J.vistaComo.includes('|')) ? J.vistaComo.split('|')[1] : pr.tipo || 'Obra';
    const t = J.$('#proyecto'); t.innerHTML = ''; t.append(el('span', { class: 'chip ' + (tipo === 'Interventoría' ? 'warn' : 'ok'), style: 'margin-right:6px' }, tipo), pr.nombre || '');
    t.style.cursor = 'pointer'; t.title = 'Cambiar de proyecto'; t.onclick = J.elegirProyecto;
    J.$('#usuario').textContent = J.st.yo.nombre + ' · ' + J.st.yo.rol + ((J.st.proyectos || []).length > 1 ? ' · ' + J.st.proyectos.length + ' proyectos (toque el nombre para cambiar)' : '');
    let ch = document.getElementById('bRango');
    if (!ch) { ch = el('button', { id: 'bRango', class: 'chip', style: 'border:0;cursor:pointer', onclick: J.elegirRango }); J.$('header').insertBefore(ch, document.getElementById('bRed')); }
    ch.textContent = '📅 ' + rangoTxt(); ch.className = 'chip' + (J.rangoActivo() ? ' warn' : ''); ch.title = 'Periodo que filtra el inicio, las listas y los informes';
  };
  J.elegirProyecto = async () => {
    const l = J.st.proyectos || []; if (J.vistaComo) return J.aviso('Salga de la vista previa para cambiar de proyecto.', 'naranja');
    if (l.length < 2 && J.st.yo.rol !== 'Administrador') return J.aviso('Usted tiene un solo proyecto asignado.', 'verde');
    const cont = el('div', {}, el('p', { class: 'ayuda' }, 'Proyectos que tiene a cargo. Cada uno tiene sus propios datos, carpetas y su rol en él.'),
      el('div', { class: 'tarjetas' }, l.map(p => el('a', { class: 'tarjeta', href: '#', onclick: async e => { e.preventDefault(); const f = [...document.querySelectorAll('.modal-fondo')].pop(); if (f) f.remove(); await J.cambiarProyecto(p.id); } },
        el('b', {}, p.nombre || p.id), el('small', {}, p.id + ' · ' + p.tipo + ' · ' + (p.estado || 'Activo')), el('small', {}, 'Su rol: ' + p.rol), p.id === J.st.config.proyecto.id ? el('small', { class: 'mal' }, 'Proyecto actual') : ''))),
      J.st.yo.rol === 'Administrador' ? el('p', {}, el('a', { href: '#/admin/proyectos', onclick: () => { const f = [...document.querySelectorAll('.modal-fondo')].pop(); if (f) f.remove(); } }, 'Crear o editar proyectos (Administrador → Proyectos)')) : '');
    await J.modal('Mis proyectos', cont, [{ t: 'Cerrar', v: null, c: 'sec' }]);
  };
  const arrancarPrev = J._arrancar;
  J._arrancar = async () => {
    await arrancarPrev();
    if (!J.st) return;
    J._pintarCabecera();
    document.querySelectorAll('.franja-vista').forEach(x => x.remove());
    if (J.vistaComo) { const [rol, tipo] = J.vistaComo.split('|'); document.body.prepend(el('div', { class: 'franja-vista' }, el('b', {}, 'Vista previa: está viendo la app como ' + rol + (tipo ? ' en un proyecto de ' + tipo : '') + ' (solo mirar, no se guarda nada). '), el('button', { class: 'btn mini', onclick: J.salirVista }, 'Salir de la vista previa'))); }
  };

  /* ---------------- INICIO CON PERIODO ---------------- */
  const inicioPrev = J.PANTALLAS.inicio;
  J.PANTALLAS.inicio = async (m, a, b) => {
    await inicioPrev(m, a, b);
    const e = J.st.ejecutivo || {}, r = e.rango || {};
    const barra = el('div', { class: 'card fila-in', style: 'align-items:center' }, el('div', { style: 'flex:1;min-width:220px' }, el('b', {}, 'Periodo: ' + rangoTxt()),
      el('div', { class: 'ayuda' }, J.rangoActivo() ? 'Lo acumulado (avance, valores) va hasta el ' + fechaCO(e.hoy) + '; personal, lluvias, fotos y mediciones son del periodo. Las listas de toda la app están filtradas a este periodo.' : 'Sin filtro: lo acumulado va hasta hoy y lo de "semana" es de esta semana. Elija un periodo para ver días o semanas específicas.')),
      el('button', { class: 'btn sec', onclick: J.elegirRango }, J.rangoActivo() ? 'Cambiar periodo' : 'Elegir periodo'), J.rangoActivo() ? el('button', { class: 'btn sec rojo', onclick: () => { J.ponerRango(null); J._pintarCabecera(); J.ir('#/inicio'); } }, 'Ver todo') : '');
    const tit = m.querySelector('.titulo'); if (tit) tit.after(barra); else m.prepend(barra);
    if (r.personalizado) { const k = m.querySelector('.kpis'); if (k) k.append(el('div', { class: 'kpi', style: 'border-left-color:#5B6BB5' }, el('span', {}, 'Obra ejecutada en el periodo'), el('b', {}, J.money(r.valorEjecutadoPeriodo || 0)), el('small', {}, (r.medicionesPeriodo || 0) + ' medición(es) entre ' + fechaCO(r.desde) + ' y ' + fechaCO(r.hasta)))); }
    const pr = J.st.config.proyecto || {}, fin = (J.st.config.modulosInactivos || []);
    if (fin.length && J.st.yo.rol === 'Administrador') m.append(el('p', { class: 'ayuda' }, 'Módulos que no aplican a este proyecto según su tipo (' + pr.tipo + ') y su encuesta: ' + fin.map(k => (MODS.find(x => x[0] === k) || [, k])[1]).join(', ') + '. Se cambian en Administrador → Proyectos (encuesta) o → Encuesta y reglas.'));
  };

  /* ---------------- TÍTULOS: periodo activo y formatos JERL del módulo ---------------- */
  const tituloPrev = J.titulo;
  const CON_PANTALLA_PROPIA = ['calidad', 'social', 'ambiental', 'comites', 'cierre', 'formatos'];
  J.titulo = (t, ...acciones) => {
    const mod = (location.hash.split('/')[1] || 'inicio'), extra = [];
    const fmts = Object.values(window.ESQ_JERL || {}).filter(x => x.modulo === mod);
    if (fmts.length && !CON_PANTALLA_PROPIA.includes(mod) && location.hash.split('/').length <= 2) extra.push(el('a', { class: 'btn sec', href: '#/formatos/' + mod }, 'Formatos JERL (' + fmts.length + ')'));
    const r = tituloPrev(t, ...acciones, ...extra);
    if (J.rangoActivo() && mod !== 'inicio' && !/\/(nuevo|[0-9a-f]{16}|\d{4}-\d\d-\d\d)(\/|$)/.test(location.hash)) r.after(el('div', { class: 'chips' }, el('button', { class: 'chip warn', style: 'border:0;cursor:pointer', onclick: J.elegirRango }, '📅 Lista filtrada al periodo ' + rangoTxt() + ' (cambiar)'),
      el('button', { class: 'chip', style: 'border:0;cursor:pointer', onclick: () => { J.ponerRango(null); J._pintarCabecera(); J.ir(location.hash); } }, 'Ver todo')));
    return r;
  };

  /* ---------------- ADMINISTRADOR ---------------- */
  const P = J.ADMIN_P;
  const PEST = [['usuarios', 'Usuarios'], ['proyectos', 'Proyectos'], ['permisos', 'Permisos por rol'], ['encuesta', 'Encuesta y reglas'], ['trd', 'TRD (carpetas)'], ['cargos', 'Cargos'], ['proyecto', 'Datos del proyecto actual'],
    ['presupuesto', 'Presupuesto y cronograma base'], ['tablas', 'Tablas base'], ['festivos', 'Festivos'], ['temporales', 'Permisos temporales'], ['delegaciones', 'Delegaciones'], ['sstper', 'Periodicidad SST'], ['correcciones', 'Solicitudes de corrección'],
    ['vercomo', 'Ver perfil como'], ['auditoria', 'Auditoría']];
  J.PANTALLAS.admin = async (m, pest) => {
    pest = pest || 'usuarios';
    m.append(J.titulo('Administrador'), el('div', { class: 'pestanas' }, PEST.map(([k, t]) => el('a', { href: '#/admin/' + k, class: k === pest ? 'activo' : '' }, t))));
    const c = el('div', { class: 'card' }); m.append(c);
    await (P[pest] || P.usuarios)(c, J.st.yo.rol === 'Administrador');
  };
  const rolesPorTipo = () => { const rt = J.st.config.rolesTipo || {}, l = (J.st.config.roles || []).filter(r => r !== 'Administrador'); return { Ambos: l.filter(r => (rt[r] || 'Ambos') === 'Ambos'), Obra: l.filter(r => rt[r] === 'Obra'), 'Interventoría': l.filter(r => rt[r] === 'Interventoría') }; };
  const selRol = (val, on, conAdmin) => { const g = rolesPorTipo(); return el('select', { onchange: e => on(e.target.value) }, conAdmin ? el('option', { value: 'Administrador', selected: val === 'Administrador' }, 'Administrador') : '',
    Object.keys(g).map(k => el('optgroup', { label: k === 'Ambos' ? 'Obra e interventoría' : 'Solo ' + k.toLowerCase() }, g[k].map(r => el('option', { value: r, selected: r === val }, r))))); };

  P.usuarios = async (c, adm) => {
    const [r, pl, cg] = await Promise.all([J.api('usuarios.listar'), J.api('proyectos.listar'), J.api('cargos.listar').catch(() => ({ cargos: [] }))]);
    J._cargos = cg.cargos || [];
    c.append(el('p', { class: 'ayuda' }, 'Cada persona tiene su usuario y clave, y uno o varios proyectos a cargo con un rol en cada uno (por ejemplo, Residente en una obra y Director de interventoría en otra). Solo ve los proyectos que tiene asignados. Al crearla se da una clave temporal que debe cambiar en el primer ingreso. Los usuarios no se borran: se desactivan.'));
    if (adm) c.append(el('button', { class: 'btn', onclick: () => editarUsuario({}, pl.proyectos) }, '+ Nuevo usuario'));
    c.append(J.tabla([{ t: 'Usuario', k: 'usuario' }, { t: 'Nombre', k: 'nombre' }, { t: 'Cargo (organigrama)', f: x => { const c = (J._cargos || []).find(z => String(z.n) === String(x.cargoOrg)); return c ? (c.n ? c.n + '. ' : '') + c.cargo : ''; } }, { t: 'Rol general', k: 'rol' }, { t: 'Proyectos (rol en cada uno)', f: x => x.rol === 'Administrador' ? 'Todos' : (x.proyectos || []).map(a => a.id + ' (' + a.rol + ')').join(' · ') || el('span', { class: 'mal' }, 'Sin proyecto') },
      { t: 'Correo', k: 'correo' }, { t: 'Activo', f: x => String(x.activo) === 'true' ? 'Sí' : 'No' }, { t: 'Último ingreso', f: x => (x.ultimoIngreso || '').replace('T', ' ').slice(0, 16) }],
      r.usuarios, { click: adm ? x => editarUsuario(x, pl.proyectos) : null }));
  };
  async function editarUsuario(u, proyectos) {
    const d = Object.assign({ rol: 'Maestro', activo: true }, JSON.parse(JSON.stringify(u)));
    d.proyectos = d.proyectos || (d.id ? [] : [{ id: J.st.config.proyecto.id, rol: d.rol }]);
    const zonaP = el('div', {});
    const pintarP = () => { zonaP.innerHTML = '';
      if (d.rol === 'Administrador') { zonaP.append(el('p', { class: 'ayuda' }, 'El Administrador ve todos los proyectos.')); return; }
      proyectos.forEach(p => { const a = d.proyectos.find(x => x.id === p.id);
        zonaP.append(el('div', { class: 'fila' }, el('label', { class: 'chkl', style: 'flex:1;min-width:200px' }, el('input', { type: 'checkbox', checked: !!a, onchange: e => { if (e.target.checked) d.proyectos.push({ id: p.id, rol: d.rol }); else d.proyectos = d.proyectos.filter(x => x.id !== p.id); pintarP(); } }), ' ' + p.id + ' · ' + p.nombre + ' (' + p.tipo + ')'),
          a ? J.campo('Rol en este proyecto', selRol(a.rol, v => a.rol = v)) : '')); }); };
    pintarP();
    const cont = el('div', { class: 'form' },
      J.campo('Usuario (para ingresar)', J.inp('text', d.usuario, v => d.usuario = v), 'Letras y números, sin espacios. Ej.: vpinzon.'), J.campo('Nombre completo', J.inp('text', d.nombre, v => d.nombre = v)),
      J.campo('Cédula', J.inp('text', d.cedula, v => d.cedula = v)),
      J.campo('Cargo en el organigrama de JERL', J.sel([{ v: '', t: '— Sin cargo del organigrama (personal de obra o externo) —' }].concat((J._cargos || []).map(c => ({ v: String(c.n), t: (c.n ? c.n + '. ' : '') + c.cargo + ' — ' + c.funcion }))), String(d.cargoOrg || ''), v => {
        d.cargoOrg = v; const c = (J._cargos || []).find(z => String(z.n) === v);
        if (c && !d.id) { d.rol = c.rol; d.proyectos.forEach(a => a.rol = c.rol); const sg = cont.querySelector('select[data-rolg]'); if (sg) sg.value = c.rol; pintarP(); J.aviso('Rol sugerido para el cargo: ' + c.rol + '. Puede cambiarlo abajo.', 'verde'); }
        else if (c) J.aviso('El rol que corresponde a este cargo es "' + c.rol + '". Si quiere, cámbielo abajo (rol general y rol en cada proyecto).', 'naranja'); }),
        'Organigrama V3. Al elegir el cargo se sugiere el rol de la app (lo que ve, registra y aprueba). Los cargos con línea punteada en el organigrama (externos o por confirmar) también están aquí.'),
      J.campo('Cargo (texto en las firmas)', J.sel([''].concat(J.st.cargos.map(c => c.nombre)), d.cargo, v => d.cargo = v), 'Cargo que aparece debajo de la firma en los documentos.'),
      J.campo('Rol general', (() => { const x = selRol(d.rol, v => { d.rol = v; pintarP(); }, true); x.setAttribute('data-rolg', '1'); return x; })(), 'Rol por defecto. En cada proyecto puede tener otro (abajo). El rol define qué ve, registra o aprueba (Permisos por rol).'),
      J.campo('Correo', J.inp('email', d.correo, v => d.correo = v), 'Para recibir las alertas (y, si es Asistente administrativo, el aviso de cada factura cargada).'), J.campo('Teléfono', J.inp('tel', d.telefono, v => d.telefono = v)),
      el('h3', {}, 'Proyectos a cargo'), el('p', { class: 'ayuda' }, 'Marque los proyectos de esta persona y su rol en cada uno. Solo verá esos proyectos.'), zonaP,
      d.id ? J.campo('Activo', J.sel([{ v: 'true', t: 'Sí' }, { v: 'false', t: 'No (no puede ingresar)' }], String(d.activo), v => d.activo = v === 'true')) : J.campo('Clave temporal', J.inp('text', '', v => d.clave = v), 'Mínimo 6 caracteres. Entréguela a la persona; deberá cambiarla al ingresar.'));
    const bot = [{ t: 'Cancelar', v: false, c: 'sec' }];
    if (d.id) bot.push({ t: 'Restablecer clave', c: 'sec', v: async () => { const cl = prompt('Nueva clave temporal (mínimo 6 caracteres)'); if (!cl) return false; try { await J.api('usuarios.clave', { id: d.id, clave: cl }); J.aviso('Clave restablecida', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } return false; } });
    bot.push({ t: 'Guardar', v: async () => { if (d.rol !== 'Administrador' && !d.proyectos.length && !(await J.confirmar('Esta persona queda sin proyectos y no podrá entrar a ninguno. ¿Guardar así?'))) return false;
      try { await J.api('usuarios.guardar', { usuario: d }); J.aviso('Usuario guardado', 'verde'); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } });
    if (await J.modal(d.id ? 'Editar usuario' : 'Nuevo usuario', cont, bot)) J.ir('#/admin/usuarios');
  }

  /* ---- Proyectos ---- */
  P.proyectos = async (c, adm) => {
    const r = await J.api('proyectos.listar', {}, { fresco: true });
    c.append(el('p', { class: 'ayuda' }, 'Cada proyecto es de Obra o de Interventoría. Los procesos de la app son los mismos; cambian la TRD (carpetas, responsables y documentos) y los módulos que aplican según las preguntas base que se responden al crearlo. Al crear el proyecto la app crea en Drive todas sus carpetas TRD (las que no aplican también, marcadas "No aplica", para que la ruta sea igual en todos los proyectos). Luego asigne las personas en la pestaña Usuarios.'));
    if (adm) c.append(el('button', { class: 'btn', onclick: () => editarProyecto(null, r) }, '+ Nuevo proyecto'));
    c.append(el('div', { class: 'tarjetas', style: 'margin-top:10px' }, r.proyectos.map(p => { const d = p.datos || {};
      return el('div', { class: 'tarjeta' }, el('b', {}, p.id + ' · ' + p.nombre), el('small', {}, p.tipo + ' · ' + (p.estado || 'Activo') + (d.ciudad ? ' · ' + d.ciudad : '')),
        el('small', {}, 'Encuesta: ' + Object.keys(p.encuesta || {}).length + ' de ' + r.encuesta.preguntas.length + ' preguntas respondidas'), p.id === J.st.config.proyecto.id ? el('small', { class: 'mal' }, 'Proyecto actual') : '',
        el('div', { class: 'barra' }, adm ? el('button', { class: 'btn mini', onclick: () => editarProyecto(p, r) }, 'Editar') : '', p.id !== J.st.config.proyecto.id ? el('button', { class: 'btn mini sec', onclick: () => J.cambiarProyecto(p.id) }, 'Entrar') : '',
          adm && p.id === J.st.config.proyecto.id ? el('button', { class: 'btn mini sec', onclick: async () => { try { const x = await J.api('trd.crearCarpetas', {}, { texto: 'Creando las carpetas TRD en Drive…' }); J.aviso(x.carpetas + ' carpetas TRD listas en Drive.', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Crear carpetas TRD') : '',
          adm && p.id === J.st.config.proyecto.id ? el('button', { class: 'btn mini sec', onclick: reorganizar }, 'Pasar archivos existentes a carpetas TRD') : '')); })));
  };
  async function reorganizar() {
    if (!(await J.confirmar('Se moverán a sus carpetas TRD los documentos y fotos que ya están en Drive con la estructura anterior (por dependencias). No se borra nada y todo queda en la auditoría. Puede tardar varios minutos. ¿Continuar?'))) return;
    let tot = 0;
    for (let i = 0; i < 30; i++) { try { const r = await J.api('trd.reorganizar', {}, { texto: 'Moviendo archivos a las carpetas TRD… (' + tot + ' movidos)' }); tot += r.movidos; if (!r.faltan) { J.aviso('Listo: ' + tot + ' archivos movidos a sus carpetas TRD' + (r.errores ? ' (' + r.errores + ' no se pudieron mover; quedan donde estaban)' : '') + '.', 'verde'); return; } } catch (e) { J.aviso(e.message, 'rojo'); return; } }
    J.aviso('Quedan archivos por mover. Pulse otra vez el botón para continuar.', 'naranja');
  }
  J.formEncuesta = (enc, resp, ro) => {
    const caja = el('div', {});
    enc.preguntas.forEach(q => {
      const val = resp[q.id], g = el('div', { class: 'opciones' });
      const otroI = el('input', { type: 'text', placeholder: '¿Cuál? (escriba la otra opción)', value: resp[q.id + '_otro'] || '', disabled: ro, style: 'margin-top:4px;display:' + ((q.multi ? (val || []).includes('Otro') : val === 'Otro') ? '' : 'none'), oninput: e => resp[q.id + '_otro'] = e.target.value });
      const opts = q.opciones || [];
      opts.forEach(o => g.append(el('button', { type: 'button', class: 'op' + ((q.multi ? (val || []).includes(o) : val === o) ? ' sel' : ''), disabled: ro, onclick: e => {
        if (q.multi) { const s = new Set(resp[q.id] || []); s.has(o) ? s.delete(o) : s.add(o); resp[q.id] = [...s]; resp[q.id + '_resp'] = true; e.target.classList.toggle('sel'); }
        else { resp[q.id] = o; g.querySelectorAll('.op').forEach(b => b.classList.toggle('sel', b.textContent === o)); }
        if (q.otro) otroI.style.display = (q.multi ? (resp[q.id] || []).includes('Otro') : resp[q.id] === 'Otro') ? '' : 'none';
      } }, o)));
      caja.append(el('div', { class: 'campo' }, el('label', {}, q.id + '. ' + q.texto + (q.multi ? ' (varias)' : '')), g, q.otro ? otroI : '', el('div', { class: 'ayuda' }, (q.ayuda || '') + (resp[q.id + '_otro'] ? ' · Otro: ' + resp[q.id + '_otro'] : '') + (val === undefined || (q.multi && !resp[q.id + '_resp'] && !(val || []).length) ? ' · SIN RESPONDER: mientras tanto se trata como "aplica".' : ''))));
    });
    return caja;
  };
  async function editarProyecto(p, lista) {
    const nuevo = !p, d = { id: p ? p.id : '', nombre: p ? p.nombre : '', estado: p ? p.estado || 'Activo' : 'Activo', datos: JSON.parse(JSON.stringify(p ? p.datos || {} : {})), encuesta: JSON.parse(JSON.stringify(p ? p.encuesta || {} : {})) };
    const D = d.datos, f = (k, l, t, ay) => J.campo(l, J.inp(t || 'text', D[k], v => D[k] = v, { step: 'any' }), ay);
    const docs = {};
    const cont = el('div', { class: 'form' },
      el('h3', {}, '1. Datos del proyecto'),
      J.campo('Identificador corto', J.inp('text', d.id, v => d.id = v, { disabled: !nuevo }), 'Letras y números, sin espacios (ej.: YOL26, SBARB). No se puede cambiar después. Se usa en los nombres de las fotos.'),
      J.campo('Nombre del proyecto', J.inp('text', d.nombre, v => d.nombre = v)),
      J.campo('Estado', J.sel(['Activo', 'Suspendido', 'Cerrado'], d.estado, v => d.estado = v), 'Activo = se trabaja y recibe alertas · Suspendido = sin alertas automáticas · Cerrado = solo consulta.'),
      el('div', { class: 'fila-in' }, f('ciudad', 'Ciudad / municipio'), f('entidad', 'Entidad contratante o cliente'), f('supervisor', 'Supervisor de la entidad')),
      el('div', { class: 'fila-in' }, f('contratista', 'Contratista'), f('interventoria', 'Interventoría / supervisión'), f('representanteLegal', 'Representante legal (firma oficios)')),
      el('div', { class: 'fila-in' }, f('contrato', 'Número de contrato'), f('valor', 'Valor del contrato', 'number'), f('plazo', 'Plazo (días)', 'number')),
      f('objeto', 'Objeto del contrato', 'text', 'Tal como aparece en el contrato.'),
      el('div', { class: 'fila-in' }, f('sigla', 'Sigla (3 letras)', 'text', 'Para el código TRD (ej.: YOL). Puede quedar vacío hasta que JERL la defina.'), f('anio', 'Año (2 dígitos)', 'text', 'Ej.: 26.')),
      f('enlace', 'Enlace de la carpeta de Drive o repositorio (opcional)', 'url', 'Si el proyecto ya tiene carpeta, pegue aquí su enlace y compártala con la cuenta de la app como editor: las carpetas TRD, fotos y documentos quedarán allí. Si lo deja vacío, la app crea la carpeta dentro de "JERL - Gestión de Obra".'),
      el('h3', {}, '2. Preguntas base (encuesta de diagnóstico)'), el('p', { class: 'ayuda' }, 'Con estas respuestas la app define la TRD (obra o interventoría), qué carpetas aplican, qué módulos se activan y qué documentos se exigen. Se pueden corregir después.'),
      J.formEncuesta(lista.encuesta, d.encuesta, false),
      el('h3', {}, '3. Documentos de consulta (opcional)'),
      el('p', { class: 'ayuda' }, 'Si ya los tiene, cárguelos aquí: quedan en su carpeta TRD y en el Inicio, en "Documentos de consulta", para que todos los del proyecto los abran rápido. También se pueden cargar después desde el Inicio.'),
      ...[['contrato', 'Contrato firmado'], ['polizas', 'Pólizas'], ['presupuesto', 'Presupuesto'], ['programacion', 'Programación (cronograma)']].map(([k, t]) => J.campo(t, el('input', { type: 'file', onchange: e => { docs[k] = e.target.files[0]; } }), k === 'polizas' ? 'PDF de la póliza. Las fechas de cada amparo se registran en Contrato y pólizas (para las alarmas).' : 'PDF, Excel o Word (máximo 8 MB).')));
    const ok = await J.modal(nuevo ? 'Nuevo proyecto' : 'Editar proyecto ' + d.id, cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: nuevo ? 'Crear proyecto y carpetas' : 'Guardar', v: async () => {
      if (!d.encuesta.E1) { J.aviso('Responda al menos la pregunta E1 (Obra o Interventoría).', 'naranja'); return false; }
      ['valor', 'plazo'].forEach(k => { if (D[k] !== '' && D[k] !== undefined) D[k] = Number(D[k]); });
      try { const r = await J.api('proyecto.guardar', { proyecto: d }, { texto: nuevo ? 'Creando el proyecto y sus carpetas TRD en Drive…' : 'Guardando…' });
        const idP = String(d.id || '').trim().toUpperCase();
        for (const k of Object.keys(docs)) { const fl = docs[k]; if (!fl) continue;
          try { const b64 = await new Promise((ok2, mal) => { const fr = new FileReader(); fr.onload = () => ok2(fr.result); fr.onerror = mal; fr.readAsDataURL(fl); });
            await J.api('consulta.cargar', { proyecto: idP, k, archivo: b64, nombre: fl.name, mime: fl.type, fecha: J.hoy() }, { texto: 'Cargando ' + fl.name + '…' }); } catch (e2) { J.aviso('No se pudo cargar ' + fl.name + ': ' + e2.message, 'rojo'); } } J.aviso(nuevo ? 'Proyecto creado con ' + r.carpetas + ' carpetas TRD. Ahora asigne las personas en Usuarios.' : 'Proyecto guardado.', 'verde'); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
    if (ok) { if (!nuevo && d.id === J.st.config.proyecto.id) await J._arrancar(); J.ir('#/admin/proyectos'); }
  }

  /* ---- Permisos por rol, con nombres completos ---- */
  P.permisos = async (c, adm) => {
    const per = JSON.parse(JSON.stringify(J.st.config.permisos || {})), g = rolesPorTipo();
    let rol = sessionStorage.getItem('jerl_rolperm') || g.Obra[1] || (J.st.config.roles || [])[1];
    c.append(el('p', { class: 'ayuda' }, AYUDA_PERM), el('p', { class: 'ayuda' }, 'El Administrador tiene acceso total. Un módulo que no aplica al proyecto (por su tipo o su encuesta) queda bloqueado para todos aunque aquí tenga permiso. Para dar más permisos por un tiempo use "Permisos temporales".'));
    const zona = el('div', {});
    const pintar = () => { zona.innerHTML = ''; const pr = per[rol] = per[rol] || {};
      zona.append(el('div', { class: 'fila-in' }, J.campo('Rol', selRol(rol, v => { rol = v; sessionStorage.setItem('jerl_rolperm', v); pintar(); }), 'Elija el rol para ver y cambiar sus permisos.'),
        J.campo('Copiar permisos de', selRol('', v => { if (!v) return; per[rol] = JSON.parse(JSON.stringify(per[v] || {})); pintar(); J.aviso('Copiados los permisos de ' + v + '. Revise y guarde.', 'verde'); }), 'Opcional: parte de los permisos de otro rol.')));
      zona.append(J.tabla([{ t: 'Módulo', f: x => el('div', {}, el('b', {}, x[1]), el('div', { class: 'ayuda' }, DESC_MOD[x[0]] || '')) },
        { t: 'Permiso', f: x => el('select', { disabled: !adm, onchange: e => { pr[x[0]] = e.target.value; } }, ['B', 'V', 'R', 'A'].map(n => el('option', { value: n, selected: (pr[x[0]] || 'B') === n }, n + ' · ' + N_PERM[n]))) }], MODS));
    };
    pintar(); c.append(zona);
    c.append(J.campo('Gerencia puede firmar la bitácora', J.sel([{ v: 'false', t: 'No (solo ver)' }, { v: 'true', t: 'Sí' }], String(!!J.st.config.gerenciaFirma), v => J.st.config.gerenciaFirma = v === 'true'), 'Por defecto la Gerencia solo ve; se puede activar si se necesita su firma.'));
    if (adm) c.append(el('button', { class: 'btn', onclick: async () => { try { await J.api('config.guardar', { clave: 'permisos', valor: per }); await J.api('config.guardar', { clave: 'gerenciaFirma', valor: !!J.st.config.gerenciaFirma }); J.st.config.permisos = per; J.aviso('Permisos guardados', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Guardar permisos'));
    const rt = JSON.parse(JSON.stringify(J.st.config.rolesTipo || {}));
    c.append(el('h3', {}, 'Tipo de proyecto de cada rol'), el('p', { class: 'ayuda' }, 'Solo ordena las listas (al asignar roles y en "Ver como"). Un rol de "Obra e interventoría" se usa en los dos tipos.'),
      J.tabla([{ t: 'Rol', f: x => x }, { t: 'Se usa en', f: x => J.sel([{ v: 'Ambos', t: 'Obra e interventoría' }, { v: 'Obra', t: 'Solo obra' }, { v: 'Interventoría', t: 'Solo interventoría' }], rt[x] || 'Ambos', v => rt[x] = v) }], (J.st.config.roles || []).filter(r => r !== 'Administrador')));
    if (adm) c.append(el('button', { class: 'btn sec', onclick: async () => { try { await J.api('config.guardar', { clave: 'rolesTipo', valor: rt }); J.st.config.rolesTipo = rt; J.aviso('Guardado', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Guardar tipos de rol'));
  };

  /* ---- Ver como (por rol y por tipo de proyecto) ---- */
  P.vercomo = async (c, adm) => {
    if (!adm) return c.append(el('p', {}, 'Solo el administrador puede usar esta opción.'));
    const actual = J.st.config.proyecto.tipo || 'Obra'; let tipo = actual;
    c.append(el('p', { class: 'ayuda' }, 'Vea la app exactamente como la ve cada perfil: su menú, su Inicio con sus alertas, sus botones, sus carpetas TRD y lo que puede abrir. También puede ver cómo se vería en un proyecto del otro tipo (Obra o Interventoría) sin crearlo. Es solo para mirar: no se puede guardar, firmar ni generar documentos. Para volver, pulse "Salir de la vista previa" en la franja amarilla.'));
    const zona = el('div', {});
    const pintar = () => { zona.innerHTML = ''; const g = rolesPorTipo();
      Object.keys(g).forEach(k => { const l = g[k].filter(r => k === 'Ambos' || k === tipo); if (!l.length) return;
        zona.append(el('h3', {}, k === 'Ambos' ? 'Roles de obra e interventoría' : 'Roles de ' + k.toLowerCase()), el('div', { class: 'tarjetas' }, l.map(r => el('a', { class: 'tarjeta', href: '#', onclick: e => { e.preventDefault(); J.entrarVista(r + (tipo !== actual ? '|' + tipo : '')); } },
          el('b', {}, 'Ver como ' + r), el('small', {}, 'En un proyecto de ' + tipo.toLowerCase() + (tipo !== actual ? ' (vista simulada)' : ' (proyecto actual)')))))); }); };
    c.append(J.campo('Ver cómo se vería en un proyecto de', J.sel([{ v: 'Obra', t: 'Obra' + (actual === 'Obra' ? ' (como el proyecto actual)' : '') }, { v: 'Interventoría', t: 'Interventoría' + (actual === 'Interventoría' ? ' (como el proyecto actual)' : '') }], tipo, v => { tipo = v; pintar(); }), 'El proyecto actual (' + J.st.config.proyecto.id + ') es de ' + actual.toLowerCase() + '. Elija el otro tipo para ver su TRD y sus módulos.'));
    pintar(); c.append(zona);
  };

  /* ---- Encuesta y reglas ---- */
  P.encuesta = async (c, adm) => {
    const r = await J.api('proyectos.listar', {}, { fresco: true }), e = JSON.parse(JSON.stringify(r.encuesta));
    c.append(el('p', { class: 'ayuda' }, 'Reglas fijas que se aplican al crear o editar un proyecto: cada pregunta tiene opciones; cada condición dice qué respuestas la activan; cada condición activa carpetas TRD (columna "Aplica si" en la pestaña TRD) y módulos (abajo). Una pregunta sin responder se trata como "aplica" para no dejar nada por fuera.'));
    const zq = el('div', {}), zc = el('div', {}), zm = el('div', {});
    const pq = () => { zq.innerHTML = ''; e.preguntas.forEach((q, i) => zq.append(el('div', { class: 'fila' }, el('b', { style: 'min-width:36px' }, q.id), J.campo('Pregunta', J.inp('text', q.texto, v => q.texto = v)),
      J.campo('Opciones (separadas por coma)', J.inp('text', (q.opciones || []).join(', '), v => q.opciones = v.split(',').map(s => s.trim()).filter(Boolean))), J.campo('Explicación', J.inp('text', q.ayuda || '', v => q.ayuda = v)),
      el('label', { class: 'chkl' }, el('input', { type: 'checkbox', checked: !!q.multi, onchange: ev => q.multi = ev.target.checked }), ' Varias'), el('label', { class: 'chkl' }, el('input', { type: 'checkbox', checked: !!q.otro, onchange: ev => q.otro = ev.target.checked }), ' Con "Otro"'),
      i > 0 ? el('button', { class: 'btn-x', title: 'Quitar', onclick: () => { e.preguntas.splice(i, 1); pq(); } }, '×') : ''))); };
    const pc = () => { zc.innerHTML = ''; e.condiciones.forEach((x, i) => zc.append(el('div', { class: 'fila' }, J.campo('Condición (id)', J.inp('text', x.id, v => x.id = v)), J.campo('Nombre', J.inp('text', x.nombre, v => x.nombre = v)),
      x.o ? J.campo('Se cumple si se cumple alguna de', J.inp('text', x.o.join(', '), v => x.o = v.split(',').map(s => s.trim()).filter(Boolean))) : J.campo('Pregunta', J.sel(e.preguntas.map(q => ({ v: q.id, t: q.id + ' ' + q.texto })), x.pregunta, v => x.pregunta = v)),
      x.o ? '' : J.campo('Respuestas que la activan (coma)', J.inp('text', (x.valores || []).join(', '), v => x.valores = v.split(',').map(s => s.trim()).filter(Boolean))),
      el('button', { class: 'btn-x', onclick: () => { e.condiciones.splice(i, 1); pc(); } }, '×')))); };
    const opsCond = () => [{ v: '', t: 'Siempre activo' }, { v: '_interventoria', t: 'Solo proyectos de interventoría' }, { v: '_obra', t: 'Solo proyectos de obra' }].concat(e.condiciones.map(x => ({ v: x.id, t: 'Si: ' + x.nombre })));
    const pm = () => { zm.innerHTML = ''; zm.append(J.tabla([{ t: 'Módulo', f: x => x[1] }, { t: 'Se activa', f: x => J.sel(opsCond(), (e.modulos || {})[x[0]] || '', v => { e.modulos = e.modulos || {}; if (v) e.modulos[x[0]] = v; else delete e.modulos[x[0]]; }) }], MODS.filter(x => !['admin', 'inicio', 'documentos'].includes(x[0])))); };
    pq(); pc(); pm();
    c.append(el('h3', {}, 'Preguntas'), zq, adm ? el('button', { class: 'btn sec mini', onclick: () => { let n = e.preguntas.length + 1; while (e.preguntas.some(q => q.id === 'E' + n)) n++; e.preguntas.push({ id: 'E' + n, texto: '', opciones: ['Sí', 'No'], ayuda: '' }); pq(); pc(); } }, '+ Pregunta') : '',
      el('h3', {}, 'Condiciones'), zc, adm ? el('button', { class: 'btn sec mini', onclick: () => { e.condiciones.push({ id: 'nueva', nombre: '', pregunta: e.preguntas[0].id, valores: ['Sí'] }); pc(); pm(); } }, '+ Condición') : '',
      el('h3', {}, 'Módulos que dependen de una condición'), zm);
    if (adm) c.append(el('button', { class: 'btn', onclick: async () => { try { await J.api('encuesta.guardar', { encuesta: e }); J.aviso('Encuesta y reglas guardadas. Se aplican a todos los proyectos.', 'verde'); await J._arrancar(); J.ir('#/admin/encuesta'); } catch (er) { J.aviso(er.message, 'rojo'); } } }, 'Guardar encuesta y reglas'));
  };

  /* ---- TRD: ajustes del administrador ---- */
  P.trd = async (c, adm) => {
    let tipo = sessionStorage.getItem('jerl_trdtipo') || J.st.config.proyecto.tipo || 'Obra';
    const zona = el('div', {});
    const cargar = async () => { zona.innerHTML = '';
      const r = await J.api('trd.base', { tipo }, { fresco: true }), aj = r.ajustes || {};
      const opsC = [{ v: '', t: 'Siempre' }].concat(r.condiciones.map(x => ({ v: x.id, t: x.nombre }))).concat(r.condiciones.map(x => ({ v: '!' + x.id, t: 'NO: ' + x.nombre })));
      const val = (b, k) => (aj[b.n] && aj[b.n][k] !== undefined) ? aj[b.n][k] : b[k];
      const set = (b, k, v) => { aj[b.n] = aj[b.n] || {}; if (v === b[k]) delete aj[b.n][k]; else aj[b.n][k] = v; };
      zona.append(el('p', { class: 'ayuda' }, 'TRD de ' + tipo.toLowerCase() + ' tomada del archivo de la matriz TRD (' + r.base.length + ' subcarpetas). Puede cambiar el nombre, el responsable, el módulo de la app que la alimenta (define quién la ve), la condición de la encuesta que la activa y el nivel de acceso. Los cambios aplican a todos los proyectos de este tipo. Ocultar = la subcarpeta deja de usarse (no se borra).'),
        J.tabla([{ t: 'N°', k: 'n' }, { t: 'Carpeta', k: 'carpeta' }, { t: 'Subcarpeta', f: b => J.inp('text', val(b, 'sub'), v => set(b, 'sub', v), { disabled: !adm }) },
          { t: 'Responsable', f: b => J.inp('text', val(b, 'responsable'), v => set(b, 'responsable', v), { disabled: !adm }) },
          { t: 'Módulo de la app', f: b => J.sel(MODS.map(x => ({ v: x[0], t: x[1] })), val(b, 'modulo'), v => set(b, 'modulo', v)) },
          { t: 'Aplica si', f: b => J.sel(opsC, val(b, 'aplica') || '', v => set(b, 'aplica', v)) },
          { t: 'Acceso', f: b => J.sel(['Pública', 'Interna', 'Reservada'], val(b, 'acceso') || 'Interna', v => set(b, 'acceso', v)) },
          { t: 'Ocultar', f: b => el('input', { type: 'checkbox', checked: !!val(b, 'oculto'), onchange: e => set(b, 'oculto', e.target.checked) }) }], r.base));
      if (adm) zona.append(el('button', { class: 'btn', onclick: async () => { try { await J.api('trd.ajustes.guardar', { tipo, ajustes: aj }); J.aviso('TRD de ' + tipo.toLowerCase() + ' guardada.', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Guardar TRD de ' + tipo.toLowerCase()));
    };
    c.append(J.campo('TRD de', J.sel(['Obra', 'Interventoría'], tipo, v => { tipo = v; sessionStorage.setItem('jerl_trdtipo', v); cargar(); })), zona);
    await cargar();
  };

  /* ---- Datos del proyecto actual: campos nuevos ---- */
  const proyPrev = P.proyecto;
  P.proyecto = async (c, adm) => {
    await proyPrev(c, adm);
    const p = JSON.parse(JSON.stringify(J.st.config.proyecto)), inf = p.informes = p.informes || { diaSemanal: 'Lunes', diaMensual: 5 };
    const f = (o, k, l, t, ay) => J.campo(l, J.inp(t || 'text', o[k], v => o[k] = v, { step: 'any', disabled: !adm }), ay);
    const caja = el('div', {}, el('h3', {}, 'Datos para formatos, oficios e informes'), el('p', { class: 'ayuda' }, 'Se llenan solos en los formatos JERL, oficios e informes. Tipo de proyecto: ' + (p.tipo || 'Obra') + ' (se cambia en Administrador → Proyectos).'),
      el('div', { class: 'fila-in' }, f(p, 'entidad', 'Entidad contratante o cliente'), f(p, 'supervisor', 'Supervisor de la entidad'), f(p, 'representanteLegal', 'Representante legal')),
      el('div', { class: 'fila-in' }, f(p, 'sigla', 'Sigla TRD'), f(p, 'anio', 'Año TRD (2 dígitos)'), f(p, 'valor', 'Valor del contrato', 'number'), f(p, 'plazo', 'Plazo (días)', 'number')),
      el('div', { class: 'fila-in' }, J.campo('Día de entrega del informe semanal', J.sel(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], inf.diaSemanal, v => inf.diaSemanal = v), 'La app avisa 3 días antes si no se ha generado.'),
        f(inf, 'diaMensual', 'Día del mes de entrega del informe mensual', 'number', 'La app avisa 3 días antes.')));
    if (adm) caja.append(el('button', { class: 'btn', onclick: async () => { inf.diaMensual = Number(inf.diaMensual) || 5; ['valor', 'plazo'].forEach(k => { if (p[k] !== '' && p[k] !== undefined) p[k] = Number(p[k]); });
      try { await J.api('config.guardar', { clave: 'proyecto', valor: p }); J.st.config.proyecto = Object.assign(J.st.config.proyecto, p); J.aviso('Guardado', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Guardar estos datos'));
    c.prepend(caja);
  };

  /* ---- Presupuesto: permite agregar ítems (proyectos nuevos) ---- */
  P.presupuesto = async (c, adm) => {
    const it = JSON.parse(JSON.stringify(J.st.items));
    c.append(el('p', { class: 'ayuda' }, 'Presupuesto contractual y cronograma propuesto (línea base). Solo el Administrador los modifica y cada cambio queda en la auditoría. En un proyecto nuevo agregue los ítems con "+ Ítem". Tipo de medición: área, volumen, peso, longitud, días, conteo o viajes.'));
    const zona = el('div', {});
    const pintar = () => { zona.innerHTML = ''; const t = el('table', { class: 'tdatos' }, el('tr', {}, ['Ítem', 'Descripción', 'Und', 'Cantidad', 'Vr. unitario', 'Frente', 'Tipo de medición', 'Inicio propuesto', 'Fin propuesto'].map(h => el('th', {}, h))));
      it.forEach(x => t.append(el('tr', {}, el('td', {}, x._nuevo ? J.inp('text', x.item, v => x.item = v, { style: 'min-width:70px' }) : x.item), ...[['descripcion', 'text'], ['und', 'text'], ['cantidad', 'number'], ['vu', 'number']].map(([k, ty]) => el('td', {}, J.inp(ty, x[k], v => x[k] = v, { disabled: !adm, step: 'any' }))),
        el('td', {}, J.sel((J.st.config.frentes || []).map(f => f.nombre), x.frente, v => x.frente = v)), el('td', {}, J.sel(['area', 'volumen', 'peso', 'longitud', 'dias', 'conteo', 'viajes'], x.tipoMedicion || 'area', v => x.tipoMedicion = v)),
        el('td', {}, J.inp('date', x.inicioProp, v => x.inicioProp = v, { disabled: !adm })), el('td', {}, J.inp('date', x.finProp, v => x.finProp = v, { disabled: !adm })))));
      zona.append(el('div', { class: 'scroll' }, t), el('p', {}, 'Costo directo: ', el('b', {}, J.money(it.reduce((s, x) => s + Number(x.cantidad || 0) * Number(x.vu || 0), 0))))); };
    pintar(); c.append(zona);
    if (adm) c.append(el('button', { class: 'btn sec', onclick: () => { it.push({ _nuevo: true, item: String(it.length + 1) + '.00', descripcion: '', und: '', cantidad: 0, vu: 0, frente: ((J.st.config.frentes || [])[0] || {}).nombre || '', tipoMedicion: 'area' }); pintar(); } }, '+ Ítem'),
      el('button', { class: 'btn', onclick: async () => { if (!(await J.confirmar('Va a modificar la línea base del contrato. ¿Continuar?'))) return;
        const l = it.filter(x => x.item && x.descripcion).map(x => { const y = Object.assign({}, x); delete y._nuevo; y.cantidad = Number(y.cantidad) || 0; y.vu = Number(y.vu) || 0; return y; });
        try { await J.api('items.guardarBase', { items: l }); await J.cargarInicio(); J.aviso('Guardado', 'verde'); J.ir('#/admin/presupuesto'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Guardar presupuesto y cronograma'));
  };
  J.entrarVista = async (rol) => { sessionStorage.setItem('jerl_vista', rol); J.vistaComo = rol; location.hash = '#/inicio'; await J._arrancar(); };
})();
