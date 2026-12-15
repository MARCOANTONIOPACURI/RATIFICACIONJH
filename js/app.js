/* Lógica del formulario: se comporta como el documento Word; al finalizar arma el PDF y abre WhatsApp. */

var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

var form = document.getElementById('form');
var btn = document.getElementById('btn');
var barra = document.getElementById('barra');
var pct = document.getElementById('pct');
var errorBox = document.getElementById('error');
var contEst = document.getElementById('estudiantes');

var resultado = null; // { blob, nombre, mensaje, codigo }

/* ---------- Textos fijos desde CONFIG ---------- */
var hoy = new Date();
var fechaTxt = CONFIG.CIUDAD + ', ' + hoy.getDate() + ' de ' + MESES[hoy.getMonth()] + ' del ' + hoy.getFullYear();
document.getElementById('fecha').textContent = fechaTxt;
document.getElementById('colegio').textContent = CONFIG.COLEGIO;
document.getElementById('director').textContent = CONFIG.DIRECTOR;
document.getElementById('logo').src = 'data:image/jpeg;base64,' + LOGO_B64;
document.getElementById('limite').textContent = CONFIG.FECHA_LIMITE;
document.getElementById('waNum').textContent = CONFIG.WHATSAPP_MOSTRAR;
document.querySelectorAll('.anio2').forEach(function (e) { e.textContent = CONFIG.ANIO_RATIFICA; });

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* ---------- Estudiantes ---------- */
function opciones() {
  return '<option value="">Elija…</option>' +
    CONFIG.GRADOS.map(function (g) { return '<option>' + g + '</option>'; }).join('');
}

function agregarEstudiante() {
  if (contEst.children.length >= CONFIG.MAX_ESTUDIANTES) return;
  var div = document.createElement('div');
  div.className = 'est';
  div.innerHTML =
    '<table class="tabla">' +
      '<tr><th colspan="2"><span class="tit">DATOS DEL/DE LA ESTUDIANTE</span>' +
      '<button type="button" class="quitar" style="display:none">Quitar</button></th></tr>' +
      '<tr><td class="et">Nombres y apellidos</td><td><input type="text" name="estNombre" required placeholder="Nombres y apellidos"></td></tr>' +
      '<tr><td class="et">DNI</td><td><input type="text" name="estDni" required inputmode="numeric" maxlength="12" pattern="[0-9]{8,12}" placeholder="DNI"></td></tr>' +
      '<tr><td class="et">Grado actual ' + CONFIG.ANIO_ACTUAL + '</td><td><select name="gradoActual" required>' + opciones() + '</select></td></tr>' +
      '<tr><td class="et">Grado a ratificar para el año ' + CONFIG.ANIO_RATIFICA + '</td><td><select name="gradoNuevo" required>' + opciones() + '</select></td></tr>' +
    '</table>';
  contEst.appendChild(div);

  var sA = div.querySelector('[name=gradoActual]');
  var sN = div.querySelector('[name=gradoNuevo]');
  sA.addEventListener('change', function () {   // sugiere el grado siguiente (se puede cambiar)
    var i = CONFIG.GRADOS.indexOf(sA.value);
    if (i >= 0 && i < CONFIG.GRADOS.length - 1) sN.value = CONFIG.GRADOS[i + 1];
    actualizar();
  });
  div.querySelector('.quitar').addEventListener('click', function () {
    contEst.removeChild(div); renumerar(); actualizar();
  });
  renumerar(); actualizar();
}

function renumerar() {
  var h = contEst.children;
  for (var i = 0; i < h.length; i++) {
    h[i].querySelector('.tit').textContent = 'DATOS DEL/DE LA ESTUDIANTE' + (h.length > 1 ? ' ' + (i + 1) : '');
    h[i].querySelector('.quitar').style.display = h.length > 1 ? 'inline' : 'none';
  }
  document.getElementById('btnAgregar').style.display = h.length >= CONFIG.MAX_ESTUDIANTES ? 'none' : 'inline-block';
}
document.getElementById('btnAgregar').addEventListener('click', agregarEstudiante);

