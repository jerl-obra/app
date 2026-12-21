/* v1.7 · MENÚ POR ÁREAS · DOCUMENTOS DE CONSULTA EN EL INICIO · SUBCONTRATOS Y ACTAS A CONTRATISTAS ·
   INFORMES SEGÚN LOS FORMATOS JERL (semanal en Excel; mensual y de cierre en Word y PDF). */
(function () {
  'use strict';
  const J = window.JERL, { el, esc, fechaCO } = J;
  const leerArchivo = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });
  const $ = s => document.querySelector(s);
  const money = n => J.money ? J.money(n) : '$' + Math.round(Number(n || 0)).toLocaleString('es-CO');
  const pct = n => (Math.round(Number(n || 0) * 10000) / 100).toLocaleString('es-CO') + '%';

  /* ======================= MENÚ POR ÁREAS ======================= */
  // [ruta, título, módulo del permiso (si es distinto del primer tramo de la ruta), explicación corta]
  const GRUPOS = [
    { t: '', items: [['inicio', 'Inicio', '', 'Resumen, alertas y documentos de consulta']] },
    { t: 'Obra día a día', items: [['bitacora', 'Bitácora diaria', '', 'Clima, actividades y fotos del día'], ['personal', 'Personal y asistencia', '', 'Trabajadores, asistencia y horas'], ['viajes', 'Control de viajes', '', 'Volquetas, mixer y material que entra o sale'], ['comites', 'Comités y reuniones', '', 'Actas de comité y de reunión']] },
    { t: 'Avance y cobros', items: [['cantidades', 'Presupuesto y cantidades', '', 'Ítems del presupuesto y mediciones'], ['avance', 'Cronograma y avance', '', 'Programado contra ejecutado'], ['actas', 'Actas de obra (cobro al cliente)', '', 'Lo que JERL le cobra al contratante'],
      ['adicionales', 'Adicionales y no previstos', '', 'Obras extra, precios no previstos y balance'], ['subcontratos', 'Subcontratos y actas a contratistas', '', 'Lo que JERL le paga a sus contratistas']] },
    { t: 'Seguimiento de interventoría', items: [['seguimiento', 'Seguimiento de interventoría', '', 'Lo que reporta el contratista contra lo verificado']] },
    { t: 'Calidad, SST, ambiental y social', items: [['calidad', 'Calidad', '', 'Ensayos, concretos, aceros y no conformidades'], ['sst', 'SST', '', 'Formatos de seguridad y salud en el trabajo'], ['ambiental', 'Ambiental', '', 'Fichas y seguimiento ambiental'], ['social', 'Social', '', 'Atención al público, socialización y vecindad']] },
    { t: 'Compras y almacén', items: [['requisiciones', 'Requisiciones', '', 'Pedidos de material, cotizaciones y proveedores'], ['inventario', 'Inventario y traslados', '', 'Lo que hay en obra, equipos y traslados']] },
    { t: 'Dinero', items: [['facturas', 'Facturas', '', 'Facturas de compra y su cruce'], ['caja', 'Caja menor', '', 'Gastos menores con soporte'], ['pagos', 'Pagos y retenciones', '', 'Órdenes de pago y retenciones']] },
    { t: 'Contrato y correspondencia', items: [['contractual', 'Contrato y pólizas', '', 'Contrato, otrosíes, pólizas, permisos y SECOP'], ['correspondencia', 'Correspondencia (oficios)', '', 'Oficios enviados y recibidos']] },
    { t: 'Documentos e informes', items: [['documentos/repositorio', 'Documentos de la obra', 'documentos', 'Todas las carpetas del proyecto: consultar, descargar y cargar'], ['contractual/polizas', 'Pólizas y permisos', 'contractual', 'Vigencias y alarmas'],
      ['documentos/formatos', 'Formatos para diligenciar', 'documentos', 'Formatos JERL de cada área'], ['informes', 'Informes', 'informes', 'Semanal (Excel), mensual y de cierre (Word/PDF)'], ['cierre', 'Cierre del proyecto', '', 'Lo que falta para cerrar y liquidar']] },
    { t: '', items: [['admin', 'Administrador', '', 'Usuarios, proyectos, permisos y configuración']] }];
  J.GRUPOS_MENU = GRUPOS;
  function pintarMenu() {
    const nav = $('#nav'); if (!nav || !J.st) return;
    const extra = [...nav.querySelectorAll('a')].filter(a => !a.dataset.m);   // "Cambiar mi clave" y "Salir"
    nav.innerHTML = '';
    GRUPOS.forEach(g => {
      const vis = g.items.filter(([r, , mod]) => J.puede(mod || r.split('/')[0], 'V'));
      if (!vis.length) return;
      if (g.t) nav.append(el('div', { class: 'grupo-menu' }, g.t));
      vis.forEach(([r, t, mod, ay]) => nav.append(el('a', { href: '#/' + r, 'data-m': mod || r.split('/')[0], 'data-r': r, title: ay, onclick: () => document.body.classList.remove('menu-abierto') }, t)));
    });
    extra.forEach(a => nav.append(a));
    marcarActivo();
  }
  function marcarActivo() {
    const h = location.hash.replace(/^#\/?/, ''), links = [...document.querySelectorAll('#nav a[data-r]')];
    let mejor = null; links.forEach(a => { const r = a.dataset.r; if ((h === r || h.indexOf(r + '/') === 0) && (!mejor || r.length > mejor.dataset.r.length)) mejor = a; });
    links.forEach(a => a.classList.toggle('activo', a === mejor));
  }
  addEventListener('hashchange', () => setTimeout(marcarActivo, 0));
  const arrancarPrev = J._arrancar;
  J._arrancar = async (...a) => { const r = await arrancarPrev(...a); pintarMenu(); return r; };

  /* ======================= INICIO: DOCUMENTOS DE CONSULTA ======================= */
  const inicioPrev = J.PANTALLAS.inicio;
  J.PANTALLAS.inicio = async (m, ...a) => {
    await inicioPrev(m, ...a);
    const caja = el('div', { class: 'card consulta' }, el('h2', {}, 'Documentos de consulta'), el('p', { class: 'ayuda' }, 'Contrato, pólizas, presupuesto y programación del proyecto, a un clic. "Ver" abre el archivo; "Ir al detalle" lleva al módulo donde se revisa o se diligencia; "Cargar" sube el documento a su carpeta.'));
    const ref = m.querySelector('.titulo'); if (ref && ref.nextSibling) m.insertBefore(caja, ref.nextSibling.nextSibling || null); else m.append(caja);
    try {
      const r = await J.api('consulta.documentos', {}, { silencio: true });
      caja.append(el('div', { class: 'tarjetas' }, r.documentos.map(d => el('div', { class: 'tarjeta doc-consulta' },
        el('b', {}, d.t), el('small', {}, d.resumen), el('small', { class: 'ayuda' }, d.ayuda),
        d.archivos.length ? el('div', { class: 'chips' }, d.archivos.slice(0, 3).map(x => el('button', { class: 'chip', style: 'border:0;cursor:pointer', onclick: () => abrir(x) }, '📄 ' + String(x.nombre || '').slice(0, 40)))) : el('small', { class: 'mal' }, d.sinAcceso ? 'No tiene acceso a esta carpeta' : 'Sin documento cargado'),
        el('div', { class: 'barra' }, d.archivos.length ? el('button', { class: 'btn mini', onclick: () => abrir(d.archivos[0]) }, 'Ver') : '', d.puedeVer ? el('a', { class: 'btn mini sec', href: d.ruta }, 'Ir al detalle') : '',
          d.carpetas.some(c => c.puedeCargar) && !J.vistaComo ? el('button', { class: 'btn mini sec', onclick: () => cargar(d) }, 'Cargar') : '')))));
    } catch (e) { caja.append(el('p', { class: 'mal' }, e.message)); }
  };
  async function abrir(x) {
    if (x.url) { window.open(x.url, '_blank', 'noopener'); return; }
    try { J.descargar(await J.api('documentos.descargar', { archivoId: x.archivoId }, { texto: 'Abriendo…' })); } catch (e) { J.aviso(e.message, 'rojo'); }
  }
  async function cargar(d) {
    const cs = d.carpetas.filter(c => c.puedeCargar), x = { n: cs[0].n, descripcion: d.t, fecha: J.hoy(), vigDesde: '', vigHasta: '' }; let a = null;
    const ok = await J.modal('Cargar ' + d.t.toLowerCase(), el('div', { class: 'form' },
      cs.length > 1 ? J.campo('Carpeta', J.sel(cs.map(c => ({ v: c.n, t: c.n + ' · ' + c.sub })), x.n, v => x.n = v), 'En interventoría hay carpeta para el contrato propio y para el contrato de obra supervisado.') : el('p', { class: 'ayuda' }, 'Queda en la carpeta ' + cs[0].n + ' · ' + cs[0].sub + '.'),
      J.campo('Archivo', el('input', { type: 'file', onchange: e => a = e.target.files[0] }), 'PDF, Excel o Word (máximo 8 MB).'),
      J.campo('Descripción corta', J.inp('text', x.descripcion, v => x.descripcion = v), 'Sale en el nombre del archivo. Ej.: Contrato firmado, Póliza anexo 1, Presupuesto ajustado No. 1.'),
      J.campo('Fecha del documento', J.inp('date', x.fecha, v => x.fecha = v)),
      d.k === 'polizas' ? el('div', { class: 'fila-in' }, J.campo('Vigente desde', J.inp('date', '', v => x.vigDesde = v)), J.campo('Vigente hasta', J.inp('date', '', v => x.vigHasta = v), 'La alarma de cada amparo se lleva en Contrato y pólizas.')) : ''),
      [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Cargar', v: async () => { if (!a) { J.aviso('Elija el archivo.', 'naranja'); return false; }
        try { await J.api('consulta.cargar', Object.assign({ k: d.k, archivo: await leerArchivo(a), nombre: a.name, mime: a.type }, x), { texto: 'Subiendo…' }); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
    if (ok) { J.aviso('Documento cargado.', 'verde'); J.ir('#/inicio'); }
  }

  /* ======================= SUBCONTRATOS Y ACTAS A CONTRATISTAS ======================= */
  J.PANTALLAS.subcontratos = async (m, a, b, c3) => {
    if (a === 'acta') return pantallaActa(m, b, c3);
    if (a) return pantallaSubcontrato(m, a);
    const r = await J.api('subcontratos.listar', {}, { texto: 'Cargando subcontratos…', sinRango: true }), puede = J.puede('subcontratos', 'R') && !J.vistaComo;
    m.append(J.titulo('Subcontratos y actas a contratistas', puede ? el('a', { class: 'btn', href: '#/subcontratos/nuevo' }, '+ Nuevo subcontrato') : ''),
      el('p', { class: 'ayuda' }, 'Aquí JERL es el CONTRATANTE: los contratos con sus contratistas (estructura metálica, demolición, etc.) y las actas de obra que se les pagan. 1) Registre el subcontrato con sus ítems: cada ítem se elige del presupuesto del proyecto y lleva la descripción, unidad, cantidad y valor del subcontrato. 2) La Ing. Residente hace cada acta (parcial o final) eligiendo los ítems ejecutados en el desplegable. 3) La app calcula AIU, anticipo, retegarantía, valor a pagar y balances, y descarga el acta en PDF con el formato de JERL.'));
    if (!r.subcontratos.length) { m.append(el('div', { class: 'card' }, 'Aún no hay subcontratos registrados.')); return; }
    m.append(el('div', { class: 'tarjetas' }, r.subcontratos.map(s => el('a', { class: 'tarjeta', href: '#/subcontratos/' + s.id },
      el('b', {}, s.consecutivo + ' · ' + (s.datos.contratista || '')), el('small', {}, String(s.datos.objeto || '').slice(0, 120)),
      el('small', {}, 'Valor: ' + money(s.total) + (s.ejecutado ? ' · Ejecutado: ' + pct(s.ejecutado.pct) + ' (' + money(s.ejecutado.valor) + ')' : '')),
      el('small', {}, s.actas.length + ' acta(s) · ' + (String(s.anulado) === 'true' ? 'Anulado' : s.estado))))));
  };
  async function pantallaSubcontrato(m, id) {
    let reg = null, flujo = null, calc = null;
    const lst = await J.api('subcontratos.listar', {}, { silencio: true, sinRango: true }), itemsP = lst.items;
    if (id !== 'nuevo') { const g = await J.api('registros.obtener', { id, conFirmas: true }); reg = g.registro; flujo = g.flujo; calc = await J.api('subcontrato.calculo', { id }, { silencio: true }); }
    const ro = J.soloLectura(reg, 'subcontratos');
    const d = JSON.parse(JSON.stringify(reg ? reg.datos : { fechaInicio: J.hoy(), plazoDias: '', pctAdmin: 0, pctUtilidad: 0, pctIva: 19, pctAnticipo: 0, pctRetegarantia: 0, items: [{ item: '1.01', itemPresupuesto: '', descripcion: '', und: '', cantidad: '', vu: '' }], modificaciones: [] }));
    m.append(J.titulo(reg ? 'Subcontrato ' + reg.consecutivo : 'Nuevo subcontrato', reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/subcontratos' }, 'Volver')));
    const f = el('div', { class: 'card form' }), C = (k, l, t, ay) => J.campo(l, J.inp(t || 'text', d[k], v => { d[k] = v; tot(); }, { disabled: ro, step: 'any' }), ay), tt = el('p', {});
    const tot = () => { const cd = (d.items || []).reduce((s, i) => s + Number(i.cantidad || 0) * Number(i.vu || 0), 0), a2 = cd * Number(d.pctAdmin || 0) / 100, u = cd * Number(d.pctUtilidad || 0) / 100, iv = u * Number(d.pctIva || 0) / 100, t = cd + a2 + u + iv;
      tt.innerHTML = ''; tt.append(el('b', {}, 'Costo directo ' + money(cd) + ' · Administración ' + money(a2) + ' · Utilidad ' + money(u) + ' · IVA sobre la utilidad ' + money(iv) + ' · TOTAL ' + money(t) + ' · Anticipo ' + money(t * Number(d.pctAnticipo || 0) / 100))); };
    const pintar = () => {
      f.innerHTML = '';
      f.append(el('h3', {}, '1. Datos del contrato'),
        el('div', { class: 'fila-in' }, C('contratista', 'Contratista', 'text', 'Razón social o nombre completo.'), C('nit', 'NIT o C.C. del contratista'), C('numero', 'Contrato de obra No.', 'text', 'Si el contrato tiene número.')),
        C('objeto', 'Objeto', 'text', 'Tal como está en el contrato. Ej.: Estructura metálica para el proyecto "Demolición bodega BYD".'),
        el('div', { class: 'fila-in' }, C('fechaInicio', 'Fecha de iniciación', 'date'), C('plazoDias', 'Plazo (días)', 'number', 'La fecha de terminación se calcula sola.'), C('fechaTermReal', 'Fecha de terminación real', 'date', 'Cuando termine.')),
        el('h3', {}, '2. AIU, anticipo y retegarantía'),
        el('div', { class: 'fila-in' }, C('pctAdmin', 'Administración (%)', 'number', '0 si no aplica.'), C('pctUtilidad', 'Utilidad (%)', 'number'), C('pctIva', 'IVA sobre la utilidad (%)', 'number', 'Normalmente 19 %.'),
          C('pctAnticipo', 'Anticipo (%)', 'number', 'Porcentaje del valor total que se entrega como anticipo. 0 si no hay.'), C('pctRetegarantia', 'Retegarantía (%)', 'number', 'Porcentaje que se retiene en cada acta. 0 si no hay.')),
        el('h3', {}, '3. Ítems del subcontrato'),
        el('p', { class: 'ayuda' }, 'Elija el ítem del presupuesto del proyecto al que corresponde (desplegable) y escriba la descripción, unidad, cantidad y valor unitario DEL SUBCONTRATO (pueden ser distintos a los del presupuesto).'));
      d.items.forEach((it, i) => f.append(el('div', { class: 'fila' },
        J.campo('Ítem', J.inp('text', it.item, v => it.item = v, { disabled: ro, style: 'max-width:70px' })),
        J.campo('Ítem del presupuesto', J.sel([{ v: '', t: '— Elija —' }].concat(itemsP.map(p => ({ v: p.item, t: p.item + ' · ' + p.descripcion.slice(0, 60) }))), it.itemPresupuesto || '', v => { it.itemPresupuesto = v; const p = itemsP.find(z => z.item === v); if (p && !it.descripcion) { it.descripcion = p.descripcion; it.und = p.und; pintar(); } })),
        J.campo('Descripción', J.inp('text', it.descripcion, v => it.descripcion = v, { disabled: ro })), J.campo('Und', J.inp('text', it.und, v => it.und = v, { disabled: ro, style: 'max-width:70px' })),
        J.campo('Cantidad', J.inp('number', it.cantidad, v => { it.cantidad = v; tot(); }, { disabled: ro, step: 'any' })), J.campo('Valor unitario', J.inp('number', it.vu, v => { it.vu = v; tot(); }, { disabled: ro, step: 'any' })),
        !ro ? el('button', { class: 'btn-x', title: 'Quitar ítem', onclick: () => { d.items.splice(i, 1); pintar(); } }, '×') : '')));
      if (!ro) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.items.push({ item: '1.' + ('0' + (d.items.length + 1)).slice(-2), itemPresupuesto: '', descripcion: '', und: '', cantidad: '', vu: '' }); pintar(); } }, '+ Ítem'));
      f.append(tt);
      if (reg) {
        f.append(el('h3', {}, '4. Modificaciones'), el('p', { class: 'ayuda' }, 'Los tipos de modificación son: +1 adición · -1 reducción. Elija el ítem y la cantidad que se adiciona o se reduce.'));
        d.modificaciones.forEach((mo, i) => f.append(el('div', { class: 'fila' },
          J.campo('Ítem', J.sel(d.items.map(z => ({ v: z.id, t: z.item + ' · ' + String(z.descripcion).slice(0, 50) })), mo.itemId, v => mo.itemId = v)),
          J.campo('Tipo', J.sel([{ v: '1', t: '+1 adición' }, { v: '-1', t: '-1 reducción' }], String(mo.tipo || 1), v => mo.tipo = Number(v))),
          J.campo('Cantidad', J.inp('number', mo.cantidad, v => mo.cantidad = v, { disabled: ro, step: 'any' })), J.campo('Fecha', J.inp('date', mo.fecha, v => mo.fecha = v, { disabled: ro })), J.campo('Nota', J.inp('text', mo.nota, v => mo.nota = v, { disabled: ro })),
          !ro ? el('button', { class: 'btn-x', onclick: () => { d.modificaciones.splice(i, 1); pintar(); } }, '×') : '')));
        if (!ro && d.items.some(z => z.id)) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.modificaciones.push({ itemId: d.items[0].id, tipo: 1, cantidad: '', fecha: J.hoy(), nota: '' }); pintar(); } }, '+ Modificación'));
      }
      tot();
    };
    pintar(); m.append(f);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'subcontrato', fecha: d.fechaInicio, datos: d } }, { texto: 'Guardando…' }); J.aviso('Subcontrato guardado.', 'verde'); J.ir('#/subcontratos/' + r.registro.id); } catch (e) { J.aviso(e.message, 'rojo'); }
    } }, reg ? 'Guardar cambios' : 'Guardar'), J.botonEliminarBorrador ? J.botonEliminarBorrador(reg, '#/subcontratos') : ''));
    if (!reg) return;
    m.append(el('div', { class: 'card' }, el('h2', {}, 'Actas de obra de este subcontrato'),
      el('div', { class: 'kpis' }, el('div', { class: 'kpi' }, el('span', {}, 'Valor del contrato'), el('b', {}, money(calc.modificado.total))), el('div', { class: 'kpi' }, el('span', {}, 'Ejecutado (actas)'), el('b', {}, money(calc.ejecutado.valor)), el('small', {}, pct(calc.ejecutado.pct))),
        el('div', { class: 'kpi' }, el('span', {}, 'Saldo del contrato'), el('b', {}, money(calc.ejecutado.saldoContrato))), el('div', { class: 'kpi' }, el('span', {}, 'Saldo del anticipo'), el('b', {}, money(calc.ejecutado.saldoAnticipo)))),
      J.tabla([{ t: 'Acta', f: x => 'Acta ' + x.numero + ' (' + x.tipoActa + ')' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Valor del acta', f: x => money(x.acta.total), c: 'num' }, { t: 'Valor a pagar', f: x => money(x.valorPagar), c: 'num' }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
        calc.actas, { click: x => J.ir('#/subcontratos/acta/' + x.id), vacio: 'Sin actas.' }),
      J.puede('subcontratos', 'R') && !J.vistaComo && String(reg.anulado) !== 'true' ? el('a', { class: 'btn', href: '#/subcontratos/acta/nuevo/' + reg.id }, '+ Nueva acta de obra') : ''));
    if (J.panelSoportes) m.append(J.panelSoportes(reg, 'subcontratos', 'Contrato firmado', 'Suba el contrato firmado con el contratista (PDF o escaneo). Queda en la carpeta TRD de subcontratos.'));
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash)));
    if (J.st.yo.rol === 'Administrador' && J.anular) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/subcontratos') }, 'Anular')));
  }
  async function pantallaActa(m, id, subId) {
    let reg = null, flujo = null;
    if (id !== 'nuevo') { const g = await J.api('registros.obtener', { id, conFirmas: true }); reg = g.registro; flujo = g.flujo; subId = reg.datos.subcontratoId; }
    const calc = await J.api('subcontrato.calculo', { id: subId, actaId: reg ? reg.id : '' }, { texto: 'Calculando…' }), S = calc.subcontrato.datos;
    const ro = J.soloLectura(reg, 'subcontratos');
    const d = JSON.parse(JSON.stringify(reg ? reg.datos : { subcontratoId: subId, fecha: J.hoy(), tipoActa: 'Parcial', pctAmortizacion: S.pctAnticipo || 0, pctRetegarantia: S.pctRetegarantia || 0, devolucionRetegarantia: 0, lineas: [{ itemId: '', cantidad: '' }] }));
    const acumPrev = {}; calc.actas.filter(a => !reg || Number(a.numero) < Number(reg.datos.numero)).forEach(a => Object.keys(a.porItem).forEach(k => acumPrev[k] = (acumPrev[k] || 0) + a.porItem[k]));
    m.append(J.titulo(reg ? 'Acta de obra ' + reg.datos.numero + ' · ' + calc.subcontrato.consecutivo : 'Nueva acta de obra · ' + calc.subcontrato.consecutivo, reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/subcontratos/' + subId }, 'Volver al subcontrato')));
    m.append(el('p', { class: 'ayuda' }, 'Contratista: ' + S.contratista + '. Elija en cada línea el ítem ejecutado (desplegable con los ítems del subcontrato) y la cantidad ejecutada EN ESTA ACTA. La app muestra lo contratado (con modificaciones), lo ejecutado en actas anteriores y el saldo.'));
    const f = el('div', { class: 'card form' }), res = el('div', {});
    const est = () => { const fl = calc.filas; let cd = 0; d.lineas.forEach(l => { const it = fl.find(z => z.id === l.itemId); if (it) cd += Math.round(Number(l.cantidad || 0) * it.vu); });
      const a2 = Math.round(cd * S.pctAdmin / 100), u = Math.round(cd * S.pctUtilidad / 100), iv = Math.round(u * S.pctIva / 100), t = cd + a2 + u + iv, am = Math.round(t * Number(d.pctAmortizacion || 0) / 100), rt = Math.round(t * Number(d.pctRetegarantia || 0) / 100);
      res.innerHTML = ''; res.append(el('p', {}, el('b', {}, 'Costo directo ' + money(cd) + ' · AIU ' + money(a2 + u + iv) + ' · Total del acta ' + money(t) + ' · Amortización ' + money(am) + ' · Retegarantía ' + money(rt) + ' · Devolución ' + money(d.devolucionRetegarantia) + ' · VALOR A PAGAR ' + money(t - am - rt + Number(d.devolucionRetegarantia || 0))))); };
    const pintar = () => {
      f.innerHTML = '';
      f.append(el('div', { class: 'fila-in' }, J.campo('Fecha del acta', J.inp('date', d.fecha, v => d.fecha = v, { disabled: ro })), J.campo('Tipo de acta', J.sel(['Parcial', 'Final'], d.tipoActa, v => d.tipoActa = v), 'Parcial = lo ejecutado hasta hoy · Final = cierra el subcontrato.')));
      f.append(el('h3', {}, 'Ítems ejecutados en esta acta'));
      d.lineas.forEach((l, i) => { const it = calc.filas.find(z => z.id === l.itemId), prev = it ? (acumPrev[it.id] || 0) : 0;
        f.append(el('div', { class: 'fila' },
          J.campo('Ítem del subcontrato', J.sel([{ v: '', t: '— Elija el ítem —' }].concat(calc.filas.map(z => ({ v: z.id, t: z.item + ' · ' + String(z.descripcion).slice(0, 70) + ' (' + z.und + ')' }))), l.itemId, v => { l.itemId = v; pintar(); })),
          J.campo('Cantidad ejecutada en esta acta', J.inp('number', l.cantidad, v => { l.cantidad = v; est(); }, { disabled: ro, step: 'any' })),
          it ? el('small', { class: 'ayuda' }, 'Contratado: ' + it.cantidadFinal + ' ' + it.und + ' · Actas anteriores: ' + prev + ' · Saldo: ' + Math.round((it.cantidadFinal - prev) * 10000) / 10000 + ' · Vr. unitario ' + money(it.vu)) : '',
          !ro ? el('button', { class: 'btn-x', onclick: () => { d.lineas.splice(i, 1); pintar(); } }, '×') : '')); });
      if (!ro) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.lineas.push({ itemId: '', cantidad: '' }); pintar(); } }, '+ Ítem'));
      f.append(el('h3', {}, 'Anticipo y retegarantía'), el('div', { class: 'fila-in' },
        J.campo('Amortización del anticipo (%)', J.inp('number', d.pctAmortizacion, v => { d.pctAmortizacion = v; est(); }, { disabled: ro, step: 'any' }), 'Porcentaje del valor del acta que se descuenta del anticipo. Anticipo del contrato: ' + money(calc.anticipo) + '.'),
        J.campo('Retegarantía (%)', J.inp('number', d.pctRetegarantia, v => { d.pctRetegarantia = v; est(); }, { disabled: ro, step: 'any' })),
        J.campo('Devolución de retegarantía ($)', J.inp('number', d.devolucionRetegarantia, v => { d.devolucionRetegarantia = v; est(); }, { disabled: ro, step: 'any' }), 'Normalmente en el acta final. 0 si no hay.')), res);
      est();
    };
    pintar(); m.append(f);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'actasub', fecha: d.fecha, datos: d } }, { texto: 'Guardando…' }); J.aviso('Acta guardada.', 'verde'); J.ir('#/subcontratos/acta/' + r.registro.id); } catch (e) { J.aviso(e.message, 'rojo'); }
    } }, reg ? 'Guardar cambios' : 'Guardar'), J.botonEliminarBorrador ? J.botonEliminarBorrador(reg, '#/subcontratos/' + subId) : ''));
    if (!reg) return;
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash)));
    m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: () => pdfActa(reg, calc).catch(e => J.aviso(e.message, 'rojo')) }, 'Descargar acta (PDF)'),
      J.st.yo.rol === 'Administrador' && J.anular ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/subcontratos/' + subId) }, 'Anular') : ''));
  }
  /** Acta de obra contratista con el formato de JERL (carta horizontal). */
  async function pdfActa(reg, calc) {
    const c = calc.acta, S = calc.subcontrato.datos, pr = J.st.config.proyecto, fi = reg.firmas || {};
    const m0 = n => n === '' || n === null || n === undefined ? '' : '$ ' + Math.round(Number(n)).toLocaleString('es-CO'), q = n => n ? Number(n).toLocaleString('es-CO', { maximumFractionDigits: 4 }) : '', p2 = n => Number(n || 0).toFixed(2) + '%';
    const filas = calc.filas.map(it => { const ej = c.porItem[it.id] || 0, ac = c.acumulado[it.id] || 0;
      return `<tr><td class="c">${esc(it.item)}</td><td>${esc(it.descripcion)}</td><td class="c">${esc(it.und)}</td><td class="n">${q(it.cantidad)}</td><td class="n">${m0(it.vu)}</td><td class="n">${m0(it.parcial)}</td><td class="c">${it.modTipo}</td><td class="n">${it.modCantidad ? q(Math.abs(it.modCantidad)) : ''}</td><td class="n">${it.modCantidad ? m0(Math.abs(it.modParcial)) : ''}</td><td class="n">${q(ej)}</td><td class="n">${ej ? m0(Math.round(ej * it.vu)) : ''}</td><td class="n">${q(ac)}</td><td class="n">${ac ? m0(Math.round(ac * it.vu)) : ''}</td></tr>`; }).join('');
    const aiu = (t, x) => `<tr><td colspan="2"><b>COSTO DIRECTO</b></td><td class="n"><b>${m0(x.costoDirecto)}</b></td></tr><tr><td><b>ADMINISTRACIÓN</b></td><td class="n">${p2(S.pctAdmin)}</td><td class="n">${m0(x.administracion)}</td></tr><tr><td><b>UTILIDAD</b></td><td class="n">${p2(S.pctUtilidad)}</td><td class="n">${m0(x.utilidad)}</td></tr><tr><td><b>I.V.A (SOBRE LA UTILIDAD)</b></td><td class="n">${p2(S.pctIva)}</td><td class="n">${m0(x.iva)}</td></tr><tr class="t"><td colspan="2"><b>${t}</b></td><td class="n"><b>${m0(x.total)}</b></td></tr>`;
    const firma = k => fi[k] && reg.imagenesFirma && reg.imagenesFirma[fi[k].firmaId] ? `<img src="${reg.imagenesFirma[fi[k].firmaId]}" style="height:40px">` : '';
    const g = await J.api('registros.obtener', { id: reg.id, conFirmas: true }, { silencio: true }); reg.imagenesFirma = g.registro.imagenesFirma;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:letter landscape;margin:10mm}body{font-family:Arial;font-size:7.5pt;color:#111}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:2px 3px;vertical-align:middle}th{background:#B4C6E7;font-size:7.5pt}.c{text-align:center}.n{text-align:right;white-space:nowrap}.t td{background:#D9E2F3}.sin td{border:0}.cab td{font-size:8pt}.rojo{color:#C00000;font-weight:bold}</style></head><body>
      <table class="cab"><tr><td rowspan="2" style="width:22%;text-align:center"><b style="font-size:11pt">JAVIER EDUARDO ROSERO</b><br><br><b style="font-size:10pt">INGENIERO CIVIL</b></td><td rowspan="2" style="width:7%;text-align:center"><img src="${J.logoDataUrl}" style="height:48px"></td>
        <td style="width:11%">CONTRATO DE OBRA No:</td><td style="width:17%">${esc(S.numero || '')}</td><td style="width:10%">Valor inicial:</td><td class="n" style="width:10%">${m0(calc.contratado.total)}</td><td rowspan="2" class="c" style="width:16%">Valor<br><b style="font-size:12pt">${m0(calc.modificado.total)}</b></td></tr>
        <tr><td>FECHA:</td><td>${esc(J.fechaLarga ? J.fechaLarga(reg.datos.fecha) : fechaCO(reg.datos.fecha))}</td><td>Valor adición:</td><td class="n">${m0(calc.valorAdicion)}</td></tr>
        <tr><td colspan="2" class="c"><b>ACTA DE OBRA CONTRATISTA</b></td><td rowspan="2">OBJETO:</td><td rowspan="2">${esc(S.objeto || '')}</td><td>Valor total:</td><td class="n">${m0(calc.modificado.total)}</td><td rowspan="4" class="c"><b>ACTA DE OBRA ${reg.datos.numero}${reg.datos.tipoActa === 'Final' ? ' (FINAL)' : ''}</b></td></tr>
        <tr><td colspan="2" rowspan="3" class="c">Los tipos de modificación son: &nbsp; +1 : adición &nbsp; -1 : reducción</td><td>Valor anticipo</td><td class="n">${m0(calc.anticipo)}</td></tr>
        <tr><td>CONTRATANTE:</td><td>${esc(pr.representanteLegal || 'JAVIER EDUARDO ROSERO LONDOÑO')}</td><td>Plazo / Fecha iniciación:</td><td class="c">${S.plazoDias ? S.plazoDias + ' días · ' : ''}${fechaCO(S.fechaInicio)}</td></tr>
        <tr><td>CONTRATISTA:</td><td>${esc(S.contratista)}</td><td>Fecha terminación / Term. real:</td><td class="c">${fechaCO(S.fechaTerminacion)}${S.fechaTermReal ? ' / ' + fechaCO(S.fechaTermReal) : ''}</td></tr></table><br>
      <table><tr><th colspan="2">CONDICIONES GENERALES</th><th colspan="4">CONTRATADO</th><th colspan="3">MODIFICACIONES</th><th colspan="2">EJECUTADO (ACTA No.${reg.datos.numero})</th><th colspan="2">ACUMULADO</th></tr>
        <tr><th>Ítem</th><th style="width:28%">Ítem</th><th>Un</th><th>Cant.</th><th>Vr. Unit</th><th>Vr. Parcial</th><th>TIPO</th><th>Cant.</th><th>Vr. Parcial</th><th>Cant.</th><th>Vr. Parcial</th><th>Cant.</th><th>Vr. Parcial</th></tr>${filas}</table><br>
      <table class="sin"><tr><td style="width:49%;vertical-align:top"><table>${aiu('TOTAL OBRA', calc.modificado)}</table></td><td style="width:2%"></td><td style="width:49%;vertical-align:top"><table>${aiu('NETO DESPUÉS DE RETENCIONES', c.acta)}</table></td></tr></table><br>
      <table><tr><td style="width:50%;text-align:right"><b>AMORTIZACIÓN DEL ANTICIPO</b></td><td class="n">${p2(c.pctAmortizacion)}</td><td class="n">${m0(c.amortizacion)}</td><td class="n">${m0(c.amortAcum)}</td></tr>
        <tr><td style="text-align:right"><b>RETEGARANTÍA</b></td><td class="n">${p2(c.pctRetegarantia)}</td><td class="n">${m0(c.retegarantia)}</td><td class="n">${m0(c.reteAcum)}</td></tr>
        <tr><td style="text-align:right"><b>DEVOLUCIÓN RETEGARANTÍA</b></td><td></td><td class="n">${m0(c.devolucion)}</td><td class="n">${m0(c.devAcum)}</td></tr>
        <tr><td style="text-align:right"><b>VALOR A PAGAR PRESENTE ACTA</b></td><td></td><td class="n rojo">${m0(c.valorPagar)}</td><td class="n rojo">${m0(c.valorPagarAcum)}</td></tr></table><br>
      <table class="sin"><tr><td style="width:49%;vertical-align:top"><table><tr><th colspan="3" style="text-align:left">BALANCE DEL ANTICIPO</th></tr><tr><td>Vr. del anticipo</td><td></td><td class="n">${m0(c.anticipo.valor)}</td></tr><tr><td>Vr. amortización anticipo actas anteriores</td><td class="n">${m0(c.anticipo.anteriores)}</td><td></td></tr><tr><td>Vr. amortización anticipo presente acta</td><td class="n">${m0(c.anticipo.presente)}</td><td></td></tr><tr><td>Saldo</td><td class="n">${m0(c.anticipo.saldo)}</td><td></td></tr><tr class="t"><td>Sumas iguales</td><td class="n"><b>${m0(c.anticipo.anteriores + c.anticipo.presente + c.anticipo.saldo)}</b></td><td class="n"><b>${m0(c.anticipo.valor)}</b></td></tr></table></td><td style="width:2%"></td>
        <td style="width:49%;vertical-align:top"><table><tr><th colspan="3" style="text-align:left">BALANCE CONTRATO</th></tr><tr><td>Vr. contrato</td><td></td><td class="n">${m0(c.contrato.valor)}</td></tr><tr><td>Vr. actas anteriores</td><td class="n">${m0(c.contrato.anteriores)}</td><td></td></tr><tr><td>Vr. presente acta</td><td class="n">${m0(c.contrato.presente)}</td><td></td></tr><tr><td>Saldo</td><td class="n">${m0(c.contrato.saldo)}</td><td></td></tr><tr class="t"><td>Sumas iguales</td><td class="n"><b>${m0(c.contrato.anteriores + c.contrato.presente + c.contrato.saldo)}</b></td><td class="n"><b>${m0(c.contrato.valor)}</b></td></tr></table></td></tr></table><br><br>
      <table class="sin"><tr><td style="width:49%;text-align:center;border-top:0">${firma('aprobo')}<br>______________________________________<br><b>${esc(pr.representanteLegal || 'JAVIER EDUARDO ROSERO LONDOÑO')}</b><br>Contratante</td><td style="width:2%"></td>
        <td style="width:49%;text-align:center">${firma('contratista')}<br>______________________________________<br><b>${esc(S.contratista)}</b><br>NIT o C.C. ${esc(S.nit || '')}<br>Contratista</td></tr></table>
      <p style="font-size:6.5pt;color:#555">Elaboró: ${esc((fi.elaboro || {}).nombre || 'pendiente')} · Revisó y aprobó: ${esc((fi.aprobo || {}).nombre || 'pendiente')} · Generado en JERL Gestión de Obra (${esc(reg.consecutivo)})</p></body></html>`;
    await J.generarDoc('subcontratos', reg, html, 'Acta_obra_' + reg.datos.numero + '_' + calc.subcontrato.consecutivo + '_' + String(S.contratista).replace(/[^\wáéíóúñÁÉÍÓÚÑ]+/g, '_').slice(0, 30), 'pdf');
  }

  /* ======================= INFORMES (FORMATOS JERL) ======================= */
  const TIPOS = { semanal: ['Informe semanal', 'Excel con la estructura del informe técnico integrado de gestión semanal: datos del contrato, programación, estado financiero y físico con curvas S, fotos, equipos, social, ambiental, SST, personal, calidad y clima. Solo se arma cuando lo pide.'],
    mensual: ['Informe mensual', 'Word y PDF con la estructura del informe mensual administrativo y técnico: introducción, contrato de obra (2.1 a 2.26), contrato de interventoría (solo en interventoría), conclusiones y anexos.'],
    cierre: ['Informe total o de cierre', 'El mismo formato del mensual con lo más relevante de toda la obra, de inicio a fin, y la sección "Balance general de la obra".'] };
  const lunes = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
  const masD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  J.pantallaInformes17 = async (m, id) => {
    if (id && id.indexOf('nuevo-') === 0) return nuevoInforme(id.slice(6));
    if (id) return editorInforme(m, id);
    const r = await J.api('informes.lista', {}, { silencio: true }), puede = J.puede('informes', 'R') && !J.vistaComo;
    m.append(el('div', { class: 'tarjetas' }, Object.keys(TIPOS).map(k => el('div', { class: 'tarjeta' }, el('b', {}, TIPOS[k][0]), el('small', {}, TIPOS[k][1]), puede ? el('a', { class: 'btn mini', href: '#/documentos/informes/nuevo-' + k }, '+ Nuevo ' + TIPOS[k][0].toLowerCase()) : ''))));
    m.append(el('div', { class: 'card' }, el('h2', {}, 'Informes elaborados'), el('p', { class: 'ayuda' }, 'Cada informe se arma solo con lo que registró cada área en el periodo. Cada área escribe su capítulo (la app le muestra cuáles le corresponden); la Ing. Residente lo elabora y el Director lo aprueba; luego se descarga.'),
      J.tabla([{ t: 'Informe', k: 'consecutivo' }, { t: 'Periodo', f: x => fechaCO(x.desde) + ' a ' + fechaCO(x.hasta) }, { t: 'Estado', f: x => J.chipEstado(String(x.anulado) === 'true' ? 'Anulado' : x.estado) }], r.informes, { click: x => J.ir('#/documentos/informes/' + x.id), vacio: 'Aún no hay informes.' })));
  };
  async function nuevoInforme(tipo) {
    const hoy = J.hoy(), d = tipo === 'semanal' ? { desde: masD(lunes(hoy), -7), hasta: masD(lunes(hoy), -1) } : tipo === 'mensual' ? { desde: masD(hoy.slice(0, 8) + '01', 0), hasta: hoy } : { desde: '', hasta: hoy };
    if (tipo === 'mensual') { const x = new Date(hoy.slice(0, 8) + '01T12:00:00'); x.setMonth(x.getMonth() - 1); d.desde = x.toISOString().slice(0, 10); const y = new Date(hoy.slice(0, 8) + '01T12:00:00'); y.setDate(0); d.hasta = y.toISOString().slice(0, 10); }
    const ok = await J.modal('Nuevo ' + TIPOS[tipo][0].toLowerCase(), el('div', { class: 'form' }, el('p', { class: 'ayuda' }, TIPOS[tipo][1]),
      J.campo('Desde (fecha A)', J.inp('date', d.desde, v => d.desde = v), tipo === 'cierre' ? 'Vacío = desde el acta de inicio del contrato.' : 'Primer día que cubre el informe.'), J.campo('Hasta (fecha B)', J.inp('date', d.hasta, v => d.hasta = v), 'Último día que cubre el informe.')),
      [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Crear', v: async () => {
        try { if (tipo === 'cierre' && !d.desde) { const pp = await J.api('informe.preparar', { subtipo: 'cierre', hasta: d.hasta }, { silencio: true }); d.desde = pp.desde; }
          const r = await J.api('registros.guardar', { registro: { tipo: 'informe', subtipo: tipo, datos: { desde: d.desde, hasta: d.hasta, textos: {} } } }, { texto: 'Creando el informe…' }); location.hash = '#/documentos/informes/' + r.registro.id; return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
    if (!ok) location.hash = '#/documentos/informes';
  }
  function bloquesHtml(bl) {
    return bl.map(x => {
      if (x.t === 'p') return el('p', { style: x.jc === 'center' ? 'text-align:center' : '' }, x.b ? el('b', {}, x.text) : x.text);
      if (x.t === 'sub') return el('p', {}, el('u', {}, x.text));
      if (x.t === 'lista') return el('ul', {}, x.items.slice(0, 30).map(i => el('li', {}, i)), x.items.length > 30 ? el('li', {}, '… y ' + (x.items.length - 30) + ' más') : '');
      if (x.t === 'tabla') return el('div', { class: 'tabla-scroll' }, el('table', { class: 'tdatos' }, el('tr', {}, x.cab.map(c => el('th', {}, c))), x.filas.slice(0, 40).map(f => el('tr', {}, f.map(c => el('td', {}, c))))));
      if (x.t === 'kv') return el('table', { class: 'tdatos' }, x.filas.map(f => el('tr', {}, el('td', {}, el('b', {}, f[0])), el('td', {}, f[1]))));
      if (x.t === 'fotos') return el('p', { class: 'ayuda' }, x.fotos.length + ' foto(s) del periodo irán en este capítulo.');
      return '';
    });
  }
  async function editorInforme(m, id) {
    const P = await J.api('informe.preparar', { id }, { texto: 'Reuniendo lo que registró cada área…', fresco: true }), reg = P.registro;
    const g = await J.api('registros.obtener', { id, conFirmas: true }, { silencio: true }), flujo = g.flujo;
    const ro = J.soloLectura(reg, 'informes'), T = Object.assign({}, P.textos), sst = Object.assign({}, reg.datos.sst || {}), x = { desde: reg.datos.desde, hasta: reg.datos.hasta };
    const semanal = reg.subtipo === 'semanal';
    m.append(J.titulo(reg.consecutivo, J.chipEstado(reg.estado), el('a', { class: 'btn sec', href: '#/documentos/informes' }, 'Volver')));
    m.append(el('div', { class: 'card fila-in' }, J.campo('Desde (fecha A)', J.inp('date', x.desde, v => x.desde = v, { disabled: ro })), J.campo('Hasta (fecha B)', J.inp('date', x.hasta, v => x.hasta = v, { disabled: ro }), 'Si cambia las fechas, pulse "Guardar" para volver a reunir los datos.'),
      el('p', { class: 'ayuda' }, (P.anterior ? 'Los capítulos generales (introducción, objeto, generalidades, localización…) se copiaron de ' + P.anterior + '. ' : '') + 'En cada capítulo: arriba, lo que trae la app; abajo, el texto que escribe el área que corresponde. Los capítulos que usted no puede escribir aparecen en gris.')));
    if (!semanal) m.append(J.panelFotos({ registroId: reg.id + ':portada', modulo: 'informes', titulo: 'Imagen de la portada', obligatorio: false, soloLectura: ro || !J.puede('informes', 'R'), tipo: 'Portada informe', comentario: 'Portada ' + reg.consecutivo }));
    const mias = P.secciones.filter(s => s.puedeEditar && s.nivel === 2 || (s.puedeEditar && ['intro', 'conclusiones', 'anexos', 'balance'].includes(s.k))).length;
    m.append(el('div', { class: 'card' }, el('b', {}, 'Capítulos que usted diligencia: ' + mias + ' de ' + P.secciones.filter(s => !/^cap/.test(s.k)).length), el('div', { class: 'chips' }, P.secciones.filter(s => !/^cap/.test(s.k)).map(s => el('a', { class: 'chip ' + (String(T[s.k] || '').trim() ? 'ok' : s.auto.length ? '' : 'warn'), href: '#', onclick: e => { e.preventDefault(); const t = document.getElementById('sec-' + s.k); if (t) t.scrollIntoView({ behavior: 'smooth' }); } }, s.n)))));
    P.secciones.forEach(s => {
      if (/^cap/.test(s.k)) { m.append(el('h2', { class: 'cap-informe' }, s.n + '. ' + s.t)); return; }
      const c = el('div', { class: 'card seccion-inf' + (s.puedeEditar ? '' : ' gris'), id: 'sec-' + s.k });
      c.append(el('h3', {}, s.n + ' ' + s.t), el('p', { class: 'ayuda' }, (s.ayuda || '') + ' Lo diligencia: ' + (NOM_AREA[s.m] || s.m) + '.'));
      if (s.auto.length) c.append(el('details', { open: s.auto.length < 3 }, el('summary', {}, 'Lo que trae la app'), ...bloquesHtml(s.auto)));
      if (s.k === 'sstInd') {
        c.append(el('div', { class: 'fila-in' }, IND.map(([k, t]) => J.campo(t, J.inp('number', sst[k], v => sst[k] = v, { disabled: ro || !s.puedeEditar, step: 'any' })))));
      } else {
        const ta = el('textarea', { rows: s.k === 'conclusiones' || s.k === 'intro' ? 6 : 4, disabled: ro || !s.puedeEditar, placeholder: s.puedeEditar ? 'Escriba aquí (deje una línea en blanco entre párrafos; empiece con "-" para viñetas).' : 'Lo diligencia ' + (NOM_AREA[s.m] || s.m) + '.', oninput: e => T[s.k] = e.target.value }, T[s.k] || '');
        c.append(ta);
        if (P.sugeridos[s.k] && !T[s.k] && s.puedeEditar && !ro) c.append(el('button', { class: 'btn mini sec', onclick: () => { T[s.k] = P.sugeridos[s.k]; ta.value = T[s.k]; } }, 'Usar lo anotado en las bitácoras'));
        if (!semanal && s.puedeEditar && !ro) c.append(el('details', {}, el('summary', {}, 'Agregar imágenes a este capítulo'), J.panelFotos({ registroId: reg.id + ':' + s.k, modulo: 'informes', titulo: 'Imágenes del capítulo ' + s.n, obligatorio: false, soloLectura: false, tipo: 'Informe', comentario: s.n + ' ' + s.t })));
      }
      m.append(c);
    });
    if (!ro) m.append(el('div', { class: 'barra flotante' }, el('button', { class: 'btn', onclick: async () => {
      try { await J.api('registros.guardar', { registro: { id: reg.id, tipo: 'informe', subtipo: reg.subtipo, datos: Object.assign({}, reg.datos, { desde: x.desde, hasta: x.hasta, textos: T, sst }) } }, { texto: 'Guardando…' }); J.aviso('Informe guardado.', 'verde'); J.ir(location.hash); } catch (e) { J.aviso(e.message, 'rojo'); }
    } }, 'Guardar')));
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash)));
    m.append(el('div', { class: 'barra' }, semanal ? el('button', { class: 'btn', onclick: async () => { try { const r = await J.api('excel.semanal', { id: reg.id, logo: J.logoDataUrl }, { texto: 'Armando el informe semanal en Excel…' }); J.descargar(r.xlsx); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar informe semanal (Excel)')
      : el('button', { class: 'btn', onclick: async () => { try { const r = await J.api('informe.word', { id: reg.id, logo: J.logoDataUrl }, { texto: 'Armando el informe en Word y PDF (puede tardar un minuto)…' }); J.descargar(r.docx); if (r.pdf) J.descargar(r.pdf); if (r.avisoPdf) J.aviso('El Word quedó listo; el PDF no se pudo generar: ' + r.avisoPdf, 'naranja'); else J.aviso('Informe descargado en Word y PDF y guardado en la carpeta de informes.', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar Word y PDF'),
      J.st.yo.rol === 'Administrador' && J.anular ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/documentos/informes') }, 'Anular') : ''));
  }
  const NOM_AREA = { informes: 'la Ing. Residente (o quien aprueba informes)', contractual: 'quien lleva Contrato y pólizas', cantidades: 'quien lleva Presupuesto y cantidades', avance: 'quien lleva Cronograma y avance', bitacora: 'quien registra la Bitácora',
    social: 'el área social', correspondencia: 'quien lleva Correspondencia', personal: 'Talento humano / personal', calidad: 'el área de calidad', pagos: 'el área administrativa y financiera', inventario: 'quien lleva Inventario y equipos', ambiental: 'el área ambiental',
    sst: 'el área SST', actas: 'quien hace las actas de obra', documentos: 'quien lleva los documentos', seguimiento: 'la interventoría (seguimiento)', comites: 'quien lleva los comités' };
  const IND = [['casosEG', 'Casos por enfermedad general'], ['ausentismoMedico', 'Ausentismo con causa médica'], ['frecuencia', 'Frecuencia de accidentalidad'], ['lesionesAL', 'Lesiones incapacitantes por A.L.'],
    ['ausentismoAL', 'Ausentismo por A.L.'], ['casosTransito', 'Casos por accidente de tránsito'], ['ausentismoTransito', 'Ausentismo por accidentes de tránsito'], ['incidentes', 'Incidentes en el periodo'],
    ['acumAL', 'Acumulado: accidentes laborales'], ['acumALInc', 'Acumulado: accidentes laborales incapacitantes'], ['acumDiasAL', 'Acumulado: días de incapacidad por A.L.'], ['acumEG', 'Acumulado: casos de enfermedad general'],
    ['acumDiasEG', 'Acumulado: días de incapacidad por E.G.'], ['acumTransito', 'Acumulado: accidentes de tránsito'], ['acumDiasTransito', 'Acumulado: días por tránsito'], ['acumLuto', 'Acumulado: casos por luto'], ['acumDiasLuto', 'Acumulado: días por luto']];

  /* ---------------- PANTALLAS SIN DUPLICADOS ----------------
     Si se abren dos pantallas casi al tiempo (por ejemplo, al cambiar de proyecto), cada una dibuja en su propia caja y solo queda visible la última. */
  Object.keys(J.PANTALLAS).forEach(k => { const f = J.PANTALLAS[k]; if (typeof f !== 'function' || f._caja) return;
    const g = async (m, ...a) => { if (!m || m.id !== 'main') return f(m, ...a); const caja = el('div', { class: 'pantalla' }); m.innerHTML = ''; m.append(caja); return f(caja, ...a); };
    g._caja = true; J.PANTALLAS[k] = g; });

  /* ---------------- AYUDA ---------------- */
  const tituloPrev = J.titulo;
  const AYUDA17 = { subcontratos: '1) "+ Nuevo subcontrato": datos del contratista, AIU, anticipo, retegarantía e ítems (cada uno ligado a un ítem del presupuesto). 2) Guardar y subir el contrato firmado. 3) "+ Nueva acta de obra": elija los ítems ejecutados y la cantidad; firme "Elaboró". 4) El director aprueba. 5) "Descargar acta (PDF)".' };
  J.titulo = (t, ...ac) => { const mod = (location.hash.split('/')[1] || 'inicio'), ay = AYUDA17[mod]; return ay ? tituloPrev(t, ...ac, el('button', { class: 'btn sec mini ayuda-btn', onclick: () => J.modal('¿Cómo se usa?', el('p', {}, ay), [{ t: 'Entendido', v: true }]) }, '? Ayuda')) : tituloPrev(t, ...ac); };
})();
