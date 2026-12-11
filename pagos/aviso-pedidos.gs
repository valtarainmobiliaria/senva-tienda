// Correos de cada pedido de la web: confirmación al cliente y aviso a SENVA.
// Si la hoja tiene una pestaña "Pedidos", además apunta el pedido en ella.
//
// Cada vez que cambie este código: Implementar > Gestionar implementaciones > lápiz > Versión: Nueva versión > Implementar.
//
// Instalación (una vez, con la cuenta de Google de SENVA, para que los correos salgan de ella):
//   1. script.google.com > Nuevo proyecto > pegar este archivo entero.
//   2. Configuración del proyecto (rueda) > Propiedades del script > Añadir:
//        TOKEN = una contraseña larga inventada (la misma que el secreto AVISO_TOKEN de Cloudflare)
//        CORREO = el correo donde quieres recibir los avisos de pedido
//        NOMBRE_FISCAL = tu nombre y apellidos (o los del titular)       } datos que salen en la factura;
//        NIF = tu NIF                                                    } van aquí y no en el código,
//        DIRECCION_FISCAL = tu domicilio fiscal completo                 } que es público
//        SERIE = la serie de facturas de la web que diga el gestor (por defecto "W")
//      (así la contraseña y tus datos no quedan escritos en el código)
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
  // Stripe puede repetir el aviso de un mismo pago: solo se procesa una vez por estado.
  const visto = "VISTO_" + p.numero + "_" + p.estado;
  if (props.getProperty(visto)) return ContentService.createTextOutput("ok");
  props.setProperty(visto, "1");
  apuntarEnHoja(p);
  if (p.estado === "bizum-pendiente") props.setProperty("BIZUM_" + p.numero, JSON.stringify(p)); // para facturarlo al cobrarlo
  if (p.estado === "pagado" || p.estado === "bizum-pendiente") {
    const factura = p.estado === "pagado" ? emitirFactura(p, props) : null;
    confirmarAlCliente(p, props.getProperty("CORREO"), factura);
    avisarASenva(p, props.getProperty("CORREO"), factura);
  } else avisarASenva(p, props.getProperty("CORREO"), null);
  return ContentService.createTextOutput("ok");
}

const eur = (c) => (c / 100).toFixed(2).replace(".", ",") + " €";
const lineaDe = (i) => i.uds + " × " + i.nombre + (i.texto ? " (" + i.texto + ")" : i.color ? " (" + i.color + ")" : "") + " · " + eur(i.centimos * i.uds);
const direccion = (c) => c.nombre + "\n" + c.direccion + "\n" + c.cp + " " + c.ciudad + " (" + c.provincia + ")";

function confirmarAlCliente(p, responderA, factura) {
  const c = p.cliente, web = WEB[p.origen] || WEB.tienda;
  const bizum = p.estado === "bizum-pendiente";
  const pago = bizum
    ? "Has elegido pagar con Bizum. En un plazo máximo de 24 horas laborables te enviaremos una solicitud de pago de " + eur(p.total) +
      " al teléfono " + c.telefono + ". Empezaremos a fabricar tu pedido en cuanto la aceptes."
    : "Hemos recibido tu pago de " + eur(p.total) + ". Ya estamos preparando tu pedido.";
  const cierre = [
    "Cada pieza se fabrica por encargo en nuestro taller de Valladolid. Cuando la enviemos te escribiremos con el número de seguimiento.",
    factura ? "Te adjuntamos la factura " + factura.numero + " en PDF." : "",
    "Si ves algún error en los datos o en la personalización, responde a este correo lo antes posible, antes de que empecemos a fabricar.",
  ].filter(String);
  const texto = [
    "Hola, " + c.nombre.split(" ")[0] + ":", "",
    "Gracias por tu compra en " + MARCA + ". Este es el resumen de tu pedido nº " + p.numero + ".", "",
    pago, "",
    "PRODUCTOS", p.items.map(lineaDe).join("\n"),
    "Envío: " + (p.envio ? eur(p.envio) : "gratis"),
    "Total (IVA incluido): " + eur(p.total), "",
    "DIRECCIÓN DE ENVÍO", direccion(c), c.notas ? "\nTus notas: " + c.notas : "", "",
    cierre.join("\n\n"), "",
    "Un saludo,", "El equipo de " + MARCA, web,
  ].join("\n");
  const correo = { to: c.email, subject: (bizum ? "Hemos recibido tu pedido " : "Pedido confirmado ") + p.numero + " · " + MARCA,
                   body: texto, htmlBody: correoHtml(p, bizum, pago, cierre, web), name: MARCA, replyTo: responderA || "" };
  if (factura) correo.attachments = [factura.pdf];
  MailApp.sendEmail(correo);
}