/* ---------- Validación y progreso ---------- */
function requeridos() { return Array.prototype.slice.call(form.querySelectorAll('[required]')); }
function valido(el) {
  if (el.type === 'checkbox') return el.checked;
  return el.value.trim() !== '' && el.checkValidity();
}
function actualizar() {
  var campos = requeridos();
  var ok = campos.filter(valido).length;
  var p = Math.round(ok / campos.length * 100);
  barra.style.width = p + '%';
  pct.textContent = p + '%';
  btn.disabled = ok !== campos.length;
}
form.addEventListener('input', actualizar);
form.addEventListener('change', actualizar);

/* ---------- Datos y mensaje ---------- */
function recoger() {
  var v = function (n) { return form.querySelector('[name=' + n + ']').value.trim(); };
  var ests = [];
  Array.prototype.forEach.call(contEst.children, function (div) {
    var g = function (n) { return div.querySelector('[name=' + n + ']').value.trim(); };
    ests.push({ nombre: g('estNombre'), dni: g('estDni'), gradoActual: g('gradoActual'), gradoNuevo: g('gradoNuevo') });
  });
  return { apNombre: v('apNombre'), apDni: v('apDni'), domicilio: v('domicilio'), parentesco: v('parentesco'), estudiantes: ests };
}

function pad(n) { return (n < 10 ? '0' : '') + n; }

function mensajeWhatsApp(d, codigo, fechaHora) {
  var l = [];
  l.push('*CONSTANCIA DE RATIFICACIÓN DE MATRÍCULA ' + CONFIG.ANIO_RATIFICA + '*');
  l.push(CONFIG.COLEGIO);
  l.push('');
  l.push('Yo, ' + d.apNombre + ', DNI ' + d.apDni + ', ' + d.parentesco.toLowerCase() + ', domicilio: ' + d.domicilio + '.');
  l.push('Ratifico la matrícula ' + CONFIG.ANIO_RATIFICA + ' de:');
  d.estudiantes.forEach(function (e) {
    l.push('• ' + e.nombre + ' (DNI ' + e.dni + '): ' + e.gradoActual + ' → ' + e.gradoNuevo);
  });
  l.push('');
  l.push('Código: ' + codigo + ' | Completado el ' + fechaHora);
  l.push('Adjunto mi constancia en PDF.');
  return l.join('\n');
}

function urlWhatsApp(texto) {
  return 'https://wa.me/' + CONFIG.WHATSAPP_LINK + '?text=' + encodeURIComponent(texto);
}

function descargar(blob, nombre) {
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click();
  setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
}

