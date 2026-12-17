/* Pantallas 4 (versión 1.2): fotos dentro de cada formato, búsqueda de fotos, centro de documentos por dependencia,
   adicional NO PAGO, control de equipos, solicitudes de corrección y "Ver perfil como". */
(function () {
  'use strict';
  const J = window.JERL, { el, esc, fechaCO } = J;
  const DEPS = ['SST', 'Técnica', 'Administrativa y financiera', 'Social', 'Ambiental'];
  const DEP_MOD = { sst: 'SST', personal: 'SST', inicio: 'Técnica', bitacora: 'Técnica', fotos: 'Técnica', cantidades: 'Técnica', cronograma: 'Técnica', avance: 'Técnica', actas: 'Técnica', adicionales: 'Técnica',
    requisiciones: 'Administrativa y financiera', facturas: 'Administrativa y financiera', caja: 'Administrativa y financiera', inventario: 'Administrativa y financiera' };
  const NOM_MOD = { sst: 'Formatos SST', personal: 'Control de personal', inicio: 'Resumen ejecutivo', bitacora: 'Bitácora', fotos: 'Fotos generales', cantidades: 'Cantidades y mediciones', cronograma: 'Cronograma y avance',
    avance: 'Cronograma y avance', actas: 'Actas', adicionales: 'Adicionales y no previstos', requisiciones: 'Requisiciones', facturas: 'Facturas', caja: 'Caja menor', inventario: 'Inventario y traslados' };
  J.DEP_MOD = DEP_MOD; J.NOM_MOD = NOM_MOD;
  const descargarPar = r => { J.descargar(r.xlsx); if (r.pdf) J.descargar(r.pdf); };
  const leerArchivo = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });

  /** ¿Se puede editar este registro? (no firmado, o con permiso temporal del administrador) */
  J.soloLectura = (reg, modulo) => !J.puede(modulo, 'R') || !!(reg && (reg.estado === 'Anulado' || (reg.bloqueado !== undefined ? reg.bloqueado && !reg.puedeEditar : Object.keys(reg.firmas || {}).length)));

  /* ======================= ESCANEAR (modo documento) ======================= */
  /** Convierte la foto de un papel en "escaneo": escala de grises con más contraste, para que la factura se lea bien. */
  J.modoDocumento = async (archivo) => {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL.createObjectURL(archivo); });
    const k = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight)), W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
    const c = el('canvas', { width: W, height: H }), x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data; let min = 255, max = 0;
    for (let i = 0; i < p.length; i += 4) { const g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = g; if (g < min) min = g; if (g > max) max = g; }
    const r = Math.max(1, max - min);
    for (let i = 0; i < p.length; i += 4) { let g = (p[i] - min) * 255 / r; g = g > 200 ? 255 : g < 60 ? Math.max(0, g * 0.6) : g; p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9));
    return new File([blob], (archivo.name || 'escaneo').replace(/\.\w+$/, '') + '_escaneo.jpg', { type: 'image/jpeg' });
  };
  /** Botones para soportes: Tomar foto · Escanear documento · Subir PDF o imagen. Llama alElegir(archivo) con el archivo listo. */
  J.botonesSoporte = (alElegir, op = {}) => {
    const mk = (texto, attrs, transformar, clase) => {
      const inp = el('input', Object.assign({ type: 'file', style: 'display:none', onchange: async e => { const fs = [...e.target.files]; e.target.value = ''; for (const a of fs) { try { alElegir(transformar ? await transformar(a) : a); } catch (er) { J.aviso(er.message, 'rojo'); } } } }, attrs));
      return el('label', { class: 'btn ' + (clase || 'sec') }, texto, inp);
    };
    return el('div', { class: 'barra' },
      mk('Tomar foto', { accept: 'image/*', capture: 'environment' }, null, 'rojo'),
      op.escanear !== false ? mk('Escanear documento', { accept: 'image/*', capture: 'environment' }, J.modoDocumento) : '',
      mk(op.soloImagen ? 'Elegir de la galería' : 'Subir PDF o imagen', { accept: op.soloImagen ? 'image/*' : 'image/*,application/pdf', multiple: !!op.multiple }));
  };

  /* ======================= FOTOS DENTRO DE CADA FORMATO ======================= */
  /**
   * Panel de fotos de un formato: se toman aquí mismo y quedan ligadas al documento (salen en su anexo fotográfico).
   * op: { registroId, modulo, titulo, obligatorio, soloLectura, tipos, tipo, conFrente, conItem, frente, item, comentario, ayuda, alCambiar }
   */
  J.panelFotos = (op) => {
    const caja = el('div', { class: 'card' }), cfg = J.st.config;
    const meta = { tipo: op.tipo || (op.tipos ? op.tipos[0] : 'Evidencia'), frente: op.frente || '', item: op.item || '', comentario: '' };
    let fotos = [];
    const pintar = async () => {
      fotos = (await J.api('fotos.listar', { registroId: op.registroId }, { silencio: true })).fotos;
      caja.innerHTML = '';
      caja.append(el('h2', {}, (op.titulo || 'Fotos de evidencia') + (op.obligatorio ? ' (obligatoria)' : ' (opcional)') + ' · ' + fotos.length),
        el('p', { class: 'ayuda' }, (op.ayuda ? op.ayuda + ' ' : '') + 'Las fotos se toman aquí y quedan guardadas en este mismo documento: salen en su anexo fotográfico y en Drive, en la carpeta de ' + (DEP_MOD[op.modulo] || 'Técnica') + '. Llevan marca de agua (logo, obra, fecha y hora, GPS y quién la tomó).' + (op.obligatorio ? ' Sin al menos una foto, la app no deja firmar.' : '')));
      if (op.obligatorio && !fotos.length) caja.append(el('p', { class: 'chip bad' }, 'Falta la foto de evidencia'));
      if (!op.soloLectura && J.puede(op.modulo, 'R')) {
        const itemsDe = () => J.st.items;   // v1.5: todos los ítems del presupuesto
        const selItem = el('select', { onchange: e => meta.item = e.target.value });
        const pintarItems = () => { selItem.innerHTML = ''; selItem.append(el('option', { value: '' }, 'Sin ítem')); itemsDe().forEach(i => selItem.append(el('option', { value: i.item, selected: meta.item === i.item }, J.nomItem(i)))); };
        pintarItems();
        const fila = el('div', { class: 'fila-in' });
        if (op.tipos) fila.append(J.campo('Tipo de foto', J.sel(op.tipos, meta.tipo, v => meta.tipo = v), 'Define la subcarpeta en Drive (por ejemplo Avance de obra, Lluvias, Novedades).'));
        if (op.conFrente) fila.append(J.campo('Frente de trabajo', J.sel([''].concat(cfg.frentes.map(f => f.nombre)), meta.frente, v => { meta.frente = v; pintarItems(); }), 'Dónde se tomó.'));
        if (op.conItem) fila.append(J.campo('Ítem del presupuesto', selItem, 'Opcional.'));
        fila.append(J.campo('Qué muestra la foto', J.inp('text', '', v => meta.comentario = v), 'Queda escrito en la marca de agua.'));
        caja.append(fila, J.botonesSoporte(async a => {
          J.cargando(true, 'Poniendo marca de agua…');
          try {
            const f = await J.marcaDeAgua(a, Object.assign({}, meta, { comentario: ((op.comentario || '') + (meta.comentario ? ' · ' + meta.comentario : '')).replace(/^ · /, ''), registroId: op.registroId, modulo: op.modulo }));
            J.cargando(false);
            const x = await J.api('foto.subir', { foto: f }, { cola: true, desc: 'Foto ' + (op.titulo || ''), texto: 'Guardando la foto…' });
            if (x.foto) J.aviso('Foto guardada: ' + x.foto.consecutivo, 'verde');
            await pintar(); if (op.alCambiar) op.alCambiar(fotos);
          } catch (e) { J.aviso(e.message, 'rojo'); } finally { J.cargando(false); }
        }, { escanear: false, soloImagen: true, multiple: true }));
      }
      const gal = el('div', { class: 'galeria' }); caja.append(gal);
      fotos.slice(0, 48).forEach(f => gal.append(el('figure', { 'data-id': f.archivoId }, el('a', { class: 'mini-img', href: f.url, target: '_blank', rel: 'noopener' }),
        el('figcaption', {}, el('b', {}, f.consecutivo), ' · ' + f.tipo + ' · ' + fechaCO(f.fecha) + ' ' + f.fecha.slice(11, 16) + (f.comentario ? ' · ' + f.comentario.slice(0, 60) : '')))));
      if (fotos.length) { const im = await J.api('fotos.miniaturas', { ids: fotos.slice(0, 24).map(f => f.archivoId) }, { silencio: true }); gal.querySelectorAll('figure').forEach(fg => { const s = im.imagenes[fg.dataset.id]; if (s) fg.firstChild.append(el('img', { src: s, loading: 'lazy' })); }); }
      return fotos;
    };
    caja.cargar = pintar; caja.fotos = () => fotos;
    pintar();
    return caja;
  };
  /** Anexo fotográfico (HTML para el PDF) con las fotos ligadas a un registro. */
  J.anexoFotosDe = async (registroId, titulo, extra) => {
    let fs = (await J.api('fotos.listar', { registroId }, { silencio: true })).fotos;
    if (extra) fs = fs.concat(extra.filter(x => !fs.some(y => y.id === x.id)));
    fs = fs.slice(0, 24); if (!fs.length) return '';
    const imgs = (await J.api('fotos.miniaturas', { ids: fs.map(x => x.archivoId) }, { texto: 'Preparando el anexo fotográfico…' })).imagenes;
    return window.INTERNOS.anexoFotos(fs, imgs).replace('REGISTRO FOTOGRÁFICO DEL DÍA', titulo || 'REGISTRO FOTOGRÁFICO');
  };
  /** Exige al menos una foto antes de firmar (se usa en datosAntes del panel de firmas). */
  J.exigirFoto = async (registroId, texto) => {
    const n = (await J.api('fotos.listar', { registroId }, { silencio: true })).fotos.length;
    if (!n) { J.aviso(texto || 'Falta la foto de evidencia (obligatoria). Tómela en este mismo formato, en "Fotos de evidencia", y vuelva a firmar.', 'rojo'); return false; }
    return true;
  };

  /* ======================= MÓDULO FOTOS: SOLO BÚSQUEDA ======================= */
  J.PANTALLAS.fotos = async (m) => {
    const cfg = J.st.config;
    m.append(J.titulo('Buscar fotos'), el('p', { class: 'ayuda' }, 'Aquí solo se buscan fotos. Las fotos se toman dentro de cada formato (bitácora, mediciones, requisiciones, SST, inventario, facturas, caja menor…) para que cada documento quede con sus propias evidencias. Usted ve solo las fotos de los módulos a los que tiene acceso. Toque "Abrir el documento" para ir al formato de la foto.'));
    const fil = { dependencia: '', modulo: '', tipo: '', frente: '', desde: '', hasta: '', texto: '', conDocumento: true }, res = el('div', {});
    const mods = Object.keys(NOM_MOD).filter(k => J.puede(k, 'V') && k !== 'inicio' && k !== 'personal' && k !== 'avance');
    const buscar = async () => {
      const r = await J.api('fotos.listar', fil, { texto: 'Buscando…' }); res.innerHTML = '';
      res.append(el('div', { class: 'barra' }, el('span', {}, r.fotos.length + ' foto(s)' + (r.fotos.length >= 300 ? ' (máximo 300: filtre más)' : '')), r.fotos.length && J.puede('fotos', 'V') ? el('button', { class: 'btn sec', onclick: async () => {
        try { const z = await J.api('fotos.zip', { ids: r.fotos.map(f => f.archivoId) }, { texto: 'Armando el ZIP…' }); window.open(z.url, '_blank'); if (z.recortado) J.aviso('El ZIP se limitó a 45 MB; filtre por fechas para descargar el resto.', 'naranja'); } catch (e) { J.aviso(e.message, 'rojo'); }
      } }, 'Descargar estas fotos (ZIP)') : ''));
      const gal = el('div', { class: 'galeria' }); res.append(gal);
      const pag = r.fotos.slice(0, 36);
      pag.forEach(f => gal.append(el('figure', { 'data-id': f.archivoId }, el('a', { class: 'mini-img', href: f.url, target: '_blank', rel: 'noopener' }),
        el('figcaption', {}, el('b', {}, f.consecutivo), ' · ' + (f.dependencia || '') + ' · ' + f.tipo + ' · ' + fechaCO(f.fecha) + ' ' + f.fecha.slice(11, 16), el('br'), (f.frente || '') + (f.item ? ' · Ítem ' + f.item : '') + (f.comentario ? ' · ' + f.comentario.slice(0, 50) : ''),
          el('br'), f.ruta ? el('a', { href: f.ruta }, 'Abrir el documento: ' + f.documento) : el('span', { class: 'ayuda' }, f.documento || '')))));
      if (r.fotos.length > 36) res.append(el('p', { class: 'ayuda' }, 'Se muestran las 36 más recientes. Filtre por fechas o módulo para ver otras, o descárguelas en ZIP.'));
      if (pag.length) { const im = await J.api('fotos.miniaturas', { ids: pag.map(f => f.archivoId).slice(0, 24) }, { silencio: true }); const im2 = pag.length > 24 ? await J.api('fotos.miniaturas', { ids: pag.slice(24).map(f => f.archivoId) }, { silencio: true }) : { imagenes: {} };
        gal.querySelectorAll('figure').forEach(fg => { const s = im.imagenes[fg.dataset.id] || im2.imagenes[fg.dataset.id]; if (s) fg.firstChild.append(el('img', { src: s, loading: 'lazy' })); }); }
    };
    m.append(el('div', { class: 'card' }, el('div', { class: 'fila-in' },
      J.campo('Dependencia', J.sel([{ v: '', t: 'Todas' }].concat(DEPS.map(d => ({ v: d, t: d }))), '', v => fil.dependencia = v), 'SST, Técnica (obra), Administrativa y financiera, Social, Ambiental.'),
      J.campo('Módulo o formato', J.sel([{ v: '', t: 'Todos' }].concat(mods.map(k => ({ v: k, t: NOM_MOD[k] }))), '', v => fil.modulo = v)),
      J.campo('Tipo de foto', J.sel([{ v: '', t: 'Todos' }].concat((cfg.tiposEvidencia || []).map(x => ({ v: x, t: x }))), '', v => fil.tipo = v)),
      J.campo('Frente', J.sel([{ v: '', t: 'Todos' }].concat(cfg.frentes.map(x => ({ v: x.nombre, t: x.nombre }))), '', v => fil.frente = v)),
      J.campo('Desde', J.inp('date', '', v => fil.desde = v)), J.campo('Hasta', J.inp('date', '', v => fil.hasta = v)),
      J.campo('Buscar texto', J.inp('text', '', v => fil.texto = v), 'Palabras del comentario, consecutivo (FT-…), quién la tomó.')),
      el('button', { class: 'btn', onclick: buscar }, 'Buscar'), res));
    buscar();
  };

  /* ======================= DOCUMENTOS: TODO LO DESCARGABLE, POR DEPENDENCIA ======================= */
  const TIPO_TXT = { bitacora: 'Bitácora diaria', sst: 'Formato SST', requisicion: 'Requisición', traslado: 'Traslado o baja', acta: 'Acta de obra', adicional: 'Adicional / no previsto', nopago: 'Adicional NO PAGO (asume JERL)', factura: 'Factura', caja: 'Caja menor', balance: 'Balance de adiciones (mayores y menores cantidades)', viaje: 'Vale de control de viajes' };
  const RUTA = r => ({ bitacora: '#/bitacora/' + r.fecha, sst: '#/sst/' + r.subtipo + '/' + r.id, requisicion: '#/requisiciones/' + r.id, traslado: '#/inventario/traslado/' + r.id, acta: '#/actas/' + r.id,
    adicional: '#/adicionales/' + r.id, nopago: '#/adicionales/nopago/' + r.id, factura: '#/facturas/' + r.id, caja: '#/caja/' + r.id, balance: '#/adicionales/balance/' + r.id, viaje: '#/viajes/' + r.id })[r.tipo];
  /** Cómo se descarga cada tipo de registro (los PDF de formulario se arman en la app; los Excel los llena el servidor). */
  const DESCARGA = {
    requisicion: r => J.api('excel.requisicion', { id: r.id }, { texto: 'Llenando la requisición…' }).then(descargarPar),
    traslado: r => J.api('excel.inventario', { trasladoId: r.id }, { texto: 'Llenando el formato…' }).then(descargarPar),
    acta: r => J.api('excel.acta', { id: r.id }, { texto: 'Armando el acta…' }).then(descargarPar),
    caja: r => J.api('excel.caja', { id: r.id, logo: J.logoDataUrl }, { texto: 'Llenando la caja menor…' }).then(descargarPar),
    bitacora: r => J.DOC_BITACORA(r.id, 'pdf'),
    sst: async r => { const g = await J.api('registros.obtener', { id: r.id, conFirmas: true }, { texto: 'Preparando el formato…' }); return J.DOC_SST(g.registro, g.flujo, ESQ[r.subtipo], 'pdf'); },
    adicional: async r => { const g = await J.api('registros.obtener', { id: r.id, conFirmas: true }, { texto: 'Preparando…' }); return J.DOC_ADICIONAL(g.registro, g.flujo); },
    nopago: r => docNoPago(r.id),
    factura: r => J.api('excel.facturas', { logo: J.logoDataUrl }, { texto: 'Armando el cruce de facturas…' }).then(descargarPar),
    balance: r => J.api('excel.balance', { id: r.id, logo: J.logoDataUrl }, { texto: 'Llenando el balance…' }).then(descargarPar),
    viaje: r => J.api('excel.viaje', { id: r.id, logo: J.logoDataUrl }, { texto: 'Llenando el vale…' }).then(descargarPar)
  };
  J.DESCARGA = DESCARGA;
  const REPORTES = [
    { dep: 'Técnica', mod: 'inicio', t: 'Resumen ejecutivo de la obra (PDF)', f: () => J.descargarResumen && J.descargarResumen() },
    { dep: 'Técnica', mod: 'bitacora', t: 'Registro de control de lluvias (Excel y PDF)', pide: 'mes', f: (a, ms, dia) => J.api('excel.lluvias', { anio: a, mes: ms, fecha: dia }, { texto: 'Llenando lluvias…' }).then(descargarPar) },
    { dep: 'Técnica', mod: 'viajes', t: 'Relación de viajes del mes (Excel y PDF)', f: () => J.api('excel.viajes', { desde: J.hoy().slice(0, 8) + '01', hasta: J.hoy(), logo: J.logoDataUrl }, { texto: 'Armando la relación de viajes…' }).then(descargarPar) },
    { dep: 'Técnica', mod: 'cronograma', t: 'Cronograma de actividades – programado vs. ejecutado (Excel y PDF)', f: () => J.api('excel.cronograma', { corte: J.hoy(), logo: J.logoDataUrl }, { texto: 'Llenando el cronograma…' }).then(descargarPar) },
    { dep: 'Técnica', mod: 'avance', t: 'Avance de obra con curva S (Excel y PDF)', f: () => J.api('excel.avance', { corte: J.hoy() }, { texto: 'Llenando el avance…' }).then(descargarPar) },
    { dep: 'SST', mod: 'sst', t: 'Control mensual del plan SST (PDF)', pide: 'mes', f: (a, ms) => J.reporteCumplimientoSST(a, ms) },
    { dep: 'SST', mod: 'personal', t: 'Control de personal y horas extra (Excel y PDF)', pide: 'mes', f: (a, ms) => J.api('excel.personal', { anio: a, mes: ms }, { texto: 'Llenando el control de personal…' }).then(descargarPar) },
    { dep: 'Administrativa y financiera', mod: 'inventario', t: 'Inventario, kardex y control de equipos (Excel y PDF)', f: () => J.api('excel.inventario', {}, { texto: 'Llenando inventario…' }).then(descargarPar) },
    { dep: 'Administrativa y financiera', mod: 'facturas', t: 'Cruce de facturas contra requisiciones (Excel y PDF)', f: () => J.api('excel.facturas', { logo: J.logoDataUrl }, { texto: 'Armando el cruce…' }).then(descargarPar) }
  ];
  J.PANTALLAS.documentos = async (m, pest) => {
    const c = await J.api('documentos.catalogo', {}, { texto: 'Reuniendo los documentos…' });
    const deps = DEPS, actual = deps.includes(pest) ? pest : pest === 'historial' ? 'historial' : 'Técnica';
    const total = d => c.registros.filter(r => r.dependencia === d).length + REPORTES.filter(x => x.dep === d && J.puede(x.mod, 'V')).length;
    m.append(J.titulo('Documentos'), el('p', { class: 'ayuda' }, 'Aquí se descarga todo lo que se diligencia en la app, ya en su formato: cada bitácora, formato SST, requisición, acta, adicional, factura, caja menor y traslado, y los reportes en Excel. ' +
      'Está ordenado por dependencia, igual que las carpetas de Drive. Usted ve solo lo de los módulos a los que tiene acceso; Gerencia y el Administrador ven todo. Cada descarga queda guardada en Drive y en la pestaña "Ya generados".'));
    m.append(el('div', { class: 'pestanas' }, deps.map(d => el('a', { href: '#/documentos/' + encodeURIComponent(d), class: d === actual ? 'activo' : '' }, d + ' (' + total(d) + ')')),
      el('a', { href: '#/documentos/historial', class: actual === 'historial' ? 'activo' : '' }, 'Ya generados (' + c.documentos.length + ')')));
    const card = el('div', { class: 'card' }); m.append(card);
    if (actual === 'historial') {
      const fil = { dep: '', txt: '' }, cont = el('div', {});
      const pintar = () => { cont.innerHTML = ''; cont.append(J.tabla([{ t: 'Fecha', f: x => x.fecha.replace('T', ' ').slice(0, 16) }, { t: 'Dependencia', k: 'dependencia' }, { t: 'Módulo', f: x => NOM_MOD[x.modulo] || x.modulo }, { t: 'Documento', k: 'nombre' }, { t: 'Generó', k: 'usuario' }],
        c.documentos.filter(x => (!fil.dep || x.dependencia === fil.dep) && (!fil.txt || x.nombre.toLowerCase().includes(fil.txt.toLowerCase()))),
        { click: async x => { try { J.descargar(await J.api('documentos.descargar', { archivoId: x.archivoId }, { texto: 'Descargando…' })); } catch (e) { J.aviso(e.message, 'rojo'); } }, vacio: 'Aún no hay documentos generados.' })); };
      card.append(el('p', { class: 'ayuda' }, 'Copias exactas de lo que ya se descargó alguna vez (con la fecha en que se generó). Toque una fila para descargarla otra vez.'),
        el('div', { class: 'fila-in' }, J.campo('Dependencia', J.sel([{ v: '', t: 'Todas' }].concat(deps.map(d => ({ v: d, t: d }))), '', v => { fil.dep = v; pintar(); })), J.campo('Buscar', J.inp('text', '', v => { fil.txt = v; pintar(); }))), cont);
      pintar(); return;
    }
    if (actual === 'Social' || actual === 'Ambiental') card.append(el('p', {}, 'La dependencia ' + actual + ' ya tiene su carpeta en Drive. Sus formatos se agregarán cuando JERL los entregue.'));
    const reps = REPORTES.filter(x => x.dep === actual && J.puede(x.mod, 'V'));
    if (reps.length) {
      card.append(el('h2', {}, 'Reportes y formatos consolidados'));
      reps.forEach(x => {
        const mes = J.inp('month', J.hoy().slice(0, 7), () => { }), dia = J.inp('date', J.hoy(), () => { });
        card.append(el('div', { class: 'fila-in doc-rep' }, el('b', {}, x.t), x.pide === 'mes' ? J.campo('Mes', mes) : '', el('button', { class: 'btn sec', onclick: async () => {
          try { const [a, ms] = mes.value.split('-'); await x.f(a, ms, x.mod === 'bitacora' ? (mes.value === J.hoy().slice(0, 7) ? J.hoy() : mes.value + '-01') : dia.value); } catch (e) { J.aviso(e.message, 'rojo'); }
        } }, 'Descargar')));
      });
    }
    const regs = c.registros.filter(r => r.dependencia === actual);
    const grupos = {}; regs.forEach(r => (grupos[r.tipo] = grupos[r.tipo] || []).push(r));
    const fil = { desde: '', hasta: '', txt: '' };
    if (regs.length) card.append(el('h2', {}, 'Documentos diligenciados'), el('div', { class: 'fila-in' }, J.campo('Desde', J.inp('date', '', v => { fil.desde = v; pintarG(); })), J.campo('Hasta', J.inp('date', '', v => { fil.hasta = v; pintarG(); })),
      J.campo('Buscar', J.inp('text', '', v => { fil.txt = v; pintarG(); }), 'Consecutivo, estado o descripción.')));
    const contG = el('div', {}); card.append(contG);
    function pintarG() {
      contG.innerHTML = '';
      Object.keys(grupos).forEach(t => {
        const l = grupos[t].filter(r => (!fil.desde || r.fecha >= fil.desde) && (!fil.hasta || r.fecha <= fil.hasta) && (!fil.txt || (r.consecutivo + ' ' + r.estado + ' ' + r.descripcion + ' ' + (r.subtipo && window.ESQ && ESQ[r.subtipo] ? ESQ[r.subtipo].titulo : '')).toLowerCase().includes(fil.txt.toLowerCase())));
        contG.append(el('h3', {}, (TIPO_TXT[t] || t) + ' (' + l.length + ')'), J.tabla([{ t: 'Fecha', f: r => fechaCO(r.fecha) }, { t: 'No.', k: 'consecutivo' },
          { t: 'Documento', f: r => r.subtipo && window.ESQ && ESQ[r.subtipo] ? ESQ[r.subtipo].titulo : (r.descripcion || '') }, { t: 'Estado', f: r => J.chipEstado(r.estado) },
          { t: '', f: r => el('div', { class: 'barra', onclick: e => e.stopPropagation() },
            DESCARGA[r.tipo] ? el('button', { class: 'btn mini', onclick: async () => { try { await DESCARGA[r.tipo](r); } catch (e) { J.aviso(e.message, 'rojo'); } } }, r.tipo === 'factura' ? 'Descargar cruce' : 'Descargar') : '',
            el('a', { class: 'btn mini sec', href: RUTA(r) }, 'Abrir')) }], l.slice(0, 200), { click: r => J.ir(RUTA(r)), vacio: 'Sin documentos en este filtro.' }));
      });
    }
    pintarG();
    if (!regs.length && !reps.length && actual !== 'Social' && actual !== 'Ambiental') card.append(el('p', {}, 'No hay documentos de esta dependencia a los que usted tenga acceso.'));
  };

  /* ======================= ADICIONAL NO PAGO (obra extra que asume JERL) ======================= */
  const MOTIVOS_NP = ['Cortesía comercial con el cliente', 'Reproceso por error de la obra', 'Error de diseño o de cantidades del contratista', 'Garantía o posventa', 'Negociación: el cliente no reconoce el valor', 'Otro'];
  const totalNP = d => { const cd = (d.lineas || []).reduce((s, l) => s + Math.round(Number(l.cantidad || 0) * Number(l.vu || 0)), 0), a = J.st.config.aiu || {};
    const aiu = d.conAIU ? Math.round(cd * ((a.a || 0) + (a.i || 0) + (a.u || 0) * (1 + (a.iva || 0)))) : 0; return { cd, aiu, total: cd + aiu }; };
  async function noPagoLista(m) {
    const r = await J.api('registros.listar', { tipo: 'nopago' });
    const vivos = r.registros.filter(x => x.estado !== 'Anulado'), t = l => l.reduce((s, x) => s + Number(x.datos.total || 0), 0);
    m.append(J.titulo('Adicionales NO PAGO (obra extra que asume JERL)', J.puede('adicionales', 'R') ? el('a', { class: 'btn', href: '#/adicionales/nopago/nuevo' }, '+ Nuevo NO PAGO') : '', el('a', { class: 'btn sec', href: '#/adicionales' }, 'Volver a adicionales')));
    m.append(el('p', { class: 'ayuda' }, 'Aquí se documenta el trabajo adicional que se hizo y NO se le cobra al cliente porque lo asume JERL (cortesía, reproceso, error, garantía…). Flujo: la Ing. Residente lo elabora y sustenta con fotos → Gerencia aprueba que JERL asuma el costo. Nunca entra a un acta de cobro.'));
    m.append(el('div', { class: 'kpis' }, el('div', { class: 'kpi' }, el('span', {}, 'Registrados'), el('b', {}, String(vivos.length)), el('small', {}, J.money(t(vivos)))),
      el('div', { class: 'kpi' }, el('span', {}, 'Aprobados por Gerencia'), el('b', {}, String(vivos.filter(x => (x.firmas || {}).aprobo).length)), el('small', {}, J.money(t(vivos.filter(x => (x.firmas || {}).aprobo))))),
      el('div', { class: 'kpi' }, el('span', {}, 'Por aprobar'), el('b', {}, String(vivos.filter(x => x.estado === 'Sustentado').length)))));
    m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Descripción', f: x => x.datos.descripcion }, { t: 'Motivo', f: x => x.datos.motivo }, { t: 'Valor que asume JERL', f: x => J.money(x.datos.total), c: 'num' }, { t: 'Estado', f: x => J.chipEstado(x.estado) }],
      r.registros, { click: x => J.ir('#/adicionales/nopago/' + x.id), vacio: 'No hay registros NO PAGO.' }));
  }
  async function noPagoVer(m, id) {
    let reg = null, flujo = null;
    if (id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    const bk = J.borrador({ tipo: 'nopago', id: reg && reg.id, titulo: reg ? 'NO PAGO ' + reg.consecutivo : 'Nuevo adicional NO PAGO' });
    const d = bk.inicial(reg ? reg.datos : { fecha: J.hoy(), frente: '', item: '', descripcion: '', motivo: '', motivoDetalle: '', sustento: '', lineas: [{ descripcion: '', und: '', cantidad: '', vu: '' }], conAIU: false });
    const ro = J.soloLectura(reg, 'adicionales');
    m.append(J.titulo(reg ? 'NO PAGO ' + reg.consecutivo : 'Nuevo adicional NO PAGO', reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/adicionales/nopago' }, 'Volver')));
    const f = el('div', { class: 'card form' }), tot = el('p', {});
    const recalc = () => { const t = totalNP(d); tot.innerHTML = ''; tot.append(el('b', {}, 'Costo directo: ' + J.money(t.cd) + (d.conAIU ? ' · AIU e IVA: ' + J.money(t.aiu) : '') + ' · VALOR QUE ASUME JERL: ' + J.money(t.total))); };
    const pintar = () => {
      f.innerHTML = '';
      f.append(el('div', { class: 'fila-in' }, J.campo('Fecha', J.inp('date', d.fecha, v => d.fecha = v, { disabled: ro }), 'Cuándo se ejecutó el trabajo.'),
        J.campo('Frente de trabajo', J.sel([''].concat(J.st.config.frentes.map(x => x.nombre)), d.frente, v => d.frente = v), 'Dónde se hizo.'),
        J.campo('Ítem relacionado (opcional)', J.sel([{ v: '', t: 'Ninguno' }].concat(J.st.items.map(i => ({ v: i.item, t: J.nomItem(i) }))), d.item, v => d.item = v), 'Si el trabajo extra está ligado a un ítem del contrato.')),
        J.campo('Descripción del trabajo', J.inp('text', d.descripcion, v => d.descripcion = v, { disabled: ro }), 'Qué se hizo, en pocas palabras.'),
        J.campo('Motivo por el que JERL lo asume', J.sel([''].concat(MOTIVOS_NP), d.motivo, v => { d.motivo = v; pintar(); }), 'Cortesía = se decidió no cobrarlo · Reproceso = hubo que rehacer algo · Error = de diseño o de cantidades · Garantía = arreglo posterior · Negociación = el cliente no lo reconoce.'),
        d.motivo === 'Otro' || d.motivoDetalle ? J.campo('Detalle del motivo', J.inp('text', d.motivoDetalle, v => d.motivoDetalle = v, { disabled: ro })) : '',
        J.campo('Sustento', el('textarea', { rows: 3, disabled: ro, oninput: e => d.sustento = e.target.value }, d.sustento || ''), 'Explique la causa, quién lo pidió o autorizó, y referencias (bitácora, correo, reunión).'),
        el('h3', {}, 'Actividades y valores'), el('p', { class: 'ayuda' }, 'Cantidad × valor unitario. Use los precios del contrato o el costo real. Marque AIU si al valor se le deben sumar administración, imprevistos, utilidad e IVA del contrato.'));
      d.lineas.forEach((l, i) => f.append(el('div', { class: 'fila' }, J.campo('Actividad', J.inp('text', l.descripcion, v => l.descripcion = v, { disabled: ro })), J.campo('Und', J.inp('text', l.und, v => l.und = v, { disabled: ro })),
        J.campo('Cantidad', J.inp('number', l.cantidad, v => { l.cantidad = v; recalc(); }, { disabled: ro, step: 'any' })), J.campo('Valor unitario', J.inp('number', l.vu, v => { l.vu = v; recalc(); }, { disabled: ro, step: 'any' })),
        !ro ? el('button', { class: 'btn-x', onclick: () => { d.lineas.splice(i, 1); pintar(); } }, '×') : '')));
      if (!ro) f.append(el('button', { class: 'btn sec mini', onclick: () => { d.lineas.push({}); pintar(); } }, '+ Agregar actividad'));
      f.append(el('label', { class: 'chkl' }, el('input', { type: 'checkbox', checked: !!d.conAIU, disabled: ro, onchange: e => { d.conAIU = e.target.checked; recalc(); } }), ' Sumar AIU e IVA del contrato'), tot);
      recalc();
    };
    const zonaB = el('div', {}); m.append(zonaB);
    pintar(); m.append(f);
    if (!ro) bk.vigilar(() => d, f, zonaB);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      const datos = Object.assign({}, d, { lineas: d.lineas.filter(l => l.descripcion) });
      try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'nopago', fecha: d.fecha || J.hoy(), datos } }, { texto: 'Guardando…' }); bk.limpiar(); J.aviso(reg ? 'Guardado.' : 'Guardado. Ahora tome las fotos y firme.', 'verde'); J.ir('#/adicionales/nopago/' + r.registro.id); }
      catch (e) { J.aviso(e.message, 'rojo'); }
    } }, reg ? 'Guardar cambios' : 'Guardar y continuar con las fotos'), J.botonEliminarBorrador(reg, '#/adicionales/nopago')));
    if (!reg) return;
    m.append(J.panelFotos({ registroId: reg.id, modulo: 'adicionales', titulo: 'Fotos del trabajo', obligatorio: true, soloLectura: reg.estado === 'Anulado', tipo: 'Adicionales', conFrente: true, frente: d.frente, comentario: 'NO PAGO ' + reg.consecutivo, ayuda: 'Fotos antes, durante y después del trabajo que asume JERL.' }));
    m.append(J.panelFlujo(reg, flujo, () => J.ir('#/adicionales/nopago/' + id), async p => p.clave === 'elaboro' ? ((await J.exigirFoto(reg.id)) ? null : false) : null));
    const doc = () => docNoPago(reg.id);
    m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: () => doc().catch(e => J.aviso(e.message, 'rojo')) }, 'Descargar PDF'),
      J.st.yo.rol === 'Administrador' || (J.puede('adicionales', 'A') && !Object.keys(reg.firmas || {}).length) ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/adicionales/nopago') }, 'Anular') : ''));
  }
  /** PDF del adicional NO PAGO con su anexo fotográfico (también se usa desde Documentos). */
  async function docNoPago(id) {
      const r = await J.api('registros.obtener', { id, conFirmas: true }, { texto: 'Preparando el documento…' }), reg = r.registro, flujo = r.flujo, x = r.registro.datos, t = totalNP(x);
      const esq = { titulo: 'ADICIONAL NO PAGO – OBRA EXTRA ASUMIDA POR JERL ' + reg.consecutivo, codigo: 'Por asignar', version: 'Por asignar', fecha: 'Por asignar', secciones: [] };
      let h = window.FORM.documento(esq, {}, J.ctxFormulario({ consecutivo: reg.consecutivo, firmasImg: r.registro.imagenesFirma, flujoHtml: '' }));
      const anexo = await J.anexoFotosDe(reg.id, 'REGISTRO FOTOGRÁFICO DEL TRABAJO');
      const cuerpo = `<table><tr><td class="lab">Proyecto</td><td>${esc(J.st.config.proyecto.nombre)}</td></tr><tr><td class="lab">Fecha</td><td>${fechaCO(x.fecha)}</td></tr><tr><td class="lab">Frente</td><td>${esc(x.frente || '')}</td></tr>
        ${x.item ? `<tr><td class="lab">Ítem relacionado</td><td>${esc(x.item)}</td></tr>` : ''}<tr><td class="lab">Descripción</td><td>${esc(x.descripcion)}</td></tr><tr><td class="lab">Motivo</td><td>${esc(x.motivo)}${x.motivoDetalle ? ' – ' + esc(x.motivoDetalle) : ''}</td></tr>
        <tr><td class="lab">Sustento</td><td>${esc(x.sustento || '').replace(/\n/g, '<br>')}</td></tr></table>
        <table><tr><th>Actividad</th><th>Und</th><th>Cantidad</th><th>Valor unitario</th><th>Valor</th></tr>${(x.lineas || []).map(l => `<tr><td>${esc(l.descripcion)}</td><td class="c">${esc(l.und || '')}</td><td class="c">${J.num(l.cantidad, 4)}</td><td class="c">${J.money(l.vu)}</td><td class="c">${J.money(l.cantidad * l.vu)}</td></tr>`).join('')}
        <tr><td colspan="4" style="text-align:right">Costo directo</td><td class="c">${J.money(t.cd)}</td></tr>${x.conAIU ? `<tr><td colspan="4" style="text-align:right">AIU e IVA</td><td class="c">${J.money(t.aiu)}</td></tr>` : ''}
        <tr><td colspan="4" style="text-align:right"><b>VALOR QUE ASUME JERL (NO SE COBRA)</b></td><td class="c"><b>${J.money(t.total)}</b></td></tr></table>
        <p class="nota">Este trabajo no se incluye en ninguna acta de cobro. Estado: ${esc(r.registro.estado)}.</p>${window.FORM.flujoHtml(flujo, r.registro, { firmasImg: r.registro.imagenesFirma })}${anexo}`;
      h = h.replace('<p class="marca">', cuerpo + '<p class="marca">');
      await J.generarDoc('adicionales', reg, h, reg.consecutivo + '_NO_PAGO_' + J.st.config.proyecto.id, 'pdf', 'No pago');
  }
  J.docNoPago = null;
  const adicOriginal = J.PANTALLAS.adicionales;
  J.PANTALLAS.adicionales = async (m, id, b) => {
    if (id === 'nopago') return b ? noPagoVer(m, b) : noPagoLista(m);
    await adicOriginal(m, id);
    if (!id) { const t = m.querySelector('.titulo .acciones'); if (t) t.append(el('a', { class: 'btn sec', href: '#/adicionales/nopago' }, 'NO PAGO (asume JERL)')); }
  };

  /* ======================= INVENTARIO: ELEMENTO CON FOTO, SERIAL, GARANTÍA Y ALQUILER ======================= */
  const costoAlq = a => { if (!a || a.es !== 'Sí' || !a.inicio || !(Number(a.valor) > 0)) return null; const fin = a.devuelto && a.fechaDevolucion ? a.fechaDevolucion : J.hoy();
    const d = Math.max(1, Math.round((new Date(fin + 'T12:00:00') - new Date(a.inicio + 'T12:00:00')) / 86400000) + 1), n = a.periodo === 'Mes' ? Math.ceil(d / 30) : a.periodo === 'Semana' ? Math.ceil(d / 7) : d;
    return { n, valor: n * Number(a.valor) }; };
  J.costoAlquiler = costoAlq;
  J.nuevoElemento = async (x) => {
    const d = Object.assign({ categoria: 'Herramienta', estado: 'Bueno', origen: 'Compra nueva', und: 'Und', ubicacion: 'Obra · Bodega' }, JSON.parse(JSON.stringify(x || {})));
    d.equipo = d.equipo || {}; d.equipo.garantia = d.equipo.garantia || { tiene: 'No' }; d.equipo.alquiler = d.equipo.alquiler || { es: d.origen === 'Alquiler' ? 'Sí' : 'No', periodo: 'Día' };
    let foto = null, soporte = null;
    const cont = el('div', { class: 'form' });
    const pintar = () => {
      cont.innerHTML = ''; const e = d.equipo, g = e.garantia, a = e.alquiler;
      const C = [['codigo', 'Código', 'text', null, 'Por asignar: JERL definirá la codificación oficial.'], ['descripcion', 'Descripción', 'text', null, 'Nombre del elemento (ej. Pulidora 7" DeWalt).'],
        ['categoria', 'Categoría', 'sel', ['Equipo', 'Herramienta', 'EPP / SST', 'Material'], 'Equipo = máquina o equipo eléctrico/mecánico · Herramienta = manual · EPP / SST = protección y seguridad · Material = consumible.'],
        ['und', 'Unidad', 'text'], ['cantidad', 'Cantidad', 'number', null, x ? 'La cantidad solo cambia con movimientos (traslados, bajas).' : ''], ['estado', 'Estado', 'sel', ['Bueno', 'Regular', 'Dañado', 'En reparación', 'Dado de baja', 'Trasladado']],
        ['ubicacion', 'Ubicación actual', 'text'], ['origen', 'Origen', 'sel', ['Compra nueva', 'Traslado desde Hospital San Jorge', 'Traslado desde otra obra', 'Propiedad de la empresa', 'Alquiler']], ['responsable', 'Responsable', 'text'], ['observacion', 'Observación', 'text']];
      C.forEach(([k, l, t, o, ay]) => cont.append(J.campo(l, t === 'sel' ? J.sel(o, d[k], v => { d[k] = v; if (k === 'origen' && v === 'Alquiler') { a.es = 'Sí'; pintar(); } if (k === 'categoria') pintar(); }) : J.inp(t, d[k], v => d[k] = v, { disabled: x && k === 'cantidad', step: 'any' }), ay)));
      if (d.categoria === 'Equipo' || d.categoria === 'Herramienta' || e.serial || a.es === 'Sí') {
        cont.append(el('h3', {}, 'Control del equipo'), J.campo('Serial', J.inp('text', e.serial, v => e.serial = v), 'Número de serie de la placa del equipo. Si no tiene, escriba "Sin serial".'),
          J.campo('¿Tiene garantía vigente?', J.sel(['No', 'Sí'], g.tiene, v => { g.tiene = v; pintar(); }), 'Sí = el fabricante o el almacén responde por daños de fábrica.'));
        if (g.tiene === 'Sí') cont.append(el('div', { class: 'fila-in' }, J.campo('Garantía vence', J.inp('date', g.vence, v => g.vence = v), 'La app avisa 15 días antes.'), J.campo('Quién da la garantía', J.inp('text', g.quien, v => g.quien = v), 'Almacén, distribuidor o fabricante.')));
        cont.append(J.campo('¿Es alquilado?', J.sel(['No', 'Sí'], a.es, v => { a.es = v; if (v === 'Sí') d.origen = 'Alquiler'; else if (d.origen === 'Alquiler') d.origen = 'Compra nueva'; pintar(); }), 'Sí = no es de JERL: se paga por día, semana o mes y hay que devolverlo.'));
        if (a.es === 'Sí') {
          const c = costoAlq(a);
          cont.append(el('div', { class: 'fila-in' }, J.campo('Proveedor del alquiler', J.inp('text', a.proveedor, v => a.proveedor = v)), J.campo('Inicio del alquiler', J.inp('date', a.inicio, v => a.inicio = v)),
            J.campo('Devolución pactada', J.inp('date', a.fin, v => a.fin = v), 'La app avisa 3 días antes y en rojo si se pasa.'), J.campo('Valor del alquiler ($)', J.inp('number', a.valor, v => a.valor = v, { step: 'any' })),
            J.campo('Por', J.sel(['Día', 'Semana', 'Mes'], a.periodo || 'Día', v => a.periodo = v), 'El valor es por día, por semana o por mes.')),
            J.campo('¿Ya se devolvió?', J.sel(['No', 'Sí'], a.devuelto ? 'Sí' : 'No', v => { a.devuelto = v === 'Sí'; if (a.devuelto && !a.fechaDevolucion) a.fechaDevolucion = J.hoy(); pintar(); })),
            a.devuelto ? J.campo('Fecha de devolución', J.inp('date', a.fechaDevolucion, v => a.fechaDevolucion = v)) : '',
            c ? el('p', { class: 'ayuda' }, 'Causado ' + (a.devuelto ? 'hasta la devolución' : 'a hoy') + ': ' + c.n + ' ' + (a.periodo || 'Día').toLowerCase() + '(s) × ' + J.money(a.valor) + ' = ' + J.money(c.valor)) : '');
        }
        cont.append(J.campo('Foto de la factura o del contrato de alquiler (opcional)', el('div', {}, J.botonesSoporte(f => { soporte = f; J.aviso('Soporte listo: se sube al guardar.', 'verde'); }), el('span', { class: 'ayuda' }, soporte ? 'Listo: ' + soporte.name : '')), 'Se guarda en Administrativa y financiera / Soportes.'));
      }
      cont.append(J.campo(x ? 'Foto del elemento (opcional al editar)' : 'Foto del elemento (obligatoria)', el('div', {}, J.botonesSoporte(f => { foto = f; pintar(); }, { escanear: false, soloImagen: true }), el('span', { class: foto ? 'ayuda' : 'mal' }, foto ? 'Foto lista: ' + foto.name : x ? '' : 'Falta la foto')), 'Se guarda con marca de agua y queda ligada al elemento.'));
    };
    pintar();
    const ok = await J.modal(x ? 'Editar elemento' : 'Nuevo elemento', cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Guardar', v: async () => {
      if (!x && !foto) { J.aviso('Falta la foto del elemento (obligatoria).', 'naranja'); return false; }
      try {
        const fm = foto ? await J.marcaDeAgua(foto, { tipo: 'Inventario', frente: '', item: '', comentario: d.descripcion + (d.equipo.serial ? ' · Serial ' + d.equipo.serial : ''), modulo: 'inventario' }) : null;
        const r = await J.api('inventario.guardar', { elemento: d, foto: fm || undefined }, { texto: 'Guardando…' });
        const idEl = r.id || d.id;
        if (fm && x) await J.api('foto.subir', { foto: Object.assign(fm, { registroId: 'INV:' + idEl, modulo: 'inventario' }) }, { silencio: true });
        if (soporte) await J.subirSoporte(soporte, 'inventario', 'INVDOC:' + idEl, 'Soporte ' + d.descripcion);
        return true;
      } catch (e) { J.aviso(e.message, 'rojo'); return false; }
    } }]);
    if (ok) J.ir('#/inventario');
  };
  J.verFotosInventario = async (x) => {
    const r = await J.api('fotos.listar', { prefijo: 'INV' }, { silencio: true });
    const fs = r.fotos.filter(f => f.registroId === 'INV:' + x.id || f.registroId === 'INVDOC:' + x.id);
    const im = fs.length ? (await J.api('fotos.miniaturas', { ids: fs.slice(0, 12).map(f => f.archivoId) })).imagenes : {};
    await J.modal('Fotos y soportes · ' + x.descripcion, el('div', { class: 'galeria' }, fs.length ? fs.map(f => el('figure', {}, el('a', { class: 'mini-img', href: f.url, target: '_blank' }, im[f.archivoId] ? el('img', { src: im[f.archivoId] }) : (/\.pdf$/i.test(f.nombre) ? 'PDF' : '')),
      el('figcaption', {}, f.consecutivo + ' · ' + f.tipo + ' · ' + fechaCO(f.fecha)))) : el('p', {}, 'Sin fotos.')), [{ t: 'Cerrar', v: true }]);
  };

  /* ======================= SOLICITUDES DE CORRECCIÓN ======================= */
  J.pedirCorreccion = async (reg) => {
    const mot = await J.preguntar('Pedir corrección al administrador', '¿Qué hay que corregir y por qué?', 'El documento ya está firmado y bloqueado. El administrador recibe su solicitud; si la aprueba, usted tendrá un tiempo (24 a 72 horas) para corregir. La versión anterior queda guardada.');
    if (!mot) return;
    try { await J.api('correccion.pedir', { registroId: reg.id, motivo: mot, ruta: location.hash }); J.aviso('Solicitud enviada al administrador. Verá la respuesta en "Mis alertas" del Inicio.', 'verde'); J.ir(location.hash); } catch (e) { J.aviso(e.message, 'rojo'); }
  };
  const flujoOriginal = J.panelFlujo;
  J.panelFlujo = (reg, flujo, alFirmar, datosAntes) => {
    const caja = flujoOriginal(reg, flujo, alFirmar, datosAntes);
    const fi = reg.firmas || {}, mod = (window.FLUJO_MOD || {})[reg.tipo];
    if (Object.keys(fi).length && reg.estado !== 'Anulado') {
      const p = caja.querySelector('p.ayuda'); if (p) p.remove();
      const c = reg.correccion;
      if (reg.puedeEditar && J.st.yo.rol !== 'Administrador') caja.append(el('p', { class: 'chip ok' }, 'Tiene permiso para corregir este documento' + (c && c.hasta ? ' hasta el ' + c.hasta.replace('T', ' ').slice(0, 16) : '') + '. Corrija y pulse Guardar.'));
      else if (c && c.estado === 'Pendiente') caja.append(el('p', { class: 'chip warn' }, 'Su solicitud de corrección está pendiente de respuesta del administrador.'));
      else if (J.st.yo.rol !== 'Administrador' && (!mod || J.puede(mod, 'R'))) caja.append(el('p', { class: 'ayuda' }, 'Este documento ya está firmado y bloqueado. Si hay un error, pida la corrección: el administrador decide.'), el('button', { class: 'btn sec', onclick: () => J.pedirCorreccion(reg) }, 'Pedir corrección'));
      else if (J.st.yo.rol === 'Administrador') caja.append(el('p', { class: 'ayuda' }, 'Como administrador puede corregir este documento directamente (queda en la auditoría y se guarda la versión anterior).'));
    }
    return caja;
  };
  window.FLUJO_MOD = { bitacora: 'bitacora', requisicion: 'requisiciones', traslado: 'inventario', adicional: 'adicionales', nopago: 'adicionales', acta: 'actas', sst: 'sst', factura: 'facturas', caja: 'caja', balance: 'adicionales', viaje: 'viajes' };

  /* ======================= ADMINISTRADOR: CORRECCIONES Y VER PERFIL COMO ======================= */
  const P = J.ADMIN_P || {};
  P.correcciones = async (c, adm) => {
    const r = await J.api('correcciones.listar');
    c.append(el('p', { class: 'ayuda' }, 'Cuando alguien encuentra un error en un documento ya firmado, pide la corrección desde ese documento. Aquí usted decide: Aprobar le da a esa persona un permiso temporal (24, 48 o 72 horas) solo para ese documento; la versión anterior queda guardada y el cambio en la auditoría. Rechazar le avisa con su respuesta.'));
    c.append(J.tabla([{ t: 'Fecha', f: x => x.fecha.replace('T', ' ').slice(0, 16) }, { t: 'Pidió', k: 'nombre' }, { t: 'Documento', f: x => x.ruta ? el('a', { href: x.ruta }, x.consecutivo) : x.consecutivo }, { t: 'Qué hay que corregir', k: 'motivo' },
      { t: 'Estado', f: x => J.chipEstado(x.estado) }, { t: 'Respuesta', f: x => (x.respuesta || '') + (x.hasta ? ' (hasta ' + x.hasta.replace('T', ' ').slice(0, 16) + ')' : '') },
      { t: '', f: x => adm && x.estado === 'Pendiente' ? el('div', { class: 'barra' }, el('button', { class: 'btn mini', onclick: async () => {
        const h = J.sel([{ v: '24', t: '24 horas' }, { v: '48', t: '48 horas' }, { v: '72', t: '72 horas' }], '24', () => { }), resp = J.inp('text', '', () => { });
        const ok = await J.modal('Aprobar corrección', el('div', {}, J.campo('Tiempo para corregir', h), J.campo('Mensaje (opcional)', resp)), [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Aprobar', v: true }]); if (!ok) return;
        try { await J.api('correccion.resolver', { id: x.id, aprobar: true, horas: Number(h.value), respuesta: resp.value }); J.ir('#/admin/correcciones'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Aprobar'),
        el('button', { class: 'btn mini sec rojo', onclick: async () => { const t = await J.preguntar('Rechazar corrección', 'Motivo del rechazo'); if (!t) return; try { await J.api('correccion.resolver', { id: x.id, aprobar: false, respuesta: t }); J.ir('#/admin/correcciones'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Rechazar')) : '' }],
      r.correcciones, { vacio: 'No hay solicitudes de corrección.' }));
  };
  P.vercomo = async (c, adm) => {
    if (!adm) return c.append(el('p', {}, 'Solo el administrador puede usar esta opción.'));
    const roles = (J.st.config.roles || Object.keys(J.st.config.permisos || {})).filter(r => r !== 'Administrador');
    c.append(el('p', { class: 'ayuda' }, 'Vea la app exactamente como la ve cada perfil: su menú, su Inicio con sus alertas, sus botones y lo que puede abrir. Es solo para mirar: mientras esté en vista previa no se puede guardar, firmar ni generar documentos. Para volver a su perfil pulse "Salir de la vista previa" en la franja amarilla de arriba.'),
      el('div', { class: 'tarjetas' }, roles.map(r => el('a', { class: 'tarjeta', href: '#', onclick: e => { e.preventDefault(); J.entrarVista(r); } }, el('b', {}, 'Ver como ' + r), el('small', {}, 'Abrir la app con los permisos de ' + r)))));
  };
  J.entrarVista = async (rol) => { sessionStorage.setItem('jerl_vista', rol); J.vistaComo = rol; location.hash = '#/inicio'; await J._arrancar(); };
  J.salirVista = async () => { sessionStorage.removeItem('jerl_vista'); J.vistaComo = ''; location.hash = '#/admin/vercomo'; await J._arrancar(); };
  const arrancarOriginal = J._arrancar;
  J._arrancar = async () => {
    await arrancarOriginal();
    document.querySelectorAll('.franja-vista').forEach(x => x.remove());
    if (J.vistaComo && J.st) document.body.prepend(el('div', { class: 'franja-vista' }, el('b', {}, 'Vista previa: está viendo la app como ' + J.vistaComo + ' (solo mirar, no se guarda nada). '), el('button', { class: 'btn mini', onclick: J.salirVista }, 'Salir de la vista previa')));
    if (J.st && J.st.yo.rol === 'Administrador' && !J.vistaComo) { const nav = document.getElementById('nav'), a = el('a', { href: '#/admin/vercomo', 'data-m': 'vercomo' }, 'Ver perfil como…'); const ref = [...nav.children].find(x => x.textContent === 'Cambiar mi clave'); nav.insertBefore(a, ref || null); }
  };

  /* ======================= DELEGAR LA APROBACIÓN (Residente, sin entrar al Administrador) ======================= */
  J.delegarModal = async () => {
    const backups = (J.st.usuarios || []).filter(u => u.rol === 'Backup Residente');
    const d = { a: backups[0] ? backups[0].usuario : '', desde: J.hoy(), hasta: '', motivo: '' };
    const vig = (J.st.config.delegaciones || []).filter(x => x.activo !== false && (!x.hasta || x.hasta >= J.hoy()));
    const cont = el('div', { class: 'form' }, el('p', { class: 'ayuda' }, 'Mientras dure la delegación, el Backup puede aprobar en su nombre (bitácoras, requisiciones, mediciones, actas…). Cada aprobación queda firmada con el nombre del Backup. Vence sola en la fecha "Hasta".'),
      J.campo('Delegar en', J.sel(backups.map(u => ({ v: u.usuario, t: u.nombre })), d.a, v => d.a = v), backups.length ? '' : 'No hay usuarios con rol Backup Residente: pídale al Administrador que lo cree.'),
      el('div', { class: 'fila-in' }, J.campo('Desde', J.inp('date', d.desde, v => d.desde = v)), J.campo('Hasta', J.inp('date', '', v => d.hasta = v), 'Último día de su ausencia.')),
      J.campo('Motivo', J.inp('text', '', v => d.motivo = v), 'Vacaciones, incapacidad, comisión…'),
      vig.length ? el('div', {}, el('h3', {}, 'Delegaciones vigentes'), ...vig.map(x => el('div', { class: 'fila-in' }, el('span', {}, x.a + ' · ' + fechaCO(x.desde) + ' a ' + fechaCO(x.hasta)),
        el('button', { class: 'btn mini sec rojo', onclick: async () => { try { const r = await J.api('delegar', { revocar: x.id }); J.st.config.delegaciones = r.delegaciones; J.aviso('Delegación terminada', 'verde'); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Terminar ya')))) : '');
    await J.modal('Delegar mi aprobación en el Backup', cont, [{ t: 'Cerrar', v: false, c: 'sec' }, { t: 'Delegar', v: async () => {
      try { const r = await J.api('delegar', d); J.st.config.delegaciones = r.delegaciones; J.aviso('Delegación registrada hasta el ' + fechaCO(d.hasta), 'verde'); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
  };
  const inicioOriginal = J.PANTALLAS.inicio;
  J.PANTALLAS.inicio = async (m) => {
    await inicioOriginal(m);
    if (J.st.yo.rol === 'Residente') { const acc = m.querySelector('.accesos'); const b = el('button', { class: 'btn sec', onclick: J.delegarModal }, 'Delegar mi aprobación (ausencias)'); if (acc) acc.append(b); else m.append(b); }
  };

  /* ======================= AYUDA EN CADA PANTALLA ======================= */
  const AYUDA = {
    viajes: '1) "+ Nuevo vale de viaje". 2) Llene vehículo, cargue, descargue y volumen. 3) Guardar vale. 4) Firme "Despachado por"; pida la firma del conductor y de quien recibe en la app. 5) Al confirmar el descargue, firme "Recibido". Para el siguiente viaje del mismo vehículo use "Duplicar". La relación del periodo se descarga arriba en la lista.',
    inicio: 'Arriba está el resumen de toda la obra (igual para todos). Abajo, "Mis alertas y pendientes": lo que le toca a usted hoy. Toque una alerta para ir directo a resolverla.',
    bitacora: '1) Abra la bitácora de hoy. 2) Llene las secciones (cada campo explica sus opciones). En la 5 registre las actividades de cada frente de trabajo (hoy: Taller de concesionario): pasan solas al cronograma. 3) Guardar borrador. 4) Tome las fotos del día en "Fotos del día", aquí mismo (obligatoria al menos una). 5) Firme "Elaboró". Para corregir algo ya firmado use "Pedir corrección".',
    personal: 'Marque a cada trabajador con Asiste, NA, P, I o B. Ajuste horas al final del día y pulse "Guardar y cerrar el día".',
    cantidades: 'Toque el ítem → Nueva medición → escriba las medidas → tome la foto de lo medido (obligatoria) → Guardar medición.',
    avance: 'Arriba, el cronograma por semanas: gris = programado, azul = ejecutado. La Residente y el Administrador tocan las casillas grises para programar y pueden importar el cronograma desde el Excel JERL. Quien tenga permiso marca lo ejecutado y edita las notas; las semanas con mediciones (M) o bitácora (B) se marcan solas. Abajo: fechas detalladas, atrasos y curva S.',
    actas: '+ Nueva acta → fecha de corte → Ver vista previa → Crear acta → fotos (opcional) → firmas → Descargar.',
    adicionales: 'Adicionales y no previstos que SÍ se cobran. Use "Balance de adiciones" para el documento de mayores y menores cantidades y obras complementarias (allí se cargan las cotizaciones). Para obra extra que JERL asume, use "NO PAGO (asume JERL)".',
    requisiciones: 'Solicita → aprueba la Residente → Compras → recibido en obra (con foto obligatoria de lo que llegó).',
    inventario: '+ Elemento (foto obligatoria; en equipos: serial, garantía y alquiler) · + Traslado o baja (foto obligatoria al entregar). Toque un elemento para editarlo.',
    facturas: '+ Nueva factura → Escanear o fotografiar la factura → datos → líneas de la requisición → Guardar → Firmar.',
    caja: 'Abra la caja → registre cada gasto con su foto o escaneo (puede subir varias) → al terminar, ciérrela con su firma.',
    sst: 'Elija el formato → Diligenciar → Guardar y continuar con la evidencia → Tomar foto → Firmar. En "Formatos en uso" se activan o suspenden formatos.',
    documentos: 'Elija la dependencia (SST, Técnica, Administrativa y financiera…) y descargue el documento que necesite. "Ya generados" guarda todo lo descargado.',
    admin: 'Usuarios, permisos, parámetros y control. Revise "Solicitudes de corrección" a diario y use "Ver perfil como" para revisar cómo ve la app cada rol.'
  };
  const tituloOriginal = J.titulo;
  J.titulo = (t, ...acciones) => {
    const mod = (location.hash.split('/')[1] || 'inicio');
    const ay = AYUDA[mod === 'cronograma' ? 'avance' : mod];
    if (!ay) return tituloOriginal(t, ...acciones);
    return tituloOriginal(t, ...acciones, el('button', { class: 'btn sec mini ayuda-btn', title: '¿Cómo se usa esta pantalla?', onclick: () => J.modal('¿Cómo se usa?', el('p', {}, ay), [{ t: 'Entendido', v: true }]) }, '? Ayuda'));
  };
})();