// ---------- Diseño del correo al cliente (colores de cada marca) ----------
const TEMAS = {
  tienda: { fondo: "#F6F2EA", tarjeta: "#FFFFFF", tinta: "#333333", suave: "#7A7068", acento: "#682C3D", linea: "#E6DFD3",
            letra: "Lato,&quot;Helvetica Neue&quot;,Helvetica,Arial,sans-serif", titulo: "&quot;DejaVu Serif&quot;,Georgia,&quot;Times New Roman&quot;,serif", pesoTitulo: "400",
            fuentes: "Lato:wght@400;700",
            logo: '<img src="https://senvastudios.com/img/logo.png" width="180" alt="SENVA Studios" style="display:block;margin:0 auto;border:0">' },
  kids:   { fondo: "#FBF5EA", tarjeta: "#FFFDF8", tinta: "#4A4038", suave: "#7A6D62", acento: "#6F8A67", linea: "#EFE3CF",
            letra: "Nunito,&quot;Trebuchet MS&quot;,&quot;Helvetica Neue&quot;,Arial,sans-serif", titulo: "Fredoka,Nunito,&quot;Trebuchet MS&quot;,Arial,sans-serif", pesoTitulo: "600",
            fuentes: "Fredoka:wght@600&family=Nunito:wght@400;700",
            logo: '<img src="https://senvakids.com/img/logo-correo.png" width="110" alt="SENVA kids" style="display:block;margin:0 auto;border:0">' },
};

