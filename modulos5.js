/* Pantallas 5 (versión 1.3): lector de Excel, cronograma semanal programado vs. ejecutado (formato JERL), importación del cronograma,
 * Balance de adiciones (mayores y menores cantidades + obras complementarias) y carga de cotizaciones con homologación y alarmas. */
(function () {
  'use strict';
  const J = window.JERL, { el, fechaCO } = J;
  const descargarPar = r => { J.descargar(r.xlsx); if (r.pdf) J.descargar(r.pdf); };
  const leerDataUrl = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(f); });
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const masDias = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const corta = s => s ? Number(s.slice(8, 10)) + ' ' + MESES[Number(s.slice(5, 7)) - 1] : '';
  const ancha = (nodo) => setTimeout(() => { const m = nodo.closest('.modal'); if (m) m.classList.add('ancha'); }, 0);

  /* ======================= TEXTO: NORMALIZAR, PARECIDO, NÚMEROS Y UNIDADES ======================= */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  const VACIAS = new Set(['de', 'la', 'el', 'los', 'las', 'y', 'en', 'con', 'a', 'por', 'para', 'del', 'al', 'e', 'x', 'incluye', 'tipo', 'un', 'una', 'segun', 'hasta', 'o']);
  const fichas = s => norm(s).split(' ').filter(t => t.length > 1 && !VACIAS.has(t)).map(t => t.length > 4 ? t.replace(/(es|s)$/, '') : t);
  /** 0 a 1: qué tanto se parecen dos nombres de actividad (palabras en común). */
  const parecido = (a, b) => { const A = new Set(fichas(a)), B = new Set(fichas(b)); if (!A.size || !B.size) return 0; let n = 0; A.forEach(t => { if (B.has(t)) n++; }); return n / Math.min(A.size, B.size) * 0.7 + n / Math.max(A.size, B.size) * 0.3; };
  J.parecido = parecido;
  /** Número en formato colombiano o internacional: 79.000 · 1.234.567,50 · 1,234,567.50 · 12,5 · $ 45.000 */
  const numero = (x) => {
    if (typeof x === 'number') return isFinite(x) ? x : null;
    let t = String(x || '').replace(/\s|\$|cop/gi, ''); if (!/\d/.test(t) || /[\/:]/.test(t) || /[a-z]/i.test(t.replace(/e\d+$/i, ''))) return null;
    t = t.replace(/[^\d.,\-]/g, '');
    const c = t.lastIndexOf(','), p = t.lastIndexOf('.');
    if (c >= 0 && p >= 0) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (c >= 0) t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
    else if (p >= 0 && /^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t); return isNaN(n) ? null : n;
  };
  J.numeroTexto = numero;
  const UNIDADES = { m2: ['m2', 'mt2', 'mts2', 'm²', 'metro cuadrado', 'metros cuadrados', 'mtrs2'], m3: ['m3', 'mt3', 'mts3', 'm³', 'metro cubico', 'metros cubicos'], ml: ['ml', 'm l', 'mtl', 'metro lineal', 'metros lineales', 'mts lineales'],
    m: ['m', 'mt', 'mts', 'metro', 'metros'], kg: ['kg', 'kgs', 'kilo', 'kilos', 'kilogramo', 'kilogramos'], und: ['und', 'un', 'u', 'unidad', 'unidades', 'unid', 'pza', 'pieza', 'piezas', 'cu'], gl: ['gl', 'glb', 'global'],
    dia: ['dia', 'dias', 'd'], semana: ['semana', 'semanas', 'sem'], mes: ['mes', 'meses'], hr: ['h', 'hr', 'hrs', 'hora', 'horas'], viaje: ['viaje', 'viajes', 'vje'], l: ['l', 'lt', 'lts', 'litro', 'litros'], ton: ['t', 'ton', 'tonelada', 'toneladas'] };
  const UNI_LISTA = Object.keys(UNIDADES);
  /** Unidad homologada (m2, m3, ml, kg, und…) o null si no se reconoce. */
  const unidad = (u, hom) => { const n = norm(String(u || '').replace(/²/g, '2').replace(/³/g, '3')); if (!n) return ''; if (hom && hom[String(u).trim()]) return hom[String(u).trim()];
    for (const k of UNI_LISTA) if (UNIDADES[k].some(x => norm(x) === n || norm(x).replace(/ /g, '') === n.replace(/ /g, ''))) return k; return null; };
  J.unidadHomologada = unidad;
  const TIPO_POR_UNIDAD = { m2: 'area', m3: 'volumen', kg: 'peso', ton: 'peso', ml: 'longitud', m: 'longitud', dia: 'dias', semana: 'dias', mes: 'dias', viaje: 'viajes', und: 'conteo', gl: 'conteo' };
  const TIPOS_MED = [{ v: 'area', t: 'Área (largo × alto o ancho)' }, { v: 'volumen', t: 'Volumen (largo × ancho × alto)' }, { v: 'peso', t: 'Peso (kg/m × longitud)' }, { v: 'longitud', t: 'Longitud (metros lineales)' },
    { v: 'dias', t: 'Días de uso o alquiler' }, { v: 'conteo', t: 'Conteo de unidades' }, { v: 'viajes', t: 'Viajes (capacidad × número de viajes)' }];

  /* ======================= LECTOR DE EXCEL (.xlsx) EN EL CELULAR O PC ======================= */
  /**
   * Lee un .xlsx sin internet ni librerías externas: valores de las celdas, celdas combinadas y si la celda tiene relleno de color
   * (así se reconocen las semanas sombreadas del cronograma). Devuelve { hojas: [{ nombre, celdas: {A1: {v, relleno}}, filas: [[...]], combinadas }] }.
   */
  J.leerXlsx = async (archivo) => {
    if (/\.xls$/i.test(archivo.name)) throw new Error('El archivo es de Excel antiguo (.xls). Ábralo en Excel y guárdelo como "Libro de Excel (.xlsx)".');
    if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no puede leer Excel. Actualice Chrome o use el computador.');
    const buf = new Uint8Array(await archivo.arrayBuffer()), dv = new DataView(buf.buffer);
    let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('El archivo no es un Excel .xlsx válido.');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const ent = {}, td = new TextDecoder();
    for (let i = 0; i < n; i++) {
      const met = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      ent[td.decode(buf.subarray(p + 46, p + 46 + nl))] = { met, tam, off }; p += 46 + nl + xl + cl;
    }
    const leer = async (nom) => {
      const x = ent[nom] || ent[Object.keys(ent).find(k => k.toLowerCase() === nom.toLowerCase())]; if (!x) return null;
      const ini = x.off + 30 + dv.getUint16(x.off + 26, true) + dv.getUint16(x.off + 28, true), datos = buf.subarray(ini, ini + x.tam);
      if (x.met === 0) return td.decode(datos);
      return td.decode(await new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
    const xml = t => new DOMParser().parseFromString(t, 'application/xml');
    const ss = [], tss = await leer('xl/sharedStrings.xml');
    if (tss) xml(tss).querySelectorAll('si').forEach(si => ss.push([...si.getElementsByTagName('t')].map(t => t.textContent).join('')));
    const rellenos = [], xfs = [], tst = await leer('xl/styles.xml');
    if (tst) { const d = xml(tst);
      d.querySelectorAll('fills > fill').forEach(f => { const pf = f.querySelector('patternFill'), t = pf && pf.getAttribute('patternType'), fg = pf && pf.querySelector('fgColor');
        rellenos.push(t && t !== 'none' ? ((fg && (fg.getAttribute('rgb') || (fg.getAttribute('theme') !== null ? 'tema' + fg.getAttribute('theme') : '') || (fg.getAttribute('indexed') !== null ? 'idx' + fg.getAttribute('indexed') : ''))) || 'color') : ''); });
      d.querySelectorAll('cellXfs > xf').forEach(x => xfs.push(Number(x.getAttribute('fillId') || 0))); }
    const wb = xml(await leer('xl/workbook.xml')), rels = xml(await leer('xl/_rels/workbook.xml.rels') || '<r/>'), rel = {};
    rels.querySelectorAll('Relationship').forEach(r => rel[r.getAttribute('Id')] = r.getAttribute('Target'));
    const col = s => s.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const hojas = [];
    for (const sh of wb.querySelectorAll('sheets > sheet')) {
      const rid = sh.getAttribute('r:id') || [...sh.attributes].find(a => /:id$/.test(a.name))?.value;
      const ruta = 'xl/' + String(rel[rid] || '').replace(/^\/?xl\//, '').replace(/^\//, '');
      const txt = await leer(ruta); if (!txt) continue;
      const d = xml(txt), celdas = {}, filas = [];
      d.querySelectorAll('sheetData > row > c').forEach(c => {
        const ref = c.getAttribute('r'), m = /^([A-Z]+)(\d+)$/.exec(ref || ''); if (!m) return;
        const t = c.getAttribute('t'), vEl = c.querySelector('v'), s = Number(c.getAttribute('s') || 0); let v = vEl ? vEl.textContent : '';
        if (t === 's') v = ss[Number(v)] ?? ''; else if (t === 'inlineStr') v = [...c.getElementsByTagName('t')].map(x => x.textContent).join(''); else if (t !== 'str' && t !== 'e' && v !== '' && !isNaN(Number(v))) v = Number(v);
        const rel_ = rellenos[xfs[s]] || '';
        celdas[ref] = { v, relleno: rel_ };
        const fi = Number(m[2]) - 1, ci = col(m[1]); (filas[fi] = filas[fi] || [])[ci] = v;
      });
      const combinadas = [...d.querySelectorAll('mergeCells > mergeCell')].map(x => x.getAttribute('ref'));
      hojas.push({ nombre: sh.getAttribute('name'), celdas, filas, combinadas });
    }
    return { hojas };
  };
  const letra = i => { let s = ''; i++; while (i) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };

  /* ======================= CRONOGRAMA: IMPORTAR DESDE EL EXCEL JERL ======================= */
  /** Interpreta el formato "CRONOGRAMA DE ACTIVIDADES (PROGRAMADO VS. EJECUTADO)": dos filas por ítem (Prog. y Ejec.), semanas sombreadas, estado y notas. */
  J.interpretarCronograma = (hoja, items) => {
    const F = hoja.filas, alarmas = [];
    let fc = -1; for (let r = 0; r < Math.min(F.length, 40) && fc < 0; r++) if ((F[r] || []).some(x => /^\s*semana\s*\d+/i.test(String(x ?? '')))) fc = r;
    if (fc < 0) throw new Error('No encontré la fila de encabezados con las semanas ("SEMANA 1", "SEMANA 2"…). ¿Es el formato de cronograma JERL?');
    const cab = F[fc] || [], semanas = [];
    let cItem = -1, cAct = -1, cEst = -1, cNotas = -1, cMarca = -1;
    cab.forEach((x, i) => { const t = String(x ?? '');
      const m = /^\s*semana\s*(\d+)/i.exec(t); if (m) semanas.push({ col: i, n: Number(m[1]), etiqueta: t.replace(/\s+/g, ' ').trim() });
      else if (/^\s*[ií]tem/i.test(t) && cItem < 0) cItem = i; else if (/^\s*actividad/i.test(t) && cAct < 0) cAct = i; else if (/^\s*estado/i.test(t)) cEst = i; else if (/registro fotogr|actividades ejecutadas|observaci/i.test(t)) cNotas = i; });
    for (let r = fc + 1; r < F.length && cMarca < 0; r++) (F[r] || []).forEach((x, i) => { if (cMarca < 0 && /^\s*prog/i.test(String(x ?? ''))) cMarca = i; });
    if (cMarca < 0) throw new Error('No encontré la columna que marca las filas "Prog." y "Ejec.".');
    if (cItem < 0) cItem = 0; if (cAct < 0) cAct = 1;
    const marcada = (r, c) => { const x = hoja.celdas[letra(c) + (r + 1)]; return !!(x && x.relleno); };
    const filas = []; let cur = null;
    for (let r = fc + 1; r < F.length; r++) {
      const fila = F[r] || [], mk = String(fila[cMarca] ?? '').trim();
      if (/^prog/i.test(mk)) {
        cur = { fila: r + 1, itemArchivo: String(fila[cItem] ?? '').trim(), actividad: String(fila[cAct] ?? '').trim(), prog: semanas.filter(s => marcada(r, s.col)).map(s => s.n), ejec: [],
          estadoTexto: cEst >= 0 ? String(fila[cEst] ?? '').trim() : '', notasTexto: cNotas >= 0 ? String(fila[cNotas] ?? '').trim() : '' };
        filas.push(cur);
      } else if (/^ejec/i.test(mk) && cur) { cur.ejec = semanas.filter(s => marcada(r, s.col)).map(s => s.n); cur = null; }
    }
    if (!filas.length) throw new Error('No encontré ítems (filas "Prog." / "Ejec.").');
    const EST = { terminada: 'Terminada', terminado: 'Terminada', 'en ejecucion': 'En ejecución', pendiente: 'Pendiente', 'sin iniciar': 'Pendiente', 'no iniciada': 'Pendiente' };
    filas.forEach(f => {
      f.estado = EST[norm(f.estadoTexto)] || '';
      if (f.estadoTexto && !f.estado) alarmas.push('Ítem ' + f.itemArchivo + ': el estado "' + f.estadoTexto + '" no es Pendiente, En ejecución ni Terminada; quedará automático.');
      f.notas = {}; const partes = f.notasTexto.split(/\b(?:sem(?:ana)?\.?)\s*(\d+)\s*:\s*/i);
      if (partes.length > 1) for (let i = 1; i < partes.length; i += 2) { const t = (partes[i + 1] || '').trim(); if (t) f.notas[Number(partes[i])] = t; }
      else if (f.notasTexto) { const w = f.ejec.length ? f.ejec[f.ejec.length - 1] : 0; if (w) f.notas[w] = f.notasTexto; else alarmas.push('Ítem ' + f.itemArchivo + ': la nota no dice a qué semana corresponde ("Sem N: …") y el ítem no tiene semanas ejecutadas; no se importará.'); }
      // homologar con el presupuesto de la app: por número de ítem y, si no, por parecido de la actividad
      const num = numero(f.itemArchivo);
      let it = items.find(i => i.item === f.itemArchivo) || (num !== null ? items.find(i => Number(i.item) === num) : null), sim = it ? parecido(it.descripcion, f.actividad) : 0;
      if (!it) { const mejor = items.map(i => ({ i, s: parecido(i.descripcion, f.actividad) })).sort((a, b) => b.s - a.s)[0]; if (mejor && mejor.s >= 0.5) { it = mejor.i; sim = mejor.s; } }
      f.item = it ? it.item : ''; f.parecido = sim;
    });
    // fecha de la semana 1: sale del encabezado "SEMANA n\n9 al 15 nov"
    let inicio = '';
    const hoy = new Date();
    for (const s of semanas) {
      const m = /(\d{1,2})\s*([a-záéíóú]{3,})?\.?\s*al\s*(\d{1,2})\s*([a-záéíóú]{3,})/i.exec(s.etiqueta); if (!m) continue;
      const mes = MESES.indexOf(norm(m[2] || m[4]).slice(0, 3)); if (mes < 0) continue;
      const cands = [hoy.getFullYear() - 1, hoy.getFullYear(), hoy.getFullYear() + 1].map(y => new Date(y, mes, Number(m[1]), 12)).filter(d => d.getDay() === 1)
        .sort((a, b) => Math.abs(a - hoy) - Math.abs(b - hoy));
      if (cands.length) { const d = cands[0]; d.setDate(d.getDate() - (s.n - 1) * 7); inicio = iso(d); break; }
    }
    if (!inicio) alarmas.push('No pude leer la fecha de la semana 1 en el encabezado. Escríbala abajo.');
    return { semanas, filas, inicio, alarmas, hoja: hoja.nombre };
  };

  async function importarCronograma() {
    const ent = el('input', { type: 'file', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', style: 'display:none' });
    document.body.append(ent);
    const archivo = await new Promise(res => { ent.onchange = () => res(ent.files[0]); ent.click(); }); ent.remove(); if (!archivo) return;
    let res;
    try {
      J.cargando(true, 'Leyendo el Excel…');
      const lib = await J.leerXlsx(archivo);
      const hoja = lib.hojas.find(h => h.filas.some(f => (f || []).some(x => /^\s*semana\s*\d+/i.test(String(x ?? ''))))) || lib.hojas[0];
      res = J.interpretarCronograma(hoja, J.st.items);
    } catch (e) { J.cargando(false); return J.aviso(e.message, 'rojo'); } finally { J.cargando(false); }
    const items = J.st.items, cont = el('div', {}), dat = { inicio: res.inicio };
    const maxS = Math.max(...res.semanas.map(s => s.n), 1);
    const celda = (on, clase) => el('td', { class: 'g-c' + (on ? ' ' + clase : '') });
    const pintar = () => {
      cont.innerHTML = '';
      cont.append(el('p', { class: 'ayuda' }, 'Archivo: ' + archivo.name + ' · hoja "' + res.hoja + '" · ' + res.filas.length + ' ítems. Revise que cada fila del archivo quede con el ítem correcto del presupuesto. ' +
        'Al aplicar se reemplazan, para esos ítems, lo programado, lo ejecutado marcado a mano y el estado; las notas del archivo se agregan a las que ya existan. Las semanas con mediciones o actividades de bitácora siguen marcándose solas. Todo queda en la auditoría.'));
      cont.append(J.campo('Inicio de la semana 1 (lunes)', J.inp('date', dat.inicio, v => dat.inicio = v), 'La leí del encabezado "SEMANA 1". Desde este lunes se cuentan las semanas del cronograma, de la curva S y del avance.'));
      res.alarmas.forEach(a => cont.append(el('p', { class: 'chip warn' }, '⚠ ' + a)));
      const t = el('table', { class: 'tdatos gantt' }, el('tr', {}, el('th', {}, 'Fila'), el('th', {}, 'Ítem en el archivo'), el('th', {}, 'Ítem del presupuesto (app)'), el('th', {}, ''),
        ...Array.from({ length: maxS }, (_, i) => el('th', {}, 'S' + (i + 1))), el('th', {}, 'Estado'), el('th', {}, 'Notas por semana')));
      res.filas.forEach(f => {
        const sel = J.sel([{ v: '', t: '— No importar —' }].concat(items.map(i => ({ v: i.item, t: J.nomItem(i) }))), f.item, v => { f.item = v; f.parecido = v ? parecido(items.find(i => i.item === v).descripcion, f.actividad) : 0; pintar(); });
        const aviso = !f.item ? el('div', { class: 'chip bad' }, 'Sin ítem: no se importa') : f.parecido < 0.35 ? el('div', { class: 'chip warn' }, '⚠ Las actividades se parecen poco: verifique') : el('div', { class: 'chip ok' }, '✓ Coincide');
        t.append(el('tr', {}, el('td', { rowspan: 2 }, String(f.fila)), el('td', { rowspan: 2 }, el('b', {}, f.itemArchivo), el('br'), el('small', {}, f.actividad.slice(0, 90))), el('td', { rowspan: 2 }, sel, aviso), el('td', {}, 'Prog.'),
          ...Array.from({ length: maxS }, (_, i) => celda(f.prog.includes(i + 1), 'g-prog')), el('td', { rowspan: 2 }, f.estado || (f.estadoTexto ? '(' + f.estadoTexto + ')' : 'Automático')),
          el('td', { rowspan: 2, class: 'g-notas' }, Object.keys(f.notas).map(w => el('div', {}, 'Sem ' + w + ': ' + f.notas[w])))));
        t.append(el('tr', {}, el('td', {}, 'Ejec.'), ...Array.from({ length: maxS }, (_, i) => celda(f.ejec.includes(i + 1), 'g-ejec'))));
      });
      cont.append(el('div', { class: 'scroll' }, t));
      const rep = res.filas.filter(f => f.item).map(f => f.item).filter((x, i, a) => a.indexOf(x) !== i);
      if (rep.length) cont.append(el('p', { class: 'chip bad' }, 'Hay filas del archivo apuntando al mismo ítem: ' + [...new Set(rep)].join(', ') + '. Corrija antes de aplicar.'));
    };
    pintar(); ancha(cont);
    await J.modal('Importar cronograma desde Excel', cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Aplicar al cronograma', v: async () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dat.inicio || '')) { J.aviso('Escriba la fecha de inicio de la semana 1.', 'naranja'); return false; }
      const fil = res.filas.filter(f => f.item); if (!fil.length) { J.aviso('No hay filas con ítem para importar.', 'naranja'); return false; }
      if (new Set(fil.map(f => f.item)).size !== fil.length) { J.aviso('Hay filas repetidas para el mismo ítem.', 'rojo'); return false; }
      try {
        const r = await J.api('cronograma.importar', { inicioSemanas: dat.inicio, archivo: archivo.name, filas: fil.map(f => ({ item: f.item, semProg: f.prog, semEjec: f.ejec, estado: f.estado, notas: f.notas })) }, { texto: 'Aplicando el cronograma…' });
        await J.cargarInicio(); J.aviso('Cronograma importado: ' + r.actualizados + ' ítems. Semana 1 desde el ' + fechaCO(r.inicioSemanas) + '.', 'verde'); J.ir('#/avance'); return true;
      } catch (e) { J.aviso(e.message, 'rojo'); return false; }
    } }]);
  }

  /* ======================= CRONOGRAMA Y AVANCE (formato JERL: programado vs. ejecutado por semanas) ======================= */
  const avanceOriginal = J.PANTALLAS.avance;
  J.PANTALLAS.avance = async (m) => {
    const c = await J.api('cronograma.datos', {}, { texto: 'Armando el cronograma…' });
    const progEd = ['Residente', 'Administrador'].includes(J.st.yo.rol) && !J.vistaComo, ejecEd = J.puede('cronograma', 'R') && !J.vistaComo;
    m.append(J.titulo('Cronograma y avance',
      el('button', { class: 'btn sec', onclick: async () => { try { descargarPar(await J.api('excel.cronograma', { corte: J.hoy(), logo: J.logoDataUrl }, { texto: 'Llenando el cronograma…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Cronograma (Excel y PDF)'),
      el('button', { class: 'btn sec', onclick: async () => { try { descargarPar(await J.api('excel.avance', { corte: J.hoy() }, { texto: 'Llenando el avance y la curva S…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Avance y curva S (Excel)'),
      progEd ? el('button', { class: 'btn sec', onclick: importarCronograma }, 'Importar cronograma (Excel)') : ''));
    m.append(el('p', { class: 'ayuda' }, 'CRONOGRAMA DE ACTIVIDADES (PROGRAMADO VS. EJECUTADO). Cada ítem tiene dos filas: Prog. (gris) = semanas programadas · Ejec. (azul) = semanas en que se trabajó. ' +
      (progEd ? 'Usted puede tocar las casillas grises para programar o desprogramar una semana (también cambia las fechas propuestas). ' : 'Lo programado lo cambian la Ing. Residente y el administrador. ') +
      (ejecEd ? 'Toque una casilla de Ejec. para marcar o desmarcar a mano la semana ejecutada. ' : '') +
      'Las semanas con mediciones (M) o con actividades en la bitácora (B) se marcan solas como ejecutadas. La columna de la derecha resume lo ejecutado según la bitácora y las fotos de cada semana; se puede corregir con "Editar notas". La semana actual va resaltada.'));
    const S = c.semanas.length, t = el('table', { class: 'tdatos gantt' });
    t.append(el('tr', {}, ['Ítem', 'Actividad', 'Und', 'Cantidad', ''].map(h => el('th', {}, h)), c.semanas.map(s => el('th', { class: s.n === c.semanaActual ? 'g-hoy' : '', title: fechaCO(s.desde) + ' a ' + fechaCO(s.hasta) },
      ...s.etiqueta.split('\n').map((x, i) => i ? el('small', { style: 'display:block;font-weight:400' }, x) : el('span', {}, x)))), el('th', {}, 'Estado al ' + corta(c.corte)), el('th', { style: 'min-width:280px' }, 'Actividades ejecutadas según registro fotográfico')));
    const guardar = async (f, cambio, texto) => {
      try { await J.api('items.semanas', Object.assign({ item: f.item }, cambio), { texto: texto || 'Guardando…' }); await J.cargarInicio(); J.ir('#/avance'); }
      catch (e) { J.aviso(e.message, 'rojo'); }
    };
    c.filas.forEach(f => {
      const prog = new Set(f.semProg), ej = new Set(f.semEjec), man = new Set(f.semEjecManual);
      const celdaP = w => el('td', { class: 'g-c' + (prog.has(w) ? ' g-prog' : '') + (w === c.semanaActual ? ' g-hoy' : '') + (progEd ? ' g-clic' : ''), title: progEd ? 'Tocar para ' + (prog.has(w) ? 'quitar' : 'programar') + ' la semana ' + w : '',
        onclick: progEd ? () => { const n = new Set(prog); n.has(w) ? n.delete(w) : n.add(w); if (!n.size) return J.aviso('Debe quedar al menos una semana programada.', 'naranja'); guardar(f, { semProg: [...n] }, 'Guardando lo programado…'); } : null });
      const celdaE = w => { const auto = f.semAuto[w] || ''; return el('td', { class: 'g-c' + (ej.has(w) ? ' g-ejec' : '') + (w === c.semanaActual ? ' g-hoy' : '') + (ejecEd ? ' g-clic' : ''),
        title: auto ? 'Marcada sola: ' + (auto.includes('M') ? 'hay mediciones' : '') + (auto.includes('M') && auto.includes('B') ? ' y ' : '') + (auto.includes('B') ? 'hay actividades en la bitácora' : '') + ' en la semana ' + w : ejecEd ? 'Tocar para marcar o desmarcar la semana ' + w : '',
        onclick: ejecEd ? () => { if (auto && !man.has(w)) return J.aviso('La semana ' + w + ' está marcada porque hay ' + (auto.includes('M') ? 'mediciones' : 'actividades de bitácora') + ' del ítem; no se desmarca a mano.', 'naranja');
          const n = new Set(man); n.has(w) ? n.delete(w) : n.add(w); guardar(f, { semEjec: [...n] }, 'Guardando lo ejecutado…'); } : null },
        auto ? el('small', { class: 'g-auto' }, [...new Set(auto.split(''))].join('')) : ''); };
      const notas = el('td', { rowspan: 2, class: 'g-notas' });
      Object.keys(f.notas).map(Number).sort((a, b) => a - b).forEach(w => notas.append(el('div', { class: f.notas[w].auto ? 'g-nota-auto' : '' }, el('b', {}, 'Sem ' + w + ': '), f.notas[w].texto, f.notas[w].auto ? el('small', {}, ' (de la bitácora)') : '')));
      const fs = Object.keys(f.fotos).map(Number).sort((a, b) => a - b);
      if (fs.length) notas.append(el('div', { class: 'chips' }, fs.map(w => el('button', { class: 'chip', onclick: () => verFotosSemana(f, c.semanas.find(s => s.n === w) || { n: w, desde: masDias(c.inicioSemanas, (w - 1) * 7), hasta: masDias(c.inicioSemanas, (w - 1) * 7 + 6) }) }, '📷 Sem ' + w + ': ' + f.fotos[w]))));
      if (ejecEd) notas.append(el('button', { class: 'btn mini sec', onclick: () => editarNotas(f, c) }, 'Editar notas'));
      const est = ejecEd ? J.sel([{ v: '', t: 'Automático: ' + f.estadoAuto }].concat(['Pendiente', 'En ejecución', 'Terminada'].map(x => ({ v: x, t: x }))), f.estadoObra, v => guardar(f, { estadoObra: v }, 'Guardando el estado…'))
        : el('b', {}, f.estado);
      t.append(el('tr', { class: 'g-fp' }, el('td', { rowspan: 2, class: 'c' }, el('b', {}, String(f.item).replace(/\.00$/, ''))), el('td', { rowspan: 2 }, f.descripcion, f.origen && /complementaria/i.test(f.origen) ? el('div', { class: 'chip' }, f.origen) : ''),
        el('td', { rowspan: 2, class: 'c' }, f.und), el('td', { rowspan: 2, class: 'num' }, J.num(f.cantidad, 4)), el('td', { class: 'g-m' }, 'Prog.'), ...c.semanas.map(s => celdaP(s.n)),
        el('td', { rowspan: 2, class: 'c' }, est, el('div', { class: 'ayuda' }, 'Ejecutado: ' + J.pct(f.ejecutado))), notas));
      t.append(el('tr', { class: 'g-fe' }, el('td', { class: 'g-m' }, el('b', {}, 'Ejec.')), ...c.semanas.map(s => celdaE(s.n))));
    });
    m.append(el('div', { class: 'card' }, el('div', { class: 'scroll' }, t),
      el('div', { class: 'g-conv' }, el('b', {}, 'CONVENCIONES: '), el('span', { class: 'g-c g-prog g-mini' }), ' Programado (fechas propuestas de la programación de obra) · ', el('span', { class: 'g-c g-ejec g-mini' }), ' Ejecutado · M = con mediciones · B = con actividades en la bitácora · ',
        el('span', { class: 'g-c g-hoy g-mini' }), ' Semana actual (' + S + ' semanas desde el ' + fechaCO(c.inicioSemanas) + ')')));
    const det = el('div', {});
    m.append(el('h3', {}, 'Fechas detalladas, atrasos y curva S'), det);
    await avanceOriginal(det); const tt = det.querySelector('.titulo'); if (tt) tt.remove();
  };
  J.PANTALLAS.cronograma = J.PANTALLAS.avance;

  async function verFotosSemana(f, s) {
    const r = await J.api('fotos.listar', { item: f.item, desde: s.desde, hasta: s.hasta }, { texto: 'Buscando las fotos…' });
    const gal = el('div', { class: 'galeria' });
    r.fotos.slice(0, 24).forEach(x => gal.append(el('figure', { 'data-id': x.archivoId }, el('a', { class: 'mini-img', href: x.url, target: '_blank', rel: 'noopener' }), el('figcaption', {}, el('b', {}, x.consecutivo), ' · ' + fechaCO(x.fecha) + ' · ' + (x.tipo || '') + (x.comentario ? ' · ' + x.comentario.slice(0, 60) : '')))));
    const p = J.modal('Fotos del ítem ' + f.item + ' · semana ' + s.n + ' (' + fechaCO(s.desde) + ' a ' + fechaCO(s.hasta) + ')', el('div', {}, el('p', { class: 'ayuda' }, 'Fotos tomadas en los módulos (bitácora, mediciones, actas…) con este ítem. Toque una para verla completa en Drive.'), r.fotos.length ? gal : el('p', {}, 'No hay fotos de este ítem en la semana.')));
    if (r.fotos.length) { const im = await J.api('fotos.miniaturas', { ids: r.fotos.slice(0, 24).map(x => x.archivoId) }, { silencio: true }); gal.querySelectorAll('figure').forEach(fg => { const src = im.imagenes[fg.dataset.id]; if (src) fg.firstChild.append(el('img', { src, loading: 'lazy' })); }); }
    await p;
  }
  async function editarNotas(f, c) {
    const semanas = [...new Set(f.semEjec.concat(Object.keys(f.notas).map(Number)))].sort((a, b) => a - b), val = {}, cont = el('div', {});
    semanas.forEach(w => val[w] = f.notas[w] && !f.notas[w].auto ? f.notas[w].texto : '');
    const pintar = () => {
      cont.innerHTML = '';
      cont.append(el('p', { class: 'ayuda' }, 'Una nota por semana: qué se ejecutó según el registro fotográfico. Si deja una semana vacía, se muestra el resumen automático de la bitácora (en gris). Lo que escriba aquí reemplaza ese resumen en la pantalla y en el Excel.'));
      semanas.forEach(w => { const auto = f.notas[w] && f.notas[w].auto ? f.notas[w].texto : '';
        cont.append(J.campo('Semana ' + w + (c.semanas[w - 1] ? ' (' + fechaCO(c.semanas[w - 1].desde) + ' a ' + fechaCO(c.semanas[w - 1].hasta) + ')' : ''), el('textarea', { rows: 2, placeholder: auto || 'Sin nota', oninput: e => val[w] = e.target.value }, val[w] || ''), auto ? 'Automático (bitácora): ' + auto : '')); });
      const sel = J.sel([{ v: '', t: '+ Agregar nota a otra semana…' }].concat(c.semanas.filter(s => !semanas.includes(s.n)).map(s => ({ v: String(s.n), t: 'Semana ' + s.n }))), '', v => { if (v) { semanas.push(Number(v)); semanas.sort((a, b) => a - b); val[v] = ''; pintar(); } });
      cont.append(sel);
    };
    pintar();
    await J.modal('Notas del ítem ' + f.item + ' · ' + f.descripcion, cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Guardar notas', v: async () => {
      const n = {}; Object.keys(val).forEach(w => { if (String(val[w] || '').trim()) n[w] = val[w].trim(); });
      try { await J.api('items.semanas', { item: f.item, notasSem: n }, { texto: 'Guardando notas…' }); J.ir('#/avance'); return true; } catch (e) { J.aviso(e.message, 'rojo'); return false; }
    } }]);
  }

  /* ======================= COTIZACIONES: EXTRAER, HOMOLOGAR Y ALERTAR ======================= */
  const RESUMEN = /\b(sub\s*total|total|iva|descuento|retenci|rete\s*fuente|reteica|a\.?\s*i\.?\s*u|administraci[oó]n|imprevistos|utilidad|son\s*:|valor\s+en\s+letras|anticipo|forma\s+de\s+pago|validez|tiempo\s+de\s+entrega)\b/i;
  /** Convierte líneas de texto (de un PDF o foto leídos con OCR) en partidas: descripción, unidad, cantidad, valor unitario y total. */
  J.partidasDeTexto = (texto, hom) => {
    const lineas = String(texto || '').split(/\r?\n/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean), out = [], resumen = {};
    const analizar = (l) => {
      const tk = l.split(' '), nums = []; let und = '';
      while (tk.length) { const u = tk[tk.length - 1]; const n = /\d/.test(u) && !/[a-z]{2,}/i.test(u.replace(/^\$/, '')) ? numero(u) : null; if (n === null) break; nums.unshift(n); tk.pop(); if (nums.length >= 5) break; }
      if (tk.length && unidad(tk[tk.length - 1], hom)) und = tk.pop();
      if (tk.length > 1 && /^(\d+(\.\d+)*|ad\s?\d+|np\s?\d+)\.?$/i.test(tk[0])) tk.shift();
      return { desc: tk.join(' ').replace(/^[\-–:·.\s]+|[\-–:·\s]+$/g, ''), nums, und };
    };
    let cur = null;
    const cerrar = () => { if (cur && cur.nums.length >= 2 && cur.desc.length > 2) out.push(cur); cur = null; };
    const META = /\b(nit|cotizaci[oó]n|fecha|tel[eé]fono|tel\.|celular|cel\.|direcci[oó]n|correo|e-?mail|www\.|p[aá]gina|se[nñ]or(es)?|atenci[oó]n|ciudad|cliente|obra|proyecto)\b|@/i;
    lineas.forEach(l => {
      if (META.test(l) && !/^\d+[.)]?\s/.test(l)) { cerrar(); return; }
      if (RESUMEN.test(l) && !/^\d+[.)]?\s/.test(l)) { cerrar(); const a = analizar(l); const v = a.nums[a.nums.length - 1]; if (v !== undefined) { if (/iva/i.test(l)) resumen.iva = v; else if (/sub\s*total/i.test(l)) resumen.subtotal = v; else if (/total/i.test(l)) resumen.total = v; } return; }
      const a = analizar(l);
      if (a.nums.length >= 2 && a.desc.length > 3) { cerrar(); out.push(Object.assign(a, { origen: l })); }
      else if (!a.nums.length && a.desc && !(a.und && !a.desc)) { if (cur && cur.nums.length >= 2) cerrar(); if (cur && !cur.nums.length) cur.desc += ' ' + a.desc; else cur = { desc: a.desc, nums: [], und: a.und, origen: l }; }
      else if (cur) { cur.nums.push(...a.nums); cur.und = cur.und || a.und || (unidad(a.desc, hom) ? a.desc : ''); cur.origen += ' | ' + l; }
    });
    cerrar();
    return { partidas: out.map(p => aPartida(p.desc, p.und, p.nums, p.origen)), resumen };
  };
  /** Con los números leídos decide cantidad, valor unitario y total (y marca cuando no cuadra). */
  function aPartida(desc, und, nums, origen) {
    const p = { descripcion: desc, unidadTexto: und || '', cantidad: null, vu: null, total: null, origen: origen || '', dudas: [] };
    const n = nums.filter(x => x !== null);
    const cuadra = (q, v, t) => t && Math.abs(q * v - t) <= Math.max(1, Math.abs(t) * 0.01);
    if (n.length >= 3) {
      const [a, b, c2] = n.slice(-3);
      if (cuadra(a, b, c2)) Object.assign(p, { cantidad: a, vu: b, total: c2 });
      else { const k = n.length - 1, t = n[k]; let hecho = false;
        for (let i = 0; i < k && !hecho; i++) for (let j = i + 1; j < k && !hecho; j++) if (cuadra(n[i], n[j], t)) { Object.assign(p, { cantidad: n[i], vu: n[j], total: t }); hecho = true; }
        if (!hecho) { Object.assign(p, { cantidad: a, vu: b, total: c2 }); p.dudas.push('Cantidad × valor unitario no da el total de la línea (' + J.money(a * b) + ' vs ' + J.money(c2) + ').'); } }
    } else if (n.length === 2) { Object.assign(p, { cantidad: n[0], vu: n[1], total: Math.round(n[0] * n[1]) }); p.dudas.push('Solo se leyeron 2 números: confirme que son la cantidad y el valor unitario.'); }
    else if (n.length === 1) { p.vu = n[0]; p.dudas.push('Solo se leyó un número: escriba la cantidad.'); }
    return p;
  }
  /** Excel de cotización: busca la fila de encabezados (descripción, unidad, cantidad, valor unitario, total) y lee las partidas. */
  J.partidasDeExcel = (lib, hom) => {
    const pal = { desc: /descrip|actividad|concepto|detalle|producto|servicio|item\s*descr/i, und: /^\s*(und|unid|unidad|u\.?\s*m\.?|um|medida)\b/i, cant: /^\s*cant/i, vu: /unit|v\.?\s*\/?\s*u\b|vr\.?\s*u|precio/i, total: /total|valor\s*parcial|subtotal|importe|parcial/i };
    for (const h of lib.hojas) {
      const F = h.filas; let fc = -1, mapa = null;
      for (let r = 0; r < Math.min(F.length, 40) && fc < 0; r++) {
        const fila = (F[r] || []).map(x => String(x ?? '')); const mp = {};
        fila.forEach((x, i) => { Object.keys(pal).forEach(k => { if (mp[k] === undefined && pal[k].test(x) && !(k === 'total' && pal.vu.test(x))) mp[k] = i; }); });
        if (mp.desc !== undefined && (mp.cant !== undefined || mp.vu !== undefined) && Object.keys(mp).length >= 3) { fc = r; mapa = mp; }
      }
      const texto = F.map(f => (f || []).map(x => x ?? '').join(' ')).join('\n');
      if (fc < 0) { const r = J.partidasDeTexto(texto, hom); if (r.partidas.length) return Object.assign(r, { hoja: h.nombre, texto }); continue; }
      const partidas = [], resumen = {};
      for (let r = fc + 1; r < F.length; r++) {
        const f = F[r] || [], d = String(f[mapa.desc] ?? '').trim(); if (!d) continue;
        const nums = [mapa.cant, mapa.vu, mapa.total].map(i => i === undefined ? null : numero(f[i]));
        if (RESUMEN.test(d) || (nums[0] === null && nums[1] === null)) { const v = nums.filter(x => x !== null).pop() ?? f.map(numero).filter(x => x !== null).pop(); if (v !== undefined) { if (/iva/i.test(d)) resumen.iva = v; else if (/sub\s*total/i.test(d)) resumen.subtotal = v; else if (/total/i.test(d)) resumen.total = v; } continue; }
        const p = { descripcion: d, unidadTexto: mapa.und !== undefined ? String(f[mapa.und] ?? '').trim() : '', cantidad: nums[0], vu: nums[1], total: nums[2], origen: 'Fila ' + (r + 1) + ' de la hoja "' + h.nombre + '"', dudas: [] };
        if (p.total === null && p.cantidad !== null && p.vu !== null) p.total = Math.round(p.cantidad * p.vu);
        if (p.vu === null && p.total !== null && p.cantidad) { p.vu = Math.round(p.total / p.cantidad); p.dudas.push('El valor unitario se calculó dividiendo el total entre la cantidad.'); }
        if (p.cantidad !== null && p.vu !== null && p.total !== null && Math.abs(p.cantidad * p.vu - p.total) > Math.max(1, Math.abs(p.total) * 0.01)) p.dudas.push('Cantidad × valor unitario no da el total de la línea (' + J.money(p.cantidad * p.vu) + ' vs ' + J.money(p.total) + ').');
        partidas.push(p);
      }
      if (partidas.length) return { partidas, resumen, hoja: h.nombre, texto };
    }
    return { partidas: [], resumen: {}, texto: '' };
  };
  /** Proveedor, NIT, número y fecha de la cotización, buscados en el texto. */
  J.datosCotizacion = (texto) => {
    const L = String(texto || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean), d = { proveedor: '', nit: '', numero: '', fecha: '' };
    const iN = L.findIndex(l => /\bnit\b/i.test(l));
    if (iN >= 0) { const m = /nit\.?\s*:?\s*([\d.\-\s]{6,})/i.exec(L[iN]); if (m) d.nit = m[1].trim(); const antes = L[iN].split(/\bnit\b/i)[0].replace(/[,:\-\s]+$/, '').trim(); d.proveedor = antes.length > 2 ? antes : (iN > 0 ? L[iN - 1] : ''); }
    const pr = L.find(l => /^(proveedor|empresa|raz[oó]n social|contratista|de)\s*:/i.test(l)); if (pr && !d.proveedor) d.proveedor = pr.split(':').slice(1).join(':').trim();
    const nq = L.map(l => /cotizaci[oó]n\s*(?:n[o°º.]*|#|n[uú]mero)?\s*:?\s*([A-Z0-9\-]{1,15})/i.exec(l)).find(Boolean); if (nq && /\d/.test(nq[1])) d.numero = nq[1];
    const fm = L.map(l => /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(l)).find(Boolean);
    if (fm) { const y = fm[3].length === 2 ? '20' + fm[3] : fm[3]; const mm = Number(fm[2]), dd = Number(fm[1]); if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) d.fecha = y + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0'); }
    return d;
  };
  /** Para cada partida propone el destino en el balance (ítem del contrato u obra complementaria) y arma preguntas y alarmas. */
  J.homologarPartidas = (partidas, items, hom) => {
    const nom = (hom && hom.nombres) || {}, uni = (hom && hom.unidades) || {};
    return partidas.map(p => {
      const x = Object.assign({}, p);
      x.unidad = unidad(p.unidadTexto, uni); x.preguntaUnidad = x.unidad === null;
      const guardado = nom[norm(p.descripcion)];
      const cands = items.map(i => ({ i, s: parecido(i.descripcion, p.descripcion) })).sort((a, b) => b.s - a.s);
      x.candidato = cands[0] && cands[0].s >= 0.3 ? cands[0].i.item : ''; x.parecido = cands[0] ? cands[0].s : 0;
      if (guardado) { x.destino = guardado === 'NUEVA' || items.some(i => i.item === guardado) ? guardado : 'NUEVA'; x.origenDestino = 'Homologado antes (respuesta guardada)'; }
      else if (x.parecido >= 0.75) { x.destino = x.candidato; x.origenDestino = 'Coincide con el ítem ' + x.candidato + ' (' + Math.round(x.parecido * 100) + ' %)'; }
      else if (x.parecido >= 0.3) { x.destino = ''; x.pregunta = true; }
      else { x.destino = 'NUEVA'; x.origenDestino = 'No se parece a ningún ítem del contrato: actividad nueva'; }
      return x;
    });
  };
  const alarmasPartida = (x, items) => {
    const a = [], it = items.find(i => i.item === x.destino);
    if (!(Number(x.cantidad) > 0)) a.push(['bad', 'Falta la cantidad.']);
    if (!(Number(x.vu) > 0)) a.push(['bad', 'Falta el valor unitario.']);
    if (x.pregunta && !x.destino) a.push(['bad', 'Responda la pregunta: ¿es un ítem del contrato o una actividad nueva?']);
    if (x.unidad === null || x.preguntaUnidad && !x.unidad) a.push(['bad', 'No reconocí la unidad "' + (x.unidadTexto || 'vacía') + '": elíjala.']);
    if (it) {
      const ui = unidad(it.und);
      if (x.unidad && ui && x.unidad !== ui) a.push(['bad', 'La unidad de la cotización (' + x.unidad + ') no es la del ítem ' + it.item + ' (' + it.und + '). Convierta la cantidad a ' + it.und + ' o márquela como actividad nueva.']);
      if (Number(x.vu) > 0 && Math.abs(Number(x.vu) - Number(it.vu)) > Number(it.vu) * 0.01) a.push(['warn', 'Precio cotizado ' + J.money(x.vu) + ' ≠ precio del contrato ' + J.money(it.vu) + '. En el balance las mayores cantidades se pagan al precio del contrato; si el precio debe ser otro, márquela como actividad nueva.']);
    }
    (x.dudas || []).forEach(d => a.push(['warn', d]));
    return a;
  };

  async function cargarCotizacion(ctx) {
    const { d, items, base } = ctx, hom = base.homologaciones || { nombres: {}, unidades: {} };
    const ent = el('input', { type: 'file', accept: '.xlsx,.xls,application/pdf,image/*', style: 'display:none' }); document.body.append(ent);
    const archivo = await new Promise(res => { ent.onchange = () => res(ent.files[0]); ent.click(); }); ent.remove(); if (!archivo) return;
    let lect, porOCR = false;
    try {
      if (/\.xlsx?$/i.test(archivo.name)) { J.cargando(true, 'Leyendo el Excel…'); lect = J.partidasDeExcel(await J.leerXlsx(archivo), hom.unidades); }
      else {
        if (!navigator.onLine) throw new Error('Para leer un PDF o una foto se necesita señal (Google reconoce el texto).');
        const dataUrl = await leerDataUrl(archivo);
        const r = await J.api('cotizacion.leer', { archivo: dataUrl, mime: archivo.type || (/\.pdf$/i.test(archivo.name) ? 'application/pdf' : 'image/jpeg'), nombre: archivo.name, registroId: ctx.reg ? ctx.reg.id : '' }, { texto: 'Google está leyendo la cotización…' });
        lect = J.partidasDeTexto(r.texto, hom.unidades); lect.texto = r.texto; porOCR = true;
      }
    } catch (e) { J.cargando(false); return J.aviso(e.message, 'rojo'); } finally { J.cargando(false); }
    const meta = Object.assign({ archivo: archivo.name }, J.datosCotizacion(lect.texto));
    const lineas = J.homologarPartidas(lect.partidas, items, hom);
    const cont = el('div', {});
    const opciones = [{ v: '', t: '— Elija —' }, { v: 'NUEVA', t: 'Actividad nueva (obra complementaria)' }, { v: 'NO', t: 'No incluir esta línea' }].concat(items.map(i => ({ v: i.item, t: 'Ítem ' + i.item + ' · ' + i.descripcion + ' (' + i.und + ', ' + J.money(i.vu) + ')' })));
    const pintar = () => {
      cont.innerHTML = '';
      cont.append(el('p', { class: 'ayuda' }, 'La app leyó la cotización y propone a dónde va cada línea del balance: a un ítem del contrato (como mayor cantidad, al precio del contrato) o como actividad nueva (obra complementaria, al precio cotizado). ' +
        'Responda las preguntas, corrija lo que esté mal leído y revise las alarmas. Las respuestas sobre nombres y unidades se guardan para que la próxima cotización se homologue sola.'));
      cont.append(el('div', { class: 'fila-in' }, J.campo('Proveedor', J.inp('text', meta.proveedor, v => meta.proveedor = v), meta.proveedor ? 'Leído del documento: verifique.' : 'No lo encontré: escríbalo.'),
        J.campo('NIT', J.inp('text', meta.nit, v => meta.nit = v)), J.campo('Cotización No.', J.inp('text', meta.numero, v => meta.numero = v)), J.campo('Fecha de la cotización', J.inp('date', meta.fecha, v => meta.fecha = v))));
      const glob = [];
      if (porOCR) glob.push(['warn', 'Leída con reconocimiento de texto (PDF o foto): compare cada línea con el documento original antes de pasarla.']);
      if (!lineas.length) glob.push(['bad', 'No encontré líneas con cantidad y precio. Agréguelas a mano con "+ Agregar línea".']);
      if (!meta.proveedor) glob.push(['bad', 'Falta el nombre del proveedor.']);
      const suma = lineas.filter(x => x.destino !== 'NO').reduce((s, x) => s + (Number(x.cantidad) || 0) * (Number(x.vu) || 0), 0), res = lect.resumen || {};
      const ref = res.subtotal || (res.total && res.iva ? res.total - res.iva : res.total);
      if (ref && Math.abs(ref - suma) > Math.max(1, ref * 0.01)) glob.push(['warn', 'La suma de las líneas (' + J.money(suma) + ') no coincide con el ' + (res.subtotal ? 'subtotal' : 'total') + ' de la cotización (' + J.money(ref) + '). Puede faltar o sobrar una línea.']);
      if (res.iva) glob.push(['warn', 'La cotización tiene IVA (' + J.money(res.iva) + '). En el balance se usan valores unitarios sin IVA y el AIU se calcula aparte: verifique que los valores unitarios no incluyan IVA.']);
      const rep = lineas.filter(x => x.destino && !['NUEVA', 'NO'].includes(x.destino)).map(x => x.destino).filter((v, i, a) => a.indexOf(v) !== i);
      if (rep.length) glob.push(['warn', 'Varias líneas van al mismo ítem (' + [...new Set(rep)].join(', ') + '): sus cantidades se suman.']);
      glob.forEach(([k, t]) => cont.append(el('p', { class: 'chip ' + k }, (k === 'bad' ? '⛔ ' : '⚠ ') + t)));
      lineas.forEach((x, n) => {
        const al = alarmasPartida(x, items), it = items.find(i => i.item === x.candidato);
        const tarjeta = el('div', { class: 'card cot-linea' + (al.some(a => a[0] === 'bad') ? ' cot-mal' : '') }, el('div', { class: 'ayuda' }, 'Línea ' + (n + 1) + (x.origen ? ' · leído: «' + x.origen.slice(0, 160) + '»' : '')));
        if (x.pregunta && it) tarjeta.append(el('div', { class: 'cot-preg' }, el('b', {}, '¿«' + x.descripcion.slice(0, 80) + '» es el ítem ' + it.item + ' «' + it.descripcion + '» del contrato?'), ' ',
          el('button', { class: 'btn mini' + (x.destino === it.item ? '' : ' sec'), onclick: () => { x.destino = it.item; x.respondida = true; pintar(); } }, 'Sí, es ese ítem'),
          el('button', { class: 'btn mini' + (x.destino === 'NUEVA' ? '' : ' sec'), onclick: () => { x.destino = 'NUEVA'; x.respondida = true; pintar(); } }, 'No, es actividad nueva')));
        tarjeta.append(el('div', { class: 'fila-in' },
          J.campo('Descripción', J.inp('text', x.descripcion, v => x.descripcion = v)),
          J.campo('Unidad', el('div', {}, J.inp('text', x.unidadTexto, v => { x.unidadTexto = v; const u = unidad(v, hom.unidades); x.unidad = u; x.preguntaUnidad = u === null; }, { style: 'max-width:90px' }),
            x.preguntaUnidad ? J.sel([{ v: '', t: '¿Qué unidad es «' + (x.unidadTexto || '?') + '»?' }].concat(UNI_LISTA.map(u => ({ v: u, t: u }))), x.unidad || '', v => { x.unidad = v || null; x.unidadRespondida = !!v; pintar(); }) : el('small', {}, x.unidad ? '= ' + x.unidad : ''))),
          J.campo('Cantidad', J.inp('number', x.cantidad, v => x.cantidad = v, { step: 'any' })),
          J.campo('Valor unitario', J.inp('number', x.vu, v => x.vu = v, { step: 'any' })),
          J.campo('Total', el('b', {}, J.money((Number(x.cantidad) || 0) * (Number(x.vu) || 0))))));
        tarjeta.append(J.campo('Va al balance como', J.sel(opciones, x.destino, v => { x.destino = v; x.respondida = true; pintar(); }), x.origenDestino || (x.candidato && x.parecido >= 0.3 ? 'Parecido al ítem ' + x.candidato + ' (' + Math.round(x.parecido * 100) + ' %).' : '')));
        al.forEach(([k, t]) => tarjeta.append(el('div', { class: 'chip ' + k }, (k === 'bad' ? '⛔ ' : '⚠ ') + t)));
        tarjeta.append(el('button', { class: 'btn mini sec', onclick: () => { lineas.splice(n, 1); pintar(); } }, 'Quitar línea'));
        cont.append(tarjeta);
      });
      cont.append(el('button', { class: 'btn sec mini', onclick: () => { lineas.push({ descripcion: '', unidadTexto: '', unidad: '', cantidad: '', vu: '', destino: 'NUEVA', dudas: [], origen: 'Agregada a mano' }); pintar(); } }, '+ Agregar línea'));
    };
    pintar(); ancha(cont);
    const ok = await J.modal('Cotización: ' + archivo.name, cont, [{ t: 'Cancelar', v: false, c: 'sec' }, { t: 'Pasar al balance', v: () => {
      const usar = lineas.filter(x => x.destino !== 'NO');
      const malas = usar.filter(x => alarmasPartida(x, items).some(a => a[0] === 'bad' && !/unidad de la cotizaci/.test(a[1])));
      if (!meta.proveedor) { J.aviso('Escriba el nombre del proveedor.', 'naranja'); return false; }
      if (malas.length) { J.aviso('Hay ' + malas.length + ' línea(s) con datos que faltan o preguntas sin responder (marcadas en rojo).', 'rojo'); return false; }
      return true;
    } }]);
    if (!ok) return;
    // 1) pasar las líneas al balance
    const nombreCot = (meta.numero ? 'Cotización ' + meta.numero : 'Cotización') + ' · ' + meta.proveedor;
    let nL = 0, nC = 0;
    lineas.filter(x => x.destino && x.destino !== 'NO').forEach(x => {
      if (x.destino === 'NUEVA') { d.comp.push({ actividad: x.descripcion, und: x.unidad || x.unidadTexto, cantidad: Number(x.cantidad), vu: Number(x.vu), proveedor: meta.proveedor, cotizacion: nombreCot, tipoMedicion: TIPO_POR_UNIDAD[x.unidad] || '', inicio: '', fin: '', frente: (J.st.config.frentes[0] || {}).nombre || '' }); nC++; }
      else { const l = d.lineas.find(y => y.item === x.destino); if (l) { l.mayores = Math.round(((Number(l.mayores) || 0) + Number(x.cantidad)) * 10000) / 10000; (l.fuentes = l.fuentes || []).push(nombreCot + ': +' + x.cantidad); nL++; } }
    });
    // 2) guardar homologaciones (nombres respondidos o corregidos y unidades preguntadas)
    const hN = {}, hU = {};
    lineas.forEach(x => { if ((x.pregunta || x.respondida) && x.destino && x.destino !== 'NO') hN[norm(x.descripcion)] = x.destino; if (x.unidadRespondida && x.unidadTexto && x.unidad) hU[x.unidadTexto.trim()] = x.unidad; });
    if (Object.keys(hN).length || Object.keys(hU).length) { try { const r = await J.api('homologacion.guardar', { nombres: hN, unidades: hU }, { silencio: true }); base.homologaciones = r.homologaciones; } catch (e) { } }
    // 3) guardar el balance y el archivo original como soporte
    const reg = await ctx.guardar(true);
    let url = '';
    try {
      if (/\.xlsx?$/i.test(archivo.name)) { const r = await J.api('soporte.pdf', { modulo: 'adicionales', registroId: 'COT:' + reg.id, nombre: archivo.name, archivo: await leerDataUrl(archivo), tipo: 'Cotización', comentario: nombreCot }, { texto: 'Guardando la cotización original…' }); url = r.foto.url; }
      else { const r = await J.subirSoporte(archivo, 'adicionales', 'COT:' + reg.id, nombreCot); url = r.foto ? r.foto.url : ''; }
    } catch (e) { J.aviso('Las líneas pasaron al balance, pero no se pudo guardar el archivo original: ' + e.message, 'naranja'); }
    d.cotizaciones.push({ nombre: nombreCot, proveedor: meta.proveedor, nit: meta.nit, numero: meta.numero, fecha: meta.fecha, archivo: archivo.name, url, lineas: nL + nC, cargada: J.hoy() });
    await ctx.guardar(true);
    J.aviso('Cotización pasada al balance: ' + nL + ' mayor(es) cantidad(es) y ' + nC + ' obra(s) complementaria(s).' + (nC ? ' Complete las fechas y el tipo de medición de las obras nuevas.' : ''), 'verde');
    ctx.refrescar();
  }

  /* ======================= BALANCE DE ADICIONES ======================= */
  const totales = (d) => {
    const a = d.aiu || {}, pa = (Number(a.a) || 0) + (Number(a.i) || 0) + (Number(a.u) || 0), t = { contractual: 0, mayores: 0, menores: 0, final: 0, pa };
    d.lineas.forEach(l => { const fin = (Number(l.cant) || 0) + (Number(l.mayores) || 0) - (Number(l.menores) || 0); t.contractual += Math.round(l.cant * l.vu); t.mayores += Math.round((Number(l.mayores) || 0) * l.vu); t.menores += Math.round((Number(l.menores) || 0) * l.vu); t.final += Math.round(fin * l.vu); });
    d.comp.forEach(c => { const v = Math.round((Number(c.cantidad) || 0) * (Number(c.vu) || 0)); t.mayores += v; t.final += v; });
    return t;
  };
  async function balanceLista(m) {
    const r = await J.api('registros.listar', { tipo: 'balance' });
    m.append(J.titulo('Balance de adiciones', J.puede('adicionales', 'R') && ['Residente', 'Administrador'].includes(J.st.yo.rol) ? el('a', { class: 'btn', href: '#/adicionales/balance/nuevo' }, '+ Nuevo balance') : '', el('a', { class: 'btn sec', href: '#/adicionales' }, 'Volver a adicionales')));
    m.append(el('p', { class: 'ayuda' }, 'El balance (formato "Balance adiciones") se diligencia cuando la obra necesita trabajos que no estaban en el primer presupuesto: mayores y menores cantidades de los ítems del contrato y obras complementarias (actividades nuevas). ' +
      'Flujo: la Ing. Residente lo elabora y firma → Gerencia lo revisa → el cliente o la interventoría lo aprueba (la Residente sube el balance firmado y registra quién aprobó). Al aprobarse, las cantidades finales pasan al presupuesto y las obras complementarias entran al presupuesto, al cronograma (con sus fechas) y al avance.'));
    m.append(J.tabla([{ t: 'No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Estado', f: x => J.chipEstado(x.estado) }, { t: 'Mayores (+)', f: x => J.money(((x.datos || {}).totales || {}).mayores), c: 'num' },
      { t: 'Menores (−)', f: x => J.money(((x.datos || {}).totales || {}).menores), c: 'num' }, { t: 'Valor total final (con AIU)', f: x => J.money(((x.datos || {}).totales || {}).finalTotal), c: 'num' },
      { t: 'Diferencia vs. contrato', f: x => J.money(((x.datos || {}).totales || {}).diferencia), c: 'num' }], r.registros, { click: x => J.ir('#/adicionales/balance/' + x.id), vacio: 'Todavía no hay balances.' }));
  }
  async function balanceVer(m, id) {
    const base = await J.api('balance.base', {}, { texto: 'Preparando el balance…' });
    let reg = null, flujo = null;
    if (id !== 'nuevo') { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    const pr = base.proyecto || {}, items = base.items;
    const bk = J.borrador({ tipo: 'balance', id: reg && reg.id, titulo: reg ? 'Balance ' + reg.consecutivo : 'Nuevo balance de adiciones' });
    const d = bk.inicial(reg ? reg.datos : { contrato: pr.contrato || '', objeto: pr.objeto || '', elaboro: J.st.yo.nombre, fechaDoc: J.hoy(), aiu: { a: (base.aiu || {}).a || 0, i: (base.aiu || {}).i || 0, u: (base.aiu || {}).u || 0 },
      lineas: items.map(i => ({ item: i.item, actividad: i.descripcion, und: i.und, cant: Number(i.cantidad), vu: Number(i.vu), mayores: 0, menores: 0 })), comp: [], cotizaciones: [], adicionales: [], desdeAdicional: {} });
    ['lineas', 'comp', 'cotizaciones', 'adicionales'].forEach(k => d[k] = d[k] || []); d.desdeAdicional = d.desdeAdicional || {}; d.aiu = d.aiu || {};
    const elaborado = reg && Object.keys(reg.firmas || {}).length > 0;
    const ro = !J.puede('adicionales', 'R') || !!J.vistaComo || (reg && (reg.estado === 'Anulado' || (elaborado && !reg.puedeEditar && J.st.yo.rol !== 'Administrador'))) || (reg && reg.estado === 'Aprobado');
    m.append(J.titulo(reg ? 'Balance ' + reg.consecutivo : 'Nuevo balance de adiciones', reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/adicionales/balance' }, 'Volver')));
    const zonaB = el('div', {}), zona = el('div', {}); m.append(zonaB, zona);
    const ctx = { d, items, base, reg };
    ctx.guardar = async (silencio) => {
      d.descripcion = 'Mayores y menores cantidades' + (d.comp.length ? ' + ' + d.comp.length + ' obra(s) complementaria(s)' : '');
      const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'balance', fecha: reg ? reg.fecha : J.hoy(), datos: d } }, { texto: 'Guardando el balance…' });
      bk.limpiar(); const nuevo = !reg; reg = r.registro; ctx.reg = reg; Object.assign(d, reg.datos);
      if (!silencio) J.aviso('Balance guardado: ' + reg.consecutivo, 'verde');
      if (nuevo) history.replaceState(null, '', '#/adicionales/balance/' + reg.id);
      return reg;
    };
    ctx.refrescar = () => J.ir('#/adicionales/balance/' + (reg ? reg.id : 'nuevo'));
    const totCaja = el('div', {});
    const pintarTot = () => {
      const t = totales(d), lab = 'A' + (Number(d.aiu.i) ? 'I' : '') + 'U';
      totCaja.innerHTML = '';
      totCaja.append(el('div', { class: 'scroll' }, el('table', { class: 'tdatos' },
        el('tr', {}, el('th', {}, ''), el('th', {}, 'Contractual'), el('th', {}, 'Mayores (+)'), el('th', {}, 'Menores (−)'), el('th', {}, 'Valor final')),
        el('tr', {}, el('td', {}, el('b', {}, 'SUBTOTAL OBRAS (A)')), ...['contractual', 'mayores', 'menores', 'final'].map(k => el('td', { class: 'num' }, J.money(t[k])))),
        el('tr', {}, el('td', {}, el('b', {}, lab + ' ' + J.pct(t.pa) + ' (B)')), ...['contractual', 'mayores', 'menores', 'final'].map(k => el('td', { class: 'num' }, J.money(Math.round(t[k] * t.pa))))),
        el('tr', {}, el('td', {}, el('b', {}, 'VALOR TOTAL (C) = (A) + (B)')), ...['contractual', 'mayores', 'menores', 'final'].map(k => el('td', { class: 'num' }, el('b', {}, J.money(t[k] + Math.round(t[k] * t.pa)))))))),
        el('p', {}, 'Diferencia del valor final frente al contractual: ', el('b', {}, J.money((t.final - t.contractual) + Math.round(t.final * t.pa) - Math.round(t.contractual * t.pa)))));
    };
    const pintar = () => {
      zona.innerHTML = '';
      // 1. Encabezado
      zona.append(el('div', { class: 'card form' }, el('h2', {}, '1. Encabezado'),
        el('div', { class: 'fila-in' }, J.campo('Contrato No.', J.inp('text', d.contrato, v => d.contrato = v, { disabled: ro }), 'Número del contrato con el cliente. Sale en el título: "MAYORES Y MENORES CANTIDADES DE OBRA DEL CONTRATO No. …".'),
          J.campo('Fecha del balance', J.inp('date', d.fechaDoc, v => d.fechaDoc = v, { disabled: ro }), 'Sale como "FECHA:" en el documento.'),
          J.campo('Elaboró', J.inp('text', d.elaboro, v => d.elaboro = v, { disabled: ro }), 'Nombre de quien elabora (normalmente la Ing. Residente).')),
        J.campo('Objeto del contrato', el('textarea', { rows: 2, disabled: ro, oninput: e => d.objeto = e.target.value }, d.objeto || ''), 'Tal como aparece en el contrato. Sale en el título: "CUYO OBJETO ES: …".')));
      // 2. Ítems del contrato
      const t2 = el('table', { class: 'tdatos' }, el('tr', {}, ['Ítem', 'Actividad', 'Und', 'Cant. contrato', 'Valor unitario', 'Valor total', 'Mayores (+)', 'Menores (−)', 'Mayores $', 'Menores $', 'Cantidad final', 'Valor total final'].map(h => el('th', {}, h))));
      d.lineas.forEach(l => {
        const fin = (Number(l.cant) || 0) + (Number(l.mayores) || 0) - (Number(l.menores) || 0);
        const cMay = el('td', { class: 'num' }, J.money((Number(l.mayores) || 0) * l.vu)), cMen = el('td', { class: 'num' }, J.money((Number(l.menores) || 0) * l.vu)), cFin = el('td', { class: 'num' }, J.num(fin, 4)), cVF = el('td', { class: 'num' }, J.money(fin * l.vu));
        const upd = () => { const f = (Number(l.cant) || 0) + (Number(l.mayores) || 0) - (Number(l.menores) || 0); cMay.textContent = J.money((Number(l.mayores) || 0) * l.vu); cMen.textContent = J.money((Number(l.menores) || 0) * l.vu); cFin.textContent = J.num(f, 4); cVF.textContent = J.money(f * l.vu); cFin.className = 'num' + (f < 0 ? ' mal' : ''); pintarTot(); };
        t2.append(el('tr', {}, el('td', {}, String(l.item).replace(/\.00$/, '')), el('td', {}, l.actividad, (l.fuentes || []).length ? el('div', { class: 'ayuda' }, 'Sustento: ' + l.fuentes.join(' · ')) : ''), el('td', {}, l.und), el('td', { class: 'num' }, J.num(l.cant, 4)),
          el('td', { class: 'num' }, J.money(l.vu)), el('td', { class: 'num' }, J.money(l.cant * l.vu)),
          el('td', {}, J.inp('number', l.mayores || '', v => { l.mayores = Number(v) || 0; upd(); }, { step: 'any', min: 0, disabled: ro, style: 'width:90px' })),
          el('td', {}, J.inp('number', l.menores || '', v => { l.menores = Number(v) || 0; upd(); }, { step: 'any', min: 0, disabled: ro, style: 'width:90px' })), cMay, cMen, cFin, cVF));
      });
      zona.append(el('div', { class: 'card' }, el('h2', {}, '2. Ítems del contrato: mayores y menores cantidades'),
        el('p', { class: 'ayuda' }, 'Mayores (+) = cantidad que se ejecuta de más sobre lo contratado · Menores (−) = cantidad que no se va a ejecutar. Escríbalas en positivo, en la unidad del ítem. Se pagan al valor unitario del contrato. Cantidad final = contrato + mayores − menores. ' +
          'Al aprobarse el balance, la cantidad final reemplaza la cantidad del ítem en el presupuesto (la original queda guardada).'), el('div', { class: 'scroll' }, t2)));
      // 3. Obras complementarias
      const c3 = el('div', { class: 'card' }, el('h2', {}, '3. Obras complementarias (actividades nuevas que no estaban en el presupuesto)'),
        el('p', { class: 'ayuda' }, 'Cada obra complementaria queda con código AD1, AD2… (consecutivo de la obra) cuando el cliente aprueba el balance. Las fechas de inicio y fin son obligatorias: con ellas la actividad entra al cronograma (semanas programadas) y al avance. ' +
          'El tipo de medición define cómo se medirá en Cantidades (área, volumen, peso, longitud, días, conteo o viajes). Próximo código: AD' + base.siguienteAD + '.'));
      d.comp.forEach((x, i) => {
        const tot = el('b', {}, J.money((Number(x.cantidad) || 0) * (Number(x.vu) || 0)));
        const upd = () => { tot.textContent = J.money((Number(x.cantidad) || 0) * (Number(x.vu) || 0)); pintarTot(); };
        c3.append(el('div', { class: 'fila cot-linea' }, el('div', { class: 'fila-n' }, x.codigo || 'AD' + (base.siguienteAD + i) + '*'),
          el('div', { style: 'flex:1' },
            J.campo('Actividad', el('textarea', { rows: 2, disabled: ro, oninput: e => x.actividad = e.target.value }, x.actividad || ''), x.proveedor ? 'Proveedor: ' + x.proveedor + (x.cotizacion ? ' · ' + x.cotizacion : '') : (x.adicionalId ? 'Viene de un adicional individual.' : '')),
            el('div', { class: 'fila-in' },
              J.campo('Unidad', J.inp('text', x.und, v => x.und = v, { disabled: ro })),
              J.campo('Cantidad', J.inp('number', x.cantidad, v => { x.cantidad = v; upd(); }, { step: 'any', disabled: ro })),
              J.campo('Valor unitario', J.inp('number', x.vu, v => { x.vu = v; upd(); }, { step: 'any', disabled: ro }), 'Precio pactado o cotizado, sin AIU.'),
              J.campo('Valor total', tot),
              J.campo('Proveedor', J.inp('text', x.proveedor || '', v => x.proveedor = v, { disabled: ro }), 'Opcional.')),
            el('div', { class: 'fila-in' },
              J.campo('Tipo de medición', J.sel([{ v: '', t: '— Elija —' }].concat(TIPOS_MED), x.tipoMedicion || '', v => x.tipoMedicion = v), 'Cómo se medirá en Cantidades.'),
              J.campo('Frente de trabajo', J.sel((J.st.config.frentes || []).map(f => f.nombre), x.frente || ((J.st.config.frentes[0] || {}).nombre), v => x.frente = v)),
              J.campo('Inicio programado', J.inp('date', x.inicio, v => x.inicio = v, { disabled: ro }), 'Primer día de trabajo previsto.'),
              J.campo('Fin programado', J.inp('date', x.fin, v => x.fin = v, { disabled: ro }), 'Último día previsto (hito).'))),
          ro ? '' : el('button', { class: 'btn-x', title: 'Quitar', onclick: () => { if (x.adicionalId) delete d.desdeAdicional[x.adicionalId], d.adicionales = d.adicionales.filter(a => a !== x.adicionalId); d.comp.splice(i, 1); pintar(); } }, '×')));
        if (ro) c3.querySelectorAll('select').forEach(s => s.disabled = true);
      });
      if (!ro) c3.append(el('button', { class: 'btn sec mini', onclick: () => { d.comp.push({ actividad: '', und: '', cantidad: '', vu: '', proveedor: '', tipoMedicion: '', inicio: '', fin: '', frente: (J.st.config.frentes[0] || {}).nombre || '' }); pintar(); } }, '+ Agregar obra complementaria'));
      zona.append(c3);
      // 4. Adicionales individuales como sustento
      const disp = base.adicionales.filter(a => !d.adicionales.includes(a.id)), inc = d.adicionales;
      const c4 = el('div', { class: 'card' }, el('h2', {}, '4. Adicionales individuales (sustento)'),
        el('p', { class: 'ayuda' }, 'Los adicionales AD y NP registrados uno por uno (con fotos, sustento y APU) siguen siendo el sustento. Con "Pasar al balance": un AD suma su cantidad a las mayores del ítem; un NP entra como obra complementaria con su precio pactado. Solo aparecen los pactados o aprobados que aún no están en otro balance.'));
      inc.forEach(aid => { const x = d.desdeAdicional[aid] || {}; c4.append(el('div', { class: 'chip ok' }, '✓ ' + (x.consecutivo || aid) + ' · ' + (x.descripcion || '') + (x.tipo === 'linea' ? ' → ítem ' + x.item + ' (+' + x.cantidad + ')' : ' → obra complementaria'),
        ro ? '' : el('button', { class: 'btn mini sec', onclick: () => { if (x.tipo === 'linea') { const l = d.lineas.find(y => y.item === x.item); if (l) { l.mayores = Math.max(0, (Number(l.mayores) || 0) - Number(x.cantidad)); l.fuentes = (l.fuentes || []).filter(f => !f.startsWith(x.consecutivo)); } } else d.comp = d.comp.filter(c => c.adicionalId !== aid);
          d.adicionales = d.adicionales.filter(a => a !== aid); delete d.desdeAdicional[aid]; pintar(); } }, 'Quitar'))); });
      if (!disp.length && !inc.length) c4.append(el('p', { class: 'ayuda' }, 'No hay adicionales pactados o aprobados pendientes.'));
      disp.forEach(a => { const ad = a.datos || {};
        c4.append(el('div', { class: 'fila' }, el('div', { style: 'flex:1' }, el('b', {}, a.consecutivo), ' · ' + (ad.clase === 'NP' ? 'No previsto' : 'Adicional ítem ' + (ad.item || '')) + ' · ' + (ad.descripcion || '') + ' · ' + J.num(ad.cantidad, 4) + ' ' + (ad.und || '') + ' × ' + J.money(ad.vu) + ' · ', J.chipEstado(a.estado)),
          ro ? '' : el('button', { class: 'btn mini', onclick: () => {
            if (ad.clase !== 'NP' && ad.item && d.lineas.some(l => l.item === ad.item)) { const l = d.lineas.find(y => y.item === ad.item); l.mayores = Math.round(((Number(l.mayores) || 0) + Number(ad.cantidad || 0)) * 10000) / 10000; (l.fuentes = l.fuentes || []).push(a.consecutivo + ': +' + ad.cantidad); d.desdeAdicional[a.id] = { tipo: 'linea', item: ad.item, cantidad: Number(ad.cantidad || 0), consecutivo: a.consecutivo, descripcion: ad.descripcion }; }
            else { d.comp.push({ actividad: ad.descripcion, und: ad.und, cantidad: Number(ad.cantidad || 0), vu: Number(ad.vu || 0), proveedor: '', tipoMedicion: TIPO_POR_UNIDAD[unidad(ad.und)] || '', inicio: '', fin: '', frente: (J.st.config.frentes[0] || {}).nombre || '', adicionalId: a.id }); d.desdeAdicional[a.id] = { tipo: 'comp', consecutivo: a.consecutivo, descripcion: ad.descripcion }; }
            d.adicionales.push(a.id); pintar(); } }, 'Pasar al balance'))); });
      zona.append(c4);
      // 5. Cotizaciones
      const c5 = el('div', { class: 'card' }, el('h2', {}, '5. Cotizaciones de proveedores'),
        el('p', { class: 'ayuda' }, 'Cargue la cotización tal como llegó (Excel, PDF o foto): la app extrae descripción, unidad, cantidad y precios, propone si cada línea es un ítem del contrato o una actividad nueva, pregunta lo que no tiene claro (nombres y unidades) y muestra alarmas (precios distintos al contrato, totales que no cuadran, IVA, unidades distintas). El archivo original queda guardado como soporte.'));
      d.cotizaciones.forEach(q => c5.append(el('div', { class: 'chip' }, (q.url ? el('a', { href: q.url, target: '_blank', rel: 'noopener' }, q.nombre) : q.nombre), ' · ' + (q.fecha ? fechaCO(q.fecha) + ' · ' : '') + q.lineas + ' línea(s)')));
      if (!ro) c5.append(el('button', { class: 'btn', onclick: () => cargarCotizacion(ctx) }, 'Cargar cotización (Excel, PDF o foto)'));
      zona.append(c5);
      // 6. AIU y totales
      const c6 = el('div', { class: 'card' }, el('h2', {}, '6. AIU y totales'),
        el('p', { class: 'ayuda' }, 'Porcentajes en decimales (0.25 = 25 %). Vienen de Administración → Proyecto y parámetros; aquí se pueden ajustar para este balance. El AIU se aplica al subtotal de obras (A). Si Imprevistos es 0, la fila sale como "AU", igual que en el formato.'),
        el('div', { class: 'fila-in' }, ...[['a', 'Administración (A)'], ['i', 'Imprevistos (I)'], ['u', 'Utilidad (U)']].map(([k, t]) => J.campo(t, J.inp('number', d.aiu[k], v => { d.aiu[k] = Number(v) || 0; pintarTot(); }, { step: 'any', disabled: ro })))), totCaja);
      zona.append(c6); pintarTot();
      if (!ro) zona.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => { try { await ctx.guardar(); ctx.refrescar(); } catch (e) { J.aviso(e.message, 'rojo'); } } }, reg ? 'Guardar cambios' : 'Guardar balance')));
      if (!reg) return;
      // Aprobación del cliente: soporte firmado
      if (reg.estado === 'Revisado por Gerencia' || reg.estado === 'Aprobado') {
        const c7 = el('div', { class: 'card' }, el('h2', {}, 'Soporte de la aprobación del cliente / interventoría (obligatorio para registrar la aprobación)')), lista = el('div', { class: 'chips' });
        const cargarLista = async () => { const fs = (await J.api('fotos.listar', { registroId: reg.id + ':aprobacion' }, { silencio: true })).fotos; lista.innerHTML = ''; ctx.soportes = fs.length;
          fs.forEach(f => lista.append(el('a', { class: 'chip ok', href: f.url, target: '_blank', rel: 'noopener' }, '✓ ' + f.consecutivo + ' · ' + (/\.pdf$/i.test(f.nombre) ? 'PDF' : 'Foto'))));
          if (!fs.length) lista.append(el('span', { class: 'chip bad' }, 'Falta el balance firmado por el cliente')); };
        c7.append(el('p', { class: 'ayuda' }, 'Descargue el balance (botón de abajo), hágalo firmar por el cliente o la interventoría y súbalo aquí (foto, escaneo o PDF). Luego firme el paso "Aprobado por el cliente" y escriba quién aprobó.'), lista);
        if (reg.estado !== 'Aprobado' && J.puede('adicionales', 'R')) c7.append(J.botonesSoporte(async a => { try { await J.subirSoporte(a, 'adicionales', reg.id + ':aprobacion', 'Aprobación cliente ' + reg.consecutivo); J.aviso('Soporte guardado.', 'verde'); cargarLista(); } catch (e) { J.aviso(e.message, 'rojo'); } }, { multiple: true }));
        cargarLista(); zona.append(c7);
      }
      zona.append(J.panelFlujo(reg, flujo, () => J.ir('#/adicionales/balance/' + reg.id), async p => {
        if (p.clave === 'elaboro') {
          const faltan = d.comp.filter(c => !c.actividad || !c.und || !(Number(c.cantidad) > 0) || !(Number(c.vu) > 0) || !c.inicio || !c.fin || !c.tipoMedicion);
          if (faltan.length) { J.aviso('Complete todos los datos de las obras complementarias (actividad, unidad, cantidad, valor, tipo de medición y fechas) y guarde antes de firmar.', 'naranja'); return false; }
          return d;
        }
        if (p.clave === 'aprobo') {
          if (!ctx.soportes) { J.aviso('Primero suba el balance firmado por el cliente (foto, escaneo o PDF).', 'naranja'); return false; }
          const quien = await J.preguntar('Aprobación del cliente', '¿Quién aprobó por parte del cliente o la interventoría? (nombre y cargo)', 'Queda escrito en el balance y en la auditoría. Al firmar, las cantidades y las obras complementarias pasan al presupuesto, al cronograma y al avance.');
          if (!quien) return false; return { _obs: quien, _datos: undefined };
        }
        return null;
      }));
      if (d.aplicado) zona.append(el('div', { class: 'card' }, el('h2', {}, 'Cambios aplicados al presupuesto, cronograma y avance'), el('p', { class: 'ayuda' }, 'El ' + String(d.aplicado.fecha).replace('T', ' ').slice(0, 16) + ' (' + d.aplicado.por + ').'),
        el('ul', {}, (d.aplicado.cambios || []).map(x => el('li', {}, x)))));
      zona.append(el('div', { class: 'barra' }, el('button', { class: 'btn sec', onclick: async () => { try { descargarPar(await J.api('excel.balance', { id: reg.id, logo: J.logoDataUrl }, { texto: 'Llenando el balance…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar balance (Excel y PDF)'),
        J.botonEliminarBorrador(reg, '#/adicionales/balance'),
        reg.estado !== 'Borrador' && (J.st.yo.rol === 'Administrador' || (J.puede('adicionales', 'A') && !elaborado)) ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/adicionales/balance') }, 'Anular') : ''));
    };
    pintar();
    if (!ro) bk.vigilar(() => d, zona, zonaB);
  }
  /* ======================= FOTOS: YA NO HAY MENÚ PROPIO (v1.3) ======================= */
  J.PANTALLAS.fotos = async (m) => {
    m.append(J.titulo('Fotos'), el('div', { class: 'card' }, el('p', {}, 'Desde la versión 1.3 las fotos se toman y se ven solo dentro de cada módulo, donde pertenecen, y viajan a la carpeta de su dependencia en Drive:'),
      el('ul', {}, [['#/bitacora/' + J.hoy(), 'Bitácora diaria → "Fotos del día"'], ['#/cantidades', 'Cantidades → foto de cada medición'], ['#/requisiciones', 'Requisiciones → fotos de lo recibido'], ['#/inventario', 'Inventario y traslados → foto del elemento y del traslado'],
        ['#/facturas', 'Facturas → foto o escaneo de la factura'], ['#/caja', 'Caja menor → soportes de cada gasto'], ['#/sst', 'SST → evidencia de cada formato'], ['#/adicionales', 'Adicionales, NO PAGO y balance → fotos y soportes'], ['#/actas', 'Actas → fotos del acta'], ['#/avance', 'Cronograma → fotos de cada ítem por semana']]
        .filter(x => J.puede(x[0].split('/')[1], 'V')).map(x => el('li', {}, el('a', { href: x[0] }, x[1]))))));
  };


  /* ======================= v1.5 · CONTROL DE VIAJES (vale de volqueta / camioneta) — uso de la Ing. Residente ======================= */
  const TIPOS_VEH = ['Volqueta', 'Camioneta', 'Mixer', 'Otro'];
  const CLASES_VJ = ['Salida de material (retiro)', 'Ingreso de material'];
  const MATERIALES_BASE = ['Escombros', 'Tierra', 'Material sobrante', 'Concreto premezclado', 'Triturado', 'Arena', 'Recebo', 'Agregados'];
  J.PANTALLAS.viajes = async (m, id) => {
    if (id) return verViaje(m, id);
    const r = await J.api('registros.listar', { tipo: 'viaje' }), l = r.registros.filter(x => x.estado !== 'Anulado');
    const hoy = J.hoy(), mes = hoy.slice(0, 7), vol = a => a.reduce((s, x) => s + Number((x.datos || {}).volumen || 0), 0);
    const rango = { desde: mes + '-01', hasta: hoy };
    m.append(J.titulo('Control de viajes', J.puede('viajes', 'R') ? el('a', { class: 'btn', href: '#/viajes/nuevo' }, '+ Nuevo vale de viaje') : ''));
    m.append(el('p', { class: 'ayuda' }, 'Vale de control de cada viaje de volqueta o camioneta (escombros, tierra, material sobrante u otro). Se llena un vale por viaje: datos del vehículo, cargue, descargue, volumen y firmas. ' +
      'Con "Duplicar" se crea el siguiente viaje del mismo vehículo sin volver a escribir todo. El vale se descarga en Excel y PDF con el formato de JERL (original y copia en la misma hoja). Este módulo es de uso de la Ing. Residente.'));
    const k = el('div', { class: 'kpis' });
    const kp = (t, v, sub) => el('div', { class: 'kpi' }, el('span', {}, t), el('b', {}, v), sub ? el('small', {}, sub) : '');
    const lh = l.filter(x => x.fecha === hoy), lm = l.filter(x => x.fecha.slice(0, 7) === mes);
    k.append(kp('Viajes hoy', String(lh.length), J.num(vol(lh), 2) + ' m3'), kp('Viajes del mes', String(lm.length), J.num(vol(lm), 2) + ' m3'), kp('Total de la obra', String(l.length), J.num(vol(l), 2) + ' m3'));
    const porItem = {}; l.forEach(x => { const it = (x.datos || {}).item; if (it) porItem[it] = (porItem[it] || 0) + Number(x.datos.volumen || 0); });
    Object.keys(porItem).forEach(it => { const i = J.st.items.find(y => J.normItem(y.item) === J.normItem(it)); if (i) k.append(kp('Ítem ' + it + ' (' + i.und + ')', J.num(porItem[it], 2) + ' m3', 'Presupuesto: ' + J.num(i.cantidad, 2) + ' ' + i.und)); });
    m.append(k);
    m.append(el('div', { class: 'card fila-in' }, el('b', {}, 'Relación de viajes'), J.campo('Desde', J.inp('date', rango.desde, v => rango.desde = v)), J.campo('Hasta', J.inp('date', rango.hasta, v => rango.hasta = v)),
      el('button', { class: 'btn sec', onclick: async () => { try { descargarPar(await J.api('excel.viajes', Object.assign({ logo: J.logoDataUrl }, rango), { texto: 'Armando la relación de viajes…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar relación (Excel y PDF)')));
    m.append(J.tabla([{ t: 'Vale No.', k: 'consecutivo' }, { t: 'Fecha', f: x => fechaCO(x.fecha) }, { t: 'Vehículo', f: x => (x.datos.tipoVehiculo || '') + ' ' + (x.datos.placa || '') }, { t: 'Conductor', f: x => x.datos.conductor || '' },
      { t: 'Material', f: x => x.datos.material || '' }, { t: 'Volumen (m3)', f: x => x.datos.volumen === '' || x.datos.volumen === undefined ? '' : J.num(x.datos.volumen, 2), c: 'num' }, { t: 'Descargue', f: x => x.datos.descargueLugar || '' },
      { t: 'Estado', f: x => J.chipEstado(x.estado) }], r.registros, { click: x => J.ir('#/viajes/' + x.id), vacio: 'Todavía no hay vales de viaje.' }));
  };
  async function verViaje(m, id) {
    let reg = null, flujo = null, base = null;
    const dup = id.startsWith('duplicar-') ? id.slice(9) : '';
    if (id !== 'nuevo' && !dup) { const r = await J.api('registros.obtener', { id, conFirmas: true }); reg = r.registro; flujo = r.flujo; }
    if (dup) base = (await J.api('registros.obtener', { id: dup })).registro;
    const ult = !reg && !base ? ((await J.api('registros.listar', { tipo: 'viaje', limite: 1 }, { silencio: true })).registros[0] || null) : null;
    const de = (base || ult || {}).datos || {};
    const bk = J.borrador({ tipo: 'viaje', id: reg && reg.id, titulo: reg ? 'Vale de viaje No. ' + reg.consecutivo : 'Nuevo vale de viaje' });
    const d = bk.inicial(reg ? reg.datos : { fecha: J.hoy(), codigoFormato: de.codigoFormato || '', versionFormato: de.versionFormato || '',
      clase: base ? de.clase || CLASES_VJ[0] : CLASES_VJ[0], tipoVehiculo: base ? de.tipoVehiculo : 'Volqueta', marca: base ? de.marca || '' : '', placa: base ? de.placa || '' : '', conductor: base ? de.conductor || '' : '',
      cargueLugar: base ? de.cargueLugar || '' : (J.st.config.proyecto.nombre || ''), material: base ? de.material || '' : '', volumen: base ? de.volumen : '', horaCargue: '', distancia: base ? de.distancia : '',
      descargueLugar: base ? de.descargueLugar || '' : '', horaDescargue: '', observaciones: '', item: base ? de.item || '' : '', despachadoPor: J.st.yo.nombre, recibidoPor: base ? de.recibidoPor || '' : '' });
    const ro = J.soloLectura(reg, 'viajes') || !J.puede('viajes', 'R');
    m.append(J.titulo(reg ? 'Vale de viaje No. ' + reg.consecutivo : base ? 'Nuevo vale (copia del No. ' + base.consecutivo + ')' : 'Nuevo vale de viaje', reg ? J.chipEstado(reg.estado) : '', el('a', { class: 'btn sec', href: '#/viajes' }, 'Volver')));
    const zonaB = el('div', {}); m.append(zonaB);
    const f = el('div', { class: 'card form' });
    const C = (lab, k, tipo, ay, extra) => J.campo(lab, J.inp(tipo || 'text', d[k], v => d[k] = v, Object.assign({ disabled: ro }, extra || {})), ay);
    const materiales = [...new Set((await J.api('registros.listar', { tipo: 'viaje' }, { silencio: true })).registros.map(x => (x.datos || {}).material).filter(Boolean))];
    const dl = el('datalist', { id: 'dl-mat' }, [...new Set(MATERIALES_BASE.concat(materiales))].map(x => el('option', { value: x })));
    const pintar = () => {
      f.innerHTML = '';
      f.append(dl, el('h2', {}, 'Datos del vale'),
        el('div', { class: 'fila-in' }, C('Fecha', 'fecha', 'date', 'Día del viaje.'), C('Código del formato', 'codigoFormato', 'text', 'Código del formato en el sistema de gestión de JERL (lo define JERL). Se copia del último vale.'),
          C('Versión del formato', 'versionFormato', 'text', 'Versión y fecha del formato (lo define JERL).')),
        J.campo('Clase de control', J.sel(CLASES_VJ, d.clase || CLASES_VJ[0], v => d.clase = v), 'Salida = retiro de escombros, tierra o sobrantes (volqueta, camioneta) · Ingreso = material que llega a la obra (mixer de concreto, triturado, arena…). En la relación de viajes se separan.'),
        el('h3', {}, 'Datos del vehículo'),
        el('div', { class: 'fila-in' }, J.campo('Tipo de vehículo', J.sel(TIPOS_VEH, d.tipoVehiculo, v => d.tipoVehiculo = v), 'Volqueta = carga pesada de escombros, tierra o triturado · Camioneta = cargas pequeñas · Mixer = concreto premezclado · Otro = cualquier otro vehículo (escríbalo en marca o modelo).'),
          C('Marca o modelo', 'marca'), C('Placa No.', 'placa', 'text', 'Se guarda en mayúsculas.'), C('Conductor', 'conductor', 'text', 'Nombre de quien maneja el vehículo.')),
        el('h3', {}, 'Cargue'),
        el('div', { class: 'fila-in' }, C('Localización del cargue', 'cargueLugar', 'text', 'Dónde se carga (por defecto, la obra).'), J.campo('Tipo de material', J.inp('text', d.material, v => d.material = v, { disabled: ro, list: 'dl-mat' }), 'Qué se transporta (escombros, tierra, sobrantes…). Se sugieren los materiales ya usados.'),
          C('Volumen de la carga (m3)', 'volumen', 'number', 'Metros cúbicos que lleva el vehículo.', { step: 'any', min: 0 }), C('Hora de cargue', 'horaCargue', 'time'), C('Distancia a transportar (km)', 'distancia', 'number', 'Kilómetros aproximados hasta el descargue.', { step: 'any', min: 0 })),
        el('h3', {}, 'Descargue'),
        el('div', { class: 'fila-in' }, C('Localización del descargue', 'descargueLugar', 'text', 'Escombrera, botadero, otra obra o bodega.'), C('Hora de descargue', 'horaDescargue', 'time', 'Se puede completar cuando confirmen la llegada.')),
        J.campo('Ítem del presupuesto (opcional)', J.sel([{ v: '', t: 'Ninguno' }].concat(J.st.items.map(i => ({ v: i.item, t: J.nomItem(i) }))), d.item, v => d.item = v), 'Si el viaje corresponde a un ítem (por ejemplo, retiro de residuos a escombrera), el volumen se suma para el seguimiento de ese ítem.'),
        J.campo('Observaciones', el('textarea', { rows: 2, disabled: ro, oninput: e => d.observaciones = e.target.value }, d.observaciones || '')),
        el('h3', {}, 'Firmas'),
        el('div', { class: 'fila-in' }, C('Despachado por', 'despachadoPor', 'text', 'Quien despacha el viaje (firma en "Despachado por", abajo).'), C('Recibido por', 'recibidoPor', 'text', 'Quien recibe en el sitio de descargue.')),
        el('div', { class: 'barra' }, ...[['firmaConductor', 'Firma del conductor'], ['firmaRecibe', 'Firma de quien recibe']].map(([k, t]) => el('span', {}, d[k] ? el('span', { class: 'chip ok' }, '✓ ' + t) : el('span', { class: 'chip' }, t + ': pendiente'), ' ',
          ro ? '' : el('button', { class: 'btn mini sec', onclick: async () => { const img = await J.pedirFirma(t); if (!img) return; try { d[k] = (await J.api('firma.subir', { firma: img, tipo: 'viaje', campo: k, registroId: reg ? reg.id : '' }, { texto: 'Guardando la firma…' })).firmaId; pintar(); } catch (e) { J.aviso(e.message, 'rojo'); } } }, d[k] ? 'Firmar de nuevo' : 'Firmar')))));
      if (ro) f.querySelectorAll('select').forEach(x => x.disabled = true);
    };
    pintar(); m.append(f);
    if (!ro) bk.vigilar(() => d, f, zonaB);
    if (!ro) m.append(el('div', { class: 'barra' }, el('button', { class: 'btn', onclick: async () => {
      if (!d.fecha) return J.aviso('Escriba la fecha.', 'naranja');
      try { const r = await J.api('registros.guardar', { registro: { id: reg && reg.id, tipo: 'viaje', fecha: d.fecha, datos: d } }, { texto: 'Guardando el vale…' }); bk.limpiar(); J.aviso(reg ? 'Vale guardado.' : 'Vale No. ' + r.registro.consecutivo + ' creado.', 'verde'); J.ir('#/viajes/' + r.registro.id); }
      catch (e) { J.aviso(e.message, 'rojo'); }
    } }, reg ? 'Guardar cambios' : 'Guardar vale'), J.botonEliminarBorrador(reg, '#/viajes')));
    if (!reg) return;
    m.append(J.panelFotos({ registroId: reg.id, modulo: 'viajes', titulo: 'Fotos del viaje (opcional)', obligatorio: false, soloLectura: reg.estado === 'Anulado', tipo: 'Control de viajes', comentario: 'Vale de viaje No. ' + reg.consecutivo, ayuda: 'Por ejemplo: el vehículo cargado, la placa o el recibo de la escombrera.' }));
    m.append(J.panelFlujo(reg, flujo, () => J.ir('#/viajes/' + reg.id), async () => d));
    m.append(el('div', { class: 'barra' }, el('button', { class: 'btn sec', onclick: async () => { try { descargarPar(await J.api('excel.viaje', { id: reg.id, logo: J.logoDataUrl }, { texto: 'Llenando el vale…' })); } catch (e) { J.aviso(e.message, 'rojo'); } } }, 'Descargar vale (Excel y PDF)'),
      J.puede('viajes', 'R') ? el('a', { class: 'btn sec', href: '#/viajes/duplicar-' + reg.id }, 'Duplicar (siguiente viaje del mismo vehículo)') : '',
      reg.estado !== 'Borrador' && J.puede('viajes', 'A') ? el('button', { class: 'btn sec rojo', onclick: () => J.anular(reg, '#/viajes') }, 'Anular') : ''));
  }

  /* ======================= v1.4 · INICIO → MIS BORRADORES ======================= */
  const RUTA_TIPO = { bitacora: r => '#/bitacora/' + r.fecha, requisicion: r => '#/requisiciones/' + r.id, factura: r => '#/facturas/' + r.id, caja: r => '#/caja/' + r.id, adicional: r => '#/adicionales/' + r.id,
    nopago: r => '#/adicionales/nopago/' + r.id, balance: r => '#/adicionales/balance/' + r.id, traslado: r => '#/inventario/traslado/' + r.id, viaje: r => '#/viajes/' + r.id, sst: r => '#/sst/' + r.subtipo + '/' + r.id, acta: r => '#/actas/' + r.id };
  const NOMBRE_TIPO = { bitacora: 'Bitácora', requisicion: 'Requisición', factura: 'Factura', caja: 'Caja menor', adicional: 'Adicional', nopago: 'NO PAGO', balance: 'Balance', traslado: 'Traslado', viaje: 'Vale de viaje', sst: 'SST', acta: 'Acta' };
  const inicioPrev = J.PANTALLAS.inicio;
  J.PANTALLAS.inicio = async (m, a, b) => {
    await inicioPrev(m, a, b);
    if (J.vistaComo) return;
    const locales = J.borradoresLocales();
    let serv = []; try { serv = (await J.api('borradores.mios', {}, { silencio: true })).borradores; } catch (e) { }
    if (!locales.length && !serv.length) return;
    const card = el('div', { class: 'card' }, el('h2', {}, 'Mis borradores (' + (locales.length + serv.length) + ')'),
      el('p', { class: 'ayuda' }, 'Nada de lo que escribe se pierde. "Sin guardar en el servidor" = quedó solo en este equipo (por ejemplo, se cerró la app antes de pulsar Guardar): ábralo y pulse "Recuperar borrador". "Guardado como borrador" = ya está en el servidor pero falta terminarlo y firmarlo. Dentro de cada uno puede seguir editándolo o eliminarlo.'));
    const t = el('table', { class: 'tdatos' }, el('tr', {}, el('th', {}, 'Formulario'), el('th', {}, 'Estado'), el('th', {}, 'Última edición'), el('th', {}, '')));
    locales.forEach(x => { const f = new Date(x.fecha);
      t.append(el('tr', {}, el('td', {}, x.titulo), el('td', {}, el('span', { class: 'chip warn' }, 'Sin guardar en el servidor (solo en este equipo)')), el('td', {}, f.toLocaleDateString('es-CO') + ' ' + f.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })),
        el('td', {}, el('a', { class: 'btn mini', href: x.ruta || '#/inicio' }, 'Abrir'), ' ', el('button', { class: 'btn mini sec', onclick: async () => { if (!(await J.confirmar('¿Descartar este borrador sin guardar? Lo escrito en este equipo se pierde.'))) return; J.descartarBorradorLocal(x.clave); J.ir('#/inicio'); } }, 'Descartar')))); });
    serv.forEach(x => t.append(el('tr', {}, el('td', {}, (NOMBRE_TIPO[x.tipo] || x.tipo) + ' ' + (x.consecutivo || '') + (x.descripcion ? ' · ' + String(x.descripcion).slice(0, 60) : '')), el('td', {}, el('span', { class: 'chip' }, 'Guardado como borrador')),
      el('td', {}, String(x.modificado || '').replace('T', ' ').slice(0, 16)), el('td', {}, RUTA_TIPO[x.tipo] ? el('a', { class: 'btn mini', href: RUTA_TIPO[x.tipo](x) }, 'Abrir') : ''))));
    card.append(el('div', { class: 'scroll' }, t));
    const t1 = m.querySelector('.titulo'); if (t1 && t1.nextSibling) m.insertBefore(card, t1.nextSibling); else m.append(card);
  };
  const adicPrev = J.PANTALLAS.adicionales;
  J.PANTALLAS.adicionales = async (m, id, b) => {
    if (id === 'balance') return b ? balanceVer(m, b) : balanceLista(m);
    await adicPrev(m, id, b);
    if (!id) { const t = m.querySelector('.titulo .acciones'); if (t) t.prepend(el('a', { class: 'btn sec', href: '#/adicionales/balance' }, 'Balance de adiciones')); }
  };
})();
