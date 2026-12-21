/* v1.6 · DOCUMENTOS E INFORMES: Informes por rango de fechas (principal), repositorio TRD con checklist y vigencias, formatos JERL y su checklist,
   y la pantalla genérica de los formatos JERL de cada área (calidad, social, ambiental, comités, cierre…). */
(function () {
  'use strict';
  const J = window.JERL, { el, esc, fechaCO } = J;
  const NOM_MOD = () => Object.fromEntries((J.MODS16 || []).map(x => [x[0], x[1]]));
  const leerArchivo = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });
  /** Ruta de la pantalla de un registro (para abrirlo desde el repositorio). */
  J.rutaRegistro = (x) => {
    const R = { bitacora: '#/bitacora/' + x.fecha, sst: '#/sst/' + x.subtipo + '/' + x.id, requisicion: '#/requisiciones/' + x.id, traslado: '#/inventario/traslado/' + x.id, acta: '#/actas/' + x.id, adicional: '#/adicionales/' + x.id,
      nopago: '#/adicionales/nopago/' + x.id, factura: '#/facturas/' + x.id, caja: '#/caja/' + x.id, viaje: '#/viajes/' + x.id, balance: '#/adicionales/balance/' + x.id, contrato: '#/contractual/contrato/' + x.id, poliza: '#/contractual/poliza/' + x.id,
      permiso: '#/contractual/permiso/' + x.id, oficio: '#/correspondencia/enviado/' + x.id, oficiorec: '#/correspondencia/recibido/' + x.id, pago: '#/pagos/' + x.id, seguimiento: '#/seguimiento/' + x.subtipo + '/' + x.id };
    if (x.tipo === 'formato') { const e = (window.ESQ_JERL || {})[x.subtipo]; return '#/formatos/' + (e ? e.modulo : 'calidad') + '/' + x.subtipo + '/' + x.id; }
    return R[x.tipo] || '';
  };
  const NOM_TIPO = { bitacora: 'Bitácora', sst: 'Formato SST', requisicion: 'Requisición', traslado: 'Traslado', acta: 'Acta de obra', adicional: 'Adicional', nopago: 'No pago', factura: 'Factura', caja: 'Caja menor', viaje: 'Vale de viaje', balance: 'Balance',
    contrato: 'Contractual', poliza: 'Póliza', permiso: 'Permiso / licencia', oficio: 'Oficio enviado', oficiorec: 'Oficio recibido', pago: 'Orden de pago', seguimiento: 'Seguimiento', formato: 'Formato JERL', asistencia: 'Asistencia' };

  /* ======================= DOCUMENTOS ======================= */
  const docPrev = J.PANTALLAS.documentos;
  const PEST = [['repositorio', 'Documentos de la obra (carpetas TRD)', 'documentos'], ['polizas', 'Pólizas y permisos', 'contractual'], ['formatos', 'Formatos para diligenciar', 'documentos'], ['informes', 'Informes', 'informes']];
  J.PANTALLAS.documentos = async (m, pest, sub) => {
    if (pest === 'polizas') { location.hash = '#/contractual/polizas'; return; }
    const visibles = PEST.filter(p => J.puede(p[2], 'V'));
    const viejas = ['SST', 'Técnica', 'Administrativa y financiera', 'Social', 'Ambiental', 'historial'];
    pest = pest || (visibles[0] || [])[0] || 'Técnica';
    m.append(J.titulo('Documentos e informes'), el('p', { class: 'ayuda' }, 'Todo en un solo lugar. Documentos de la obra: cada carpeta del proyecto (TRD) con lo que ya tiene, lo que falta y lo que se vence; aquí se consulta, se descarga y se carga lo que llega de afuera. Pólizas y permisos: vigencias y alarmas. Formatos para diligenciar: los formatos JERL de cada área. Informes: el semanal en Excel y el mensual y el de cierre en Word y PDF. Ya generados: todo lo que la app ha descargado.'));
    m.append(el('div', { class: 'pestanas' }, visibles.map(([k, t]) => el('a', { href: '#/documentos/' + k, class: k === pest ? 'activo' : '' }, t)),

      J.puede('documentos', 'V') ? el('a', { href: '#/documentos/historial', class: pest === 'historial' ? 'activo' : '' }, 'Ya generados') : ''));
    if (pest === 'informes') return J.pantallaInformes17 ? J.pantallaInformes17(m, sub) : pantallaInformes(m);
    if (pest === 'repositorio') return pantallaRepositorio(m);
    if (pest === 'formatos') return pantallaCatalogoFormatos(m);
    if (viejas.includes(pest) && docPrev) { const tmp = el('div', {}); await docPrev(tmp, pest); const hijos = [...tmp.children]; hijos.slice(3).forEach(h => m.append(h)); return; }
    m.append(el('div', { class: 'card' }, 'Pestaña no encontrada.'));
  };
  J.PANTALLAS.informes = (m, sub) => J.PANTALLAS.documentos(m, 'informes', sub);

  /* ---------------- INFORMES ---------------- */
  const lunes = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
  const masD = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  async function pantallaInformes(m) {
    const hoy = J.hoy(), pr = J.st.config.proyecto;
    const st = { tipo: 'Semanal', desde: J.rangoActivo() && J.rango.desde ? J.rango.desde : lunes(hoy), hasta: J.rangoActivo() && J.rango.hasta ? J.rango.hasta : masD(lunes(hoy), 6), numero: '', dificultades: '', conclusiones: '', datos: null };
    const c = el('div', { class: 'card' }); m.append(c);
    const pintar = () => {
      c.innerHTML = '';
      c.append(el('h2', {}, 'Generar informe ' + (pr.tipo === 'Interventoría' ? 'de interventoría' : 'de obra')),
        el('p', { class: 'ayuda' }, 'El informe sigue la estructura del formato de informe de referencia (contrato, obras ejecutadas, avance, correspondencia, fotos, personal, calidad, clima, ambiental, SST, bitácora, actas…), con la marca de JERL. Cada parte se llena sola con lo que se registró en la app entre la fecha A y la B. Lo que no tenga registros sale como "Sin registros en el periodo (N.A.)". Usted solo escribe las dificultades y las conclusiones.'),
        el('div', { class: 'fila-in' },
          J.campo('Tipo de informe', J.sel(['Semanal', 'Mensual', 'Personalizado'], st.tipo, v => { st.tipo = v; if (v === 'Semanal') { st.desde = lunes(hoy); st.hasta = masD(st.desde, 6); } if (v === 'Mensual') { st.desde = hoy.slice(0, 8) + '01'; const x = new Date(st.desde + 'T12:00:00'); x.setMonth(x.getMonth() + 1); x.setDate(0); st.hasta = x.toISOString().slice(0, 10); } st.datos = null; pintar(); }), 'Semanal = lunes a domingo · Mensual = el mes · Personalizado = las fechas que usted escriba.'),
          J.campo('Desde (fecha A)', J.inp('date', st.desde, v => { st.desde = v; st.datos = null; }), 'Primer día que cubre el informe.'),
          J.campo('Hasta (fecha B)', J.inp('date', st.hasta, v => { st.hasta = v; st.datos = null; }), 'Último día que cubre el informe.'),
          J.campo('Informe No.', J.inp('text', st.numero, v => st.numero = v), 'Número del informe (opcional).')),
        el('button', { class: 'btn', onclick: preparar }, st.datos ? 'Volver a reunir los datos' : '1. Reunir los datos del periodo'));
      if (!st.datos) return;
      const S = st.datos.secciones, cnt = (x) => Array.isArray(x) ? x.length : x ? 1 : 0;
      c.append(el('h3', {}, 'Lo que se encontró entre el ' + fechaCO(st.desde) + ' y el ' + fechaCO(st.hasta)),
        el('div', { class: 'chips' }, [['Bitácoras', S.bitacoras], ['Días con asistencia', S.personal && S.personal.dias], ['Mediciones del periodo', (S.cantidades || []).filter(x => x.periodo)], ['Formatos JERL', S.formatos], ['Formatos SST', S.sst && S.sst.formatos],
          ['Correspondencia', S.correspondencia], ['Actas', S.actas], ['Viajes', S.viajes && S.viajes.total], ['Facturas', S.facturas], ['Fotos para el anexo', S.fotos], ['Documentos cargados', S.documentosCargados]]
          .filter(x => x[1] !== undefined).map(x => el('span', { class: 'chip' + (cnt(x[1]) || typeof x[1] === 'number' && x[1] ? ' ok' : '') }, x[0] + ': ' + (typeof x[1] === 'number' ? x[1] : cnt(x[1]))))),
        J.campo('Dificultades presentadas durante el periodo', el('textarea', { rows: 4, oninput: e => st.dificultades = e.target.value }, st.dificultades), 'Se propone lo anotado en las bitácoras como novedades; corríjalo o complételo.'),
        J.campo('Conclusiones y recomendaciones', el('textarea', { rows: 4, oninput: e => st.conclusiones = e.target.value }, st.conclusiones), 'Las que se consideren pertinentes en el periodo.'),
        el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: () => generar('pdf') }, '2. Descargar informe en PDF'), el('button', { class: 'btn sec', onclick: () => generar('docx') }, 'Descargar en Word (editable)')),
        el('p', { class: 'ayuda' }, 'El informe queda guardado en la carpeta TRD de informes del proyecto y en "Ya generados".'));
    };
    async function preparar() {
      try { st.datos = await J.api('informe.datos', { desde: st.desde, hasta: st.hasta }, { texto: 'Reuniendo lo que registró cada dependencia…', fresco: true }); } catch (e) { return J.aviso(e.message, 'rojo'); }
      if (!st.dificultades) st.dificultades = (st.datos.secciones.bitacoras || []).filter(b => b.novedades && typeof b.novedades === 'string').map(b => fechaCO(b.fecha) + ': ' + b.novedades).join('\n');
      pintar();
    }
    async function generar(formato) {
      try {
        const html = await htmlInforme(st);
        const nombre = 'Informe_' + st.tipo.toLowerCase() + '_' + pr.id + '_' + st.desde + '_a_' + st.hasta;
        await J.generarDoc('informes', null, html, nombre, formato, '', { clave: st.tipo === 'Mensual' ? 'infMensual' : 'infSemanal', descripcion: 'Informe ' + st.tipo.toLowerCase() + ' ' + st.desde + ' a ' + st.hasta });
      } catch (e) { J.aviso(e.message, 'rojo'); }
    }
    pintar();
    if (J.puede('documentos', 'V')) {
      const r = await J.api('documentos.listar', { modulo: 'informes' }, { silencio: true }).catch(() => ({ documentos: [] }));
      m.append(el('div', { class: 'card' }, el('h2', {}, 'Informes ya generados'), J.tabla([{ t: 'Fecha', f: x => x.fecha.replace('T', ' ').slice(0, 16) }, { t: 'Informe', k: 'nombre' }, { t: 'Generó', k: 'usuario' }],
        r.documentos, { click: async x => { try { J.descargar(await J.api('documentos.descargar', { archivoId: x.archivoId }, { texto: 'Descargando…' })); } catch (e) { J.aviso(e.message, 'rojo'); } }, vacio: 'Aún no hay informes generados.' })));
    }
  }
  const NA = '<p class="nota">Sin registros en el periodo (N.A.).</p>';
  const tabla = (cab, filas) => filas.length ? `<table><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${filas.map(f => '<tr>' + f.map(x => `<td>${x == null ? '' : x}</td>`).join('') + '</tr>').join('')}</table>` : NA;
  const kv = (filas) => `<table>${filas.map(f => `<tr><td class="lab">${esc(f[0])}</td><td>${f[1] == null ? '' : f[1]}</td></tr>`).join('')}</table>`;
  const CLIMA = { S: 'Seco', L: 'Lluvia', N: 'Nublado', H: 'Suelo húmedo', XL: 'Lluvia fuerte' };
  function estadoContratoHtml(e) {
    if (!e || !e.contrato) return '<p class="nota">El contrato aún no está registrado en Contractual (N.A.).</p>';
    const filas = [['Contrato', esc(e.contrato.numero || '')], ['Objeto', esc(e.contrato.objeto || '')], ['Valor inicial', J.money(e.contrato.valor)], ['Plazo inicial', e.contrato.dias + ' días calendario'], ['Fecha de iniciación', fechaCO(e.inicio)],
      ...e.adiciones.map((a, i) => ['Adición ' + (i + 1) + ' (' + a.consecutivo + ')', J.money(a.valor)]), ...e.prorrogas.map((a, i) => ['Prórroga ' + (i + 1) + ' (' + a.consecutivo + ')', a.dias + ' días']),
      ['Días suspendido', e.diasSuspendido || 0], ['Valor total', J.money(e.valorTotal)], ['Plazo total', e.plazoTotal + ' días'], ['Fecha de terminación', fechaCO(e.fin)]];
    return kv(filas) + '<h3>GARANTÍAS</h3>' + tabla(['Amparo', 'Aseguradora', 'Póliza', 'Desde', 'Hasta', 'Valor'], (e.amparosVigentes || []).map(a => [esc(a.amparo), esc(a.aseguradora), esc(a.poliza), fechaCO(a.desde), fechaCO(a.hasta), J.money(a.valor)]));
  }
  async function htmlInforme(st) {
    const D = st.datos, S = D.secciones, pr = D.proyecto, interv = pr.tipo === 'Interventoría', fmts = S.formatos || [];
    const titulo = (interv ? 'INFORME DE INTERVENTORÍA' : 'INFORME DE OBRA') + ' ' + st.tipo.toUpperCase();
    const esq = { titulo, codigo: 'Por asignar', version: 'Por asignar', fecha: 'Por asignar', secciones: [] };
    let h = window.FORM.documento(esq, {}, J.ctxFormulario({ consecutivo: st.numero || '' }));
    const F = (mods, subs) => fmts.filter(f => (!mods || mods.includes(f.modulo)) && (!subs || subs.includes(f.subtipo)));
    const listaF = (l) => tabla(['Fecha', 'No.', 'Formato', 'Estado'], l.map(f => [fechaCO(f.fecha), esc(f.consecutivo), esc(((window.ESQ_JERL || {})[f.subtipo] || {}).titulo || f.subtipo), esc(f.estado)]));
    const a = S.avance || {}, av = a.avance || {}, n = interv ? '2' : '2';
    let fotosHtml = NA;
    if ((S.fotos || []).length) { try { const mi = await J.api('fotos.miniaturas', { ids: S.fotos.map(f => f.archivoId) }, { texto: 'Preparando el registro fotográfico…' });
      const celdas = S.fotos.filter(f => mi.imagenes[f.archivoId]).map(f => `<td class="foto"><img src="${mi.imagenes[f.archivoId]}"><br><span class="peq">${fechaCO(f.fecha)} · ${esc(f.tipo || '')}${f.item ? ' · Ítem ' + esc(f.item) : ''}<br>${esc((f.comentario || '').slice(0, 90))}</span></td>`);
      fotosHtml = '<table>' + celdas.reduce((acc, c, i) => { if (i % 3 === 0) acc.push([]); acc[acc.length - 1].push(c); return acc; }, []).map(f => '<tr>' + f.join('') + '</tr>').join('') + '</table>'; } catch (e) { fotosHtml = '<p class="nota">No se pudieron cargar las fotos.</p>'; } }
    const ejecutadas = (S.cantidades || []).filter(x => x.periodo);
    const lluvias = (S.bitacoras || []).map(b => [fechaCO(b.fecha), ['manana', 'tarde', 'noche'].map(k => CLIMA[(b.clima || {})[k]] || '—').join(' / '), esc((b.lluvias || []).map(l => (l.inicio || '') + '-' + (l.fin || '') + ' ' + (l.actividades || '')).join('; ')), esc(b.precipObra)]);
    const via = S.viajes ? Object.keys(S.viajes.porMaterial).map(k => [esc(k), S.viajes.porMaterial[k].viajes, J.num(S.viajes.porMaterial[k].volumen, 2)]) : [];
    const cuerpo = `
      <h3>PERIODO DEL INFORME: ${fechaCO(st.desde)} A ${fechaCO(st.hasta)}</h3>
      <h3>1. INTRODUCCIÓN</h3>${kv([['1.1 Objeto', esc(pr.objeto || pr.nombre)], ['Proyecto', esc(pr.nombre)], ['Tipo de proyecto', esc(pr.tipo)], ['Contratante / cliente', esc(pr.entidad || '')], ['Contratista', esc(pr.contratista || '')], ['Interventoría / supervisión', esc(pr.interventoria || '')], ['Elaboró', esc(D.por) + ' · ' + D.generado.replace('T', ' ').slice(0, 16)]])}
      <h3>${n}. CONTRATO DE OBRA</h3>
      <h3>${n}.1 OBJETO · ${n}.2 GENERALIDADES · ${n}.3 LOCALIZACIÓN</h3>${kv([['Objeto', esc(pr.objeto || pr.nombre)], ['Localización', esc(pr.ciudad || '')], ['Frentes de trabajo', esc((pr.config && pr.config.frentes || J.st.config.frentes || []).map(f => f.nombre).join(', '))]])}
      <h3>${n}.4 ESTADO GENERAL DEL CONTRATO DE OBRA</h3>${estadoContratoHtml(interv ? S.contratoObra : S.contrato)}
      <h3>${n}.5 ENTREGA DE DOCUMENTOS PREVIOS A LA INICIACIÓN DE LA OBRA</h3>${listaF(F(['contractual'], ['entrega_doc_previos']))}
      <h3>${n}.6 OBRAS PROGRAMADAS · ${n}.8 SEGUIMIENTO AL PROGRAMA</h3>${kv([['Avance ejecutado acumulado al ' + fechaCO(a.hoy), J.pct(av.ejecutado)], ['Avance programado a la misma fecha', J.pct(av.programado)], ['Valor ejecutado acumulado', J.money(av.valorEjecutado)], ['Valor ejecutado en el periodo', J.money((a.rango || {}).valorEjecutadoPeriodo)], ['Costo directo contratado', J.money(av.costoDirecto)]])}
      ${tabla(['Ítem', 'Actividad', '% ejecutado', '% programado', 'Estado'], (a.items || []).map(x => [esc(x.item), esc(x.descripcion), J.pct(x.pctEj), J.pct(x.pctProg), esc(x.estado)]))}
      <h3>${n}.7 DESCRIPCIÓN DE LAS OBRAS EJECUTADAS</h3>${tabla(['Ítem', 'Actividad', 'Und', 'Cantidad del periodo', 'Acumulada', 'Contratada', 'Valor del periodo'], ejecutadas.map(x => [esc(x.item), esc(x.descripcion), esc(x.und), J.num(x.periodo, 3), J.num(x.acumulada, 3), J.num(x.contratada, 3), J.money(x.valorPeriodo)]))}
      ${(S.bitacoras || []).length ? '<p><b>Actividades anotadas en la bitácora:</b></p>' + tabla(['Fecha', 'Actividades'], S.bitacoras.filter(b => b.actividades.length).map(b => [fechaCO(b.fecha), esc(b.actividades.join(' · '))])) : ''}
      <h3>${n}.9 DIFICULTADES PRESENTADAS DURANTE EL DESARROLLO DEL CONTRATO</h3><p>${esc(st.dificultades || 'Ninguna.').replace(/\n/g, '<br>')}</p>
      <h3>${n}.10 ACTA DE VECINDAD</h3>${listaF(F(['social'], ['vecindad_cierre']))}
      <h3>${n}.11 CORRESPONDENCIA ENVIADA Y RECIBIDA</h3>${S.correspondencia ? tabla(['Fecha', 'No.', 'Tipo', 'Asunto', 'Envía', 'Recibe', 'Estado'], S.correspondencia.map(x => [fechaCO(x.fecha), esc(x.consecutivo), x.tipo, esc(x.asunto), esc(x.de), esc(x.para), esc(x.estado)])) : NA}
      <h3>${n}.12 SEGUIMIENTO FOTOGRÁFICO</h3>${fotosHtml}
      <h3>${n}.13 CONTROL DE PARAFISCALES</h3>${listaF(F(['personal']))}
      <h3>${n}.14 INDICADORES DE GESTIÓN</h3>${tabla(['Descripción', 'Unidad', 'Cantidad'], [['Valor ejecutado en el periodo', '$', J.money((a.rango || {}).valorEjecutadoPeriodo)]].concat(ejecutadas.sort((x, y) => y.valorPeriodo - x.valorPeriodo).slice(0, 6).map(x => [esc(x.descripcion), esc(x.und), J.num(x.periodo, 3)])))}
      <h3>${n}.15 CONTROL DE CALIDAD DE LA OBRA</h3>${listaF(F(['calidad']))}
      <h3>${n}.16 INFORME FINANCIERO DE LA OBRA</h3>${S.pagos ? tabla(['Fecha', 'Orden de pago', 'Valor bruto', 'Valor neto', 'Estado'], S.pagos.map(x => [fechaCO(x.fecha), esc(x.consecutivo), J.money(x.valorBruto), J.money(x.valorNeto), esc(x.estado)])) : NA}
      ${S.facturas ? '<p><b>Facturas de compra del periodo:</b></p>' + tabla(['Fecha', 'No.', 'Proveedor', 'Factura', 'Total', 'Estado'], S.facturas.map(x => [fechaCO(x.fecha), esc(x.consecutivo), esc(x.proveedor), esc(x.numero), J.money(x.total), esc(x.estado)])) : ''}
      <h3>${n}.17 INFORME DE INVERSIÓN Y BUEN MANEJO DEL ANTICIPO</h3>${Number(pr.anticipo || 0) ? kv([['Valor del anticipo', J.money(pr.anticipo)]]) : NA}
      <h3>${n}.18 CONTROL DEL PERSONAL</h3>${S.personal ? tabla(['Fecha', 'Personas presentes'], S.personal.dias.map(x => [fechaCO(x.fecha), x.presentes])) + kv([['Promedio de personas por día', S.personal.promedio], ['Por cargo (días-persona)', esc(Object.keys(S.personal.porCargo).map(k => k + ': ' + S.personal.porCargo[k]).join(' · '))]]) : NA}
      <h3>${n}.19 CONTROL DEL EQUIPO</h3>${listaF(F(['inventario', 'seguimiento'], ['equipo_obra', 'equipo_contratista']))}
      <h3>${n}.20 REGISTRO DEL ESTADO DEL TIEMPO</h3>${tabla(['Fecha', 'Mañana / tarde / noche', 'Lluvias (hora y actividades afectadas)', 'Precipitación obra (mm)'], lluvias)}
      <h3>${n}.21 MANEJO AMBIENTAL</h3>${via.length ? '<p><b>Control de viajes (material retirado o ingresado):</b></p>' + tabla(['Clase · material', 'Viajes', 'Volumen (m³)'], via) : ''}${listaF(F(['ambiental']))}
      <h3>${n}.22 SALUD OCUPACIONAL (SST)</h3>${S.sst ? kv([['Cumplimiento del plan SST del mes', S.sst.cumplimiento ? J.pct(S.sst.cumplimiento.pct) + ' · ' + S.sst.cumplimiento.incumplidos + ' incumplimiento(s)' : '—'], ['Formatos SST diligenciados en el periodo', S.sst.formatos.length]]) + listaF(F(['sst'])) : NA}
      <h3>${n}.23 BITÁCORA</h3>${tabla(['Fecha', 'Estado'], (S.bitacoras || []).map(b => [fechaCO(b.fecha), esc(b.estado)]))}
      <h3>${n}.24 ACTAS DE OBRA Y MEMORIA DE MEDIDAS</h3>${S.actas ? tabla(['Fecha', 'Acta', 'Estado'], S.actas.map(x => [fechaCO(x.fecha), esc(x.consecutivo), esc(x.estado)])) : NA}${S.adicionales && S.adicionales.length ? '<p><b>Adicionales y balances:</b></p>' + tabla(['Fecha', 'No.', 'Tipo', 'Descripción', 'Estado'], S.adicionales.map(x => [fechaCO(x.fecha), esc(x.consecutivo), esc(x.tipo), esc(x.descripcion), esc(x.estado)])) : ''}
      <h3>${n}.25 RELACIÓN DE PLANOS Y DOCUMENTOS CARGADOS</h3>${tabla(['Fecha', 'Documento', 'Carpeta TRD'], (S.documentosCargados || []).map(d => [fechaCO(d.fecha), esc(d.nombre), esc(d.trd)]))}
      ${interv ? `<h3>3. CONTRATO DE INTERVENTORÍA</h3><h3>3.1 INFORMACIÓN Y ESTADO GENERAL DEL CONTRATO DE INTERVENTORÍA</h3>${estadoContratoHtml(S.contrato)}
        <h3>3.7 ACOMPAÑAMIENTO SOCIAL</h3>${listaF(F(['social']))}<h3>3.8 COMITÉS DE OBRA Y VISITAS TÉCNICAS</h3>${listaF(F(['comites']))}
        <h3>3.10 SEGUIMIENTO DE LA INTERVENTORÍA (LO QUE REPORTA EL CONTRATISTA VS. LO VERIFICADO)</h3>${S.seguimiento && Object.keys(S.seguimiento.grupos).length ? tabla(['Verificación', 'Registros', 'Líneas', 'No conformes'], Object.values(S.seguimiento.grupos).map(g => [esc(g.nombre), g.registros, g.lineas, g.noConformes])) + `<p>No conformidades abiertas: ${S.seguimiento.ncAbiertas} de ${S.seguimiento.ncTotal}.</p>` : NA}` :
        `<h3>3. COMITÉS Y REUNIONES</h3>${listaF(F(['comites']))}`}
      <h3>4. CONCLUSIONES Y RECOMENDACIONES</h3><p>${esc(st.conclusiones || 'Las que se consideren pertinentes en el periodo.').replace(/\n/g, '<br>')}</p>
      <h3>5. ANEXOS</h3><p class="nota">Los formatos diligenciados del periodo están en las carpetas TRD del proyecto (Documentos → Repositorio TRD) con su código.</p>`;
    return h.replace('<p class="marca">', cuerpo + '<p class="marca">');
  }

  /* ---------------- REPOSITORIO TRD (CHECKLIST DOCUMENTAL) ---------------- */
  async function pantallaRepositorio(m) {
    const r = await J.api('trd.checklist', {}, { texto: 'Revisando las carpetas TRD…' });
    const R = r.resumen, fil = { carpeta: '', estado: '', txt: '' }, abiertos = new Set();
    const k = (t, v, s, col) => { const d = el('div', { class: 'kpi' }, el('span', {}, t), el('b', {}, String(v)), s ? el('small', {}, s) : ''); if (col) d.style.borderLeftColor = col; return d; };
    m.append(el('div', { class: 'kpis' }, k('Subcarpetas que aplican', R.aplican, R.noAplican + ' no aplican (quedan con su carpeta y la marca "No aplica")'), k('Con documentos', R.conDocumentos, R.aplican ? Math.round(R.conDocumentos * 100 / R.aplican) + ' % de las que aplican' : '', '#2E7D32'),
      k('Obligatorias pendientes', R.obligatoriasPendientes, 'La ley o el contrato obliga a tenerlas', R.obligatoriasPendientes ? '#D32F2F' : '#2E7D32'), k('Vigencias', R.vencidos + ' vencidas', R.porVencer + ' por vencer (30 días)', R.vencidos ? '#7F0000' : R.porVencer ? '#E8710A' : '#2E7D32')));
    m.append(el('p', { class: 'ayuda' }, 'TRD de ' + r.tipo.toLowerCase() + '. Cada subcarpeta muestra lo que ya tiene (documentos generados en la app, cargados y registros), si es obligatoria, quién responde y si algo se vence. Usted ve solo las carpetas de su área; las "Reservadas" solo las ven Gerencia, el Administrador y quien aprueba en ese módulo. ' +
      'Para subir un documento externo (lo que entrega la entidad o el contratista, lo firmado y escaneado, un permiso, una póliza) use "Cargar" en su subcarpeta: queda con el nombre código + fecha + descripción.'), r.carpetaUrl ? el('a', { class: 'btn sec', href: r.carpetaUrl, target: '_blank', rel: 'noopener' }, 'Abrir la carpeta del proyecto en Drive') : '');
    const carpetas = [...new Set(r.filas.map(f => f.carpeta))];
    m.append(el('div', { class: 'card fila-in' }, J.campo('Carpeta', J.sel([{ v: '', t: 'Todas' }].concat(carpetas.map(x => ({ v: x, t: x }))), '', v => { fil.carpeta = v; pintar(); })),
      J.campo('Estado', J.sel(['', 'Pendiente (obligatorio)', 'Pendiente', 'Con documentos', 'No aplica', 'Vence pronto o vencido'].map(x => ({ v: x, t: x || 'Todos' })), '', v => { fil.estado = v; pintar(); })),
      J.campo('Buscar', J.inp('text', '', v => { fil.txt = v.toLowerCase(); pintar(); }), 'Nombre de la subcarpeta, tipo de documento o responsable.')));
    const zona = el('div', {}); m.append(zona);
    const chip = f => f.estado === 'No aplica' ? el('span', { class: 'chip' }, 'No aplica') : f.estado === 'Con documentos' ? el('span', { class: 'chip ok' }, 'Con documentos (' + f.cantidad + ')') : el('span', { class: 'chip ' + (f.estado === 'Pendiente (obligatorio)' ? 'bad' : 'warn') }, f.estado);
    function pintar() {
      zona.innerHTML = '';
      const l = r.filas.filter(f => (!fil.carpeta || f.carpeta === fil.carpeta) && (!fil.estado || (fil.estado === 'Vence pronto o vencido' ? f.vigencia && f.vigencia.dias <= 30 : f.estado === fil.estado)) && (!fil.txt || (f.sub + ' ' + f.carpeta + ' ' + f.tipos + ' ' + f.responsable).toLowerCase().includes(fil.txt)));
      [...new Set(l.map(f => f.carpeta))].forEach(cp => {
        zona.append(el('h3', {}, cp));
        l.filter(f => f.carpeta === cp).forEach(f => {
          const caja = el('div', { class: 'card', style: 'padding:10px;margin-bottom:8px' + (f.aplica ? '' : ';opacity:.7') });
          caja.append(el('div', { class: 'fila-in', style: 'align-items:center' }, el('div', { style: 'flex:1;min-width:240px' }, el('b', {}, f.codigo + ' · ' + (f.sub || f.carpeta)), el('div', { class: 'ayuda' }, f.tipos || ''),
            el('div', { class: 'chips' }, chip(f), String(f.legal) === 'Sí' ? el('span', { class: 'chip' }, 'Requisito legal') : '', el('span', { class: 'chip' }, 'Acceso: ' + (f.acceso || 'Interna')), el('span', { class: 'chip' }, 'Responsable: ' + (f.responsable || 'Por definir')),
              f.vigencia ? el('span', { class: 'chip ' + (f.vigencia.dias < 0 ? 'bad' : f.vigencia.dias <= 30 ? 'warn' : 'ok') }, f.vigencia.dias < 0 ? 'Vencido hace ' + (-f.vigencia.dias) + ' días' : 'Vigente hasta ' + fechaCO(f.vigencia.hasta)) : '',
              f.sinRespuesta ? el('span', { class: 'chip warn' }, 'Pregunta de la encuesta sin responder') : '', f.retT ? el('span', { class: 'chip' }, 'Retención ' + f.retT + ' años · ' + (f.disp || '')) : ''),
            !f.aplica ? el('div', { class: 'ayuda' }, f.motivoNoAplica) : ''),
            el('div', { class: 'barra' }, f.cantidad ? el('button', { class: 'btn mini sec', onclick: () => { abiertos.has(f.n) ? abiertos.delete(f.n) : abiertos.add(f.n); pintar(); } }, abiertos.has(f.n) ? 'Ocultar' : 'Ver (' + f.cantidad + ')') : '',
              f.puedeCargar ? el('button', { class: 'btn mini', onclick: () => cargar(f) }, 'Cargar') : '',
              J.st.yo.rol === 'Administrador' && !J.vistaComo ? el('button', { class: 'btn mini sec', onclick: () => aplica(f) }, f.aplica ? 'No aplica' : 'Activar') : '')));
          if (abiertos.has(f.n)) caja.append(J.tabla([{ t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Documento', f: x => x.t === 'doc' ? x.nombre + (x.estado === 'Obsoleto' ? ' (OBSOLETO)' : '') : (NOM_TIPO[x.tipo] || x.tipo) + ' ' + x.consecutivo },
            { t: 'Origen', f: x => x.t === 'doc' ? x.origen : 'Registro de la app (' + x.estado + ')' }, { t: 'Vigencia', f: x => x.vigHasta ? fechaCO(x.vigDesde) + ' a ' + fechaCO(x.vigHasta) : '' },
            { t: '', f: x => x.t === 'doc' ? el('button', { class: 'btn mini sec', onclick: async () => { try { J.descargar(await J.api('documentos.descargar', { archivoId: x.archivoId }, { texto: 'Descargando…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar') : (J.rutaRegistro(x) ? el('a', { class: 'btn mini sec', href: J.rutaRegistro(x) }, 'Abrir') : '') }], f.items));
          zona.append(caja);
        });
      });
      if (!l.length) zona.append(el('p', {}, 'No hay subcarpetas con ese filtro.'));
    }
    async function cargar(f) {
      const d = { descripcion: '', fecha: J.hoy(), vigDesde: '', vigHasta: '', reemplaza: '' }; let archivo = null;
      const esPlano = /planos/i.test(f.sub) && /vigente/i.test(f.sub + ' ' + f.tipos);
      const vigentes = esPlano ? f.items.filter(x => x.t === 'doc' && x.estado !== 'Obsoleto') : [];
      const cont = el('div', { class: 'form' }, el('p', { class: 'ayuda' }, 'Subcarpeta ' + f.codigo + ' · ' + (f.sub || f.carpeta) + '. Qué se guarda aquí: ' + (f.tipos || '') + (String(f.almac) === 'Ambos' ? ' · Documento firmado: se guarda escaneado en PDF y el original físico queda en la carpeta física con el mismo código.' : '')),
        J.campo('Archivo', el('input', { type: 'file', onchange: e => archivo = e.target.files[0] }), 'PDF, foto, Excel, Word o el que corresponda (máximo 8 MB). Formato recomendado: ' + (f.formato || 'PDF') + '.'),
        J.campo('Descripción corta', J.inp('text', '', v => d.descripcion = v), 'Sale en el nombre del archivo: código + fecha + descripción. Ej.: "Acta parcial 3", "Póliza de cumplimiento anexo 1".'),
        J.campo('Fecha del documento', J.inp('date', d.fecha, v => d.fecha = v)),
        el('div', { class: 'fila-in' }, J.campo('Vigente desde (si aplica)', J.inp('date', '', v => d.vigDesde = v)), J.campo('Vigente hasta (si aplica)', J.inp('date', '', v => d.vigHasta = v), 'Para permisos, licencias, pólizas, certificados y todo lo que vence: la app avisa un mes antes y cada día hasta que se cargue el nuevo.')),
        vigentes.length ? J.campo('Reemplaza al plano vigente (opcional)', J.sel([{ v: '', t: 'No reemplaza ninguno' }].concat(vigentes.map(x => ({ v: x.archivoId, t: x.nombre }))), '', v => d.reemplaza = v), 'El plano anterior pasa a "Planos – Obsoletos" (no se borra).') : '');
      const ok = await J.modal('Cargar documento', cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Cargar', v: async () => {
        if (!archivo) { J.aviso('Elija el archivo.', 'naranja'); return false; } if (archivo.size > 8 * 1024 * 1024) { J.aviso('El archivo pesa más de 8 MB.', 'rojo'); return false; }
        if (!d.descripcion) { J.aviso('Escriba la descripción corta.', 'naranja'); return false; }
        try { const b64 = await leerArchivo(archivo); await J.api('documento.cargar', Object.assign({ n: f.n, archivo: b64, nombre: archivo.name, mime: archivo.type }, d), { texto: 'Subiendo a la carpeta ' + f.codigo + '…' }); J.aviso('Documento cargado en ' + f.codigo + '.', 'verde'); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; } } }]);
      if (ok) J.ir('#/documentos/repositorio');
    }
    async function aplica(f) {
      if (f.aplica) { const mot = await J.preguntar('Marcar "No aplica"', '¿Por qué no aplica en este proyecto?', 'La carpeta se conserva en Drive con la marca "No aplica" y queda la traza en la auditoría.'); if (!mot) return; try { await J.api('trd.aplica', { n: f.n, aplica: false, motivo: mot }); J.ir('#/documentos/repositorio'); } catch (e) { J.aviso(e.message, 'rojo'); } }
      else { try { await J.api('trd.aplica', { n: f.n, aplica: true }); J.ir('#/documentos/repositorio'); } catch (e) { J.aviso(e.message, 'rojo'); } }
    }
    pintar();
  }

  /* ---------------- FORMATOS JERL: CATÁLOGO Y CHECKLIST DE FORMATOS DE REFERENCIA ---------------- */
  /** Checklist en paralelo: cada formato de referencia → qué quedó en la app y dónde llega su documento (TRD). */
  const CHECK_FMT = [
    ['Multipropósito', '01 Protocolo para vaciados de concreto', 'Formato JERL', 'protocolo_vaciado', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos del contratista'],
    ['Multipropósito', '02 Control I y E concretos – contratista', 'Unificado en formato JERL', 'inspeccion_ensayos', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Multipropósito', '02 Control I y E concretos – interventoría', 'Unificado en formato JERL', 'inspeccion_ensayos', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Multipropósito', '03 Control de slump', 'Formato JERL', 'control_slump', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Multipropósito', '04 Control toma de muestras', 'Formato JERL', 'toma_muestras', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Multipropósito', '06 Orden de servicio laboratorio (hoja Registro de proveedores)', 'Formato JERL', 'registro_proveedores', 'Requisiciones', 'Obra 15.1 · Interv. Administrativo › Cotizaciones'],
    ['Multipropósito', '06 Orden de servicio laboratorio (hoja Solicitud de orden de servicio)', 'Formato JERL', 'orden_servicio', 'Requisiciones', 'Obra 15.2 · Interv. Administrativo › Seguimiento prestación servicios'],
    ['Multipropósito', '07 Control de aceros', 'Formato JERL', 'control_aceros', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Multipropósito', '09 Control de material sobrante', 'Unificado con Control de viajes (clase, material, escombrera, volumen y viajes)', '', 'Control de viajes', 'Obra 13.3 · Interv. Seguimiento › Control de ingreso y salida de materiales'],
    ['Multipropósito', '11 Registro de lluvias', 'Unificado con la bitácora (clima y lluvias) → Registro de control de lluvias (Excel)', '', 'Bitácora / Documentos', 'Obra 11.1 · Interv. Seguimiento › Registro estado del clima'],
    ['Multipropósito', '12 Reporte de hallazgos – no conformidades', 'Formato JERL (con alarma si se vence la acción)', 'hallazgos', 'Calidad', 'Obra 12.1 · Interv. Calidad › No conformidades'],
    ['Multipropósito', '13 Registro de esquemas', 'Formato JERL (el esquema va como foto)', 'registro_esquemas', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Multipropósito', '17 Control I y E densidades cono de arena', 'Unificado en formato JERL', 'inspeccion_ensayos', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Pereira', '1 Acta aprobación de garantía de cumplimiento o póliza', 'Documento de la entidad: se registra la póliza en Contractual y se carga el acta de aprobación', '', 'Contractual', 'Obra 02.3 · Interv. Pólizas'],
    ['Pereira', '2 Acta de comité de obra', 'Formato JERL (también como acta de reunión)', 'acta_comite', 'Comités y reuniones', 'Obra 11.4 · Interv. Administrativo › Actas de comité / de reunión'],
    ['Pereira', '3 Acta de obra', 'Unificado con Actas de obra (Excel JERL)', '', 'Actas de obra', 'Obra 07 · Interv. Presupuestal › Actas de obra'],
    ['Pereira', '4 Acta liquidación de obra', 'Formato JERL', 'liquidacion_obra', 'Cierre', 'Obra 16.2 · Interv. Cierre › Liquidación'],
    ['Pereira', '5 Acta visita previa recibo definitivo de obra', 'Formato JERL', 'visita_previa', 'Cierre', 'Obra 16.1 · Interv. Cierre › Recibo final'],
    ['Pereira', '6 Asistencia actividades socialización', 'Formato JERL (sin el nombre del proyecto de la entidad)', 'asistencia_socializacion', 'Social', 'Obra 13.3 · Interv. Social › Seguimiento'],
    ['Pereira', '7 Control cumplimiento programa de salud ocupacional', 'Formato JERL', 'cumplimiento_so', 'SST', 'Obra 13.1 · Interv. SG-SST › Seguimiento'],
    ['Pereira', '8 Control personal contratista de obra', 'Unificado con Personal y asistencia → Control de personal (Excel JERL)', '', 'Personal', 'Obra 13.1 · Interv. Seguimiento › Control del personal del contratista'],
    ['Pereira', '9 Control aportes parafiscales de la interventoría', 'Formato JERL', 'parafiscales_interventoria', 'Personal', 'Obra 13.2 · Interv. SG-SST › Seguridad social (PILA)'],
    ['Pereira', '10 Control atención al público', 'Formato JERL', 'atencion_publico', 'Social', 'Obra 13.3 · Interv. Social › Seguimiento'],
    ['Pereira', '12 Control de inspección y ensayos', 'Unificado en formato JERL', 'inspeccion_ensayos', 'Calidad', 'Obra 12.1 · Interv. Calidad › Ensayos'],
    ['Pereira', '13 Control parafiscales de la obra', 'Formato JERL', 'parafiscales_obra', 'Personal', 'Obra 13.2 · Interv. SG-SST › Seguridad social (PILA)'],
    ['Pereira', '14 Correspondencia enviada y recibida', 'Lo arma solo el módulo Correspondencia (Excel)', '', 'Correspondencia', 'Obra 03.3 · Interv. Administrativo › Control de correspondencia'],
    ['Pereira', '15 Entrega documentos previos inicio de obra', 'Formato JERL', 'entrega_doc_previos', 'Contractual', 'Obra 02.1 · Interv. Contractual obra › Documentos iniciales'],
    ['Pereira', '16 Equipo de obra del contratista', 'Formato JERL (obra: Inventario · interventoría: Seguimiento)', 'equipo_obra', 'Inventario / Seguimiento', 'Obra 15.3 · Interv. Seguimiento › Equipos del contratista'],
    ['Pereira', '17 Equipo de obra del interventor', 'Unificado con el anterior', 'equipo_obra', 'Inventario', 'Obra 15.3 · Interv. Seguimiento › Equipos'],
    ['Pereira', '18 Estado general contrato de interventoría', 'Lo arma solo Contractual (estado del contrato) y sale en el informe', '', 'Contractual / Informes', 'Interv. Informes'],
    ['Pereira', '19 Estado general contrato de obra', 'Lo arma solo Contractual (estado del contrato) y sale en el informe', '', 'Contractual / Informes', 'Obra 11.2 · Interv. Informes'],
    ['Pereira', '20 Ficha técnica registro ambiental', 'Formato JERL', 'ficha_ambiental', 'Ambiental', 'Obra 13.3 · Interv. Ambiental › Seguimiento'],
    ['Pereira', '21 Información financiera contrato de interventoría', 'Lo arma solo Pagos y retenciones (Excel)', '', 'Pagos', 'Interv. Financiero › Facturación y pagos'],
    ['Pereira', '22 Informe financiero de la obra', 'Lo arma solo Pagos y retenciones (Excel)', '', 'Pagos', 'Obra 14.2'],
    ['Pereira', '23 Acta mayores y menores cantidades', 'Unificado con Balance de adiciones (Excel JERL)', '', 'Adicionales', 'Obra 05 / 06 · Interv. Presupuestal › Actas de modificación de cantidades'],
    ['Pereira', '23 Acta recibo de obra', 'Formato JERL', 'acta_recibo', 'Cierre', 'Obra 16.1 · Interv. Cierre › Recibo final'],
    ['Pereira', '24 Acta de terminación por vencimiento del plazo (interventoría)', 'Formato JERL', 'acta_terminacion', 'Cierre', 'Obra 16.2 · Interv. Cierre › Liquidación'],
    ['Pereira', '25 Acta de terminación prestación de servicios', 'Documento de la entidad: se carga', '', 'Documentos', 'Interv. Cierre'],
    ['Pereira', '26 Acta de vecindad (cierre)', 'Formato JERL', 'vecindad_cierre', 'Social', 'Obra 13.3 · Interv. Social › Seguimiento'],
    ['Pereira', '27, 28 y 29 Actas técnicas de recibo (taludes, malla vial)', 'Documentos de la entidad (propios de vías y taludes): se cargan cuando el proyecto lo exija', '', 'Documentos', 'Obra 16.1 · Interv. Cierre › Recibo final'],
    ['Pereira', '30 y 31 Asignación de coordinación / supervisión', 'Documentos internos de la entidad: se cargan como recibidos', '', 'Documentos', 'Obra 02.4 · Interv. Documentos entidad'],
    ['Pereira', '32 Certificado contrato de obra y/o interventoría', 'Documento de la entidad (certificación de experiencia): se carga al cierre', '', 'Cierre', 'Obra 16.3 · Interv. Cierre › Certificación de experiencia'],
    ['Pereira', '33 Compromisos del interventor', 'Documento de la entidad: se carga en requisitos de la entidad', '', 'Documentos', 'Obra 02.4 · Interv. Documentos entidad › Requisitos'],
    ['Pereira', 'Anexo – Acta de conciliación de precios', 'Formato JERL', 'conciliacion_precios', 'Adicionales', 'Obra 06 · Interv. Presupuestal › Actas de pactación de precios'],
    ['Pereira', '2.PDE Informe de interventoría', 'Estructura del módulo Informes (se arma solo por rango de fechas)', '', 'Documentos → Informes', 'Obra 11.2 · Interv. Informes'],
    ['SST (proyecto)', 'Inspecciones, ATS, permisos, inducción, EPP', 'Ya estaban en la app (módulo SST)', '', 'SST', 'Obra 13.1 · Interv. SG-SST']];
  J.CHECK_FMT = CHECK_FMT;
  async function pantallaCatalogoFormatos(m) {
    const E = Object.values(window.ESQ_JERL || {}), mods = [...new Set(E.map(e => e.modulo))], nm = NOM_MOD();
    m.append(el('div', { class: 'card' }, el('h2', {}, 'Formatos JERL por área'), el('p', { class: 'ayuda' }, 'Formatos de calidad y seguimiento adaptados a JERL a partir de los formatos de referencia (sin rastro de otras entidades). Código, versión y fecha quedan "Por asignar" hasta el sistema de gestión. Usted ve los de las áreas a las que tiene acceso. Se diligencian en la app, se firman, llevan fotos de evidencia y se descargan en PDF o Word; el documento queda en su carpeta TRD.'),
      ...mods.filter(mo => J.puede(mo, 'V')).map(mo => el('div', {}, el('h3', {}, nm[mo] || mo), el('div', { class: 'tarjetas' }, E.filter(e => e.modulo === mo).map(e => el('a', { class: 'tarjeta', href: '#/formatos/' + mo + '/' + e.id }, el('b', {}, e.titulo), el('small', {}, 'Basado en: ' + e.base))))))));
    m.append(el('div', { class: 'card' }, el('h2', {}, 'Checklist de formatos de referencia'), el('p', { class: 'ayuda' }, 'Cada formato de las carpetas de referencia: qué quedó en la app, dónde se diligencia y a qué carpeta TRD llega su documento. Los repetidos se unificaron en uno solo.'),
      J.tabla([{ t: 'Carpeta', f: x => x[0] }, { t: 'Formato de referencia', f: x => x[1] }, { t: 'Cómo quedó en JERL', f: x => x[2] }, { t: 'Dónde se usa', f: x => x[3] && J.puede((window.ESQ_JERL[x[3]] || {}).modulo, 'V') ? el('a', { href: '#/formatos/' + window.ESQ_JERL[x[3]].modulo + '/' + x[3] }, x[4]) : x[4] }, { t: 'Carpeta TRD', f: x => x[5] }], CHECK_FMT),
      el('button', { class: 'btn sec', onclick: descargarChecklist }, 'Descargar checklist en PDF')));
  }
  async function descargarChecklist() {
    const esq = { titulo: 'CHECKLIST DE FORMATOS DE REFERENCIA Y DOCUMENTOS POR TRD', codigo: 'Por asignar', version: 'Por asignar', fecha: 'Por asignar', secciones: [], apaisado: true };
    let h = window.FORM.documento(esq, {}, J.ctxFormulario({ consecutivo: J.hoy() }));
    h = h.replace('<p class="marca">', tabla(['Carpeta', 'Formato de referencia', 'Cómo quedó en JERL', 'Dónde se usa', 'Carpeta TRD'], CHECK_FMT.map(x => [esc(x[0]), esc(x[1]), esc(x[2]), esc(x[4]), esc(x[5])])) + '<p class="marca">');
    await J.generarDoc('documentos', null, h, 'Checklist_formatos_TRD_' + J.st.config.proyecto.id, 'pdf');
  }

  /* ======================= FORMATOS JERL: PANTALLA GENÉRICA ======================= */
  const valorEsq = (esq, d, etq) => { let r; esq.secciones.forEach((s, i) => { if (s.tipo === 'campos') s.campos.forEach((c, j) => { if (r === undefined && c.l === etq) { const v = (d['s' + i] || {})['c' + j]; r = v && v.op ? v.op : v; } }); }); return r; };
  const colEsq = (esq, d, tit, etq) => { const out = []; esq.secciones.forEach((s, i) => { if (s.tipo === 'tabla' && s.titulo === tit) { const j = s.cols.findIndex(c => c.l === etq); (d['s' + i] || []).forEach(f => out.push(f['c' + j])); } }); return out; };
  const ponerCampos = (esq, d, valores) => { esq.secciones.forEach((s, i) => { if (s.tipo === 'campos') s.campos.forEach((c, j) => { if (valores[c.l] !== undefined && valores[c.l] !== null && valores[c.l] !== '') { d['s' + i] = d['s' + i] || {}; if (d['s' + i]['c' + j] === undefined) d['s' + i]['c' + j] = valores[c.l]; } }); }); };
  J.valorEsq = valorEsq;
  /** Prellenado: actas de cierre con los datos del contrato y obras ejecutadas con lo medido. */
  async function prellenar(fmt, esq, d) {
    if (['acta_recibo', 'liquidacion_obra', 'acta_terminacion', 'visita_previa'].includes(fmt) && J.puede('contractual', 'V')) {
      try { const r = await J.api('contrato.estado', {}, { silencio: true }), e = J.st.config.proyecto.tipo === 'Interventoría' && r.obra && r.obra.contrato && fmt !== 'acta_terminacion' ? r.obra : r.propio;
        if (e && e.contrato) ponerCampos(esq, d, { 'Valor inicial del contrato ($)': e.contrato.valor, 'Valor inicial del contrato': e.contrato.valor, 'Valor adición 1 ($)': (e.adiciones[0] || {}).valor, 'Adición 1 (si aplica)': (e.adiciones[0] || {}).valor, 'Valor adición 2 ($)': (e.adiciones[1] || {}).valor, 'Adición 2 (si aplica)': (e.adiciones[1] || {}).valor,
          'Valor final del contrato ($)': e.valorTotal, 'Valor total contrato': e.valorTotal, 'Valor contrato ($)': e.valorTotal, 'Valor total del contrato, incluidos adicionales ($)': e.valorTotal, 'Plazo inicial': e.contrato.dias + ' días', 'Plazo del contrato': e.contrato.dias + ' días', 'Plazo (días calendario)': e.plazoTotal,
          'Fecha de inicio': e.inicio, 'Inicio': e.inicio, 'Fecha inicial contrato': e.inicio, 'Fecha de iniciación del contrato': e.inicio, 'Prórroga 1': e.prorrogas[0] ? e.prorrogas[0].dias + ' días' : '', 'Prórroga 2': e.prorrogas[1] ? e.prorrogas[1].dias + ' días' : '',
          'Plazo de ejecución final': e.plazoTotal + ' días', 'Fecha de terminación final': e.fin, 'Fecha de terminación actual': e.fin, 'Final': e.fin, 'Fecha vencimiento del contrato': e.fin, 'Suspensión': e.diasSuspendido ? e.diasSuspendido + ' días' : '' }); } catch (er) { }
    }
    if (fmt === 'acta_entrega' && J.st.ejecutivo && J.st.ejecutivo.items) {
      const i = esq.secciones.findIndex(s => s.titulo === 'OBRAS EJECUTADAS QUE SE ENTREGAN');
      if (i >= 0 && !(d['s' + i] || []).length) d['s' + i] = J.st.ejecutivo.items.filter(x => x.ejecutada > 0).map(x => ({ c0: x.item, c1: x.descripcion, c2: x.und, c3: x.ejecutada }));
    }
  }
  J.pantallaFormatos = async (m, modulo, fmt, id) => {
    const nm = NOM_MOD(), E = Object.values(window.ESQ_JERL || {}).filter(e => e.modulo === modulo), base = '#/formatos/' + modulo;
    if (!fmt) {
      const r = await J.api('registros.listar', { tipo: 'formato', modulo, limite: 2000 });
      const ult = {}, cuantos = {}; r.registros.forEach(x => { cuantos[x.subtipo] = (cuantos[x.subtipo] || 0) + 1; if (!ult[x.subtipo] || ult[x.subtipo] < x.fecha) ult[x.subtipo] = x.fecha; });
      m.append(J.titulo((nm[modulo] || modulo) + ' · Formatos JERL'), el('p', { class: 'ayuda' }, 'Elija el formato. Cada campo explica qué se escribe. Se guarda, se toman las fotos de evidencia, se firma y se descarga en PDF o Word; el documento queda en la carpeta TRD que le corresponde.'));
      const grupos = [...new Set(E.map(e => e.grupo))];
      grupos.forEach(g => m.append(el('h2', {}, g), el('div', { class: 'tarjetas' }, E.filter(e => e.grupo === g).map(e => el('a', { class: 'tarjeta', href: base + '/' + e.id }, el('b', {}, e.titulo), el('small', {}, 'Basado en: ' + e.base),
        el('small', { class: ult[e.id] ? '' : 'mal' }, ult[e.id] ? (cuantos[e.id] + ' registro(s) · último: ' + fechaCO(ult[e.id])) : 'Sin registros'))))));
      const abiertas = r.registros.filter(x => x.subtipo === 'hallazgos' && (x.datos || {})._estadoNC !== 'Cerrada');
      if (abiertas.length) m.append(el('div', { class: 'card aviso-in' }, el('b', {}, abiertas.length + ' no conformidad(es) abierta(s): '), abiertas.map(x => el('a', { href: base + '/hallazgos/' + x.id, style: 'margin-right:8px' }, x.consecutivo))));
      return;
    }
    const esq = (window.ESQ_JERL || {})[fmt]; if (!esq) return m.append(el('div', { class: 'card' }, 'Formato no encontrado'));
    if (!id) {
      const r = await J.api('registros.listar', { tipo: 'formato', subtipo: fmt });
      m.append(J.titulo(esq.titulo, J.puede(modulo, 'R') ? el('a', { class: 'btn', href: base + '/' + fmt + '/nuevo' }, '+ Diligenciar') : '', el('a', { class: 'btn sec', href: base }, 'Volver')));
      m.append(el('p', { class: 'ayuda' }, 'Basado en: ' + esq.base + ' · Código ' + esq.codigo + ' · Versión ' + esq.version));
      m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Diligenció', k: 'creadoPor' }, { t: 'Estado', f: x => J.chipEstado(fmt === 'hallazgos' ? ((x.datos || {})._estadoNC || 'Abierta') + ' · ' + x.estado : x.estado) }], r.registros, { click: x => J.ir(base + '/' + fmt + '/' + x.id) }));
      return;
    }
    let reg = null, flujo = null;
    if (id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    const ro = J.soloLectura(reg, modulo);
    let fecha = reg ? reg.fecha : J.hoy();
    m.append(J.titulo(esq.titulo, reg ? J.chipEstado(reg.estado) : el('span', { class: 'chip' }, 'Nuevo'), el('a', { class: 'btn sec', href: base + '/' + fmt }, 'Volver')));
    m.append(el('p', { class: 'ayuda' }, 'Basado en: ' + esq.base + (reg ? ' · No. ' + reg.consecutivo : '') + ' · Todos los campos traen su explicación debajo.'));
    if (!reg) m.append(el('div', { class: 'card fila-in' }, J.campo('Fecha del registro', J.inp('date', fecha, v => fecha = v), 'Fecha en que se diligencia (para el periodo de los informes).')));
    const bk = J.borrador({ tipo: 'fmt-' + fmt, id: reg && reg.id, titulo: esq.titulo + (reg ? ' ' + reg.consecutivo : ' (nuevo)') });
    const zonaB = el('div', {}); m.append(zonaB);
    const caja = el('div', { class: 'card form' });
    const ini = bk.inicial(reg ? JSON.parse(JSON.stringify(reg.datos)) : {});
    if (!reg) await prellenar(fmt, esq, ini);
    if (J.puede('inventario', 'V') && !J.st.equipos && esq.secciones.some(s => (s.cols || s.campos || []).some(c => c.t === 'equipo'))) J.st.equipos = (await J.api('inventario.listar', {}, { silencio: true }).catch(() => ({ inventario: [] }))).inventario.filter(x => ['Equipo', 'Herramienta'].includes(x.categoria));
    const f = window.FORM.render(caja, esq, ini, J.ctxFormulario({ fecha, soloLectura: ro, firmasImg: reg ? reg.imagenesFirma : {}, consecutivo: reg ? reg.consecutivo : '' }));
    m.append(caja);
    if (!ro) bk.vigilar(() => f.leer(), caja, zonaB);
    const guardar = async (silencioso) => {
      const datos = f.leer();
      if (fmt === 'hallazgos') { datos._estadoNC = valorEsq(esq, datos, 'Estado') || 'Abierta'; datos._fechaLimite = colEsq(esq, datos, 'ACCIÓN PROPUESTA', 'Fecha de terminación').filter(Boolean).sort().pop() || ''; }
      await J.subirFirmasPendientes(datos, 'formato');
      const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'formato', subtipo: fmt, fecha, datos } }, { texto: 'Guardando…' });
      bk.limpiar(); if (!silencioso) J.aviso(reg ? 'Guardado.' : 'Guardado. Tome las fotos de evidencia (si aplica) y firme.', 'verde'); return r.registro;
    };
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => { try { const r = await guardar(); if (r && !reg) J.ir(base + '/' + fmt + '/' + r.id); else J.ir(location.hash); } catch (e) { J.aviso(e.message, 'rojo'); } } }, reg ? 'Guardar cambios' : 'Guardar y continuar'), J.botonEliminarBorrador(reg, base + '/' + fmt)));
    if (!reg) return;
    m.append(J.panelFotos({ registroId: reg.id, modulo, titulo: 'Fotos de evidencia y soportes', obligatorio: false, soloLectura: reg.estado === 'Anulado' || !J.puede(modulo, 'R'), tipo: esq.grupo, comentario: esq.titulo + ' ' + reg.consecutivo }));
    m.append(J.panelFlujo(reg, flujo, () => J.ir(location.hash), async () => { if (!ro) { try { await guardar(true); } catch (e) { J.aviso(e.message, 'rojo'); return false; } } return null; }));
    const doc = async (formato) => {
      const g = await J.api('registros.obtener', { id: reg.id, conFirmas: true }, { texto: 'Preparando el documento…' }), anexo = await J.anexoFotosDe(reg.id, 'REGISTRO FOTOGRÁFICO');
      const html = window.FORM.documento(esq, g.registro.datos, J.ctxFormulario({ consecutivo: reg.consecutivo, firmasImg: g.registro.imagenesFirma, flujoHtml: window.FORM.flujoHtml(g.flujo, g.registro, { firmasImg: g.registro.imagenesFirma }), anexoHtml: anexo }));
      await J.generarDoc(modulo, reg, html, reg.consecutivo + '_' + fmt + '_' + J.st.config.proyecto.id, formato);
    };
    m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: () => doc('pdf').catch(e => J.aviso(e.message, 'rojo')) }, 'Descargar PDF'), el('button', { class: 'btn sec', onclick: () => doc('docx').catch(e => J.aviso(e.message, 'rojo')) }, 'Descargar Word'),
      J.st.yo.rol === 'Administrador' || (J.puede(modulo, 'A') && !Object.keys(reg.firmas || {}).length) ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, base + '/' + fmt) }, 'Anular') : ''));
  };
  J.PANTALLAS.formatos = (m, modulo, fmt, id) => J.pantallaFormatos(m, modulo, fmt, id);
  ['calidad', 'social', 'ambiental', 'comites'].forEach(mo => { J.PANTALLAS[mo] = (m, fmt, id) => J.pantallaFormatos(m, mo, fmt, id); });
  window.FLUJO_MOD = Object.assign(window.FLUJO_MOD || {}, { contrato: 'contractual', poliza: 'contractual', permiso: 'contractual', oficio: 'correspondencia', oficiorec: 'correspondencia', pago: 'pagos', seguimiento: 'seguimiento' });
})();
