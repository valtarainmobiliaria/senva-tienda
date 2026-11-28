// Apunta cada pedido pagado en la pestaña "Pedidos" de la hoja de control y te manda un correo.
// Instalación: en la hoja, Extensiones > Apps Script, pegar este archivo, poner TOKEN y CORREO,
// y Implementar > Nueva implementación > Aplicación web (ejecutar como: yo; acceso: cualquier usuario).
// La dirección que da es el AVISO_URL del servidor de pagos.
const TOKEN = "LA-MISMA-CONTRASEÑA-LARGA-QUE-AVISO_TOKEN";
const CORREO = "TU-CORREO";

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.token !== TOKEN) return ContentService.createTextOutput("no");
  const p = d.pedido, c = p.cliente;
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Pedidos");
  // Primera fila libre de la columna A (las columnas J a N llevan fórmulas y no se tocan).
  const colA = hoja.getRange("A:A").getValues();
  let fila = 2; while (fila <= colA.length && colA[fila - 1][0] !== "") fila++;
  const envio = "Envía a: " + c.nombre + ", " + c.direccion + ", " + c.cp + " " + c.ciudad + " (" + c.provincia + "). Tel. " + c.telefono + ", " + c.email;
  const filas = p.items.map(function (i, n) {
    const detalle = [i.color ? "Color " + i.color : "", i.texto ? 'Texto "' + i.texto + '"' : ""].filter(String).join(", ");
    return [new Date(), "Web propia", i.ref, i.uds, i.centimos * i.uds / 100, n === 0 ? p.envio / 100 : 0, "", "Pendiente",
            "Pedido " + p.numero + (p.estado !== "pagado" ? " [" + p.estado.toUpperCase() + "]" : "") + ". " + detalle + ". " + envio + (c.notas ? ". Notas: " + c.notas : "")];
  });
  hoja.getRange(fila, 1, filas.length, 9).setValues(filas);
  const lineas = p.items.map(function (i) { return i.uds + " x " + i.nombre + " (" + i.ref + ")" + (i.color ? ", color " + i.color : "") + (i.texto ? ', texto "' + i.texto + '"' : ""); }).join("\n");
  MailApp.sendEmail(CORREO, "Pedido nuevo " + p.numero + " · " + (p.total / 100).toFixed(2) + " €",
    lineas + "\n\nTotal: " + (p.total / 100).toFixed(2) + " € (" + p.metodo + ", estado: " + p.estado + ")\n\n" + envio + (c.notas ? "\nNotas: " + c.notas : ""));
  return ContentService.createTextOutput("ok");
}