/* ---------- Finalizar ---------- */
form.addEventListener('submit', function (e) {
  e.preventDefault();
  errorBox.textContent = '';
  var primero = null;
  requeridos().forEach(function (el) {
    var mal = !valido(el);
    el.classList.toggle('mal', mal);
    if (mal && !primero) primero = el;
  });
  if (primero) { primero.focus(); errorBox.textContent = 'Revise los campos marcados en rojo.'; return; }

  var d = recoger();
  var ahora = new Date();
  var fechaHora = pad(ahora.getDate()) + '/' + pad(ahora.getMonth() + 1) + '/' + ahora.getFullYear() + ' ' + pad(ahora.getHours()) + ':' + pad(ahora.getMinutes());
  var codigo = String(ahora.getFullYear()).slice(2) + pad(ahora.getMonth() + 1) + pad(ahora.getDate()) +
    pad(ahora.getHours()) + pad(ahora.getMinutes()) + pad(ahora.getSeconds()) + Math.floor(10 + Math.random() * 90);

  var doc;
  try {
    doc = crearPDF(d, fechaTxt, codigo, fechaHora);
  } catch (err) {
    errorBox.textContent = 'No se pudo generar el documento: ' + err.message;
    return;
  }
  var blob = doc.output('blob');
  var apellido = d.estudiantes[0].nombre.split(/\s+/)[0].replace(/[^A-Za-zÀ-ÿ0-9]/g, '');
  var nombre = 'RATIFICACION_DE_MATRICULA_' + (apellido || 'estudiante') + '_' + codigo + '.pdf';
  var mensaje = mensajeWhatsApp(d, codigo, fechaHora);
  resultado = { blob: blob, nombre: nombre, mensaje: mensaje, codigo: codigo };
  window.__resultado = resultado; // útil para pruebas

  // Registro opcional en Google Sheets
  if (CONFIG.WEBHOOK_URL) {
    try {
      fetch(CONFIG.WEBHOOK_URL, {
        method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ codigo: codigo, fechaHora: fechaHora, datos: d })
      });
    } catch (err2) { /* no bloquea el envío */ }
  }

  // Pantalla "Finalizado"
  form.style.display = 'none';
  document.getElementById('final').style.display = 'block';
  document.getElementById('codigo').textContent = 'Código: ' + codigo;
  document.getElementById('fechaEnvio').textContent = 'Completado el ' + fechaHora;
  document.getElementById('nombreArchivo').textContent = 'RATIFICACION_DE_MATRICULA.docx — Finalizado';
  var res = '<b>' + esc(d.apNombre) + '</b><br>';
  d.estudiantes.forEach(function (s) {
    res += '• ' + esc(s.nombre) + ': ' + esc(s.gradoActual) + ' → <b>' + esc(s.gradoNuevo) + '</b><br>';
  });
  document.getElementById('resumen').innerHTML = res;
  document.getElementById('btnWa').href = urlWhatsApp(mensaje);

  var puedeCompartir = false;
  try {
    var f = new File([blob], nombre, { type: 'application/pdf' });
    puedeCompartir = !!(navigator.canShare && navigator.canShare({ files: [f] }));
  } catch (err3) {}
  document.getElementById('btnCompartir').style.display = puedeCompartir ? 'inline-block' : 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  var paso = document.getElementById('textoPaso');
  if (puedeCompartir) {
    // Celular: se abre el menú de compartir con el PDF ya adjunto -> elegir WhatsApp -> elegir al director
    paso.innerHTML = '<b>Último paso:</b> se abrió el menú para enviar el PDF. Elija <b>WhatsApp</b>, luego el contacto del director (<b>' +
      CONFIG.WHATSAPP_MOSTRAR + '</b>) y toque <b>Enviar</b>.<br><span style="font-size:13px">Si no se abrió, toque el botón verde.</span>';
    compartirPDF();
  } else {
    // Computadora u otro equipo: se descarga el PDF y se abre el chat del director para adjuntarlo
    descargar(blob, nombre);
    paso.innerHTML = '<b>Último paso:</b> se descargó el PDF y se abrió el chat de WhatsApp del director (<b>' +
      CONFIG.WHATSAPP_MOSTRAR + '</b>). Adjunte el PDF descargado (clip 📎 → Documento) y toque <b>Enviar</b>.';
    window.open(urlWhatsApp(mensaje), '_blank');
  }
});

function compartirPDF() {
  if (!resultado) return;
  var f = new File([resultado.blob], resultado.nombre, { type: 'application/pdf' });
  return navigator.share({ files: [f], text: resultado.mensaje, title: 'Ratificación de matrícula ' + CONFIG.ANIO_RATIFICA })
    .catch(function () { /* el usuario canceló: puede volver a tocar el botón */ });
}

document.getElementById('btnPdf').addEventListener('click', function () {
  if (resultado) descargar(resultado.blob, resultado.nombre);
});

document.getElementById('btnCompartir').addEventListener('click', compartirPDF);

agregarEstudiante();
