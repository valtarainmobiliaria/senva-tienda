// Correos de cada pedido de la web: confirmación al cliente y aviso a SENVA.
// Si la hoja tiene una pestaña "Pedidos", además apunta el pedido en ella.
//
// Instalación (una vez, con la cuenta de Google de SENVA, para que los correos salgan de ella):
//   1. script.google.com > Nuevo proyecto > pegar este archivo entero.
//   2. Configuración del proyecto (rueda) > Propiedades del script > Añadir:
//        TOKEN = una contraseña larga inventada (la misma que el secreto AVISO_TOKEN de Cloudflare)
//        CORREO = el correo donde quieres recibir los avisos de pedido
//      (así la contraseña no queda escrita en el código)
//   3. Implementar > Nueva implementación > Tipo: Aplicación web.
//      Ejecutar como: yo. Quién tiene acceso: cualquier usuario. Autorizar los permisos.
//   4. Copiar la URL que termina en /exec: es el AVISO_URL del servidor de pagos.

const MARCA = "SENVA Studios";
const WEB = { kids: "https://senvakids.com", tienda: "https://senvastudios.com" };

function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  const d = JSON.parse(e.postData.contents);
  if (!props.getProperty("TOKEN") || d.token !== props.getProperty("TOKEN")) return ContentService.createTextOutput("no");
  const p = d.pedido;
  apuntarEnHoja(p);
  avisarASenva(p, props.getProperty("CORREO"));
  if (p.estado === "pagado" || p.estado === "bizum-pendiente") confirmarAlCliente(p, props.getProperty("CORREO"));
  return ContentService.createTextOutput("ok");
}

const eur = (c) => (c / 100).toFixed(2).replace(".", ",") + " €";
const lineaDe = (i) => i.uds + " × " + i.nombre + (i.texto ? " (" + i.texto + ")" : i.color ? " (" + i.color + ")" : "") + " · " + eur(i.centimos * i.uds);
const direccion = (c) => c.nombre + "\n" + c.direccion + "\n" + c.cp + " " + c.ciudad + " (" + c.provincia + ")";

function confirmarAlCliente(p, responderA) {
  const c = p.cliente, web = WEB[p.origen] || WEB.tienda;
  const bizum = p.estado === "bizum-pendiente";
  const pago = bizum
    ? "Has elegido pagar con Bizum. En un plazo máximo de 24 horas laborables te enviaremos una solicitud de pago de " + eur(p.total) +
      " al teléfono " + c.telefono + ". Empezaremos a fabricar tu pedido en cuanto la aceptes."
    : "Hemos recibido tu pago de " + eur(p.total) + ". Ya estamos preparando tu pedido.";
  const texto = [
    "Hola, " + c.nombre.split(" ")[0] + ":",
    "",
    "Gracias por tu compra en " + MARCA + ". Este es el resumen de tu pedido nº " + p.numero + ".",
    "",
    pago,
    "",
    "PRODUCTOS",
    p.items.map(lineaDe).join("\n"),
    "Envío: " + (p.envio ? eur(p.envio) : "gratis"),
    "Total (IVA incluido): " + eur(p.total),
    "",
    "DIRECCIÓN DE ENVÍO",
    direccion(c),
    c.notas ? "\nTus notas: " + c.notas : "",
    "",
    "Cada pieza se fabrica por encargo en nuestro taller de Valladolid. Cuando la enviemos te escribiremos con el número de seguimiento.",
    "",
    "Si ves algún error en los datos o en la personalización, responde a este correo lo antes posible, antes de que empecemos a fabricar.",
    "",
    "Un saludo,",
    "El equipo de " + MARCA,
    web,
  ].join("\n");
  MailApp.sendEmail({ to: c.email, subject: "Tu pedido " + p.numero + " en " + MARCA, body: texto, name: MARCA, replyTo: responderA || "" });
}

function avisarASenva(p, correo) {
  if (!correo) return;
  const c = p.cliente;
  const estado = { "pagado": "PAGADO", "bizum-pendiente": "BIZUM PENDIENTE: enviar solicitud de " + eur(p.total) + " al " + c.telefono + " en menos de 24 h laborables",
                   "revisar-importe": "REVISAR IMPORTE en Stripe antes de fabricar", "rechazado": "PAGO FALLIDO: no fabricar" }[p.estado] || p.estado.toUpperCase();
  const texto = [
    estado, "",
    p.items.map(lineaDe).join("\n"),
    "Envío: " + (p.envio ? eur(p.envio) : "gratis"),
    "Total: " + eur(p.total) + " (" + (p.metodo || "tarjeta") + ", web " + (p.origen || "tienda") + ")",
    "", "ENVIAR A", direccion(c), "Tel. " + c.telefono + " · " + c.email,
    c.notas ? "\nNotas: " + c.notas : "",
  ].join("\n");
  MailApp.sendEmail({ to: correo, subject: "Pedido " + p.numero + " · " + eur(p.total) + " · " + estado.split(":")[0], body: texto, name: "Tienda " + MARCA, replyTo: c.email });
}

function apuntarEnHoja(p) {
  const libro = SpreadsheetApp.getActiveSpreadsheet && SpreadsheetApp.getActiveSpreadsheet();
  const hoja = libro && libro.getSheetByName("Pedidos");
  if (!hoja) return;
  const c = p.cliente;
  const colA = hoja.getRange("A:A").getValues();
  let fila = 2; while (fila <= colA.length && colA[fila - 1][0] !== "") fila++;
  const envio = "Envía a: " + c.nombre + ", " + c.direccion + ", " + c.cp + " " + c.ciudad + " (" + c.provincia + "). Tel. " + c.telefono + ", " + c.email;
  const filas = p.items.map(function (i, n) {
    return [new Date(), "Web " + (p.origen || "tienda"), i.ref, i.uds, i.centimos * i.uds / 100, n === 0 ? p.envio / 100 : 0, "", "Pendiente",
            "Pedido " + p.numero + (p.estado !== "pagado" ? " [" + p.estado.toUpperCase() + "]" : "") + ". " + (i.texto || i.color || "") + ". " + envio + (c.notas ? ". Notas: " + c.notas : "")];
  });
  hoja.getRange(fila, 1, filas.length, 9).setValues(filas);
}
