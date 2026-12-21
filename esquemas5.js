/* v1.6 · FORMATOS JERL: adaptados de los formatos de calidad de referencia (carpetas "Formatos calidad Municipio Pereira" y "FORMATOS CALIDAD MULTIPROPÓSITO"),
   sin rastro de otras entidades o empresas. Se unificaron los repetidos (ver "Documentos → Formatos JERL → Checklist de formatos").
   Código, versión y fecha quedan "Por asignar" hasta que JERL defina su sistema de gestión.
   Campo "pdato": se llena solo con el dato del proyecto (contrato, objeto, contratista…) y se puede corregir. */
var ESQ_JERL = (typeof ESQ_JERL !== 'undefined') ? ESQ_JERL : {};
(function () {
  var PA = 'Por asignar';
  var SN = ['SI', 'NO'];
  var CONTRATO = [{ l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Objeto', t: 'pdato', k: 'objeto' }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' }];
  var F = function (id, o) { o.id = id; o.codigo = o.codigo || PA; o.version = o.version || PA; o.fecha = o.fecha || PA; ESQ_JERL[id] = o; };

  /* ---------------- CALIDAD ---------------- */
  F('protocolo_vaciado', { modulo: 'calidad', grupo: 'Concretos y aceros', titulo: 'PROTOCOLO PARA CONTROL Y AUTORIZACIÓN DE VACIADOS DE CONCRETO', base: '01 - Protocolo para vaciados de concreto (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Proceso', t: 'op', op: ['Obra', 'Interventoría'] }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Obra', t: 'obra' },
        { l: 'Estructura', t: 't' }, { l: 'Ubicación', t: 't' }, { l: 'Volumen de concreto requerido (m³)', t: 'n' }, { l: 'Volumen de concreto utilizado (m³)', t: 'n' }, { l: 'Fecha de revisión', t: 'f' }, { l: 'Fecha de vaciado', t: 'f' }] },
      { tipo: 'tabla', titulo: 'CHEQUEOS PREVIOS', etiquetas: ['Localización y replanteo', 'Preparación de la superficie', 'Sección del elemento', 'Colocación formaleta', 'Colocación acero', 'Aspectos de salud ocupacional y seguridad industrial'],
        cols: [{ l: 'Chequeo', t: 'etq' }, { l: 'Contratista', t: 'op', op: SN }, { l: 'Interventor', t: 'op', op: SN }, { l: 'Observaciones de quien realiza la verificación por parte de la interventoría', t: 't' }] },
      { tipo: 'tabla', titulo: 'CHEQUEOS EN PROCESO', etiquetas: ['Disposición del equipo', 'Disposición del personal', 'Desarrollo del proceso', 'Aspectos de salud ocupacional y seguridad industrial'],
        cols: [{ l: 'Chequeo', t: 'etq' }, { l: 'Contratista', t: 'op', op: SN }, { l: 'Interventor', t: 'op', op: SN }, { l: 'Observaciones de quien realiza la verificación por parte de la interventoría', t: 't' }] },
      { tipo: 'campos', titulo: 'RESULTADO PRODUCTO TERMINADO', campos: [{ l: 'Resultado', t: 'a' }] },
      { tipo: 'firmas', titulo: 'FIRMAS RESPONSABLES DEL CHEQUEO', firmas: ['Ing. Residente de obra', 'Ing. Residente de interventoría'] }] });

  F('inspeccion_ensayos', { modulo: 'calidad', grupo: 'Ensayos', titulo: 'CONTROL DE INSPECCIÓN Y ENSAYOS', base: '02 - Control I y E concretos (contratista e interventoría), 17 - Control I y E densidades cono de arena (multipropósito) y 12 - Control de inspección y ensayos (Pereira): unificados',
    secciones: [
      { tipo: 'campos', campos: CONTRATO.concat([{ l: 'Tipo de control', t: 'op', op: ['Concretos (cilindros)', 'Densidades (cono de arena)'], otro: 'Otro material o ensayo', ay: 'Concretos = resistencia de cilindros · Densidades = compactación con cono de arena · Otro = cualquier otro ensayo (escriba cuál).' },
        { l: 'Período comprendido desde', t: 'f' }, { l: 'Hasta', t: 'f' }]) },
      { tipo: 'tabla', titulo: 'ENSAYOS', filas: 3, agregar: true, cols: [{ l: 'Fecha (vaciado o toma)', t: 'f' }, { l: 'Material', t: 't' }, { l: 'Cantidad para prueba', t: 'n' }, { l: 'Fecha de prueba', t: 'f' },
        { l: 'Nombre prueba / ensayo', t: 't' }, { l: 'Localización', t: 't' }, { l: 'Laboratorio', t: 't' }, { l: 'Norma / especificación', t: 't' }, { l: 'Ensayo realizado por (C/I*)', t: 'op', op: ['C', 'I'] },
        { l: 'Resultados', t: 't' }, { l: 'Cumple (S/N)', t: 'op', op: ['S', 'N'] }, { l: 'Análisis de resultados: observaciones / decisiones tomadas cuando no cumple norma o especificación', t: 't' }] },
      { tipo: 'nota', texto: '* C = Contratista · I = Interventor.' },
      { tipo: 'nota', texto: 'Nota: Se debe anexar el certificado de calibración de los equipos utilizados en el ensayo, así como copia de los resultados de ensayos de laboratorio.' },
      { tipo: 'firmas', firmas: ['Residente de obra', 'Residente de interventoría'] }] });

  F('control_slump', { modulo: 'calidad', grupo: 'Concretos y aceros', titulo: 'CONTROL DE CONSISTENCIA – CONO SLUMP CONCRETO PREMEZCLADO', base: '03 - Control de slump (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Proceso', t: 'op', op: ['Obra', 'Interventoría'] }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Obra', t: 'obra' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' },
        { l: 'Período', t: 't' }, { l: 'Resistencia del concreto premezclado (psi)', t: 'n' }] },
      { tipo: 'tabla', titulo: 'REGISTRO DE SLUMP', filas: 4, agregar: true, cols: [{ l: 'Fecha', t: 'f' }, { l: 'Slump promedio en obra', t: 'n' }, { l: 'Slump de referencia', t: 'n' }] },
      { tipo: 'firmas', firmas: ['Residente de obra', 'Residente de interventoría'] }] });

  F('toma_muestras', { modulo: 'calidad', grupo: 'Concretos y aceros', titulo: 'CONTROL TOMA DE MUESTRAS DE CONCRETO', base: '04 - Control toma de muestras (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Proceso', t: 'op', op: ['Obra', 'Interventoría'] }, { l: 'Interventor', t: 'pdato', k: 'interventoria' }, { l: 'Objeto', t: 'pdato', k: 'objeto' }, { l: 'Código obra', t: 't' }] },
      { tipo: 'tabla', titulo: 'MUESTRAS', numerada: true, filas: 4, agregar: true, cols: [{ l: 'Cant. cil.', t: 'n' }, { l: 'Fecha de vaciado', t: 'f' }, { l: 'Edad ensayo (días)', t: 'n' }, { l: 'Fecha de ensayo', t: 'f' },
        { l: 'Estructura', t: 't' }, { l: 'Localización', t: 't' }, { l: 'Especificación', t: 't' }, { l: 'Observaciones', t: 't' }] },
      { tipo: 'firmas', firmas: ['Residente de obra', 'Residente de interventoría'] }] });

  F('control_aceros', { modulo: 'calidad', grupo: 'Concretos y aceros', titulo: 'CONTROL DE ACEROS', base: '07 - Control de aceros (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Modalidad', t: 'op', op: ['Interventoría', 'Construcción'] }, { l: 'Obra', t: 'obra' }, { l: 'Fecha de inicio', t: 'f' }, { l: 'Fecha de terminación', t: 'f' },
        { l: 'Fecha de terminación prórroga 1', t: 'f' }, { l: 'Fecha de terminación prórroga 2', t: 'f' }, { l: 'Fecha de terminación prórroga 3', t: 'f' },
        { l: 'Entidad contratista', t: 'pdato', k: 'contratista' }, { l: 'Entidad contratante', t: 'pdato', k: 'entidad' }, { l: 'Departamento', t: 't' }, { l: 'Municipio', t: 'pdato', k: 'ciudad' }, { l: 'Dirección', t: 't' }, { l: 'Proceso', t: 't' }, { l: 'Líder del proceso', t: 't' }] },
      { tipo: 'tabla', titulo: 'CARACTERÍSTICAS DEL REFUERZO E INSPECCIÓN', filas: 4, agregar: true, cols: [{ l: 'Fecha', t: 'f' }, { l: 'Estructura', t: 't' }, { l: 'ø', t: 't' }, { l: 'Und', t: 'n' }, { l: 'N° de medidas', t: 'n' },
        { l: 'Long. parcial', t: 'n' }, { l: 'Long. total', t: 'n' }, { l: 'Peso (kg/ml)', t: 'n' }, { l: 'Peso total', t: 'n' }, { l: 'Figura', t: 't' }, { l: 'Inspección y ensayo', t: 'op', op: SN }, { l: 'Observaciones', t: 't' }] },
      { tipo: 'firmas', firmas: ['Diligenció: Inspector de interventoría', 'Revisó: Residente de interventoría'] }] });

  F('registro_esquemas', { modulo: 'calidad', grupo: 'Ensayos', titulo: 'REGISTRO DE ESQUEMAS', base: '13 - Registro de esquemas (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Proceso', t: 'op', op: ['Obra', 'Interventoría'] }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Objeto / obra', t: 'obra' }, { l: 'Actividad', t: 't' }, { l: 'Unidad', t: 't' }, { l: 'Ítem', t: 'item' }, { l: 'Fecha', t: 'f' }] },
      { tipo: 'nota', texto: 'El esquema (croquis con medidas) se dibuja a mano y se toma la foto como evidencia de este formato, o se describe aquí con sus medidas.' },
      { tipo: 'campos', titulo: 'ESQUEMA', campos: [{ l: 'Descripción del esquema, medidas y cálculos', t: 'a' }] },
      { tipo: 'firmas', firmas: ['Elaboró', 'Revisó'] }] });

  F('hallazgos', { modulo: 'calidad', grupo: 'No conformidades', titulo: 'REPORTE DE HALLAZGOS – EVALUACIÓN DE ACCIONES CORRECTIVAS Y/O PREVENTIVAS', base: '12 - Reporte de hallazgos y no conformidades (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Fecha', t: 'f' }, { l: 'Nombre del funcionario que identifica la acción', t: 'usuario' }, { l: 'Proceso afectado', t: 't' }, { l: 'Fuente', t: 't', ay: 'De dónde sale el hallazgo (por ejemplo: auditoría, verificación de la interventoría, inspección).' },
        { l: 'Tipo de acción', t: 'op', op: ['Preventiva', 'Correctiva'] }] },
      { tipo: 'campos', titulo: 'DESCRIPCIÓN DE LA NO CONFORMIDAD O SITUACIÓN A MEJORAR', campos: [{ l: 'Descripción', t: 'a' }] },
      { tipo: 'campos', titulo: 'RESULTADO DEL ANÁLISIS DE CAUSAS', campos: [{ l: 'Análisis del primer porqué', t: 'a' }, { l: 'Análisis del segundo porqué', t: 'a' }, { l: 'Análisis del tercer porqué', t: 'a' }] },
      { tipo: 'tabla', titulo: 'ACCIÓN PROPUESTA', filas: 3, agregar: true, cols: [{ l: 'Responsable', t: 't' }, { l: 'Tareas del plan de acción', t: 't' }, { l: 'Fecha de inicio', t: 'f' }, { l: 'Fecha de terminación', t: 'f' }] },
      { tipo: 'campos', campos: [{ l: 'Observaciones', t: 'a' }, { l: 'Responsable del seguimiento', t: 't' }] },
      { tipo: 'campos', titulo: 'EVALUACIÓN DE LA EFICACIA', campos: [{ l: 'Estado', t: 'op', op: ['Abierta', 'Cerrada'], ay: 'Abierta = la acción aún no se cumple (la app avisa cuando se vence la fecha de terminación). Cerrada = se verificó que la acción fue eficaz.' }, { l: 'Seguimiento', t: 'a' }] },
      { tipo: 'firmas', firmas: ['Responsable del seguimiento (nombre y cargo)'] }] });

  /* ---------------- COMPRAS Y SERVICIOS ---------------- */
  F('registro_proveedores', { modulo: 'requisiciones', grupo: 'Compras', titulo: 'REGISTRO DE PROVEEDORES', base: '06 - Orden de servicio laboratorio, hoja "Registro de proveedores" (multipropósito)',
    secciones: [
      { tipo: 'campos', titulo: 'DATOS GENERALES DEL PROVEEDOR', campos: [{ l: 'Razón social', t: 't' }, { l: 'NIT', t: 't' }, { l: 'Teléfono', t: 't' }, { l: 'Dirección', t: 't' }, { l: 'Fax', t: 't' }, { l: 'E-mail', t: 't' }, { l: 'Ciudad', t: 't' },
        { l: 'Gran contribuyente', t: 'op', op: ['Sí', 'No'] }, { l: 'Autorretenedor', t: 'op', op: ['Sí', 'No'] }] },
      { tipo: 'campos', titulo: 'FUNCIONARIOS A CONTACTAR', campos: [{ l: 'Gerencia', t: 't' }, { l: 'Ventas', t: 't' }, { l: 'Bodegas', t: 't' }, { l: 'Calidad', t: 't' }, { l: 'Reclamos', t: 't' }] },
      { tipo: 'campos', campos: [{ l: 'Precio', t: 't', ay: 'Nota: anexe la cotización o lista de precios.' }, { l: 'Tiempo de entrega', t: 'op', op: ['Inmediatamente', 'Entre 1 y 7 días', 'Entre 8 y 15 días', 'Mayor a 15 días'] }] },
      { tipo: 'campos', titulo: 'FORMAS DE PAGO', campos: [{ l: 'Contado (%)', t: 'n' }, { l: 'Crédito (%)', t: 'n' }, { l: 'Plazos de crédito (días y % de cada plazo)', t: 't' }, { l: 'Sin descuentos', t: 'x' }] },
      { tipo: 'tabla', titulo: 'CLIENTES MÁS IMPORTANTES', filas: 3, agregar: true, cols: [{ l: 'Razón social', t: 't' }, { l: 'Teléfono - ciudad', t: 't' }, { l: 'Contacto', t: 't' }] },
      { tipo: 'campos', campos: [{ l: 'Materiales suministrados (materias primas, insumos, otros)', t: 'a' }, { l: 'Información bancaria (banco, ciudad y cuenta)', t: 't' }] },
      { tipo: 'nota', texto: 'Nota: Favor anexar: 1) Certificado de Cámara de Comercio o certificado de existencia y representación; 2) Copia del certificado del sistema de gestión de calidad (si lo tiene).' },
      { tipo: 'tabla', titulo: 'CALIFICACIÓN (CRITERIOS DE EVALUACIÓN)', etiquetas: ['Diligenciamiento del formato', 'Precio', 'Tiempo de entrega', 'Formas de pago', 'Descuentos otorgados', 'Sistema de calidad', 'Calidad del producto'],
        cols: [{ l: 'Criterio', t: 'etq' }, { l: 'Puntos', t: 'n' }, { l: 'Calificación', t: 'op', op: ['Excelente', 'Aceptable', 'No aceptable'] }] },
      { tipo: 'campos', campos: [{ l: 'Total puntaje', t: 'n' }] },
      { tipo: 'firmas', firmas: ['Elaboró', 'Aprobó'] }] });

  F('orden_servicio', { modulo: 'requisiciones', grupo: 'Compras', titulo: 'SOLICITUD DE ORDEN DE SERVICIO', base: '06 - Orden de servicio laboratorio, hoja "Solicitud de orden de servicio" (multipropósito)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Modalidad', t: 'op', op: ['Interventoría', 'Construcción'] }, { l: 'Obra / proyecto', t: 'obra' }, { l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Fecha de inicio', t: 'f' }, { l: 'Fecha de terminación', t: 'f' },
        { l: 'Entidad contratista', t: 'pdato', k: 'contratista' }, { l: 'Entidad contratante', t: 'pdato', k: 'entidad' }, { l: 'Departamento', t: 't' }, { l: 'Municipio', t: 'pdato', k: 'ciudad' }, { l: 'Proceso', t: 't' }, { l: 'Nombre líder del proceso', t: 't' }] },
      { tipo: 'campos', titulo: 'DATOS GENERALES DEL CONTACTO Y PROVEEDOR DEL SERVICIO', campos: [{ l: 'Contacto', t: 't' }, { l: 'Teléfono', t: 't' }, { l: 'Fecha de solicitud', t: 'f' }, { l: 'Fecha servicio', t: 'f' },
        { l: 'Empresa que presta el servicio / NIT', t: 't' }, { l: 'Nombre prestador del servicio', t: 't' }, { l: 'Hora llegada', t: 'h' }, { l: 'Hora salida', t: 'h' }, { l: 'Dirección de prestación del servicio', t: 't' }, { l: 'Consecutivo de orden de servicio', t: 'consecutivo' }] },
      { tipo: 'tabla', titulo: 'ACTIVIDADES DESARROLLADAS DURANTE EL SERVICIO', filas: 2, agregar: true, cols: [{ l: 'Producto / servicio', t: 't' }, { l: 'Actividades a desarrollar', t: 't' }, { l: 'Clasificación', t: 't' }, { l: 'Consecutivo', t: 't' }, { l: 'Duración (horas)', t: 't' }] },
      { tipo: 'campos', campos: [{ l: 'Observaciones del cliente', t: 'a' }] },
      { tipo: 'texto', texto: 'RECUERDE:', vinetas: ['Este soporte no debe tener enmendaduras.', 'Si la actividad realizada fue capacitación, debe diligenciar también los formatos de capacitación.', 'Valide que la actividad realizada corresponda con la actividad especificada.', 'Diligencie correctamente los campos de fecha y hora.', 'Recuerde firmar o colocar sello por la empresa.'] },
      { tipo: 'firmas', firmas: ['Solicita (JERL)', 'Presta el servicio'] }] });

  /* ---------------- COMITÉS Y REUNIONES ---------------- */
  var ACTA_COMITE = function (titulo, base) { return { modulo: 'comites', grupo: 'Comités y reuniones', titulo: titulo, base: base,
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Acta No.', t: 'consecutivo' }, { l: 'Proceso', t: 'op', op: ['Obra', 'Interventoría'] }, { l: 'Fecha', t: 'f' }, { l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Objeto de contrato', t: 'pdato', k: 'objeto' }] },
      { tipo: 'tabla', titulo: 'I. PARTICIPANTES', filas: 4, agregar: true, cols: [{ l: 'Nombre', t: 't' }, { l: 'Cargo / entidad', t: 't' }, { l: 'Firma de los participantes', t: 'firma' }] },
      { tipo: 'campos', titulo: 'II. OBJETO DEL COMITÉ', campos: [{ l: 'Objeto', t: 'a' }] },
      { tipo: 'campos', titulo: 'III. LECTURA ACTA ANTERIOR Y POSIBLES OBSERVACIONES A LA MISMA', campos: [{ l: 'Observaciones al acta anterior', t: 'a' }] },
      { tipo: 'tabla', titulo: 'IV. VERIFICACIÓN DE CUMPLIMIENTO DE COMPROMISOS PACTADOS SEGÚN ACTA ANTERIOR', filas: 2, agregar: true, cols: [{ l: 'Compromiso', t: 't' }, { l: 'Responsable', t: 't' }, { l: '¿Se cumplió?', t: 'op', op: ['Sí', 'No', 'Parcial'] }, { l: 'Observación', t: 't' }] },
      { tipo: 'campos', titulo: 'V. TEMAS TRATADOS', campos: [{ l: 'Temas', t: 'a' }] },
      { tipo: 'campos', titulo: 'VI. DESARROLLO TEMAS', campos: [{ l: 'Desarrollo', t: 'a' }] },
      { tipo: 'campos', titulo: 'VII. INFORME DEL PROYECTO A LAS VEEDURÍAS / CIUDADANÍA (si lo requieren)', campos: [{ l: 'Informe', t: 'a' }] },
      { tipo: 'tabla', titulo: 'COMPROMISOS PACTADOS Y FECHA', filas: 3, agregar: true, cols: [{ l: 'Compromiso', t: 't' }, { l: 'Fecha', t: 'f' }, { l: 'Responsables', t: 't' }] },
      { tipo: 'campos', titulo: 'PRÓXIMA REUNIÓN', campos: [{ l: 'Fecha', t: 'f' }, { l: 'Citados (personas que se citan a la próxima reunión para un tema especial o decisión particular)', t: 'a' }] },
      { tipo: 'nota', texto: 'Para constancia de lo anterior, se firma la presente acta bajo la responsabilidad expresa de los que intervienen en ella, de conformidad con las obligaciones y funciones desempeñadas por cada uno de los mismos, de acuerdo con el orden del día.' }] }; };
  F('acta_comite', ACTA_COMITE('ACTA DE COMITÉ DE OBRA', '2 - Acta de comité de obra (Pereira)'));
  F('acta_reunion', ACTA_COMITE('ACTA DE REUNIÓN', '2 - Acta de comité de obra (Pereira), usada para las reuniones del proyecto'));

  /* ---------------- SOCIAL ---------------- */
  F('atencion_publico', { modulo: 'social', grupo: 'Gestión social', titulo: 'CONTROL DE ATENCIÓN AL PÚBLICO', base: '10 - Control atención al público (Pereira)',
    secciones: [{ tipo: 'campos', campos: [{ l: 'Proyecto', t: 'obra' }] },
      { tipo: 'tabla', titulo: 'ATENCIONES', filas: 4, agregar: true, cols: [{ l: 'Fecha', t: 'f' }, { l: 'Hora inicio', t: 'h' }, { l: 'Hora final', t: 'h' }, { l: 'Tema o asunto', t: 't' }, { l: 'Nombre persona atendida', t: 't' }, { l: 'Teléfono', t: 't' },
        { l: 'Formato entrega de información', t: 'op', op: ['Físico', 'Digital'] }, { l: 'Firma', t: 'firma' }] }] });
  F('asistencia_socializacion', { modulo: 'social', grupo: 'Gestión social', titulo: 'ASISTENCIA A ACTIVIDADES DE SOCIALIZACIÓN CON LA COMUNIDAD', base: '6 - Asistencia actividades de socialización (Pereira; se quitó el nombre del proyecto de esa entidad)',
    secciones: [{ tipo: 'campos', campos: [{ l: 'Dependencia', t: 't' }, { l: 'Fecha', t: 'f' }, { l: 'Tema', t: 't' }, { l: 'Responsable', t: 'usuario' }, { l: 'Lugar', t: 't' }, { l: 'Hora de inicio', t: 'h' }, { l: 'Hora de finalización', t: 'h' }] },
      { tipo: 'tabla', titulo: 'ASISTENTES', numerada: true, filas: 6, agregar: true, cols: [{ l: 'Nombre completo', t: 't' }, { l: 'Dirección', t: 't' }, { l: 'Barrio', t: 't' }, { l: 'Comuna', t: 't' }, { l: 'Teléfono', t: 't' }, { l: 'Correo electrónico', t: 't' }, { l: 'Firma', t: 'firma' }] }] });
  F('vecindad_cierre', { modulo: 'social', grupo: 'Gestión social', titulo: 'ACTA DE VECINDAD (CIERRE)', base: '26 - Acta de vecindad cierre (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' }, { l: 'Fecha inicio contrato', t: 'f' }, { l: 'Fecha terminación contrato', t: 'f' },
        { l: 'Propietario del predio', t: 't' }, { l: 'Ubicación del predio', t: 't' }, { l: 'Fecha del acta de vecindad de inicio', t: 'f' }, { l: 'Objeto de la obra', t: 'pdato', k: 'objeto' }] },
      { tipo: 'texto', plantilla: true, texto: 'Se realizó inspección al predio de propiedad de {Propietario del predio} ubicado en {Ubicación del predio}, área de influencia de la obra, con el fin de hacer entrega de éste en las mismas condiciones en que fue recibido de acuerdo con el acta de vecindad elaborada el día {Fecha del acta de vecindad de inicio} antes de dar inicio a la obra con el objeto de {Objeto de la obra}, verificando que no existe daño alguno causado por los trabajos mencionados o que los ocasionados fueron reparados satisfactoriamente. Por lo anterior, el propietario no hará reclamaciones al contratista, al interventor o al contratante con posterioridad a la firma del presente documento.' },
      { tipo: 'campos', campos: [{ l: 'Observaciones', t: 'a' }] },
      { tipo: 'firmas', firmas: ['Propietario', 'Ingeniero contratista', 'Área socio-ambiental'] }] });

  /* ---------------- AMBIENTAL ---------------- */
  F('ficha_ambiental', { modulo: 'ambiental', grupo: 'Gestión ambiental', titulo: 'FICHA TÉCNICA DE REGISTRO AMBIENTAL – INVENTARIO FÍSICO POR INDIVIDUO', base: '20 - Ficha técnica registro ambiental (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Fecha', t: 'f' }, { l: 'Contrato de obra No.', t: 'pdato', k: 'contrato' }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Contrato de interventoría No.', t: 't' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' },
        { l: 'Árbol No.', t: 't' }, { l: 'Proyecto', t: 'obra' }, { l: 'Responsable', t: 't' }, { l: 'Localización', t: 't' }, { l: 'Abscisa', t: 't' }, { l: 'Margen', t: 't' }] },
      { tipo: 'campos', titulo: 'DATOS DENDROLÓGICOS', campos: [{ l: 'Nombre común', t: 't' }, { l: 'Nombre científico', t: 't' }, { l: 'Origen', t: 't' }] },
      { tipo: 'campos', titulo: 'CARACTERIZACIÓN DEL INDIVIDUO', campos: [{ l: 'Altura (m)', t: 'n' }, { l: 'Altura comercial (m)', t: 'n' }, { l: 'DAP (m)', t: 'n' }, { l: 'Volumen total (m³)', t: 'n' }] },
      { tipo: 'campos', titulo: 'DATOS PAISAJÍSTICOS', campos: [{ l: 'Diámetro copa (m)', t: 'n' }, { l: 'Densidad copa', t: 't' }, { l: 'Detalle', t: 'a' }] },
      { tipo: 'campos', campos: [{ l: 'Tipo de manejo', t: 'op', op: ['Tala', 'Permanencia y/o poda', 'Bloqueo y traslado'] }, { l: 'Estado físico', t: 't' }, { l: 'Estado sanitario', t: 't' }, { l: 'Observaciones', t: 'a' }, { l: 'Justificación técnica', t: 'a' }] },
      { tipo: 'nota', texto: 'La silueta del individuo se registra con la foto de evidencia de este formato.' },
      { tipo: 'firmas', firmas: ['Elaboró: Ingeniero forestal (T.P. No.)', 'Revisó interventoría (T.P. No.)'] }] });

  /* ---------------- SST ---------------- */
  F('cumplimiento_so', { modulo: 'sst', grupo: 'Seguimiento SST', titulo: 'CONTROL DEL CUMPLIMIENTO DEL PROGRAMA DE SALUD OCUPACIONAL', base: '7 - Control cumplimiento del programa de salud ocupacional (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Contrato de obra No.', t: 'pdato', k: 'contrato' }, { l: 'Objeto', t: 'pdato', k: 'objeto' }, { l: 'Período comprendido desde el día', t: 'f' }, { l: 'Hasta el día', t: 'f' }] },
      { tipo: 'lista', titulo: 'DE LA OBRA', cab: 'Descripción', cols: SN, critico: 'NO', items: ['Reglamento interno de trabajo', 'Elaboración panorama de riesgos', 'Señalización reglamentaria', 'Demarcación y aislamiento de las áreas de trabajo', 'Vías de acceso en buen estado', 'Campamento',
        'Botiquín de primeros auxilios', 'Extinguidores de incendios', 'Mantenimiento de señales preventivas', 'Aseo diario de las instalaciones', 'Control de ingreso de personal a la obra', 'Comunicaciones internas de la obra', 'Zona de almacenamiento de materiales',
        'Zona de parqueo dentro de la obra', 'Precauciones con el cargue y retiro de materiales', 'Otras actividades'] },
      { tipo: 'lista', titulo: 'DEL PERSONAL', cab: 'Descripción', cols: SN, critico: 'NO', items: ['Ingreso a las labores diarias en óptimas condiciones físicas y mentales', 'Uso obligatorio del casco de seguridad', 'Uso obligatorio de botas', 'Uso especial de capas',
        'Talleres educativos de: posturas inadecuadas en el trabajo', 'Talleres educativos de: uso de implementos de seguridad', 'Talleres educativos de: prevención en la drogadicción', 'Curso sobre primeros auxilios', 'Otras actividades'] },
      { tipo: 'firmas', firmas: ['Residente de obra', 'Residente de interventoría'] }] });

  /* ---------------- PERSONAL: SEGURIDAD SOCIAL Y PARAFISCALES ---------------- */
  F('parafiscales_obra', { modulo: 'personal', grupo: 'Seguridad social', titulo: 'CONTROL DE SEGURIDAD SOCIAL Y PARAFISCALES DE LA OBRA', base: '13 - Control parafiscales de la obra (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Verificación documentación pago seguridad social y parafiscales – mes', t: 't' }, { l: 'Proceso', t: 't' }, { l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Mes o período', t: 't' }] },
      { tipo: 'nota', texto: 'La asistencia diaria de cada persona se lleva en "Personal y asistencia". Aquí se verifica el pago de la seguridad social y los parafiscales con la planilla.' },
      { tipo: 'tabla', titulo: 'PERSONAL', filas: 4, agregar: true, cols: [{ l: 'Nombre', t: 'trab' }, { l: 'Cédula No.', t: 'doc' }, { l: 'Cargo', t: 'cargo' }, { l: 'Período laborado', t: 't' }, { l: 'No. días mes (base liquidación)', t: 'n' },
        { l: 'EPS: planilla', t: 't' }, { l: 'EPS: días cotizados', t: 'n' }, { l: 'ARL: planilla', t: 't' }, { l: 'ARL: días cotizados', t: 'n' }, { l: 'Pensiones: planilla', t: 't' }, { l: 'Pensiones: días cotizados', t: 'n' },
        { l: 'Caja de compensación, ICBF y SENA', t: 't' }, { l: 'Razón social', t: 't' }, { l: 'Observaciones', t: 't' }] },
      { tipo: 'firmas', firmas: ['Director de obra', 'Director de interventoría'] }] });
  F('parafiscales_interventoria', { modulo: 'personal', grupo: 'Seguridad social', titulo: 'CONTROL DE APORTES PARA LA SEGURIDAD SOCIAL Y PARAFISCALES DE LA INTERVENTORÍA', base: '9 - Control aportes parafiscales de la interventoría (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Mes', t: 't' }] },
      { tipo: 'tabla', titulo: '1. SEGURIDAD SOCIAL', numerada: true, filas: 4, agregar: true, cols: [{ l: 'Nombres y apellidos', t: 't' }, { l: 'Cédula No.', t: 't' }, { l: 'Sueldo mensual', t: 'n' }, { l: 'ARL', t: 'n' }, { l: 'EPS', t: 'n' }, { l: 'Pensión', t: 'n' }, { l: 'Total mes', t: 'n' }, { l: 'Total acumulado', t: 'n' }] },
      { tipo: 'campos', campos: [{ l: 'Total nómina', t: 'n' }, { l: 'Total pagado por ARL, EPS y pensiones', t: 'n' }] },
      { tipo: 'campos', titulo: '2. APORTES PARAFISCALES (base aportes proyecto: caja 4 %, SENA 2 %, ICBF 3 %)', campos: [{ l: 'Base aportes proyecto', t: 'n' }, { l: 'Caja', t: 'n' }, { l: 'SENA', t: 'n' }, { l: 'ICBF', t: 'n' }, { l: 'Total aportes pagados por parafiscales', t: 'n' }, { l: 'Total pagos seguridad social y parafiscales', t: 'n' }] },
      { tipo: 'firmas', firmas: ['Director de interventoría', 'Ingeniero residente de interventoría'] }] });

  /* ---------------- EQUIPOS ---------------- */
  var EQUIPO = function (titulo, base, modulo, grupo, firmas) { return { modulo: modulo, grupo: grupo, titulo: titulo, base: base, secciones: [
    { tipo: 'campos', campos: [{ l: 'Mes', t: 't' }, { l: 'Contrato No.', t: 'pdato', k: 'contrato' }, { l: 'Sector', t: 't' }, { l: 'Contratista', t: 'pdato', k: 'contratista' }] },
    { tipo: 'leyenda', titulo: 'CONVENCIONES', filas: [['A', 'Activo'], ['R', 'Reparación'], ['I', 'Inactivo']] },
    { tipo: 'tabla', titulo: 'CONTROL DIARIO DEL EQUIPO', filas: 4, agregar: true, cols: [{ l: 'Máquina', t: 'equipo' }, { l: 'Días activo (A)', t: 't', ay: 'Días del mes, ej.: 1-5, 8, 12' }, { l: 'Días en reparación (R)', t: 't' }, { l: 'Días inactivo (I)', t: 't' }, { l: 'Observaciones', t: 't' }] },
    { tipo: 'firmas', firmas: firmas }] }; };
  F('equipo_obra', EQUIPO('EQUIPO DE OBRA – CONTROL DIARIO', '16 - Equipo obra del contratista y 17 - Equipo obra del interventor (Pereira): unificados', 'inventario', 'Equipos', ['Residente de obra', 'Residente de interventoría']));
  F('equipo_contratista', EQUIPO('CONTROL DIARIO DEL EQUIPO DEL CONTRATISTA DE OBRA', '16 - Equipo obra del contratista (Pereira), para el seguimiento de la interventoría', 'seguimiento', 'Seguimiento al contratista', ['Residente de interventoría', 'Supervisor del contrato']));

  /* ---------------- CONTRACTUAL ---------------- */
  F('entrega_doc_previos', { modulo: 'contractual', grupo: 'Inicio del contrato', titulo: 'ENTREGA DE DOCUMENTOS PREVIOS A LA INICIACIÓN DE LA OBRA', base: '15 - Entrega documentos previos inicio de obra (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Lugar', t: 'pdato', k: 'ciudad' }, { l: 'Fecha', t: 'f' }, { l: 'Director de interventoría (quien recibe)', t: 't' }, { l: 'Supervisor del proyecto (quien entrega)', t: 't' }, { l: 'Contrato No.', t: 'pdato', k: 'contrato' },
        { l: 'Objeto del contrato', t: 'pdato', k: 'objeto' }, { l: 'Localización del proyecto (sitio de ejecución del contrato)', t: 't' }, { l: 'Plazo de ejecución del contrato (días o meses)', t: 't' }, { l: 'Valor ($)', t: 'n' }] },
      { tipo: 'lista', titulo: 'EL INTERVENTOR MANIFIESTA QUE HA RECIBIDO Y REVISADO LA DOCUMENTACIÓN ENTREGADA POR EL SUPERVISOR CORRESPONDIENTE A:', cab: 'Documento', cols: ['Sí', 'No', 'NA'], critico: 'No', items: [
        'Propuesta ganadora, adendos y aclaraciones. El interventor deberá consultar en SECOP o en la oficina correspondiente lo concerniente a pliegos de condiciones y términos de referencia que han servido de base para el contrato suscrito.',
        'Resolución de adjudicación del contrato.', 'Contrato.', 'Resolución de la autoridad ambiental competente (en los casos en que aplique), así como copia de las resoluciones, providencias y requerimientos de las autoridades ambientales.',
        'Copia de registros presupuestales.', 'Carta de aprobación de las garantías y seguros con sus respectivos anexos.', 'Los estudios, diseños y planos correspondientes al contrato para su reproducción por parte del interventor, si existieren.',
        'Documentos para el seguimiento y control de la obra (personal profesional mínimo, análisis de precios unitarios – APU, programas de obra e inversiones, flujo de caja, entre otros, para revisión).',
        'Como documentos de consulta: el manual de interventoría y supervisión de contratos y demás documentos que le permitan al interventor conocer los requerimientos exigidos por la entidad contratante, así como la normatividad vigente.'] },
      { tipo: 'nota', texto: 'Nota: La entrega de información puede ser en medio físico o electrónico. El interventor suministrará copia de estos documentos al supervisor del contrato.' },
      { tipo: 'campos', campos: [{ l: 'Observaciones', t: 'a' }] },
      { tipo: 'firmas', firmas: ['Director de interventoría (matrícula No.)', 'Supervisor del proyecto (matrícula No.)'] }] });

  /* ---------------- ADICIONALES ---------------- */
  F('conciliacion_precios', { modulo: 'adicionales', grupo: 'Ítems no previstos', titulo: 'ACTA DE CONCILIACIÓN DE PRECIOS', base: 'Anexo - Acta de conciliación de precios (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Acta No.', t: 'consecutivo' }, { l: 'Contrato de', t: 't' }, { l: 'Cuyo objeto es', t: 'pdato', k: 'objeto' }, { l: 'Ciudad', t: 'pdato', k: 'ciudad' }, { l: 'Fecha', t: 'f' },
        { l: 'Participantes que acordaron (nombre, cargo y por parte de quién)', t: 'a' }] },
      { tipo: 'texto', texto: 'Las partes acordaron conciliar los precios de los siguientes ítems no previstos y que se hace necesario ejecutar. A continuación se determina el precio pactado de común acuerdo de las actividades no previstas en el contrato, cuya justificación y análisis de precios unitarios se presenta en este documento.' },
      { tipo: 'tabla', titulo: 'ÍTEMS NO PREVISTOS', filas: 3, agregar: true, cols: [{ l: 'Ítem', t: 't' }, { l: 'Descripción', t: 't' }, { l: 'Und', t: 't' }, { l: 'Vr/unit', t: 'n' }] },
      { tipo: 'texto', texto: 'Se llevó a cabo la revisión de los análisis de precios unitarios en rendimientos, precios, componentes, mano de obra, materiales, equipos, etc., y estos se encuentran acordes con las características de las obras ejecutadas y las condiciones comerciales de las mismas.' },
      { tipo: 'campos', campos: [{ l: 'Base de análisis unitarios de referencia que se tomó', t: 't' }, { l: 'Justificación de ítems no previstos', t: 'a' }] },
      { tipo: 'nota', texto: 'Análisis de precios unitarios: anéxelos como soporte (foto o PDF) de este formato.' },
      { tipo: 'campos', titulo: 'ESPECIFICACIONES TÉCNICAS', campos: [{ l: 'Código', t: 't' }, { l: 'Ítem', t: 't' }, { l: 'Descripción', t: 'a' }, { l: 'Materiales', t: 'a' }, { l: 'Herramienta y equipos', t: 'a' }, { l: 'Proceso constructivo', t: 'a' },
        { l: 'Control de calidad', t: 'a' }, { l: 'Medida y forma de pago', t: 'a' }, { l: 'Ítem de pago', t: 't' }] },
      { tipo: 'firmas', firmas: ['Contratista', 'Interventor', 'Contratante / supervisor'] }] });

  /* ---------------- CIERRE ---------------- */
  var CONDICIONES = [{ l: 'Valor inicial del contrato ($)', t: 'n' }, { l: 'Valor adición 1 ($)', t: 'n' }, { l: 'Valor adición 2 ($)', t: 'n' }, { l: 'Valor final del contrato ($)', t: 'n' }, { l: 'Plazo inicial', t: 't' }, { l: 'Fecha de inicio', t: 'f' },
    { l: 'Prórroga 1', t: 't' }, { l: 'Prórroga 2', t: 't' }, { l: 'Fecha de terminación inicial', t: 'f' }, { l: 'Fecha de terminación 1', t: 'f' }, { l: 'Fecha de terminación 2', t: 'f' }, { l: 'Suspensión', t: 't' }, { l: 'Fecha de reinicio', t: 'f' },
    { l: 'Plazo de ejecución final', t: 't' }, { l: 'Fecha de terminación final', t: 'f' }];
  F('acta_recibo', { modulo: 'cierre', grupo: 'Recibo y entrega', titulo: 'ACTA DE RECIBO DE OBRA', base: '23 - Acta recibo de obra (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Contrato de', t: 't' }, { l: 'Contrato N°', t: 'pdato', k: 'contrato' }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' }, { l: 'Objeto del contrato', t: 'pdato', k: 'objeto' }].concat(CONDICIONES) },
      { tipo: 'campos', campos: [{ l: 'Ciudad', t: 'pdato', k: 'ciudad' }, { l: 'Fecha de la reunión', t: 'f' }, { l: 'Interventor (nombre)', t: 't' }, { l: 'Contratista (nombre)', t: 't' }, { l: 'Observaciones', t: 'a' }] },
      { tipo: 'texto', plantilla: true, texto: 'En la ciudad de {Ciudad}, el {Fecha de la reunión}, se reunieron: {Interventor (nombre)} (interventor) y {Contratista (nombre)} (contratista), con el fin de recibir a entera satisfacción el contrato en mención.' },
      { tipo: 'firmas', firmas: ['Interventor (nombres y apellidos)', 'Contratista (nombres y apellidos)'] }] });
  F('acta_entrega', { modulo: 'cierre', grupo: 'Recibo y entrega', titulo: 'ACTA DE ENTREGA A SATISFACCIÓN', base: 'Cierre de proyectos (reunión del 15/12/2026): entrega al dueño o cliente; estructura del acta de recibo de obra',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Proyecto', t: 'obra' }, { l: 'Contrato u orden No.', t: 'pdato', k: 'contrato' }, { l: 'Contratista que entrega', t: 'pdato', k: 'contratista' }, { l: 'Dueño o cliente que recibe', t: 'pdato', k: 'entidad' },
        { l: 'Nombre de quien recibe por el cliente', t: 't' }, { l: 'Lugar', t: 'pdato', k: 'ciudad' }, { l: 'Fecha de entrega', t: 'f' }] },
      { tipo: 'tabla', titulo: 'OBRAS EJECUTADAS QUE SE ENTREGAN', filas: 3, agregar: true, cols: [{ l: 'Ítem', t: 'item' }, { l: 'Descripción', t: 't' }, { l: 'Und', t: 't' }, { l: 'Cantidad ejecutada', t: 'n' }] },
      { tipo: 'campos', campos: [{ l: 'Pendientes o compromisos', t: 'a' }, { l: 'Observaciones', t: 'a' }] },
      { tipo: 'texto', plantilla: true, texto: 'En {Lugar}, el {Fecha de entrega}, {Contratista que entrega} hace entrega a entera satisfacción a {Dueño o cliente que recibe} de las obras descritas, y las partes firman como constancia de que el proyecto queda entregado y a paz y salvo por todo concepto, salvo los pendientes o compromisos aquí anotados.' },
      { tipo: 'firmas', firmas: ['Entrega (contratista)', 'Recibe (dueño o cliente)'] }] });
  F('visita_previa', { modulo: 'cierre', grupo: 'Recibo y entrega', titulo: 'ACTA DE VISITA PREVIA PARA RECIBO DEFINITIVO DE OBRA', base: '5 - Acta visita previa recibo definitivo de obra (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Fecha', t: 'f' }, { l: 'Proceso', t: 'op', op: ['Obra', 'Interventoría'] }, { l: 'Contrato de obra No.', t: 'pdato', k: 'contrato' }, { l: 'Objeto del contrato', t: 'pdato', k: 'objeto' },
        { l: 'Alcance contractual (si se encuentra definido)', t: 'a' }, { l: 'Valor total del contrato, incluidos adicionales ($)', t: 'n' }, { l: 'Fecha de iniciación del contrato', t: 'f' }, { l: 'Plazo total del contrato (meses)', t: 't' }, { l: 'Fecha vencimiento del contrato', t: 'f' },
        { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' }] },
      { tipo: 'campos', titulo: 'ASISTENTES', campos: [{ l: 'Ciudad', t: 'pdato', k: 'ciudad' }, { l: 'Representante legal o delegado del contratista', t: 't' }, { l: 'Ingeniero residente de obra', t: 't' }, { l: 'Representante legal o delegado de la interventoría', t: 't' }, { l: 'Ingeniero residente de interventoría', t: 't' }] },
      { tipo: 'texto', plantilla: true, texto: 'En la ciudad de {Ciudad}, el {Fecha}, se reunieron: {Representante legal o delegado del contratista} como representante legal o su delegado (debidamente autorizado) y el ingeniero residente de obra {Ingeniero residente de obra} de la firma contratista {Contratista}, y {Representante legal o delegado de la interventoría} como representante o su delegado (debidamente autorizado) y el ingeniero residente de interventoría {Ingeniero residente de interventoría} de la firma {Interventor}.' },
      { tipo: 'campos', campos: [{ l: 'Características de la obra', t: 'a' }] },
      { tipo: 'nota', texto: 'En los cuadros siguientes se presenta la relación de observaciones y pendientes del proyecto. El esquema o foto de cada pendiente se toma como evidencia del formato (escriba el número de foto).' },
      { tipo: 'tabla', titulo: 'OBSERVACIONES TÉCNICAS', numerada: true, filas: 2, agregar: true, cols: [{ l: 'Localización', t: 't' }, { l: 'Observaciones', t: 't' }, { l: 'Pendientes', t: 't' }, { l: 'Esquema o foto', t: 't' }] },
      { tipo: 'tabla', titulo: 'OBSERVACIONES SOCIOAMBIENTALES', numerada: true, filas: 2, agregar: true, cols: [{ l: 'Localización', t: 't' }, { l: 'Observaciones', t: 't' }, { l: 'Pendientes y compromisos', t: 't' }, { l: 'Esquema o foto', t: 't' }] },
      { tipo: 'nota', texto: 'Mediante la suscripción de la presente acta, la interventoría asume plena responsabilidad por la veracidad de la información en ella contenida y el contratista de obra asume el cumplimiento de los compromisos acordados, los cuales se verificarán al momento del recibo definitivo de las obras.' },
      { tipo: 'firmas', firmas: ['Residente de obra (contratista)', 'Residente de interventoría', 'Representante legal o delegado (contratista)', 'Representante legal o delegado (interventoría)', 'Supervisor del contrato'] },
      { tipo: 'nota', texto: 'Nota: De participar otras personas o funcionarios se incluirán al final del acta.' }] });
  F('liquidacion_obra', { modulo: 'cierre', grupo: 'Liquidación', titulo: 'ACTA DE LIQUIDACIÓN DE OBRA', base: '4 - Acta liquidación de obra (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Contrato', t: 'pdato', k: 'contrato' }, { l: 'Objeto', t: 'pdato', k: 'objeto' }, { l: 'Contratante', t: 'pdato', k: 'entidad' }, { l: 'Contratista', t: 'pdato', k: 'contratista' }, { l: 'Interventor', t: 'pdato', k: 'interventoria' },
        { l: 'Plazo (días calendario)', t: 'n' }, { l: 'Inicio', t: 'f' }, { l: 'Suspensión', t: 't' }, { l: 'Final', t: 'f' }, { l: 'Terminación real', t: 'f' },
        { l: 'Valor contrato ($)', t: 'n' }, { l: 'Valor anticipo ($)', t: 'n' }, { l: 'Valor adición ($)', t: 'n' }, { l: 'Valor ejecutado ($)', t: 'n' }] },
      { tipo: 'texto', titulo: 'ESTADO GENERAL DE RECIBO DE LA OBRA', plantilla: true, texto: 'Entre {Contratante} y {Contratista} se celebró el contrato No. {Contrato} por la suma total de $ {Valor contrato ($)}. El contratista cumplió a satisfacción con todas las obligaciones generales y específicas de acuerdo con el acta de recibo a satisfacción suscrita por el interventor o supervisor, situación evidenciada en los informes mensuales de supervisión o interventoría. El contratante se reserva la revisión de trabajos o bienes durante la vigencia de las garantías y realizar las reclamaciones de ley a que haya lugar.' },
      { tipo: 'campos', titulo: 'BALANCE FINANCIERO DEL CONTRATO', campos: [{ l: 'Valor inicial del contrato', t: 'n' }, { l: 'Valor adiciones', t: 'n' }, { l: 'Valor ajustes', t: 'n' }, { l: 'Saldo sin ejecutar', t: 'n' }, { l: 'Valor final contrato', t: 'n' }] },
      { tipo: 'tabla', titulo: 'VALOR ACTAS DE OBRA', numerada: true, filas: 3, agregar: true, cols: [{ l: 'Acta', t: 't' }, { l: 'Valor', t: 'n' }] },
      { tipo: 'campos', campos: [{ l: 'Valor total actas', t: 'n' }] },
      { tipo: 'tabla', titulo: 'BALANCE DEL ANTICIPO', numerada: true, filas: 2, agregar: true, cols: [{ l: 'Amortización del acta', t: 't' }, { l: 'Valor', t: 'n' }] },
      { tipo: 'tabla', titulo: 'GARANTÍAS', etiquetas: ['Anticipo', 'Cumplimiento', 'Manejo anticipo', 'Salarios y prestaciones', 'Responsabilidad civil', 'Estabilidad de la obra'],
        cols: [{ l: 'Amparo', t: 'etq' }, { l: 'Póliza', t: 't' }, { l: 'Desde', t: 'f' }, { l: 'Hasta', t: 'f' }, { l: 'Cuantía', t: 'n' }] },
      { tipo: 'texto', titulo: 'OBSERVACIONES, RECLAMOS, PAZ Y SALVO', texto: 'El contratista manifiesta que durante la ejecución del contrato no surgieron situaciones que generaran desequilibrio económico, por lo cual el contratante queda exento de cualquier reclamación presente o futura al respecto. Las partes declaran, para efectos de la liquidación del presente contrato, que se encuentran a paz y salvo por todo concepto y por lo tanto no dan objeto a reclamación alguna.' },
      { tipo: 'campos', campos: [{ l: 'Observaciones', t: 'a' }] },
      { tipo: 'firmas', firmas: ['Contratista', 'Interventor', 'Ordenador del gasto (contratante)'] }] });
  F('acta_terminacion', { modulo: 'cierre', grupo: 'Liquidación', titulo: 'ACTA DE TERMINACIÓN DE CONTRATO POR VENCIMIENTO DEL PLAZO CONTRACTUAL', base: '24 - Acta de terminación por vencimiento del plazo contractual de interventoría (Pereira)',
    secciones: [
      { tipo: 'campos', campos: [{ l: 'Clase de contrato', t: 't' }, { l: 'Contrato N°', t: 'pdato', k: 'contrato' }, { l: 'Entidad contratante', t: 'pdato', k: 'entidad' }, { l: 'Dependencia responsable', t: 't' }, { l: 'Contratista', t: 'pdato', k: 'contratista' },
        { l: 'Supervisor y/o interventor', t: 'pdato', k: 'supervisor' }, { l: 'Objeto del contrato', t: 'pdato', k: 'objeto' }, { l: 'Fecha presente acta', t: 'f' }, { l: 'Reunidos (nombres, cargos y por parte de quién)', t: 'a' }] },
      { tipo: 'texto', texto: 'Los reunidos realizan la terminación del plazo contractual del contrato en mención, bajo las siguientes consideraciones. Las condiciones contractuales vigentes del contrato son las que se muestran a continuación:' },
      { tipo: 'campos', campos: [{ l: 'Valor inicial del contrato', t: 'n' }, { l: 'Adición 1 (si aplica)', t: 'n' }, { l: 'Adición 2 (si aplica)', t: 'n' }, { l: 'Valor total contrato', t: 'n' }, { l: 'Fecha inicial contrato', t: 'f' }, { l: 'Plazo del contrato', t: 't' },
        { l: 'Fecha de terminación inicial', t: 'f' }, { l: 'Prórroga 1', t: 't' }, { l: 'Fecha de terminación prórroga 1', t: 'f' }, { l: 'Prórroga 2 (si aplica)', t: 't' }, { l: 'Fecha de terminación prórroga 2', t: 'f' }, { l: 'Fecha de terminación actual', t: 'f' }, { l: 'Observaciones', t: 'a' }] },
      { tipo: 'firmas', firmas: ['Representante legal y/o contratista', 'Por la entidad contratante', 'Director (entidad contratante)'] }] });
})();
