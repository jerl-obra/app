/* v1.8 · INVENTARIO GENERAL DE LA EMPRESA
   Todos los artículos, materiales, equipos y herramientas de JERL: en qué obra, interventoría o bodega están, en qué estado,
   y su historia (kárdex). El encargado de compras lo ve y lo controla todo: crea bodegas, ingresa artículos, hace traslados
   y bajas uno a uno o en bloque con la plantilla de Excel (cada carga queda registrada con su detalle). */
(function () {
  'use strict';
  const J = window.JERL, { el, fechaCO } = J;
  const CATS = ['Equipo', 'Herramienta', 'EPP / SST', 'Material'], ESTS = ['Bueno', 'Regular', 'Dañado', 'En reparación'];
  const CLAVES = ['id', 'movimiento', 'codigo', 'descripcion', 'categoria', 'und', 'cantidad', 'estado', 'lugar', 'sitio', 'responsable', 'serial', 'origen', 'destino', 'mover', 'motivo'];
  const num = (n, d) => J.num ? J.num(n, d) : String(n);

  async function pantalla(m, sub) {
    const r = await J.api('invgen.listar', {}, { texto: 'Cargando el inventario de toda la empresa…' });
    const adm = r.puedeAdministrar, reg = J.puede('inventarioGeneral', 'R');
    const enTransito = r.traslados.filter(t => !(t.firmas || {}).recibe && !/^Baja/.test((t.datos || {}).tipoMov || '') && t.estado !== 'Anulado' && t.estado !== 'Borrador' && t.estado !== 'Recibido');
    m.append(J.titulo('Inventario general de la empresa',
      reg ? el('button', { class: 'btn', onclick: () => articulo(null, r) }, '+ Artículo') : '',
      reg ? el('button', { class: 'btn sec', onclick: () => { J._origenTraslado = r.bodegas[0] ? 'B:' + r.bodegas[0].nombre : null; J.ir('#/inventario/traslado/nuevo'); } }, '+ Traslado o baja') : '',
      adm ? el('button', { class: 'btn sec', onclick: () => bodegas(r) }, 'Bodegas') : '',
      el('button', { class: 'btn sec', onclick: plantilla }, 'Descargar plantilla Excel'),
      adm ? el('button', { class: 'btn sec', onclick: () => cargarExcel() }, 'Cargar Excel') : ''));
    m.append(el('div', { class: 'card' }, el('p', { class: 'ayuda' }, 'Aquí está todo lo de JERL, esté en una obra, en una interventoría o en una bodega. Cada obra sigue viendo y manejando lo suyo en "Inventario y traslados"; el encargado de compras ve y controla todo desde aquí. ' +
      'Los traslados los registra la Ing. Residente de la obra de origen (con fotos de salida), los autoriza el encargado de compras o el director de proyectos, y los recibe el residente o almacenista del destino (con fotos de llegada). ' +
      'Para ingresos, traslados o bajas en bloque: descargue la plantilla, llénela y use "Cargar Excel": la app revisa todas las filas antes de aplicar y deja la carga registrada (CI-001, CI-002…).'),
      !r.bodegas.length && adm ? el('p', { class: 'chip bad' }, 'Aún no hay bodegas. Si JERL guarda artículos fuera de las obras, créelas con el botón "Bodegas".') : ''));

    const activos = r.inventario.filter(i => i.estado !== 'Dado de baja');
    const porLugar = {}; activos.forEach(i => { (porLugar[i.lugar] = porLugar[i.lugar] || { n: 0, nombre: i.lugarNombre }).n++; });
    m.append(el('div', { class: 'tarjetas' },
      el('div', { class: 'tarjeta' }, el('b', {}, String(activos.length)), el('small', {}, 'artículos activos')),
      el('div', { class: 'tarjeta' }, el('b', {}, String(Object.keys(porLugar).length)), el('small', {}, 'lugares con artículos')),
      el('div', { class: 'tarjeta' }, el('b', { class: enTransito.length ? 'mal' : '' }, String(enTransito.length)), el('small', {}, 'traslados sin recibir')),
      el('div', { class: 'tarjeta' }, el('b', {}, String(activos.filter(i => i.estado === 'Dañado' || i.estado === 'En reparación').length)), el('small', {}, 'dañados o en reparación')),
      el('div', { class: 'tarjeta' }, el('b', {}, String(r.inventario.length - activos.length)), el('small', {}, 'dados de baja'))));

    const f = { lugar: '', cat: '', est: '', q: '', bajas: false };
    const zona = el('div', {});
    const filtrar = () => {
      zona.innerHTML = '';
      const q = f.q.trim().toLowerCase();
      const lista = r.inventario.filter(i => (f.bajas || i.estado !== 'Dado de baja') && (!f.lugar || i.lugar === f.lugar) && (!f.cat || i.categoria === f.cat) && (!f.est || i.estado === f.est) &&
        (!q || [i.descripcion, i.codigo, i.responsable, i.ubicacion, (i.equipo || {}).serial].join(' ').toLowerCase().includes(q)));
      zona.append(el('p', { class: 'ayuda' }, lista.length + ' artículo(s). Toque una fila para ver su historia (kárdex) y sus fotos.'),
        J.tabla([{ t: 'Código', k: 'codigo' }, { t: 'Descripción', k: 'descripcion' }, { t: 'Categoría', k: 'categoria' }, { t: 'Cant.', f: x => num(x.cantidad, 2) + ' ' + (x.und || ''), c: 'num' },
          { t: 'Estado', f: x => J.chipEstado(x.estado) }, { t: 'Lugar', k: 'lugarNombre' }, { t: 'Sitio', k: 'ubicacion' }, { t: 'Responsable', k: 'responsable' }, { t: 'Serial', f: x => (x.equipo || {}).serial || '' },
          { t: '', f: x => reg ? el('button', { class: 'btn mini sec', onclick: e => { e.stopPropagation(); articulo(x, r); } }, 'Editar') : '' }], lista, { click: x => historia(x) }));
    };
    m.append(el('div', { class: 'card fila-in' },
      J.campo('Lugar', J.sel([{ v: '', t: 'Todos los lugares' }].concat(r.lugares.map(l => ({ v: l.id, t: (l.tipo === 'Bodega' ? 'Bodega · ' : l.tipo + ' · ') + l.nombre + (porLugar[l.id] ? ' (' + porLugar[l.id].n + ')' : '') }))), '', v => { f.lugar = v; filtrar(); }), 'Obra, interventoría o bodega.'),
      J.campo('Categoría', J.sel([{ v: '', t: 'Todas' }].concat(CATS.map(c => ({ v: c, t: c }))), '', v => { f.cat = v; filtrar(); })),
      J.campo('Estado', J.sel([{ v: '', t: 'Todos' }].concat(ESTS.map(c => ({ v: c, t: c }))), '', v => { f.est = v; filtrar(); })),
      J.campo('Buscar', J.inp('text', '', v => { f.q = v; filtrar(); }, { placeholder: 'Descripción, código, serial, responsable' })),
      J.campo('Ver también los dados de baja', J.sel(['No', 'Sí'], 'No', v => { f.bajas = v === 'Sí'; filtrar(); }))), zona);
    filtrar();

    m.append(el('h2', {}, 'Traslados y bajas de toda la empresa'), el('p', { class: 'ayuda' }, 'Los que están "Registrado" esperan la autorización del encargado de compras o del director; los "Autorizado (en tránsito)" esperan que el destino los reciba con fotos de llegada.'),
      J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Tipo', f: x => (x.datos || {}).tipoMov }, { t: 'Origen → destino', f: x => ((x.datos || {}).origen || '') + (/^Baja/.test((x.datos || {}).tipoMov || '') ? '' : ' → ' + ((x.datos || {}).destino || '')) },
        { t: 'Artículos', f: x => ((x.datos || {}).lineas || []).map(l => l.cantidad + ' ' + (l.und || '') + ' ' + (l.descripcion || '')).join(' · ') }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
        r.traslados, { click: x => J.ir('#/inventario/traslado/' + x.id) }));
    if (r.cargas.length) m.append(el('h2', {}, 'Cargas de Excel'), J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Cargó', k: 'creadoPor' },
      { t: 'Movimientos', f: x => Object.keys(x.resumen).filter(k => x.resumen[k]).map(k => k + ': ' + x.resumen[k]).join(' · ') }], r.cargas, { click: x => verCarga(x) }));
    m.append(el('h2', {}, 'Kárdex de toda la empresa (últimos movimientos)'), J.tabla([{ t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Descripción', k: 'descripcion' }, { t: 'Movimiento', k: 'movimiento' }, { t: 'Cant.', k: 'cantidad', c: 'num' },
      { t: 'Desde', k: 'desde' }, { t: 'Hacia', k: 'hacia' }, { t: 'Soporte', k: 'soporte' }, { t: 'Registró', k: 'registro' }, { t: 'Autorizó', k: 'autorizo' }], r.kardex.slice(0, 200)));
  }

  async function historia(x) {
    try {
      const h = await J.api('invgen.kardex', { id: x.id }, { texto: 'Buscando la historia…' });
      const im = h.fotos.length ? (await J.api('fotos.miniaturas', { ids: h.fotos.slice(0, 8).map(f => f.archivoId) }, { silencio: true })).imagenes : {};
      await J.modal('Historia · ' + x.descripcion, el('div', {},
        el('p', {}, el('b', {}, 'Está en: '), h.lugar + (x.ubicacion ? ' · ' + x.ubicacion : ''), el('br'), el('b', {}, 'Cantidad: '), num(h.articulo.cantidad, 2) + ' ' + (h.articulo.und || ''), ' · ', el('b', {}, 'Estado: '), h.articulo.estado),
        h.fotos.length ? el('div', { class: 'galeria' }, h.fotos.slice(0, 8).map(f => el('a', { class: 'mini-img', href: f.url, target: '_blank' }, im[f.archivoId] ? el('img', { src: im[f.archivoId] }) : 'Foto'))) : el('p', { class: 'ayuda' }, 'Sin fotos del artículo.'),
        J.tabla([{ t: 'Fecha', f: k => fechaCO(k.fecha) }, { t: 'Movimiento', k: 'movimiento' }, { t: 'Cant.', k: 'cantidad', c: 'num' }, { t: 'Desde', k: 'desde' }, { t: 'Hacia', k: 'hacia' }, { t: 'Soporte', k: 'soporte' }, { t: 'Registró', k: 'registro' }, { t: 'Autorizó', k: 'autorizo' }, { t: 'Observación', k: 'observacion' }], h.kardex)),
        [{ t: 'Cerrar', v: true }]);
    } catch (e) { J.aviso(e.message, 'rojo'); }
  }

  async function articulo(x, r) {
    const d = Object.assign({ categoria: 'Herramienta', estado: 'Bueno', und: 'Und', origen: 'Propiedad de la empresa' }, x ? JSON.parse(JSON.stringify(x)) : {});
    d.equipo = d.equipo || {};
    let lugar = x ? x.lugar : (r.bodegas[0] ? 'B:' + r.bodegas[0].nombre : ''), foto = null;
    const cont = el('div', { class: 'form' });
    const pintar = () => {
      cont.innerHTML = '';
      cont.append(J.campo('Descripción', J.inp('text', d.descripcion, v => d.descripcion = v), 'Nombre del artículo. Ej.: Andamio tubular de 1,5 m, Pulidora 7" DeWalt.'),
        J.campo('Código', J.inp('text', d.codigo, v => d.codigo = v), 'Por asignar: JERL definirá la codificación oficial.'),
        J.campo('Categoría', J.sel(CATS, d.categoria, v => d.categoria = v), 'Equipo = máquina o equipo eléctrico/mecánico · Herramienta = manual · EPP / SST = protección y seguridad · Material = consumible.'),
        el('div', { class: 'fila-in' }, J.campo('Unidad', J.inp('text', d.und, v => d.und = v)), J.campo('Cantidad', J.inp('number', d.cantidad, v => d.cantidad = v, { step: 'any', disabled: !!x }), x ? 'La cantidad solo cambia con movimientos (traslados, bajas, cargas de Excel): así queda la traza.' : ''),
          J.campo('Estado', J.sel(ESTS, d.estado, v => d.estado = v), 'Bueno = funciona · Regular = funciona con fallas · Dañado = no funciona · En reparación.')),
        x ? el('p', { class: 'ayuda' }, 'Está en: ' + x.lugarNombre + '. Para cambiarlo de lugar haga un traslado.') :
          J.campo('Lugar donde está', J.sel([{ v: '', t: '— Elija —' }].concat(r.lugares.map(l => ({ v: l.id, t: (l.tipo === 'Bodega' ? 'Bodega · ' : l.tipo + ' · ') + l.nombre }))), lugar, v => lugar = v), 'Obra, interventoría o bodega.'),
        J.campo('Sitio dentro del lugar (opcional)', J.inp('text', d.ubicacion, v => d.ubicacion = v), 'Ej.: Contenedor 2, estante A.'),
        J.campo('Responsable', J.inp('text', d.responsable, v => d.responsable = v), 'Quien responde por el artículo en ese lugar.'),
        x ? '' : J.campo('Origen', J.sel(['Propiedad de la empresa', 'Compra nueva', 'Alquiler', 'Préstamo de un tercero'], d.origen, v => d.origen = v), 'De dónde salió el artículo.'),
        J.campo('Serial (si tiene)', J.inp('text', d.equipo.serial, v => d.equipo.serial = v)),
        J.campo('Observación', J.inp('text', d.observacion, v => d.observacion = v)),
        J.campo(x ? 'Foto (opcional al editar)' : 'Foto del artículo (obligatoria)', el('div', {}, J.botonesSoporte(fl => { foto = fl; pintar(); }, { escanear: false, soloImagen: true }), el('span', { class: foto ? 'ayuda' : 'mal' }, foto ? 'Foto lista: ' + foto.name : x ? '' : 'Falta la foto'))));
    };
    pintar();
    const ok = await J.modal(x ? 'Editar artículo' : 'Nuevo artículo en el inventario de la empresa', cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Guardar', v: async () => {
      if (!String(d.descripcion || '').trim()) { J.aviso('Escriba la descripción.', 'naranja'); return false; }
      if (!x && !lugar) { J.aviso('Elija el lugar donde está.', 'naranja'); return false; }
      if (!x && !(Number(d.cantidad) > 0)) { J.aviso('La cantidad debe ser mayor que 0.', 'naranja'); return false; }
      if (!x && !foto) { J.aviso('Falta la foto del artículo (obligatoria).', 'naranja'); return false; }
      try {
        const fm = foto ? await J.marcaDeAgua(foto, { tipo: 'Inventario', frente: '', item: '', comentario: d.descripcion, modulo: 'inventario' }) : null;
        await J.api('invgen.guardar', { elemento: d, lugar, foto: fm || undefined }, { texto: 'Guardando…' }); return true;
      } catch (e) { J.aviso(e.message, 'rojo'); return false; }
    } }]);
    if (ok) { J.aviso('Guardado.', 'verde'); J.ir('#/inventarioGeneral'); }
  }

  async function bodegas(r) {
    const lista = JSON.parse(JSON.stringify(r.bodegas || []));
    const cont = el('div', { class: 'form' });
    const pintar = () => {
      cont.innerHTML = '';
      cont.append(el('p', { class: 'ayuda' }, 'Bodegas de JERL fuera de las obras. Escriba el nombre tal como lo conocen en la empresa. Una bodega con artículos no se puede quitar: primero traslade lo que tiene.'));
      lista.forEach((b, i) => cont.append(el('div', { class: 'fila' }, J.campo('Nombre de la bodega', J.inp('text', b.nombre, v => b.nombre = v)), J.campo('Dirección', J.inp('text', b.direccion, v => b.direccion = v)),
        J.campo('Responsable', J.inp('text', b.responsable, v => b.responsable = v)), el('button', { class: 'btn-x', onclick: () => { lista.splice(i, 1); pintar(); } }, '×'))));
      cont.append(el('button', { class: 'btn sec mini', onclick: () => { lista.push({ nombre: '', direccion: '', responsable: '' }); pintar(); } }, '+ Agregar bodega'));
    };
    pintar();
    const ok = await J.modal('Bodegas de la empresa', cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Guardar', v: async () => {
      try { await J.api('invgen.bodegas', { bodegas: lista }); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
    if (ok) { J.aviso('Bodegas guardadas.', 'verde'); J.ir('#/inventarioGeneral'); }
  }

  async function plantilla() {
    try { const r = await J.api('invgen.plantilla', {}, { texto: 'Armando la plantilla con todos los artículos…' }); J.descargar(r.xlsx); } catch (e) { J.aviso(e.message, 'rojo'); }
  }

  function leerFilas(archivo) {
    return new Promise((ok, mal) => {
      if (!window.XLSX) return mal(new Error('No se pudo cargar el lector de Excel. Revise la conexión a internet e intente de nuevo.'));
      const fr = new FileReader();
      fr.onload = () => { try {
        const wb = window.XLSX.read(new Uint8Array(fr.result), { type: 'array' });
        const h = wb.Sheets.ARTICULOS || wb.Sheets[wb.SheetNames[0]];
        const filas = window.XLSX.utils.sheet_to_json(h, { header: 1, defval: '', raw: true });
        if (!filas.length || String(filas[0][1] || '').toUpperCase().indexOf('MOVIMIENTO') < 0) throw new Error('El archivo no tiene la forma de la plantilla (hoja ARTICULOS, columna B = MOVIMIENTO). Descargue la plantilla de nuevo.');
        ok(filas.slice(1).map(f => { const o = {}; CLAVES.forEach((k, i) => o[k] = typeof f[i] === 'string' ? f[i].trim() : f[i]); return o; }).filter(o => CLAVES.some(k => o[k] !== '')));
      } catch (e) { mal(e); } };
      fr.onerror = () => mal(new Error('No se pudo leer el archivo.'));
      fr.readAsArrayBuffer(archivo);
    });
  }
  async function cargarExcel() {
    let archivo = null;
    const ok = await J.modal('Cargar Excel de inventario', el('div', { class: 'form' },
      el('p', { class: 'ayuda' }, 'Use la plantilla que descarga con el botón "Descargar plantilla Excel". En la columna MOVIMIENTO escriba Ingreso, Actualizar, Traslado o Baja (las filas con "Sin cambio" no se tocan). Primero la app revisa todo y le muestra el resumen; nada se aplica hasta que usted confirme.'),
      J.campo('Archivo de Excel', el('input', { type: 'file', accept: '.xlsx,.xls', onchange: e => archivo = e.target.files[0] }))),
      [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Revisar', v: () => { if (!archivo) { J.aviso('Elija el archivo.', 'naranja'); return false; } return true; } }]);
    if (!ok) return;
    let filas;
    try { filas = await leerFilas(archivo); } catch (e) { return J.aviso(e.message, 'rojo'); }
    try {
      const rev = await J.api('invgen.importar', { filas, soloRevisar: true }, { texto: 'Revisando ' + filas.length + ' filas…' });
      if (rev.errores && rev.errores.length) {
        return J.modal('El archivo tiene errores: no se aplicó nada', el('div', {}, el('p', { class: 'ayuda' }, 'Corrija estas filas en el Excel y vuelva a cargarlo.'), el('ul', {}, rev.errores.slice(0, 60).map(t => el('li', {}, t))), rev.errores.length > 60 ? el('p', {}, '… y ' + (rev.errores.length - 60) + ' más.') : ''), [{ t: 'Cerrar', v: true }]);
      }
      const s = rev.resumen;
      const si = await J.modal('Confirmar la carga', el('div', {}, el('p', {}, 'La revisión salió bien. Se aplicará:'), el('ul', {}, Object.keys(s).filter(k => s[k]).map(k => el('li', {}, k + ': ' + s[k] + ' fila(s)'))),
        el('p', { class: 'ayuda' }, 'Quedará registrada como una carga (CI-…) con su detalle y cada movimiento en el kárdex del artículo, a su nombre. Los traslados hechos por Excel no llevan fotos ni firmas: úselos para cargas iniciales o ajustes; para mover cosas entre obras use "+ Traslado o baja".')),
        [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Aplicar', v: true }]);
      if (!si) return;
      const ap = await J.api('invgen.importar', { filas, nombreArchivo: archivo.name }, { texto: 'Aplicando…' });
      if (!ap.aplicado) return J.aviso((ap.errores || []).join(' · ') || 'No se aplicó.', 'rojo');
      J.aviso('Carga ' + ap.consecutivo + ' aplicada.', 'verde'); J.ir('#/inventarioGeneral');
    } catch (e) { J.aviso(e.message, 'rojo'); }
  }
  async function verCarga(x) {
    try { const r = await J.api('registros.obtener', { id: x.id });
      await J.modal('Carga ' + x.consecutivo + ' · ' + fechaCO(x.fecha), el('div', {}, el('p', { class: 'ayuda' }, 'Cargó: ' + x.creadoPor + ((r.registro.datos || {}).archivo ? ' · Archivo: ' + r.registro.datos.archivo : '')),
        J.tabla([{ t: 'Movimiento', f: f => f[0] }, { t: 'Artículo', f: f => f[1] }, { t: 'Cant.', f: f => f[2], c: 'num' }, { t: 'Lugar / motivo', f: f => f[3] }], (r.registro.datos || {}).detalle || [])), [{ t: 'Cerrar', v: true }]);
    } catch (e) { J.aviso(e.message, 'rojo'); }
  }

  // Misma caja por pantalla que las demás (evita pantallas duplicadas)
  J.PANTALLAS.inventarioGeneral = async (m, ...a) => { if (!m || m.id !== 'main') return pantalla(m, ...a); const caja = el('div', { class: 'pantalla' }); m.innerHTML = ''; m.append(caja); return pantalla(caja, ...a); };
  J.PANTALLAS.inventarioGeneral._caja = true;
})();
