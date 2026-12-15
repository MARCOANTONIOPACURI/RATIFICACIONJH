/**
 * OPCIONAL — guarda cada constancia en una hoja de Google Sheets.
 *
 * 1) Cree una hoja de Google Sheets nueva.
 * 2) Extensiones > Apps Script. Borre lo que haya y pegue este archivo.
 * 3) Implementar > Nueva implementación > Aplicación web
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona
 * 4) Copie la URL que termina en /exec y péguela en js/config.js (WEBHOOK_URL).
 */

const HOJA = 'Ratificaciones';
const COLUMNAS = [
  'Fecha y hora', 'Código',
  'Apoderado - Nombres y apellidos', 'Apoderado - DNI', 'Domicilio', 'Parentesco',
  'Estudiante - Nombres y apellidos', 'Estudiante - DNI', 'Grado actual', 'Grado a ratificar'
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const p = JSON.parse(e.postData.contents);
    const d = p.datos;
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let hoja = ss.getSheetByName(HOJA);
    if (!hoja) {
      hoja = ss.insertSheet(HOJA);
      hoja.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS])
        .setFontWeight('bold').setBackground('#dbe5f7');
      hoja.setFrozenRows(1);
    }
    const filas = d.estudiantes.map(function (s) {
      return [p.fechaHora, p.codigo, d.apNombre, d.apDni, d.domicilio, d.parentesco,
              s.nombre, s.dni, s.gradoActual, s.gradoNuevo];
    });
    const inicio = hoja.getLastRow() + 1;
    hoja.getRange(inicio, 4, filas.length, 1).setNumberFormat('@');
    hoja.getRange(inicio, 8, filas.length, 1).setNumberFormat('@');
    hoja.getRange(inicio, 1, filas.length, COLUMNAS.length).setValues(filas);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
