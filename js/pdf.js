/* Genera el PDF de la constancia ya llenada (A4), en el navegador, con jsPDF. */

function crearPDF(d, fechaTxt, codigo, fechaHora) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, M = 20, ANCHO = W - 2 * M;
  const NAVY = [127, 0, 0];
  let y = 18;

  function negro() { doc.setTextColor(0, 0, 0); }

  function nuevaPaginaSiHaceFalta(alto) {
    if (y + alto > H - 18) { doc.addPage(); y = 20; }
  }

  /* Párrafo con partes en negrita: partes = [[texto, negrita?], ...] */
  function parrafo(partes, tam, lh, espacioDespues) {
    doc.setFontSize(tam);
    negro();
    const tokens = [];
    partes.forEach(function (p) {
      p[0].split(/(\s+)/).forEach(function (w) { if (w !== '') tokens.push({ w: w, b: !!p[1] }); });
    });
    let cx = M;
    y += lh * 0.8; // primera línea de base
    tokens.forEach(function (t) {
      doc.setFont('helvetica', t.b ? 'bold' : 'normal');
      const esEspacio = /^\s+$/.test(t.w);
      const ancho = doc.getTextWidth(t.w);
      if (esEspacio) { if (cx > M) cx += ancho; return; }
      if (cx + ancho > M + ANCHO && cx > M) {
        y += lh; cx = M;
        if (y > H - 18) { doc.addPage(); y = 20; }
      }
      doc.text(t.w, cx, y);
      cx += ancho;
    });
    y += lh * 0.2 + espacioDespues;
  }

  /* ---- Encabezado ---- */
  try { doc.addImage('data:image/jpeg;base64,' + LOGO_B64, 'JPEG', M, y - 1, 20, 20); } catch (e) {}
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
  doc.setFontSize(15);
  doc.text(CONFIG.COLEGIO, W / 2, y + 8, { align: 'center' });
  doc.setFontSize(11.5);
  doc.text('CONSTANCIA DE RATIFICACIÓN DE MATRÍCULA', W / 2, y + 16, { align: 'center' });
  y += 34;

  /* ---- Fecha (derecha) ---- */
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); negro();
  doc.text(fechaTxt, W - M, y, { align: 'right' });
  y += 8;

  /* ---- Destinatario ---- */
  parrafo([['SEÑOR PROMOTOR Y DIRECTOR DE LA INSTITUCIÓN EDUCATIVA:', true]], 11, 5.5, 1);
  parrafo([[CONFIG.DIRECTOR, true]], 11, 5.5, 4);

  /* ---- Cuerpo ---- */
  parrafo([
    ['Yo, '], [d.apNombre, true], [', identificado(a) con DNI N.° '], [d.apDni, true],
    [', con domicilio en '], [d.domicilio, true], [', en calidad de '], [d.parentesco.toLowerCase(), true],
    [' del/de la estudiante que se detalla a continuación, me presento ante usted y expongo:']
  ], 11, 5.8, 4);

  /* ---- Tabla(s) de estudiantes ---- */
  const C1 = 78, C2 = ANCHO - 78, RH = 8;
  d.estudiantes.forEach(function (e, i) {
    nuevaPaginaSiHaceFalta(RH * 5 + 6);
    const titulo = 'DATOS DEL/DE LA ESTUDIANTE' + (d.estudiantes.length > 1 ? ' ' + (i + 1) : '');
    const filas = [
      ['Nombres y apellidos', e.nombre],
      ['DNI', e.dni],
      ['Grado actual ' + CONFIG.ANIO_ACTUAL, e.gradoActual],
      ['Grado a ratificar para el año ' + CONFIG.ANIO_RATIFICA, e.gradoNuevo]
    ];
    doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.25);
    // cabecera
    doc.setFillColor(242, 242, 242);
    doc.rect(M, y, ANCHO, RH, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); negro();
    doc.text(titulo, M + 2.5, y + 5.4);
    y += RH;
    filas.forEach(function (f) {
      doc.rect(M, y, C1, RH); doc.rect(M + C1, y, C2, RH);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
      doc.text(f[0], M + 2.5, y + 5.3);
      doc.setFont('helvetica', 'bold');
      doc.text(doc.splitTextToSize(f[1], C2 - 5)[0], M + C1 + 2.5, y + 5.3);
      y += RH;
    });
    y += 6;
  });

  parrafo([
    ['Que, mediante el presente documento, informo la '], ['RATIFICACIÓN DE MATRÍCULA', true],
    [' del/del estudiante antes mencionado(a), para continuar sus estudios en institución '],
    ['educativa ' + CONFIG.NOMBRE_IE, true],
    [' durante el año escolar ' + CONFIG.ANIO_RATIFICA + ', en el grado o grados indicados.']
  ], 11, 5.8, 4);

  parrafo([[
    'Asimismo, manifiesto mi conformidad con las disposiciones y procedimientos establecidos por la institución ' +
    'educativa para dicho proceso, y me comprometo a cumplir con las responsabilidades correspondientes como ' +
    'padre, madre o apoderado(a).'
  ]], 11, 5.8, 4);

  parrafo([[
    'Por lo expuesto, solicito se sirva registrar y considerar la ratificación de matrícula correspondiente para ' +
    'mi menor hijo(a) ya que se está cumpliendo con el plazo dado hasta el ' + CONFIG.FECHA_LIMITE + '.'
  ]], 11, 5.8, 4);

  parrafo([
    ['Remito dicha información al '], ['WhatsApp # ' + CONFIG.WHATSAPP_MOSTRAR, true],
    [' donde queda registrado fecha y hora de envío.']
  ], 11, 5.8, 6);

  parrafo([['Muchas gracias por su atención.']], 11, 5.8, 4);

  /* ---- Pie ---- */
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110, 110, 110);
  doc.text('Código de registro: ' + codigo + '   |   Completado el ' + fechaHora, M, H - 12);

  return doc;
}