function correoHtml(p, bizum, pago, cierre, web) {
  const t = TEMAS[p.origen] || TEMAS.tienda, c = p.cliente;
  const celda = "padding:10px 0;border-bottom:1px solid " + t.linea + ";vertical-align:top;";
  const filas = p.items.map((i) =>
    "<tr><td style='" + celda + "'><b>" + esc(i.uds > 1 ? i.uds + " × " + i.nombre : i.nombre) + "</b>" +
    (i.texto ? "<br><span style='font-size:13px;color:" + t.suave + "'>" + esc(i.texto) + "</span>" : "") +
    "</td><td style='" + celda + "text-align:right;white-space:nowrap'>" + eur(i.centimos * i.uds) + "</td></tr>").join("") +
    "<tr><td style='" + celda + "color:" + t.suave + "'>Envío</td><td style='" + celda + "text-align:right;color:" + t.suave + "'>" + (p.envio ? eur(p.envio) : "Gratis") + "</td></tr>" +
    "<tr><td style='padding:14px 0 0;font-weight:bold'>Total <span style='font-weight:normal;font-size:13px;color:" + t.suave + "'>(IVA incluido)</span></td>" +
    "<td style='padding:14px 0 0;text-align:right;font-weight:bold;font-size:18px;color:" + t.acento + "'>" + eur(p.total) + "</td></tr>";
  const titulo = bizum ? "Hemos recibido tu pedido" : "¡Pedido confirmado!";
  return "<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width'>" +
    "<link href='https://fonts.googleapis.com/css2?family=" + t.fuentes + "&display=swap' rel='stylesheet'></head>" +
    "<body style='margin:0;padding:0;background:" + t.fondo + "'>" +
    "<table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='background:" + t.fondo + "'><tr><td align='center' style='padding:28px 12px'>" +
    "<table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='max-width:560px;font-family:" + t.letra + ";color:" + t.tinta + ";font-size:15px;line-height:1.55'>" +
    "<tr><td style='padding:0 0 22px'>" + t.logo + "</td></tr>" +
    "<tr><td style='background:" + t.tarjeta + ";border-radius:18px;padding:30px 28px;border:1px solid " + t.linea + "'>" +
      "<div style='font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:" + t.acento + "'>Pedido nº " + esc(p.numero) + "</div>" +
      "<h1 style='margin:6px 0 14px;font-family:" + t.titulo + ";font-weight:" + t.pesoTitulo + ";font-size:28px;line-height:1.15;color:" + t.tinta + "'>" + titulo + "</h1>" +
      "<p style='margin:0 0 6px'>Hola, " + esc(c.nombre.split(" ")[0]) + ":</p>" +
      "<p style='margin:0 0 20px'>Gracias por tu compra. " + esc(pago) + "</p>" +
      "<table role='presentation' width='100%' cellpadding='0' cellspacing='0' style='font-size:15px'>" + filas + "</table>" +
      "<div style='margin:24px 0 0;padding:16px 18px;background:" + t.fondo + ";border-radius:12px'>" +
        "<div style='font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:" + t.suave + ";margin-bottom:4px'>Dirección de envío</div>" +
        esc(direccion(c)).replace(/\n/g, "<br>") + (c.notas ? "<br><i style='color:" + t.suave + "'>Notas: " + esc(c.notas) + "</i>" : "") +
      "</div>" +
      cierre.map((x) => "<p style='margin:18px 0 0;font-size:14px;color:" + t.suave + "'>" + esc(x) + "</p>").join("") +
    "</td></tr>" +
    "<tr><td style='padding:22px 8px 0;text-align:center;font-size:13px;color:" + t.suave + "'>" +
      "Un saludo,<br>El equipo de " + MARCA + "<br><a href='" + web + "' style='color:" + t.acento + "'>" + web.replace("https://", "") + "</a></td></tr>" +
    "</table></td></tr></table></body></html>";
}

function avisarASenva(p, correo, factura) {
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
    factura ? "\nFactura " + factura.numero + " adjunta (copia guardada en Drive, carpeta «" + CARPETA + "»)." : "",
    p.estado === "pagado" && !factura ? "\nOJO: no se ha emitido factura. Faltan NOMBRE_FISCAL, NIF o DIRECCION_FISCAL en las propiedades del script." : "",
    p.estado === "bizum-pendiente" ? "\n\nCUANDO TE PAGUE EL BIZUM, pulsa aquí y confirma (le llega al cliente su confirmación con la factura):\n" + enlaceCobro(p.numero) : "",
  ].join("\n");
  const aviso = { to: correo, subject: "Pedido " + p.numero + " · " + eur(p.total) + " · " + estado.split(":")[0], body: texto, name: "Tienda " + MARCA, replyTo: c.email };
  if (factura) aviso.attachments = [factura.pdf];
  MailApp.sendEmail(aviso);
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

// ---------- Bizum cobrado a mano ----------
// En el aviso de BIZUM PENDIENTE llega un enlace. Al pulsarlo se abre una página para confirmar el cobro;
// al confirmar, el cliente recibe la confirmación con la factura y tú una copia.
// El enlace lleva una firma hecha con TOKEN: nadie puede fabricar uno sin conocer la contraseña.
function firmaCobro(numero) {
  const firma = Utilities.computeHmacSha256Signature("cobrar:" + numero, PropertiesService.getScriptProperties().getProperty("TOKEN"));
  return Utilities.base64EncodeWebSafe(firma).replace(/=+$/, "").slice(0, 24);
}
function enlaceCobro(numero) {
  return ScriptApp.getService().getUrl() + "?cobrar=" + encodeURIComponent(numero) + "&firma=" + firmaCobro(numero);
}

