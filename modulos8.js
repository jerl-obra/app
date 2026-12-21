/* v1.6 · CONTRACTUAL (contrato, otrosíes, pólizas, permisos, SECOP), CORRESPONDENCIA (oficios), PAGOS Y RETENCIONES, CIERRE DEL PROYECTO
   y SEGUIMIENTO DE INTERVENTORÍA (lo que reporta el contratista contra lo que verifica la interventoría). */
(function () {
  'use strict';
  const J = window.JERL, { el, esc, fechaCO } = J;
  const leerArchivo = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });
  const chipDias = (d, txt) => el('span', { class: 'chip ' + (d === null || d === undefined ? '' : d < 0 ? 'bad' : d <= 30 ? 'warn' : 'ok') }, txt || (d === null || d === undefined ? '—' : d < 0 ? 'Vencido hace ' + (-d) + ' d' : 'Faltan ' + d + ' d'));
  const kv = filas => el('table', { class: 'tdatos' }, filas.map(f => el('tr', {}, el('td', {}, f[0]), el('td', {}, el('b', {}, f[1] === undefined || f[1] === null || f[1] === '' ? '—' : String(f[1]))))));
  /** Soportes de un registro (PDF, foto o escaneo del documento firmado). */
  J.panelSoportes = (reg, modulo, titulo, ayuda) => {
    const caja = el('div', { class: 'card' });
    const pintar = async () => {
      const fotos = (await J.api('fotos.listar', { registroId: reg.id }, { silencio: true })).fotos;
      caja.innerHTML = ''; caja.append(el('h2', {}, (titulo || 'Soportes') + ' · ' + fotos.length), el('p', { class: 'ayuda' }, ayuda || 'Suba el documento firmado (PDF, escaneo o foto). Queda en la carpeta TRD que le corresponde.'),
        el('div', { class: 'chips' }, fotos.length ? fotos.map(f => el('a', { class: 'chip', href: f.url, target: '_blank', rel: 'noopener' }, f.consecutivo + ' · ' + (/\.pdf$/i.test(f.nombre) ? 'PDF' : /\.xlsx?$/i.test(f.nombre) ? 'Excel' : 'Imagen'))) : el('span', { class: 'chip warn' }, 'Sin soportes')));
      if (J.puede(modulo, 'R') && !J.vistaComo && reg.estado !== 'Anulado') caja.append(J.botonesSoporte(async a => { try { await J.subirSoporte(a, modulo, reg.id, (titulo || 'Soporte') + ' ' + (reg.consecutivo || '')); J.aviso('Soporte guardado.', 'verde'); pintar(); } catch (e) { J.aviso(e.message, 'rojo'); } }, { multiple: true }));
    };
    pintar(); return caja;
  };
  const botonSecop = (reg, modulo, publica) => !publica ? '' : el('button', { class: 'btn sec', onclick: async () => {
    const s = (reg.datos || {}).secop || {}, d = { estado: s.estado || 'Pendiente', fecha: s.fecha || J.hoy(), motivo: s.motivo || '' };
    const ok = await J.modal('Estado en SECOP II', el('div', { class: 'form' }, el('p', { class: 'ayuda' }, 'La app no sube a SECOP: lleva el control. Pólizas, actas de pago e informes se suben a SECOP y los jurídicos de la entidad los aprueban o los rechazan allí.'),
      J.campo('Estado', J.sel(['Pendiente', 'Subida', 'Aprobada', 'Rechazada'], d.estado, v => d.estado = v), 'Pendiente = falta subirla · Subida = ya está en SECOP esperando revisión · Aprobada / Rechazada = lo que dijo la entidad.'),
      J.campo('Fecha', J.inp('date', d.fecha, v => d.fecha = v)), J.campo('Motivo del rechazo (si lo rechazaron)', J.inp('text', d.motivo, v => d.motivo = v))),
      [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Guardar', v: async () => { try { await J.api('secop.marcar', Object.assign({ id: reg.id }, d)); J.aviso('Estado SECOP guardado.', 'verde'); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
    if (ok) J.ir(location.hash);
  } }, 'SECOP: ' + (((reg.datos || {}).secop || {}).estado || 'sin marcar'));

  /* ======================= CONTRACTUAL ======================= */
  const SUB = { adjudicacion: 'Adjudicación', contrato: 'Contrato', inicio: 'Acta de inicio', otrosi: 'Otrosí (prórroga, adición o modificación)', suspension: 'Acta de suspensión', reinicio: 'Acta de reinicio', recibo: 'Acta de recibo final', liquidacion: 'Acta de liquidación' };
  const AMPAROS = ['Cumplimiento', 'Buen manejo y correcta inversión del anticipo', 'Estabilidad y calidad de la obra', 'Pago de salarios, prestaciones sociales e indemnizaciones', 'Calidad del servicio', 'Calidad y correcto funcionamiento de los bienes', 'Responsabilidad civil extracontractual', 'Otro'];
  const TIPOS_PERMISO = ['Licencia de construcción', 'Licencia de urbanismo', 'Disposición de RCD', 'Aprovechamiento forestal', 'Aprobación del proyecto', 'Otro'];
  const parteActual = () => J.st.config.proyecto.tipo === 'Interventoría' ? (sessionStorage.getItem('jerl_parte') || 'Propio') : 'Propio';
  J.PANTALLAS.contractual = async (m, pest, id) => {
    pest = pest || 'estado';
    if (['contrato', 'poliza', 'permiso', 'nuevo'].includes(pest)) return formContractual(m, pest, id);
    const r = await J.api('contrato.estado', {}, { texto: 'Revisando el contrato…' }), interv = r.tipo === 'Interventoría', parte = parteActual(), e = parte === 'Propio' ? r.propio : r.obra;
    m.append(J.titulo('Contractual y pólizas'), el('p', { class: 'ayuda' }, 'La vida del contrato: adjudicación, contrato, acta de inicio, otrosíes (prórrogas, adiciones o modificaciones), suspensiones y reinicios, recibo y liquidación. Cada acta de inicio, otrosí, suspensión, reinicio o recibo crea la tarea de actualizar las pólizas, y la app avisa a todos los del proyecto hasta que se registre la póliza actualizada. Los permisos y licencias llevan su vigencia y la app avisa un mes antes y cada día.'));
    if (interv) m.append(el('div', { class: 'card fila-in' }, J.campo('Contrato que está viendo', J.sel([{ v: 'Propio', t: 'Contrato de interventoría (el de JERL)' }, { v: 'Obra supervisada', t: 'Contrato de obra que se supervisa' }], parte, v => { sessionStorage.setItem('jerl_parte', v); J.ir(location.hash); }),
      'En interventoría se lleva la vida de los dos contratos: el propio y el de obra que se supervisa (sus pólizas incluyen la de responsabilidad civil extracontractual).')));
    const P = [['estado', 'Contrato'], ['polizas', 'Pólizas'], ['permisos', 'Permisos y licencias']].concat(r.publica ? [['secop', 'SECOP II']] : []).concat([['formatos', 'Formatos']]);
    m.append(el('div', { class: 'pestanas' }, P.map(([k, t]) => el('a', { href: '#/contractual/' + k, class: k === pest ? 'activo' : '' }, t))));
    const c = el('div', { class: 'card' }); m.append(c);
    const puede = J.puede('contractual', 'R') && !J.vistaComo;
    if (pest === 'estado') {
      c.append(el('h2', {}, parte === 'Propio' ? (interv ? 'Contrato de interventoría' : 'Contrato') : 'Contrato de obra supervisado'));
      if (!e.contrato) c.append(el('p', { class: 'chip warn' }, 'El contrato aún no está registrado. Regístrelo con "+ Registrar documento contractual → Contrato".'));
      else c.append(kv([['Número', e.contrato.numero], ['Objeto', e.contrato.objeto], ['Valor inicial', J.money(e.contrato.valor)], ['Adiciones', e.adiciones.length + ' · ' + J.money(e.adiciones.reduce((s, a) => s + a.valor, 0))], ['Valor total', J.money(e.valorTotal)],
        ['Plazo inicial', e.contrato.dias + ' días'], ['Prórrogas', e.prorrogas.length + ' · ' + e.prorrogas.reduce((s, a) => s + a.dias, 0) + ' días'], ['Días suspendido', e.diasSuspendido + (e.suspendidoDesde ? ' (suspendido desde el ' + fechaCO(e.suspendidoDesde) + ')' : '')],
        ['Fecha de inicio (acta de inicio)', fechaCO(e.inicio)], ['Fecha de terminación', fechaCO(e.fin)], ['Días para terminar', e.diasParaFin === null ? '—' : e.diasParaFin]]));
      if (puede) c.append(el('div', { class: 'barra' }, el('b', {}, '+ Registrar documento contractual: '), Object.keys(SUB).map(k => el('a', { class: 'btn mini sec', href: '#/contractual/nuevo/' + k }, SUB[k]))));
      c.append(el('h3', {}, 'Línea de tiempo'), J.tabla([{ t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Documento', f: x => x.nombre }, { t: 'No.', k: 'consecutivo' }, { t: 'Detalle', f: x => [x.datos.numero, x.datos.valorAdicion ? 'Adición ' + J.money(x.datos.valorAdicion) : '', x.datos.diasProrroga ? 'Prórroga ' + x.datos.diasProrroga + ' d' : '', x.datos.descripcion].filter(Boolean).join(' · ') }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
        e.eventos, { click: x => J.ir('#/contractual/contrato/' + x.id), vacio: 'Sin documentos contractuales registrados.' }));
    }
    if (pest === 'polizas') {
      const pend = e.tareasPoliza.filter(t => !t.hecha);
      if (pend.length) c.append(el('div', { class: 'card aviso-in' }, el('b', {}, 'Pólizas por actualizar:'), el('ul', {}, pend.map(t => el('li', {}, t.evento + ' del ' + fechaCO(t.fecha) + ' → registre la póliza actualizada y elija este evento.')))));
      c.append(el('h2', {}, 'Amparos vigentes'), el('p', { class: 'ayuda' }, 'Alarma a 30, 15 y 5 días del vencimiento (y cada día desde los 5) para todos los del proyecto. La interventoría saca solo la póliza de cumplimiento (con sus amparos); la obra, además, la de responsabilidad civil extracontractual.'),
        J.tabla([{ t: 'Amparo', k: 'amparo' }, { t: 'Póliza', f: x => x.poliza + ' (anexo ' + x.anexo + ')' }, { t: 'Aseguradora', k: 'aseguradora' }, { t: 'Valor', f: x => J.money(x.valor), c: 'num' }, { t: 'Desde', f: x => fechaCO(x.desde) }, { t: 'Hasta', f: x => fechaCO(x.hasta) }, { t: 'Vence', f: x => chipDias(x.dias) }],
          e.amparosVigentes, { click: x => J.ir('#/contractual/poliza/' + x.id), vacio: 'Sin pólizas registradas.' }));
      if (puede) c.append(el('a', { class: 'btn', href: '#/contractual/poliza/nuevo' }, '+ Registrar póliza o anexo'));
      c.append(el('h3', {}, 'Todas las pólizas y anexos'), J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Póliza', f: x => x.datos.numero }, { t: 'Anexo', f: x => x.datos.anexo }, { t: 'Aseguradora', f: x => x.datos.aseguradora }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
        e.polizas, { click: x => J.ir('#/contractual/poliza/' + x.id) }));
    }
    if (pest === 'permisos') {
      c.append(el('h2', {}, 'Permisos y licencias'), el('p', { class: 'ayuda' }, 'Licencias de construcción o urbanismo, permiso del sitio de disposición de RCD, aprovechamiento forestal, aprobaciones del proyecto u otros. Cada uno con fecha de inicio y fin de vigencia: la app avisa un mes antes y cada día, para que se gestione y se cargue el nuevo.'),
        J.tabla([{ t: 'Tipo', k: 'tipo' }, { t: 'Número', k: 'numero' }, { t: 'Entidad', k: 'entidad' }, { t: 'Desde', f: x => fechaCO(x.desde) }, { t: 'Hasta', f: x => fechaCO(x.hasta) }, { t: 'Vence', f: x => chipDias(x.dias) }], r.propio.permisos, { click: x => J.ir('#/contractual/permiso/' + x.id), vacio: 'Sin permisos registrados.' }));
      if (puede) c.append(el('a', { class: 'btn', href: '#/contractual/permiso/nuevo' }, '+ Registrar permiso o licencia'));
    }
    if (pest === 'secop') {
      c.append(el('h2', {}, 'Control de SECOP II'), el('p', { class: 'ayuda' }, 'Pólizas, actas de pago e informes se suben a SECOP; la entidad los aprueba o los rechaza allí. Marque en cada documento su estado; la app avisa lo pendiente y lo rechazado.'));
      const lst = e.polizas.map(x => ({ id: x.id, t: 'Póliza ' + x.datos.numero + ' anexo ' + x.datos.anexo, s: (x.datos.secop || {}), ruta: '#/contractual/poliza/' + x.id }))
        .concat(e.eventos.map(x => ({ id: x.id, t: x.nombre + ' ' + x.consecutivo, s: (x.datos.secop || {}), ruta: '#/contractual/contrato/' + x.id })));
      if (J.puede('pagos', 'V')) { const pg = await J.api('pagos.resumen', {}, { silencio: true }).catch(() => ({ pagos: [] })); pg.pagos.forEach(x => lst.push({ id: x.id, t: 'Orden de pago ' + x.consecutivo, s: x.datos.secop || {}, ruta: '#/pagos/' + x.id })); }
      if (J.puede('actas', 'V')) { const ac = await J.api('registros.listar', { tipo: 'acta' }, { silencio: true, sinRango: true }).catch(() => ({ registros: [] })); ac.registros.forEach(x => lst.push({ id: x.id, t: x.consecutivo, s: (x.datos || {}).secop || {}, ruta: '#/actas/' + x.id })); }
      c.append(J.tabla([{ t: 'Documento', f: x => el('a', { href: x.ruta }, x.t) }, { t: 'Estado SECOP', f: x => el('span', { class: 'chip ' + (x.s.estado === 'Aprobada' ? 'ok' : x.s.estado === 'Rechazada' ? 'bad' : 'warn') }, x.s.estado || 'Sin marcar') }, { t: 'Fecha', f: x => fechaCO(x.s.fecha) }, { t: 'Motivo', f: x => x.s.motivo || '' }], lst, { vacio: 'Sin documentos.' }),
        el('p', { class: 'ayuda' }, 'Para cambiar el estado abra el documento y use el botón "SECOP".'));
    }
    if (pest === 'formatos') { c.append(el('p', {}, 'Formatos JERL contractuales:'), el('a', { class: 'btn', href: '#/formatos/contractual/entrega_doc_previos' }, 'Entrega de documentos previos a la iniciación de la obra')); }
  };
  async function formContractual(m, tipo, id) {
    let reg = null, flujo = null, subtipo = '';
    if (tipo === 'nuevo') { subtipo = id; tipo = 'contrato'; id = 'nuevo'; }
    if (id && id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; subtipo = reg.subtipo; }
    const est = await J.api('contrato.estado', {}, { silencio: true }), parte = reg ? ((reg.datos || {}).parte || 'Propio') : parteActual(), e = parte === 'Propio' ? est.propio : est.obra;
    const ro = J.soloLectura(reg, 'contractual'), d = JSON.parse(JSON.stringify(reg ? reg.datos : { fecha: J.hoy(), parte, amparos: [{ amparo: 'Cumplimiento', valor: '', desde: '', hasta: '' }] }));
    const titulo = tipo === 'contrato' ? (SUB[subtipo] || 'Documento contractual') : tipo === 'poliza' ? 'Póliza o anexo' : 'Permiso o licencia';
    m.append(J.titulo(titulo + (reg ? ' ' + reg.consecutivo : ''), reg ? J.chipEstado(reg.estado) : el('span', { class: 'chip' }, 'Nuevo'), el('a', { class: 'btn sec', href: '#/contractual/' + (tipo === 'poliza' ? 'polizas' : tipo === 'permiso' ? 'permisos' : 'estado') }, 'Volver')));
    if (est.tipo === 'Interventoría') m.append(el('p', { class: 'chip warn' }, parte === 'Propio' ? 'Contrato de interventoría (propio)' : 'Contrato de obra supervisado'));
    const f = el('div', { class: 'card form' }), C = (k, l, t, ay, at) => J.campo(l, J.inp(t || 'text', d[k], v => d[k] = v, Object.assign({ disabled: ro, step: 'any' }, at || {})), ay);
    const pintar = () => {
      f.innerHTML = '';
      if (tipo === 'contrato') {
        f.append(C('fecha', 'Fecha del documento', 'date', 'Fecha en que se firmó o expidió.'));
        if (['contrato', 'otrosi', 'adjudicacion', 'liquidacion'].includes(subtipo)) f.append(C('numero', subtipo === 'adjudicacion' ? 'Número del acto de adjudicación' : 'Número', 'text'));
        if (subtipo === 'contrato') f.append(C('objeto', 'Objeto del contrato', 'text', 'Tal como está en el contrato.'), el('div', { class: 'fila-in' }, C('contratante', 'Contratante', 'text', 'Entidad o persona que contrata.'), C('nitContratante', 'NIT del contratante', 'text')),
          el('div', { class: 'fila-in' }, C('contratista', 'Contratista', 'text', 'Quien ejecuta: JERL, el consorcio o, en interventoría, el contratista de obra supervisado.'), C('nitContratista', 'NIT del contratista', 'text'), C('rlContratista', 'Representante legal del contratista', 'text')),
          C('numeroSecop', 'N° del contrato en SECOP II (si es público)', 'text', 'Sale en el informe semanal. Déjelo vacío si es privado.'), el('div', { class: 'fila-in' }, C('valor', 'Valor del contrato', 'number', 'En pesos, sin puntos.'), C('dias', 'Plazo (días calendario)', 'number', 'El plazo empieza a contar con el acta de inicio.')));
        if (subtipo === 'otrosi') f.append(J.campo('Clase de otrosí', J.sel(['Prórroga', 'Adición', 'Prórroga y adición', 'Modificación'], d.clase || 'Prórroga', v => d.clase = v), 'Prórroga = más plazo · Adición = más recursos · Modificación = otro cambio acordado (forma de pago, cláusulas…).'),
          el('div', { class: 'fila-in' }, C('valorAdicion', 'Valor de la adición', 'number', 'Vacío o 0 si no hay adición.'), C('diasProrroga', 'Días de prórroga', 'number', 'Vacío o 0 si no hay prórroga.')));
        if (subtipo === 'suspension') f.append(C('motivo', 'Motivo de la suspensión', 'text', 'Las suspensiones no son otrosíes: son actas. Al reiniciar, registre el acta de reinicio para que la app recalcule la fecha de terminación.'));
        f.append(J.campo('Descripción / observaciones', el('textarea', { rows: 3, disabled: ro, oninput: ev => d.descripcion = ev.target.value }, d.descripcion || '')));
        if (['inicio', 'otrosi', 'suspension', 'reinicio', 'recibo', 'contrato'].includes(subtipo)) f.append(el('p', { class: 'chip warn' }, 'Al guardar, queda la tarea de actualizar las pólizas por este documento (alarma a todos hasta que se registre la póliza actualizada).'));
      }
      if (tipo === 'poliza') {
        const evs = (e.tareasPoliza || []).map(t => ({ v: t.id, t: t.evento + ' (' + fechaCO(t.fecha) + ')' + (t.hecha ? ' – ya tiene póliza' : '') }));
        f.append(el('div', { class: 'fila-in' }, C('aseguradora', 'Aseguradora'), C('numero', 'Número de póliza'), C('anexo', 'Anexo No.', 'number', 'Anexo 0 = la que se expide con el contrato · 1 = la actualizada por el acta de inicio · 2 y siguientes = por cada modificación.')),
          el('div', { class: 'fila-in' }, C('fecha', 'Fecha de expedición', 'date'), J.campo('Documento que la origina', J.sel([{ v: '', t: '— Elija —' }].concat(evs), d.eventoId || '', v => d.eventoId = v), 'Contrato, acta de inicio, otrosí, suspensión, reinicio o recibo final. Así la tarea de "actualizar pólizas" queda cumplida.')),
          el('h3', {}, 'Amparos'), el('p', { class: 'ayuda' }, 'Cada amparo con su valor y su vigencia (desde y hasta). La app avisa a 30, 15 y 5 días del vencimiento de cada amparo.'));
        d.amparos.forEach((a, i) => f.append(el('div', { class: 'fila' }, J.campo('Amparo', J.sel(AMPAROS, a.amparo, v => a.amparo = v)), J.campo('Valor asegurado', J.inp('number', a.valor, v => a.valor = v, { disabled: ro })),
          J.campo('Desde', J.inp('date', a.desde, v => a.desde = v, { disabled: ro })), J.campo('Hasta', J.inp('date', a.hasta, v => a.hasta = v, { disabled: ro })), !ro ? el('button', { class: 'btn-x', onclick: () => { d.amparos.splice(i, 1); pintar(); } }, '×') : '')));
        if (!ro) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.amparos.push({ amparo: 'Cumplimiento', valor: '', desde: '', hasta: '' }); pintar(); } }, '+ Amparo'));
      }
      if (tipo === 'permiso') f.append(J.campo('Tipo', J.sel(TIPOS_PERMISO, d.tipoPermiso || '', v => d.tipoPermiso = v), 'Licencia de construcción o urbanismo (curaduría), disposición de RCD (sitio autorizado), aprovechamiento forestal (autoridad ambiental), aprobación del proyecto u otro.'),
        el('div', { class: 'fila-in' }, C('entidad', 'Entidad que lo expide'), C('numero', 'Número o resolución')), el('div', { class: 'fila-in' }, C('desde', 'Vigente desde', 'date'), C('hasta', 'Vigente hasta', 'date', 'La app avisa un mes antes y cada día hasta que se registre el nuevo.')),
        J.campo('Descripción', el('textarea', { rows: 2, disabled: ro, oninput: ev => d.descripcion = ev.target.value }, d.descripcion || '')));
    };
    pintar(); m.append(f);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo, subtipo, fecha: d.fecha || d.desde || J.hoy(), datos: d } }, { texto: 'Guardando…' }); J.aviso('Guardado. Suba el soporte firmado.', 'verde'); J.ir('#/contractual/' + tipo + '/' + r.registro.id); } catch (er) { J.aviso(er.message, 'rojo'); }
    } }, reg ? 'Guardar cambios' : 'Guardar'), J.botonEliminarBorrador(reg, '#/contractual')));
    if (!reg) return;
    m.append(J.panelSoportes(reg, 'contractual', 'Soporte del documento', 'Suba el documento firmado o la póliza (PDF o escaneo). Queda en su carpeta TRD (' + (tipo === 'poliza' ? 'Pólizas' : tipo === 'permiso' ? 'Permisos y licencias' : 'Contractual') + ').'));
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash)));
    m.append(el('div', { class: 'barra' }, botonSecop(reg, 'contractual', est.publica), J.st.yo.rol === 'Administrador' || (J.puede('contractual', 'A') && !Object.keys(reg.firmas || {}).length) ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/contractual') }, 'Anular') : ''));
  }

  /* ======================= CORRESPONDENCIA ======================= */
  const AREAS = ['Técnica', 'SST', 'Administrativa y financiera', 'Social', 'Ambiental', 'Calidad', 'Dirección', 'Jurídica', 'Programación'];
  const diasHabiles = (desde, n) => { const fest = (J.st.config.festivos || []).map(f => f.fecha); let x = new Date(desde + 'T12:00:00'), k = 0; while (k < n) { x.setDate(x.getDate() + 1); const s = x.toISOString().slice(0, 10); if (x.getDay() !== 0 && x.getDay() !== 6 && !fest.includes(s)) k++; } return x.toISOString().slice(0, 10); };
  J.PANTALLAS.correspondencia = async (m, pest, id) => {
    pest = pest || 'enviados';
    if ((pest === 'enviado' || pest === 'recibido') && id) return formOficio(m, pest, id);
    const r = await J.api('correspondencia.control', {}, { texto: 'Reuniendo la correspondencia…' }), puede = J.puede('correspondencia', 'R') && !J.vistaComo;
    m.append(J.titulo('Correspondencia', puede ? el('a', { class: 'btn', href: '#/correspondencia/enviado/nuevo' }, '+ Nuevo oficio') : '', puede ? el('a', { class: 'btn sec', href: '#/correspondencia/recibido/nuevo' }, '+ Registrar recibido') : '',
      el('button', { class: 'btn sec', onclick: async () => { try { const x = await J.api('excel.correspondencia', Object.assign({ logo: J.logoDataUrl }, J.rangoActivo() ? { desde: J.rango.desde, hasta: J.rango.hasta } : {}), { texto: 'Armando el control de correspondencia…' }); J.descargar(x.xlsx); if (x.pdf) J.descargar(x.pdf); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Control de correspondencia (Excel)')));
    m.append(el('p', { class: 'ayuda' }, 'Oficios enviados: cualquier área redacta → la Ing. Residente (o Dirección) revisa y filtra → el representante legal firma (nadie más firma por él) → el apoyo administrativo lo envía desde el correo oficial y registra el radicado. Recibidos: el apoyo administrativo (o el residente) lo registra y lo asigna al área que debe revisar y responder, con fecha límite; la app avisa antes de que venza. Derechos de petición y PQRS llevan su control de términos.'));
    m.append(el('div', { class: 'pestanas' }, [['enviados', 'Enviados'], ['recibidos', 'Recibidos'], ['pedidos', 'Pedidos al contratista']].map(([k, t]) => el('a', { href: '#/correspondencia/' + k, class: k === pest ? 'activo' : '' }, t))));
    const env = r.oficios.filter(o => o.tipo === 'oficio'), rec = r.oficios.filter(o => o.tipo === 'oficiorec');
    if (pest === 'enviados') m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Para', f: x => x.datos.destinatario }, { t: 'Asunto', f: x => x.datos.asunto }, { t: 'Área', f: x => x.datos.area || '' }, { t: 'Radicado', f: x => x.datos.radicado || '' }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
      env, { click: x => J.ir('#/correspondencia/enviado/' + x.id), vacio: 'Sin oficios enviados.' }));
    if (pest === 'recibidos') m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Recibido', f: x => fechaCO(x.fecha) }, { t: 'De', f: x => x.datos.remitente }, { t: 'Asunto', f: x => (x.datos.pqrs ? '[PQRS] ' : '') + x.datos.asunto }, { t: 'Área', f: x => x.datos.areaAsignada },
      { t: 'Responder antes de', f: x => x.estado === 'Respondido' ? 'Respondido' : x.datos.plazoRespuesta ? el('span', {}, fechaCO(x.datos.plazoRespuesta) + ' ', chipDias(x.diasRespuesta)) : 'No requiere' }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
      rec, { click: x => J.ir('#/correspondencia/recibido/' + x.id), vacio: 'Sin oficios recibidos.' }));
    if (pest === 'pedidos') { const p = env.filter(o => o.datos.solicitaDocs);
      m.append(el('p', { class: 'ayuda' }, 'Documentos que se le pidieron al contratista por oficio, con su plazo. La app avisa el día del plazo y cada 3 días después hasta que se marque como entregado.'),
        J.tabla([{ t: 'Oficio', k: 'consecutivo' }, { t: 'Qué se pidió', f: x => x.datos.queSePide || x.datos.asunto }, { t: 'Plazo', f: x => fechaCO(x.datos.plazoEntrega) }, { t: 'Estado', f: x => x.datos.entregado ? el('span', { class: 'chip ok' }, 'Entregado ' + fechaCO(x.datos.fechaEntrega)) : chipDias(x.diasEntrega) },
          { t: '', f: x => puede ? el('button', { class: 'btn mini sec', onclick: async ev => { ev.stopPropagation(); const nota = x.datos.entregado ? '' : await J.preguntar('Marcar como entregado', 'Qué entregó el contratista (opcional)', 'Clasifique lo recibido en su carpeta TRD desde Documentos → Repositorio.'); if (nota === null && !x.datos.entregado) return;
            try { await J.api('oficio.entregado', { id: x.id, entregado: !x.datos.entregado, nota: nota || '' }); J.ir('#/correspondencia/pedidos'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, x.datos.entregado ? 'Reabrir' : 'Marcar entregado') : '' }], p, { click: x => J.ir('#/correspondencia/enviado/' + x.id), vacio: 'No hay documentos pedidos al contratista.' })); }
  };
  async function formOficio(m, clase, id) {
    const tipo = clase === 'enviado' ? 'oficio' : 'oficiorec'; let reg = null, flujo = null;
    if (id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    const ro = J.soloLectura(reg, 'correspondencia'), pr = J.st.config.proyecto;
    const bk = J.borrador({ tipo: tipo, id: reg && reg.id, titulo: reg ? 'Oficio ' + reg.consecutivo : (tipo === 'oficio' ? 'Nuevo oficio' : 'Oficio recibido') });
    const d = bk.inicial(JSON.parse(JSON.stringify(reg ? reg.datos : (tipo === 'oficio' ? { fecha: J.hoy(), area: 'Técnica' } : { fechaRecibido: J.hoy(), requiereRespuesta: 'Sí' }))));
    m.append(J.titulo(tipo === 'oficio' ? (reg ? 'Oficio ' + reg.consecutivo : 'Nuevo oficio') : (reg ? 'Oficio recibido ' + reg.consecutivo : 'Registrar oficio recibido'), reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/correspondencia/' + (tipo === 'oficio' ? 'enviados' : 'recibidos') }, 'Volver')));
    const zonaB = el('div', {}); m.append(zonaB);
    const f = el('div', { class: 'card form' }), C = (k, l, t, ay) => J.campo(l, J.inp(t || 'text', d[k], v => d[k] = v, { disabled: ro }), ay);
    let recibidos = [];
    if (tipo === 'oficio') { try { recibidos = (await J.api('correspondencia.control', {}, { silencio: true, sinRango: true })).oficios.filter(o => o.tipo === 'oficiorec'); } catch (e) { } }
    const pintar = () => {
      f.innerHTML = '';
      if (tipo === 'oficio') f.append(el('div', { class: 'fila-in' }, C('fecha', 'Fecha', 'date'), J.campo('Área que redacta', J.sel(AREAS, d.area, v => d.area = v), 'El oficio lo puede redactar cualquier área; siempre lo revisa la Ing. Residente (o Dirección) y lo firma el representante legal.')),
        el('div', { class: 'fila-in' }, C('destinatario', 'Destinatario (nombre)'), C('cargoEntidad', 'Cargo y entidad del destinatario')), C('asunto', 'Asunto', 'text', 'Corto y claro: sale en el control de correspondencia.'),
        J.campo('Texto del oficio', el('textarea', { rows: 9, disabled: ro, oninput: ev => d.cuerpo = ev.target.value }, d.cuerpo || ''), 'Escriba el cuerpo del oficio. El encabezado (JERL, ciudad, fecha, número) y la firma se ponen solos al descargarlo.'),
        C('anexos', 'Anexos', 'text', 'Qué se adjunta (si aplica).'),
        J.campo('Responde al oficio recibido', J.sel([{ v: '', t: 'No responde a ninguno' }].concat(recibidos.map(o => ({ v: o.id, t: o.consecutivo + ' · ' + (o.datos.remitente || '') + ' · ' + (o.datos.asunto || '') }))), d.respondeA || '', v => d.respondeA = v), 'Si es la respuesta a un oficio recibido, elíjalo: al enviarlo, ese queda como respondido.'),
        el('label', { class: 'chkl' }, el('input', { type: 'checkbox', checked: !!d.solicitaDocs, disabled: ro, onchange: ev => { d.solicitaDocs = ev.target.checked; pintar(); } }), ' Este oficio pide documentos al contratista (control de entrega con alarma)'),
        d.solicitaDocs ? el('div', { class: 'fila-in' }, C('queSePide', 'Qué documentos se piden'), C('plazoEntrega', 'Plazo de entrega', 'date', 'La app avisa ese día y cada 3 días después hasta que se marque como entregado.')) : '');
      else f.append(el('div', { class: 'fila-in' }, C('fechaRecibido', 'Fecha de recibido', 'date'), C('radicado', 'Radicado o referencia del remitente')), el('div', { class: 'fila-in' }, C('remitente', 'Quién lo envía (nombre)'), C('entidad', 'Entidad o empresa')),
        C('asunto', 'Asunto'), J.campo('Resumen', el('textarea', { rows: 3, disabled: ro, oninput: ev => d.resumen = ev.target.value }, d.resumen || '')),
        el('label', { class: 'chkl' }, el('input', { type: 'checkbox', checked: !!d.pqrs, disabled: ro, onchange: ev => { d.pqrs = ev.target.checked; if (d.pqrs && !d.plazoRespuesta) d.plazoRespuesta = diasHabiles(d.fechaRecibido || J.hoy(), 15); pintar(); } }), ' Es un derecho de petición, queja, reclamo o PQRS (plazo sugerido: 15 días hábiles)'),
        el('label', { class: 'chkl' }, el('input', { type: 'checkbox', checked: !!d.entesControl, disabled: ro, onchange: ev => d.entesControl = ev.target.checked }), ' Es un requerimiento de un ente de control (Contraloría, Procuraduría, veedurías)'),
        el('div', { class: 'fila-in' }, J.campo('Área que debe revisar y responder', J.sel([''].concat(AREAS), d.areaAsignada || '', v => d.areaAsignada = v)), J.campo('Responsable', J.sel([''].concat((J.st.usuarios || []).map(u => u.nombre)), d.responsable || '', v => d.responsable = v), 'Persona del área que atiende el oficio.')),
        el('div', { class: 'fila-in' }, J.campo('¿Requiere respuesta?', J.sel(['Sí', 'No'], d.requiereRespuesta || 'Sí', v => { d.requiereRespuesta = v; pintar(); })), d.requiereRespuesta === 'No' ? '' : C('plazoRespuesta', 'Responder antes de', 'date', 'La app avisa desde 3 días antes y cuando se vence.')));
    };
    pintar(); m.append(f);
    if (!ro) bk.vigilar(() => d, f, zonaB);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo, fecha: tipo === 'oficio' ? d.fecha : d.fechaRecibido, datos: d } }, { texto: 'Guardando…' }); bk.limpiar(); J.aviso('Guardado.', 'verde'); J.ir('#/correspondencia/' + clase + '/' + r.registro.id); } catch (e) { J.aviso(e.message, 'rojo'); }
    } }, reg ? 'Guardar cambios' : 'Guardar'), J.botonEliminarBorrador(reg, '#/correspondencia')));
    if (!reg) return;
    m.append(J.panelSoportes(reg, 'correspondencia', tipo === 'oficio' ? 'Oficio firmado y radicado' : 'Oficio recibido (PDF o escaneo)', tipo === 'oficio' ? 'Después de enviarlo, suba el oficio firmado y el comprobante de radicado.' : 'Suba el oficio tal como llegó.'));
    const antes = async (p) => {
      if (tipo === 'oficio' && p.clave === 'envio') { const x = { radicado: d.radicado || '', medio: d.medio || 'Correo electrónico', fechaEnvio: J.hoy() };
        const ok = await J.modal('Registrar el envío', el('div', { class: 'form' }, J.campo('Radicado', J.inp('text', x.radicado, v => x.radicado = v), 'Número de radicado o referencia del envío.'), J.campo('Medio', J.sel(['Correo electrónico', 'Físico', 'Plataforma de la entidad'], x.medio, v => x.medio = v)), J.campo('Fecha de envío', J.inp('date', x.fechaEnvio, v => x.fechaEnvio = v))),
          [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Continuar a la firma', v: true }]); if (!ok) return false; return Object.assign({}, d, x); }
      if (tipo === 'oficiorec' && p.clave === 'respondio') { const x = { respuesta: '' }; const ok = await J.modal('Respuesta', el('div', { class: 'form' }, J.campo('Cómo se respondió', J.inp('text', '', v => x.respuesta = v), 'Número del oficio de respuesta (si se envió por la app, al enviarlo queda solo) o nota de por qué se archiva sin respuesta.')), [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Continuar', v: true }]);
        if (!ok) return false; return Object.assign({}, d, x); }
      return null;
    };
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash), antes));
    if (tipo === 'oficio') m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: () => docOficio(reg.id, 'pdf').catch(e => J.aviso(e.message, 'rojo')) }, 'Descargar oficio (PDF)'), el('button', { class: 'btn sec', onclick: () => docOficio(reg.id, 'docx').catch(e => J.aviso(e.message, 'rojo')) }, 'Word (editable)'),
      J.st.yo.rol === 'Administrador' ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/correspondencia') }, 'Anular') : ''));
  }
  async function docOficio(id, formato) {
    const g = await J.api('registros.obtener', { id, conFirmas: true }, { texto: 'Preparando el oficio…' }), r = g.registro, x = r.datos, pr = J.st.config.proyecto, fi = r.firmas || {};
    const img = k => fi[k] && g.registro.imagenesFirma[fi[k].firmaId] ? `<img data-firma src="${g.registro.imagenesFirma[fi[k].firmaId]}" style="height:46px"><br>` : '';
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:letter;margin:20mm}body{font-family:Arial;font-size:11pt;color:#1E2124}.mem{display:flex;align-items:center;gap:14px;border-bottom:2px solid #C8202A;padding-bottom:6px;margin-bottom:18px}.mem img{height:54px}.mem div{font-size:9pt;color:#4A4F55}p{line-height:1.45}.peq{font-size:8.5pt;color:#4A4F55}</style></head><body>
      <div class="mem"><img src="${J.logoDataUrl}"><div><b>JAVIER EDUARDO ROSERO LONDOÑO</b><br>INGENIERO CIVIL<br>Email: jeroserol@yahoo.com.ar · Dirección: manzana 13 casa 19 barrio corales, Pereira - Risaralda</div></div>
      <p>${esc(pr.ciudad || 'Pereira')}, ${fechaCO(x.fecha)}</p><p><b>${esc(r.consecutivo)}</b>${x.radicado ? ' · Radicado ' + esc(x.radicado) : ''}</p>
      <p>Señor(a)<br><b>${esc(x.destinatario || '')}</b><br>${esc(x.cargoEntidad || '')}</p><p><b>Asunto:</b> ${esc(x.asunto || '')}<br><b>Proyecto:</b> ${esc(pr.nombre || '')}${pr.contrato ? ' · Contrato ' + esc(pr.contrato) : ''}</p>
      <p>${esc(x.cuerpo || '').replace(/\n/g, '<br>')}</p>${x.anexos ? '<p><b>Anexos:</b> ' + esc(x.anexos) + '</p>' : ''}<p>Atentamente,</p>
      <p style="margin-top:28px">${img('firmo')}______________________________<br><b>${esc((fi.firmo || {}).nombre || pr.representanteLegal || 'Representante legal')}</b><br>Representante legal</p>
      <p class="peq">Redactó: ${esc((fi.redacto || {}).nombre || r.creadoPor)} (${esc(x.area || '')}) · Revisó: ${esc((fi.reviso || {}).nombre || 'pendiente')}${fi.envio ? ' · Envió: ' + esc(fi.envio.nombre) + ' (' + esc(x.medio || '') + ' ' + fechaCO(x.fechaEnvio) + ')' : ''}</p></body></html>`;
    await J.generarDoc('correspondencia', r, html, r.consecutivo + '_' + String(x.asunto || '').replace(/[^\wáéíóúñÁÉÍÓÚÑ]+/g, '_').slice(0, 40), formato);
  }

  /* ======================= PAGOS Y RETENCIONES ======================= */
  J.PANTALLAS.pagos = async (m, id) => {
    if (id) return formPago(m, id);
    const r = await J.api('pagos.resumen', {}, { texto: 'Revisando órdenes de pago…' }), puede = J.puede('pagos', 'R') && !J.vistaComo, aprueba = J.puede('pagos', 'A') && !J.vistaComo;
    m.append(J.titulo('Pagos y retenciones', puede ? el('a', { class: 'btn', href: '#/pagos/nuevo' }, '+ Orden de pago') : '', el('button', { class: 'btn sec', onclick: async () => { try { const x = await J.api('excel.financiero', { logo: J.logoDataUrl }, { texto: 'Armando la información financiera…' }); J.descargar(x.xlsx); if (x.pdf) J.descargar(x.pdf); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Información financiera (Excel)')));
    m.append(el('p', { class: 'ayuda' }, 'Cada vez que la entidad paga, descargue la orden de pago de su plataforma y regístrela aquí con las retenciones que aplicaron (estampillas, ICA, etc.). La app las compara con las pactadas en el contrato y muestra lo que se retuvo de más para solicitar la devolución. Todo lo económico lo revisa el Asistente administrativo.'));
    m.append(el('div', { class: 'kpis' }, el('div', { class: 'kpi' }, el('span', {}, 'Pagado (bruto)'), el('b', {}, J.money(r.totalBruto))), el('div', { class: 'kpi' }, el('span', {}, 'Recibido (neto)'), el('b', {}, J.money(r.totalNeto))),
      el('div', { class: 'kpi', style: 'border-left-color:' + (r.totalReclamar ? '#E8710A' : '#2E7D32') }, el('span', {}, 'Retenido de más (para reclamar)'), el('b', {}, J.money(r.totalReclamar)))));
    const pact = JSON.parse(JSON.stringify(r.pactadas || [])), zp = el('div', {});
    const pp = () => { zp.innerHTML = ''; pact.forEach((x, i) => zp.append(el('div', { class: 'fila' }, J.campo('Concepto', J.inp('text', x.concepto, v => x.concepto = v, { disabled: !aprueba })), J.campo('Porcentaje (%)', J.inp('number', x.porcentaje, v => x.porcentaje = v, { disabled: !aprueba, step: 'any' })), aprueba ? el('button', { class: 'btn-x', onclick: () => { pact.splice(i, 1); pp(); } }, '×') : ''))); };
    pp();
    m.append(el('div', { class: 'card' }, el('h2', {}, 'Retenciones pactadas en el contrato'), el('p', { class: 'ayuda' }, 'Tal como dicen las cláusulas del contrato (por ejemplo: ICA 1 %, estampilla pro desarrollo 2 %). Escriba el nombre igual en cada orden de pago para que la app las compare.'), zp,
      aprueba ? el('div', { class: 'barra' }, el('button', { class: 'btn sec mini', onclick: () => { pact.push({ concepto: '', porcentaje: '' }); pp(); } }, '+ Retención'), el('button', { class: 'btn', onclick: async () => { try { await J.api('pagos.pactadas', { pactadas: pact }); J.aviso('Guardadas.', 'verde'); J.ir('#/pagos'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Guardar retenciones pactadas')) : ''));
    m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Acta / cobro', f: x => x.datos.actaNo || '' }, { t: 'Bruto', f: x => J.money(x.datos.valorBruto), c: 'num' }, { t: 'Retenido', f: x => J.money(x.datos.totalRetenido), c: 'num' },
      { t: 'Neto', f: x => J.money(x.datos.valorNeto), c: 'num' }, { t: 'De más', f: x => x.aReclamar ? el('span', { class: 'chip warn' }, J.money(x.aReclamar)) : el('span', { class: 'chip ok' }, 'OK') }, { t: 'Estado', f: x => J.chipEstado(x.estado) }], r.pagos, { click: x => J.ir('#/pagos/' + x.id), vacio: 'Sin órdenes de pago.' }));
  };
  async function formPago(m, id) {
    let reg = null, flujo = null; if (id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    const res = await J.api('pagos.resumen', {}, { silencio: true }), pact = res.pactadas || [];
    const ro = J.soloLectura(reg, 'pagos'), d = JSON.parse(JSON.stringify(reg ? reg.datos : { fecha: J.hoy(), retenciones: pact.map(p => ({ concepto: p.concepto, porcentaje: p.porcentaje, valor: '' })) }));
    m.append(J.titulo(reg ? 'Orden de pago ' + reg.consecutivo : 'Nueva orden de pago', reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/pagos' }, 'Volver')));
    const f = el('div', { class: 'card form' }), tot = el('p', {}), C = (k, l, t, ay) => J.campo(l, J.inp(t || 'text', d[k], v => { d[k] = v; calc(); }, { disabled: ro, step: 'any' }), ay);
    const calc = () => { const b = Number(d.valorBruto || 0), ret = (d.retenciones || []).reduce((s, x) => s + (x.valor === '' || x.valor === undefined ? Math.round(b * Number(x.porcentaje || 0) / 100) : Number(x.valor)), 0); tot.innerHTML = ''; tot.append(el('b', {}, 'Retenido: ' + J.money(ret) + ' · Neto: ' + J.money(b - ret))); };
    const pintar = () => { f.innerHTML = '';
      f.append(el('div', { class: 'fila-in' }, C('fecha', 'Fecha de la orden de pago', 'date'), C('actaNo', 'Acta o cobro que se paga', 'text', 'Ej.: Acta 3, Acta de interventoría 2.'), C('mes', 'Mes / año', 'text'), C('facturaNo', 'Factura No.')),
        el('div', { class: 'fila-in' }, C('valorBasico', 'Valor básico', 'number'), C('valorIva', 'Valor IVA', 'number'), C('valorBruto', 'Valor bruto pagado', 'number', 'Valor total antes de retenciones.'), C('amortAnticipo', 'Amortización del anticipo', 'number', '0 si no hay anticipo.')),
        el('h3', {}, 'Retenciones aplicadas (según la orden de pago)'), el('p', { class: 'ayuda' }, 'Escriba el porcentaje; el valor se calcula solo (o escríbalo si la orden trae otro). Use el mismo nombre de la retención pactada.'),
        el('datalist', { id: 'dl-ret' }, pact.map(p => el('option', { value: p.concepto }))));
      (d.retenciones || []).forEach((x, i) => f.append(el('div', { class: 'fila' }, J.campo('Concepto', J.inp('text', x.concepto, v => x.concepto = v, { disabled: ro, list: 'dl-ret' })), J.campo('Porcentaje (%)', J.inp('number', x.porcentaje, v => { x.porcentaje = v; calc(); }, { disabled: ro, step: 'any' })),
        J.campo('Valor (opcional)', J.inp('number', x.valor, v => { x.valor = v; calc(); }, { disabled: ro, step: 'any' })), !ro ? el('button', { class: 'btn-x', onclick: () => { d.retenciones.splice(i, 1); pintar(); } }, '×') : '')));
      if (!ro) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.retenciones.push({ concepto: '', porcentaje: '', valor: '' }); pintar(); } }, '+ Retención'));
      f.append(tot, J.campo('Observaciones', el('textarea', { rows: 2, disabled: ro, oninput: ev => d.observaciones = ev.target.value }, d.observaciones || ''))); calc(); };
    pintar(); m.append(f);
    if (reg) { const x = res.pagos.find(p => p.id === reg.id); if (x && x.comparacion.length) m.append(el('div', { class: 'card' }, el('h2', {}, 'Comparación con lo pactado'), J.tabla([{ t: 'Retención', k: 'concepto' }, { t: 'Pactado', f: c => c.pactado + ' %' }, { t: 'Aplicado', f: c => c.aplicado + ' %' }, { t: 'Valor pactado', f: c => J.money(c.valorPactado), c: 'num' }, { t: 'Valor aplicado', f: c => J.money(c.valorAplicado), c: 'num' }, { t: 'Diferencia', f: c => c.diferencia > 0 ? el('span', { class: 'chip warn' }, '+' + J.money(c.diferencia) + ' para reclamar') : J.money(c.diferencia) }], x.comparacion),
      x.noPactadas.length ? el('p', { class: 'chip warn' }, 'Retenciones que no están en el contrato: ' + x.noPactadas.map(n => n.concepto + ' ' + J.money(n.valor)).join(', ')) : '')); }
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => { try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'pago', fecha: d.fecha, datos: d } }, { texto: 'Guardando…' }); J.aviso('Guardado. Suba la orden de pago.', 'verde'); J.ir('#/pagos/' + r.registro.id); } catch (e) { J.aviso(e.message, 'rojo'); } } }, reg ? 'Guardar cambios' : 'Guardar'), J.botonEliminarBorrador(reg, '#/pagos')));
    if (!reg) return;
    m.append(J.panelSoportes(reg, 'pagos', 'Orden de pago (soporte)', 'Suba la orden de pago descargada de la plataforma de la entidad.'), J.panelFlujo(reg, flujo, () => J.ir(location.hash)));
    const est = J.puede('contractual', 'V') ? await J.api('contrato.estado', {}, { silencio: true }).catch(() => ({})) : {};
    m.append(el('div', { class: 'barra' }, botonSecop(reg, 'pagos', est.publica), J.st.yo.rol === 'Administrador' ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/pagos') }, 'Anular') : ''));
  }

  /* ======================= CIERRE DEL PROYECTO ======================= */
  J.PANTALLAS.cierre = async (m) => {
    const r = await J.api('cierre.estado', {}, { texto: 'Revisando el cierre…' }), puede = J.puede('cierre', 'R') && !J.vistaComo;
    m.append(J.titulo('Cierre del proyecto'), el('p', { class: 'ayuda' }, 'Lo que debe quedar para cerrar ' + (r.tipo === 'Interventoría' ? 'la interventoría (primero se liquida la obra, después la interventoría)' : 'la obra') + ': actas de recibo y entrega, personal y proveedores a paz y salvo, seguridad social, pólizas actualizadas, registro fotográfico, liquidación, certificación y la revisión del archivo. Por pequeño que sea el proyecto, cada carpeta debe quedar alimentada con sus evidencias.'));
    m.append(el('div', { class: 'card' }, el('b', {}, 'Avance del cierre: ' + J.pct(r.avance) + ' de los ítems obligatorios cumplidos'), el('div', { class: 'barra-av', style: 'margin-top:6px' }, el('i', { style: 'width:' + Math.round(r.avance * 100) + '%' })), r.fin ? el('p', { class: 'ayuda' }, 'Fecha de terminación del contrato: ' + fechaCO(r.fin)) : ''));
    const col = { 'Cumplido': 'ok', 'Con soporte': 'warn', 'Pendiente': 'bad', 'No aplica': '' };
    r.items.forEach(it => m.append(el('div', { class: 'card', style: 'padding:10px' }, el('div', { class: 'fila-in', style: 'align-items:center' }, el('div', { style: 'flex:1;min-width:240px' }, el('b', {}, it.t + (it.opcional ? ' (si aplica)' : '')),
      el('div', { class: 'chips' }, el('span', { class: 'chip ' + (col[it.estado] || '') }, it.estado), it.n ? el('span', { class: 'chip' }, 'Carpeta TRD ' + it.n) : '', it.info ? el('span', { class: 'chip' }, it.info) : '', it.por ? el('span', { class: 'chip' }, it.estado + ' por ' + it.por + ' (' + fechaCO(it.fecha) + ')') : ''),
      it.obs ? el('div', { class: 'ayuda' }, it.obs) : '',
      it.soportes.length ? el('div', { class: 'chips' }, it.soportes.map(s => el('button', { class: 'chip', style: 'border:0;cursor:pointer', onclick: async () => { try { J.descargar(await J.api('documentos.descargar', { archivoId: s.archivoId }, { texto: 'Descargando…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, '📄 ' + s.nombre))) : '',
      it.formatos.length ? el('div', { class: 'chips' }, it.formatos.map(x => el('a', { class: 'chip', href: '#/formatos/cierre/' + it.formato + '/' + x.id }, x.consecutivo + ' · ' + x.estado))) : ''),
      el('div', { class: 'barra' }, puede && it.n ? el('button', { class: 'btn mini', onclick: () => cargarCierre(it) }, 'Cargar soporte') : '', it.formato && J.puede((window.ESQ_JERL[it.formato] || {}).modulo || 'cierre', 'R') && !J.vistaComo ? el('a', { class: 'btn mini sec', href: '#/formatos/' + window.ESQ_JERL[it.formato].modulo + '/' + it.formato + '/nuevo' }, 'Diligenciar formato') : '',
        puede ? el('button', { class: 'btn mini sec', onclick: () => marcar(it) }, 'Cambiar estado') : '')))));
    async function cargarCierre(it) {
      const d = { descripcion: it.t.slice(0, 60), fecha: J.hoy() }; let a = null;
      const ok = await J.modal('Cargar soporte', el('div', { class: 'form' }, el('p', { class: 'ayuda' }, it.t + ' · queda en la carpeta TRD ' + it.n + '.'), J.campo('Archivo', el('input', { type: 'file', onchange: e => a = e.target.files[0] }), 'PDF, foto o el que corresponda (máximo 8 MB).'),
        J.campo('Descripción corta', J.inp('text', d.descripcion, v => d.descripcion = v)), J.campo('Fecha del documento', J.inp('date', d.fecha, v => d.fecha = v))), [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Cargar', v: async () => {
        if (!a) { J.aviso('Elija el archivo.', 'naranja'); return false; } try { await J.api('documento.cargar', { n: it.n, archivo: await leerArchivo(a), nombre: a.name, mime: a.type, descripcion: d.descripcion, fecha: d.fecha, registroId: 'CIERRE:' + it.id }, { texto: 'Subiendo…' }); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
      if (ok) J.ir('#/cierre');
    }
    async function marcar(it) {
      const d = { estado: it.estado === 'Pendiente' ? 'Cumplido' : it.estado, obs: it.obs || '' };
      const ok = await J.modal('Estado del ítem de cierre', el('div', { class: 'form' }, el('p', {}, it.t), J.campo('Estado', J.sel(['Pendiente', 'Con soporte', 'Cumplido', 'No aplica'], d.estado, v => d.estado = v), 'Cumplido = revisado y completo (lo marca quien aprueba en Cierre) · No aplica = escriba por qué.'),
        J.campo('Observación', J.inp('text', d.obs, v => d.obs = v))), [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Guardar', v: async () => { try { await J.api('cierre.marcar', Object.assign({ id: it.id }, d)); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
      if (ok) J.ir('#/cierre');
    }
  };

  /* ======================= SEGUIMIENTO DE INTERVENTORÍA ======================= */
  const SEG = { verif_cantidades: ['Verificación de cantidades (mediciones)', 'Ítem', 'Cantidad que reporta el contratista', 'Cantidad que mide la interventoría'],
    verif_personal: ['Verificación de personal del contratista', 'Cargo', 'Personas que reporta el contratista', 'Personas verificadas en obra'],
    verif_equipos: ['Verificación de equipos del contratista', 'Equipo', 'Cantidad que reporta', 'Cantidad verificada en obra'],
    verif_calidad: ['Verificación de calidad y ensayos', 'Ensayo o material', 'Ensayos requeridos / reportados', 'Ensayos verificados'],
    verif_programacion: ['Verificación del avance programado', 'Ítem o actividad', '% de avance que reporta el contratista', '% de avance que verifica la interventoría'],
    verif_planes: ['Verificación de planes (SST, ambiental, social)', 'Aspecto del plan', 'Compromiso del plan (lo programado)', 'Lo cumplido (verificado)'] };
  J.PANTALLAS.seguimiento = async (m, sub, id) => {
    if (sub && id) return formSeg(m, sub, id);
    if (sub === 'comparativo' || !sub) {
      const r = await J.api('seguimiento.comparativo', {}, { texto: 'Armando el comparativo…' }), puede = J.puede('seguimiento', 'R') && !J.vistaComo;
      m.append(J.titulo('Seguimiento de interventoría', el('button', { class: 'btn sec', onclick: async () => { try { const x = await J.api('excel.comparativo', Object.assign({ logo: J.logoDataUrl }, J.rangoActivo() ? { desde: J.rango.desde, hasta: J.rango.hasta } : {}), { texto: 'Armando el comparativo en Excel…' }); J.descargar(x.xlsx); if (x.pdf) J.descargar(x.pdf); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Comparativo (Excel)')));
      m.append(el('p', { class: 'ayuda' }, 'La interventoría verifica lo que hace la obra con sus propias mediciones y revisiones: en cada verificación se escribe lo que reporta el contratista y lo que encontró la interventoría; la app calcula la diferencia y arma el comparativo. Si algo no cumple, cree una no conformidad (formato de reporte de hallazgos) para hacerle seguimiento. Como aún hay poca información, las verificaciones son generales y se irán ajustando.'));
      m.append(el('div', { class: 'kpis' }, el('div', { class: 'kpi', style: 'border-left-color:' + (r.ncAbiertas ? '#D32F2F' : '#2E7D32') }, el('span', {}, 'No conformidades abiertas'), el('b', {}, String(r.ncAbiertas)), el('small', {}, 'de ' + r.ncTotal + ' reportadas'))));
      m.append(el('div', { class: 'tarjetas' }, Object.keys(SEG).map(k => { const g = r.grupos[k]; return el('a', { class: 'tarjeta', href: '#/seguimiento/' + k + '/lista' }, el('b', {}, SEG[k][0]), el('small', {}, g ? g.registros + ' verificación(es) · ' + g.noConformes + ' no conforme(s)' : 'Sin verificaciones'), puede ? el('small', {}, 'Toque para ver o registrar') : ''); })),
        el('div', { class: 'barra' }, J.puede('calidad', 'R') && !J.vistaComo ? el('a', { class: 'btn sec', href: '#/formatos/calidad/hallazgos/nuevo' }, '+ No conformidad') : '', el('a', { class: 'btn sec', href: '#/formatos/seguimiento' }, 'Formatos de seguimiento (equipo del contratista)')));
      return;
    }
    return formSeg(m, sub, 'lista');
  };
  async function formSeg(m, sub, id) {
    const S = SEG[sub]; if (!S) return m.append(el('div', { class: 'card' }, 'Verificación no encontrada'));
    if (id === 'lista') {
      const r = await J.api('registros.listar', { tipo: 'seguimiento', subtipo: sub });
      m.append(J.titulo(S[0], J.puede('seguimiento', 'R') && !J.vistaComo ? el('a', { class: 'btn', href: '#/seguimiento/' + sub + '/nuevo' }, '+ Nueva verificación') : '', el('a', { class: 'btn sec', href: '#/seguimiento' }, 'Volver')));
      m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Líneas', f: x => (x.datos.lineas || []).length }, { t: 'No conformes', f: x => x.datos.noConformes ? el('span', { class: 'chip bad' }, x.datos.noConformes) : el('span', { class: 'chip ok' }, '0') }, { t: 'Verificó', k: 'creadoPor' }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
        r.registros, { click: x => J.ir('#/seguimiento/' + sub + '/' + x.id) }));
      return;
    }
    let reg = null, flujo = null; if (id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    const ro = J.soloLectura(reg, 'seguimiento');
    const bk = J.borrador({ tipo: 'seg-' + sub, id: reg && reg.id, titulo: S[0] });
    const d = bk.inicial(JSON.parse(JSON.stringify(reg ? reg.datos : { fecha: J.hoy(), lineas: [{ concepto: '', unidad: '', reportado: '', verificado: '', conforme: '', observacion: '' }] })));
    m.append(J.titulo(S[0] + (reg ? ' ' + reg.consecutivo : ''), reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/seguimiento/' + sub + '/lista' }, 'Volver')));
    const zonaB = el('div', {}); m.append(zonaB);
    const f = el('div', { class: 'card form' });
    const conceptos = sub === 'verif_cantidades' || sub === 'verif_programacion' ? J.st.items.map(i => i.item + ' ' + i.descripcion.slice(0, 80)) : sub === 'verif_personal' ? J.st.cargos.map(c => c.nombre) : [];
    const pintar = () => { f.innerHTML = '';
      f.append(el('div', { class: 'fila-in' }, J.campo('Fecha de la verificación', J.inp('date', d.fecha, v => d.fecha = v, { disabled: ro })), J.campo('Periodo o corte que se verifica', J.inp('text', d.periodo || '', v => d.periodo = v, { disabled: ro }), 'Ej.: semana 3, acta 2, mes de enero.')),
        J.campo('Documento del contratista que se revisa', J.inp('text', d.documento || '', v => d.documento = v, { disabled: ro }), 'Ej.: informe semanal No. 3, acta parcial 2, planilla de personal.'),
        el('datalist', { id: 'dl-seg' }, conceptos.map(x => el('option', { value: x }))), el('h3', {}, 'Lo que se verifica'),
        el('p', { class: 'ayuda' }, S[1] + ' · ' + S[2] + ' · ' + S[3] + '. La diferencia y el porcentaje se calculan solos. Marque "No" en Conforme cuando la diferencia no se acepta.'));
      d.lineas.forEach((l, i) => { const dif = l.reportado !== '' && l.verificado !== '' && !isNaN(l.reportado) && !isNaN(l.verificado) ? Number(l.verificado) - Number(l.reportado) : null;
        f.append(el('div', { class: 'fila' }, J.campo(S[1], J.inp('text', l.concepto, v => l.concepto = v, { disabled: ro, list: 'dl-seg' })), J.campo('Unidad', J.inp('text', l.unidad, v => l.unidad = v, { disabled: ro })),
          J.campo(S[2], J.inp('text', l.reportado, v => { l.reportado = v; }, { disabled: ro, inputmode: 'decimal' })), J.campo(S[3], J.inp('text', l.verificado, v => { l.verificado = v; }, { disabled: ro, inputmode: 'decimal' })),
          J.campo('Conforme', J.sel(['', 'Sí', 'No'], l.conforme || '', v => l.conforme = v)), J.campo('Observación', J.inp('text', l.observacion, v => l.observacion = v, { disabled: ro })),
          dif !== null ? el('span', { class: 'chip ' + (dif === 0 ? 'ok' : 'warn') }, 'Diferencia: ' + J.num(dif, 3)) : '', !ro ? el('button', { class: 'btn-x', onclick: () => { d.lineas.splice(i, 1); pintar(); } }, '×') : '')); });
      if (!ro) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.lineas.push({ concepto: '', unidad: '', reportado: '', verificado: '', conforme: '', observacion: '' }); pintar(); } }, '+ Línea'));
      f.append(J.campo('Conclusión de la verificación', el('textarea', { rows: 3, disabled: ro, oninput: ev => d.conclusion = ev.target.value }, d.conclusion || ''))); };
    pintar(); m.append(f);
    if (!ro) bk.vigilar(() => d, f, zonaB);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => { try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'seguimiento', subtipo: sub, fecha: d.fecha, datos: d } }, { texto: 'Guardando…' }); bk.limpiar(); J.aviso('Guardado.', 'verde'); J.ir('#/seguimiento/' + sub + '/' + r.registro.id); } catch (e) { J.aviso(e.message, 'rojo'); } } }, reg ? 'Guardar cambios' : 'Guardar'), J.botonEliminarBorrador(reg, '#/seguimiento/' + sub + '/lista')));
    if (!reg) return;
    if (reg.datos.noConformes && J.puede('calidad', 'R') && !J.vistaComo) m.append(el('div', { class: 'card aviso-in' }, el('b', {}, reg.datos.noConformes + ' línea(s) no conforme(s). '), el('a', { class: 'btn mini', href: '#/formatos/calidad/hallazgos/nuevo' }, 'Crear no conformidad')));
    m.append(J.panelFotos({ registroId: reg.id, modulo: 'seguimiento', titulo: 'Fotos de la verificación', obligatorio: false, soloLectura: reg.estado === 'Anulado' || !J.puede('seguimiento', 'R'), tipo: 'Seguimiento interventoría', comentario: S[0] + ' ' + reg.consecutivo }));
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash)));
    m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      try { const g = await J.api('registros.obtener', { id: reg.id, conFirmas: true }, { texto: 'Preparando…' }), x = g.registro.datos, anexo = await J.anexoFotosDe(reg.id, 'REGISTRO FOTOGRÁFICO');
        let h = window.FORM.documento({ titulo: S[0].toUpperCase() + ' – INTERVENTORÍA', codigo: 'Por asignar', version: 'Por asignar', fecha: 'Por asignar', secciones: [], apaisado: true }, {}, J.ctxFormulario({ consecutivo: reg.consecutivo, firmasImg: g.registro.imagenesFirma, flujoHtml: window.FORM.flujoHtml(g.flujo, g.registro, { firmasImg: g.registro.imagenesFirma }), anexoHtml: anexo }));
        const cuerpo = `<table><tr><td class="lab">Fecha</td><td>${fechaCO(x.fecha)}</td></tr><tr><td class="lab">Periodo o corte</td><td>${esc(x.periodo || '')}</td></tr><tr><td class="lab">Documento del contratista revisado</td><td>${esc(x.documento || '')}</td></tr></table>
          <table><tr><th>${esc(S[1])}</th><th>Unidad</th><th>${esc(S[2])}</th><th>${esc(S[3])}</th><th>Diferencia</th><th>%</th><th>Conforme</th><th>Observación</th></tr>${(x.lineas || []).map(l => `<tr><td>${esc(l.concepto)}</td><td class="c">${esc(l.unidad || '')}</td><td class="c">${esc(l.reportado)}</td><td class="c">${esc(l.verificado)}</td><td class="c">${l.diferencia === undefined ? '' : J.num(l.diferencia, 3)}</td><td class="c">${l.pct === null || l.pct === undefined ? '' : l.pct + ' %'}</td><td class="c ${l.conforme === 'No' ? 'mal' : ''}">${esc(l.conforme || '')}</td><td>${esc(l.observacion || '')}</td></tr>`).join('')}</table>
          <p><b>Conclusión:</b> ${esc(x.conclusion || '').replace(/\n/g, '<br>')}</p>`;
        h = h.replace('<h3>FIRMAS</h3>', cuerpo + '<h3>FIRMAS</h3>');
        await J.generarDoc('seguimiento', reg, h, reg.consecutivo + '_' + sub + '_' + J.st.config.proyecto.id, 'pdf'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar PDF'), J.st.yo.rol === 'Administrador' ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/seguimiento/' + sub + '/lista') }, 'Anular') : ''));
  }

  /* ---------------- AYUDA DE LAS PANTALLAS NUEVAS ---------------- */
  const tituloPrev = J.titulo;
  const AYUDA16 = { contractual: 'Registre el contrato, el acta de inicio y cada otrosí, suspensión o reinicio con su soporte firmado. Cada uno pide actualizar las pólizas: registre la póliza actualizada eligiendo el documento que la origina. Los permisos y licencias llevan su vigencia (alarma un mes antes y cada día).',
    correspondencia: '1) "+ Nuevo oficio": el área lo redacta y firma "Redactó". 2) La Ing. Residente lo revisa y firma "Revisó". 3) El representante legal firma. 4) El apoyo administrativo lo envía desde el correo oficial, registra el radicado y firma "Envió". Recibidos: regístrelos, asigne el área y la fecha límite de respuesta.',
    pagos: 'Registre cada orden de pago con las retenciones que aplicó la entidad. Arriba, las retenciones pactadas en el contrato: la app muestra lo retenido de más para reclamar.',
    cierre: 'Para cada ítem: cargue el soporte o diligencie el formato, y cuando esté completo márquelo "Cumplido". "No aplica" exige el motivo.',
    seguimiento: 'Elija la verificación, escriba lo que reporta el contratista y lo que encontró la interventoría, marque si es conforme, tome fotos y firme. El comparativo resume todo por periodo.',
    calidad: 'Elija el formato, diligéncielo (cada campo explica qué va), guarde, tome las fotos y firme. Descárguelo en PDF o Word.', social: 'Elija el formato, diligéncielo, guarde, tome las fotos y firme.', ambiental: 'Elija el formato, diligéncielo, guarde, tome las fotos y firme.', comites: 'Elija acta de comité o de reunión, registre participantes (cada uno firma en el celular), temas y compromisos.',
    formatos: 'Elija el formato, diligéncielo, guarde, tome las fotos y firme. Descárguelo en PDF o Word: queda en su carpeta TRD.' };
  J.titulo = (t, ...ac) => { const mod = (location.hash.split('/')[1] || 'inicio'), ay = AYUDA16[mod]; return ay ? tituloPrev(t, ...ac, el('button', { class: 'btn sec mini ayuda-btn', onclick: () => J.modal('¿Cómo se usa?', el('p', {}, ay), [{ t: 'Entendido', v: true }]) }, '? Ayuda')) : tituloPrev(t, ...ac); };
})();