function doGet(e) {
  const q = (e && e.parameter) || {}, numero = String(q.cobrar || "");
  if (!numero || q.firma !== firmaCobro(numero)) return pagina("Enlace no válido", "Este enlace no es correcto o está incompleto.");
  const guardado = PropertiesService.getScriptProperties().getProperty("BIZUM_" + numero);
  if (!guardado) return pagina("Pedido " + numero, "Este pedido ya estaba confirmado o no existe. No se ha hecho nada.");
  const p = JSON.parse(guardado);
  if (q.ok !== "1") {
    return pagina("¿Has cobrado el Bizum?", "Pedido " + numero + " · <b>" + eur(p.total) + "</b> · " + esc(p.cliente.nombre) + " (" + esc(p.cliente.telefono) + ")" +
      "<br><br>Confirma solo si el dinero ya está en tu cuenta. Al confirmar, el cliente recibe la confirmación del pedido con su factura." +
      "<br><br><a href='" + enlaceCobro(numero) + "&ok=1' target='_top' style='display:inline-block;background:#682C3D;color:#fff;padding:14px 22px;border-radius:999px;text-decoration:none;font-weight:bold'>Sí, ya he cobrado " + eur(p.total) + "</a>");
  }
  try {
    const r = cobrarBizum(numero);
    return pagina("Pedido " + numero + " confirmado", r.factura ? "Factura <b>" + r.factura + "</b> enviada al cliente y a tu correo. Ya puedes fabricarlo."
      : "Confirmación enviada al cliente, <b>pero sin factura</b>: faltan NOMBRE_FISCAL, NIF o DIRECCION_FISCAL en las propiedades del script.");
  } catch (err) {
    return pagina("No se ha podido confirmar", "Error: " + esc(err.message) + "<br><br>Mándale esta pantalla a Claude.");
  }
}

function cobrarBizum(numero) {
  const props = PropertiesService.getScriptProperties();
  const guardado = props.getProperty("BIZUM_" + numero);
  if (!guardado) throw new Error("No encuentro el pedido Bizum «" + numero + "».");
  const p = JSON.parse(guardado); p.estado = "pagado";
  const factura = emitirFactura(p, props);
  confirmarAlCliente(p, props.getProperty("CORREO"), factura);
  avisarASenva(p, props.getProperty("CORREO"), factura);
  props.deleteProperty("BIZUM_" + numero);
  return { factura: factura ? factura.numero : "" };
}

function pagina(titulo, cuerpo) {
  return HtmlService.createHtmlOutput("<div style='font-family:Arial,sans-serif;max-width:520px;margin:40px auto;padding:0 16px;color:#333;line-height:1.5'>" +
    "<h2 style='color:#682C3D'>" + titulo + "</h2><p>" + cuerpo + "</p></div>").setTitle("SENVA · " + titulo);
}

// Alternativa desde el editor: escribe el número entre las comillas, guarda, elige «bizumCobrado» y pulsa Ejecutar.
const PEDIDO_BIZUM_COBRADO = "";
function bizumCobrado() {
  const r = cobrarBizum(PEDIDO_BIZUM_COBRADO.trim());
  Logger.log("Pedido " + PEDIDO_BIZUM_COBRADO + " confirmado" + (r.factura ? " con factura " + r.factura : " SIN factura (faltan datos fiscales)"));
}

// ---------- Factura simplificada (PDF) ----------
// Numeración correlativa por serie y año, sin huecos: SERIE-AAAA-0001. Una sola factura por pedido.
const CARPETA = "SENVA · Facturas";
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

function emitirFactura(p, props) {
  const emisor = { nombre: props.getProperty("NOMBRE_FISCAL"), nif: props.getProperty("NIF"), dir: props.getProperty("DIRECCION_FISCAL") };
  if (!emisor.nombre || !emisor.nif || !emisor.dir) return null;
  const cerrojo = LockService.getScriptLock(); cerrojo.waitLock(30000);
  try {
    let numero = props.getProperty("FACTURA_" + p.numero);
    if (!numero) {
      const ano = Utilities.formatDate(new Date(), "Europe/Madrid", "yyyy");
      const serie = props.getProperty("SERIE") || "W";
      const n = Number(props.getProperty("CONTADOR_" + serie + "_" + ano) || 0) + 1;
      props.setProperty("CONTADOR_" + serie + "_" + ano, String(n));
      numero = serie + "-" + ano + "-" + ("000" + n).slice(-4);
      props.setProperty("FACTURA_" + p.numero, numero);
    }
    const pdf = Utilities.newBlob(htmlFactura(p, emisor, numero), "text/html", "factura.html").getAs("application/pdf").setName("Factura " + numero + ".pdf");
    guardarEnDrive(pdf);
    return { numero, pdf };
  } finally { cerrojo.releaseLock(); }
}

function htmlFactura(p, emisor, numero) {
  const fecha = Utilities.formatDate(new Date(), "Europe/Madrid", "dd/MM/yyyy");
  const base = Math.round(p.total / 1.21), cuota = p.total - base;
  const filas = p.items.map((i) => "<tr><td>" + esc(i.nombre) + (i.texto ? "<br><small>" + esc(i.texto) + "</small>" : "") + "</td><td class=n>" + i.uds +
    "</td><td class=n>" + eur(i.centimos) + "</td><td class=n>" + eur(i.centimos * i.uds) + "</td></tr>").join("") +
    (p.envio ? "<tr><td>Envío</td><td class=n>1</td><td class=n>" + eur(p.envio) + "</td><td class=n>" + eur(p.envio) + "</td></tr>" : "");
  return "<html><head><meta charset='utf-8'><style>body{font-family:Arial,sans-serif;font-size:11pt;color:#222;margin:30px}h1{font-size:18pt;color:#682C3D;margin:0 0 4px}" +
    "table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border-bottom:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}.n{text-align:right;white-space:nowrap}" +
    ".tot td{border:none;padding:3px 6px}.peq{font-size:9pt;color:#666}</style></head><body>" +
    cabeceraFactura() + "<h1>Factura simplificada</h1><p><b>Nº " + esc(numero) + "</b> · Fecha de expedición y de la operación: " + fecha + "</p>" +
    "<p><b>" + esc(emisor.nombre) + "</b> (" + esc(MARCA) + ")<br>NIF: " + esc(emisor.nif) + "<br>" + esc(emisor.dir) + "</p>" +
    "<p class=peq>Pedido " + esc(p.numero) + " · Cliente: " + esc(p.cliente.nombre) + "</p>" +
    "<table><tr><th>Concepto</th><th class=n>Uds.</th><th class=n>Precio</th><th class=n>Importe</th></tr>" + filas + "</table>" +
    "<table class=tot><tr><td class=n>Base imponible</td><td class=n style='width:110px'>" + eur(base) + "</td></tr>" +
    "<tr><td class=n>IVA 21 %</td><td class=n>" + eur(cuota) + "</td></tr>" +
    "<tr><td class=n><b>Total (IVA incluido)</b></td><td class=n><b>" + eur(p.total) + "</b></td></tr></table>" +
    "<p class=peq>Pagado con " + esc(p.metodo === "bizum" ? "Bizum" : "tarjeta") + ".</p></body></html>";
}

// Logo de SENVA en la factura (si no se puede descargar, va el nombre en texto)
function cabeceraFactura() {
  try {
    const png = UrlFetchApp.fetch("https://senvastudios.com/img/logo.png").getBlob().getBytes();
    return "<div style='margin-bottom:22px'><img src='data:image/png;base64," + Utilities.base64Encode(png) + "' style='width:170px'></div>";
  } catch (e) {
    return "<div style='margin-bottom:22px;font:300 22px Arial,sans-serif;letter-spacing:.3em;color:#333'>SENVA <span style='font-size:9pt;letter-spacing:.2em'>STUDIOS</span></div>";
  }
}

function guardarEnDrive(pdf) {
  const it = DriveApp.getFoldersByName(CARPETA);
  (it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA)).createFile(pdf);
}
