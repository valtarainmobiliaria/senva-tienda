// Pruebas del servidor de pagos sin tocar el banco: npm test
import assert from "node:assert/strict";
import nodeCrypto from "node:crypto";
import { readFileSync } from "node:fs";
import worker, { construirPedido, validarCliente, nuevoNumeroPedido, claveDePedido, firmar, firmasIguales, camposStripe, firmaStripeValida, origenesPermitidos } from "./worker.js";

// Catálogo fijo para las pruebas: así no dependen de lo que haya en la tienda en cada momento.
const cat = { tienda: { envio: 4.5, envioGratisDesde: 40 }, productos: [
  { ref: "EJ-01", nombre: "Producto de ejemplo 1", precio: 14.9, colores: ["Blanco", "Negro", "Rosa palo"], personalizable: true, maxLetras: 12 },
  { ref: "EJ-02", nombre: "Producto de ejemplo 2", precio: 24.9, colores: ["Blanco", "Terracota", "Verde salvia"], personalizable: false },
  { ref: "EJ-03", nombre: "Prototipo", precio: 50, colores: ["Blanco"], disponible: false } ] };
assert.throws(() => construirPedido(cat, [{ ref: "EJ-03", color: "Blanco", uds: 1 }]), e => e.message.includes("todavía no está a la venta"));
// Y el catálogo real tiene que ser válido para el servidor.
const real = JSON.parse(readFileSync(new URL("../catalogo.json", import.meta.url)));
for (const p of real.productos) {
  assert.ok(p.ref && p.nombre && p.precio > 0 && p.categoria, "producto incompleto: " + p.ref);
  assert.ok(Object.keys(real.tienda.colores).length && (p.colores || []).every(c => real.tienda.colores[c]), "color sin definir en " + p.ref);
  const datosEj = Object.fromEntries((p.campos || []).map(c => [c.id, c.tipo === "texto" ? "A" : c.defecto]));
  for (const c of p.campos || []) if (c.tipo === "color") assert.ok(real.tienda.coloresKids[c.defecto], "color por defecto sin definir en " + p.ref);
  if (p.disponible !== false) construirPedido(real, [{ ref: p.ref, color: (p.colores || [])[0], texto: p.personalizable ? "A" : "", datos: datosEj, uds: 1 }]);
}
assert.equal(new Set(real.productos.map(p => p.ref)).size, real.productos.length, "referencias repetidas en el catálogo");
const CLAVE = "sq7HjrUOBfKmC576ILgskD5srU870gJ7"; // clave pública del entorno de pruebas de Redsys
const cliente = { nombre: "Marta Pérez", email: "marta@example.com", telefono: "600 000 000", direccion: "Calle Mayor 1, 2ºB", cp: "47001", ciudad: "Valladolid", provincia: "Valladolid" };
const falla = (fn, trozo) => assert.throws(fn, e => e.message.includes(trozo), "debería fallar con: " + trozo);

// --- cesta: los precios salen del catálogo aunque el navegador mande otros
let p = construirPedido(cat, [{ ref: "EJ-01", color: "Blanco", texto: "Marta", uds: 1, precio: 0.01 }, { ref: "EJ-02", color: "Blanco", uds: 1 }]);
assert.deepEqual([p.subtotal, p.envio, p.total], [3980, 450, 4430]);
p = construirPedido(cat, [{ ref: "EJ-02", color: "Terracota", uds: 2 }]);
assert.deepEqual([p.subtotal, p.envio, p.total], [4980, 0, 4980]);
falla(() => construirPedido(cat, []), "vacía");
falla(() => construirPedido(cat, [{ ref: "NO-EXISTE", uds: 1 }]), "no disponible");
for (const uds of [0, -3, 1.5, 21, "x"]) falla(() => construirPedido(cat, [{ ref: "EJ-02", color: "Blanco", uds }]), "Cantidad");
falla(() => construirPedido(cat, [{ ref: "EJ-02", color: "Fucsia", uds: 1 }]), "Color");
falla(() => construirPedido(cat, [{ ref: "EJ-01", color: "Blanco", texto: " ", uds: 1 }]), "Falta el texto");
falla(() => construirPedido(cat, [{ ref: "EJ-01", color: "Blanco", texto: "x".repeat(13), uds: 1 }]), "demasiado largo");

// --- piezas con varios campos (línea Kids): se validan contra el catálogo y la guirnalda se cobra por letra
const kids = { tienda: { envio: 4.5, envioGratisDesde: 60, coloresKids: { Salvia: "#9bb092", Crema: "#f4ead6" } }, productos: [
  { ref: "K-1", nombre: "Estrella", precio: 19, campos: [{ id: "nombre", nombre: "Nombre", tipo: "texto", max: 9, obligatorio: true }, { id: "color", nombre: "Color", tipo: "color" }, { id: "nota", nombre: "Nota", tipo: "texto", max: 5 }] },
  { ref: "K-2", nombre: "Guirnalda", precio: 9, precioLetra: 3, campos: [{ id: "nombre", nombre: "Nombre", tipo: "texto", max: 10, obligatorio: true }, { id: "remate", nombre: "Remate", tipo: "opcion", valores: ["Bolas", "Osito"] }] } ] };
p = construirPedido(kids, [{ ref: "K-1", uds: 1, datos: { nombre: "  Lucía ", color: "Salvia", otra: "x" } }]);
assert.deepEqual(p.items[0].datos, { nombre: "Lucía", color: "Salvia" });
assert.equal(p.items[0].texto, "Nombre: Lucía · Color: Salvia");
assert.equal(p.total, 1900 + 450);
p = construirPedido(kids, [{ ref: "K-2", uds: 2, datos: { nombre: "Ana Mª", remate: "Osito" } }]);
assert.equal(p.items[0].centimos, 900 + 5 * 300);
assert.equal(p.total, 2 * 2400 + 450);
falla(() => construirPedido(kids, [{ ref: "K-1", uds: 1, datos: { color: "Salvia" } }]), "Falta «Nombre»");
falla(() => construirPedido(kids, [{ ref: "K-1", uds: 1 }]), "Falta «Nombre»");
falla(() => construirPedido(kids, [{ ref: "K-1", uds: 1, datos: { nombre: "x".repeat(10), color: "Salvia" } }]), "demasiado largo");
falla(() => construirPedido(kids, [{ ref: "K-1", uds: 1, datos: { nombre: "Leo", color: "Fucsia" } }]), "Elige «Color»");
falla(() => construirPedido(kids, [{ ref: "K-2", uds: 1, datos: { nombre: "Leo", remate: "Dragón" } }]), "Elige «Remate»");
assert.equal(construirPedido(kids, [{ ref: "K-1", uds: 1, datos: { nombre: "<b>Leo</b>", color: "Crema" } }]).items[0].datos.nombre, "bLeo/b");

// --- datos del cliente
assert.equal(validarCliente(cliente).cp, "47001");
falla(() => validarCliente({ ...cliente, email: "sin-arroba" }), "correo");
falla(() => validarCliente({ ...cliente, telefono: "abc123456" }), "teléfono");
falla(() => validarCliente({ ...cliente, cp: "4700" }), "código postal");
falla(() => validarCliente({ ...cliente, cp: "35001" }), "Canarias");
falla(() => validarCliente({ ...cliente, direccion: "" }), "dirección");

// --- número de pedido con el formato que exige Redsys
for (let i = 0; i < 200; i++) assert.match(nuevoNumeroPedido(), /^[0-9]{4}[A-Z0-9]{8}$/);

// --- firma: nuestra implementación contra la criptografía de Node, con pedidos y parámetros al azar
function firmaReferencia(claveB64, pedido, params) {
  const datos = Buffer.from(pedido); const bloque = Buffer.alloc(Math.ceil(datos.length / 8) * 8); datos.copy(bloque);
  const c = nodeCrypto.createCipheriv("des-ede3-cbc", Buffer.from(claveB64, "base64"), Buffer.alloc(8)); c.setAutoPadding(false);
  const k = Buffer.concat([c.update(bloque), c.final()]);
  return nodeCrypto.createHmac("sha256", k).update(params).digest("base64");
}
for (let i = 0; i < 300; i++) {
  const pedido = nuevoNumeroPedido().slice(0, 4 + (i % 9));
  const clave = i % 2 ? CLAVE : nodeCrypto.randomBytes(24).toString("base64");
  const params = nodeCrypto.randomBytes(40 + i).toString("base64");
  assert.equal(await firmar(clave, pedido, params), firmaReferencia(clave, pedido, params));
}
assert.equal(claveDePedido(CLAVE, "1234ABCD5678").length, 16);
assert.ok(firmasIguales("ab+/cd==", "ab-_cd")); assert.ok(!firmasIguales("abcd", "abce")); assert.ok(!firmasIguales("", ""));

// --- recorrido completo con almacén y aviso simulados
const kv = new Map(); const avisos = [];
const env = { TIENDA_URL: "https://tienda.example", PASARELA: "redsys", REDSYS_URL: "https://sis-t.redsys.es:25443/sis/realizarPago", REDSYS_COMERCIO: "999008881", REDSYS_TERMINAL: "1",
  REDSYS_CLAVE: CLAVE, AVISO_URL: "https://aviso.example/", AVISO_TOKEN: "secreto",
  PEDIDOS: { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } };
globalThis.fetch = async (url, opt) => {
  if (String(url).endsWith("/catalogo.json")) return new Response(JSON.stringify(cat));
  if (String(url) === env.AVISO_URL) { avisos.push(JSON.parse(opt.body)); return new Response("ok"); }
  throw new Error("llamada inesperada a " + url);
};
const pide = (ruta, body) => worker.fetch(new Request("https://pagos.example" + ruta, { method: "POST", body: JSON.stringify(body) }), env);
const cesta = [{ ref: "EJ-01", color: "Negro", texto: "Marta", uds: 2, precio: 0.01 }];

let r = await pide("/pedido", { lineas: cesta, cliente, metodo: "bizum" });
assert.equal(r.status, 400, "sin aceptar condiciones no hay pedido");
r = await pide("/pedido", { lineas: cesta, cliente: { ...cliente, cp: "x" }, acepta: true }); assert.equal(r.status, 400);
assert.equal(kv.size, 0, "un pedido inválido no se guarda");

r = await pide("/pedido", { lineas: cesta, cliente, metodo: "bizum", acepta: true });
assert.equal(r.status, 200); assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://tienda.example");
const f = await r.json(); assert.equal(f.accion, env.REDSYS_URL); assert.equal(f.campos.Ds_SignatureVersion, "HMAC_SHA256_V1");
const enviado = JSON.parse(Buffer.from(f.campos.Ds_MerchantParameters, "base64").toString());
assert.equal(enviado.DS_MERCHANT_AMOUNT, "3430", "2 x 14,90 + 4,50 de envío, en céntimos");
assert.equal(enviado.DS_MERCHANT_PAYMETHODS, "z"); assert.equal(enviado.DS_MERCHANT_MERCHANTURL, "https://pagos.example/notificacion");
const numero = enviado.DS_MERCHANT_ORDER;
assert.equal(f.campos.Ds_Signature, firmaReferencia(CLAVE, numero, f.campos.Ds_MerchantParameters));
assert.equal(JSON.parse(kv.get("pedido:" + numero)).estado, "pendiente");

// notificaciones del banco
const notifica = (datos, clave = CLAVE, firmaForzada) => {
  const params = Buffer.from(encodeURIComponent(JSON.stringify(datos))).toString("base64");
  const firma = firmaForzada ?? firmaReferencia(clave, datos.Ds_Order, params).replace(/\+/g, "-").replace(/\//g, "_");
  return worker.fetch(new Request("https://pagos.example/notificacion", { method: "POST", body: new URLSearchParams({ Ds_SignatureVersion: "HMAC_SHA256_V1", Ds_MerchantParameters: params, Ds_Signature: firma }) }), env);
};
const ok = { Ds_Order: numero, Ds_Amount: "3430", Ds_Currency: "978", Ds_Response: "0000", Ds_AuthorisationCode: "123456" };
assert.equal((await notifica(ok, nodeCrypto.randomBytes(24).toString("base64"))).status, 403, "firma con otra clave: rechazada");
assert.equal((await notifica(ok, CLAVE, "")).status, 403, "sin firma: rechazada");
assert.equal(JSON.parse(kv.get("pedido:" + numero)).estado, "pendiente", "una notificación falsa no marca el pedido");
assert.equal((await notifica({ ...ok, Ds_Order: "9999ZZZZ" })).status, 404);

// pago denegado en otro pedido
r = await pide("/pedido", { lineas: cesta, cliente, acepta: true }); const f2 = await r.json();
const e2 = JSON.parse(Buffer.from(f2.campos.Ds_MerchantParameters, "base64").toString()); assert.equal(e2.DS_MERCHANT_PAYMETHODS, undefined);
await notifica({ ...ok, Ds_Order: e2.DS_MERCHANT_ORDER, Ds_Response: "0190" });
assert.equal(JSON.parse(kv.get("pedido:" + e2.DS_MERCHANT_ORDER)).estado, "rechazado"); assert.equal(avisos.length, 0);
// importe que no cuadra: no se da por pagado
r = await pide("/pedido", { lineas: cesta, cliente, acepta: true }); const e3 = JSON.parse(Buffer.from((await r.json()).campos.Ds_MerchantParameters, "base64").toString());
await notifica({ ...ok, Ds_Order: e3.DS_MERCHANT_ORDER, Ds_Amount: "100" });
assert.equal(JSON.parse(kv.get("pedido:" + e3.DS_MERCHANT_ORDER)).estado, "revisar-importe");
avisos.length = 0;

// pago correcto, y aviso repetido del banco
assert.equal(await (await notifica(ok)).text(), "OK");
const final = JSON.parse(kv.get("pedido:" + numero));
assert.equal(final.estado, "pagado"); assert.equal(final.avisado, true); assert.equal(avisos.length, 1);
assert.equal(avisos[0].token, "secreto"); assert.equal(avisos[0].pedido.cliente.cp, "47001"); assert.equal(avisos[0].pedido.items[0].texto, "Marta");
await notifica(ok); assert.equal(avisos.length, 1, "un aviso repetido no duplica el pedido");

// --- Stripe: sesión de pago con importes del servidor, Bizum a mano y webhook firmado
const WH = "whsec_prueba";
const envS = { ...env, PASARELA: "stripe", STRIPE_CLAVE: "sk_test_x", STRIPE_WEBHOOK_SECRET: WH };
delete envS.REDSYS_CLAVE;
const sesiones = [];
const enStripe = {}; // lo que devolvería Stripe al consultar cada sesión
globalThis.fetch = async (url, opt) => {
  if (String(url).endsWith("/catalogo.json")) return new Response(JSON.stringify(cat));
  if (String(url) === env.AVISO_URL) { avisos.push(JSON.parse(opt.body)); return new Response("ok"); }
  if (String(url) === "https://api.stripe.com/v1/checkout/sessions") {
    assert.equal(opt.headers.Authorization, "Bearer sk_test_x"); assert.equal(opt.headers["Stripe-Version"], "2026-11-18.endive");
    const c = new URLSearchParams(opt.body.toString()); sesiones.push(c);
    return new Response(JSON.stringify({ id: "cs_test_" + sesiones.length, url: "https://checkout.stripe.com/c/pay/cs_test_" + sesiones.length }));
  }
  const m = String(url).match(/^https:\/\/api\.stripe\.com\/v1\/checkout\/sessions\/(cs_\w+)$/);
  if (m) { assert.equal(opt.headers["Stripe-Version"], "2026-11-18.endive"); return enStripe[m[1]] ? new Response(JSON.stringify(enStripe[m[1]])) : new Response("{}", { status: 404 }); }
  throw new Error("llamada inesperada a " + url);
};
const pideS = (ruta, body, cab = {}) => worker.fetch(new Request("https://pagos.example" + ruta, { method: "POST", headers: cab, body: typeof body === "string" ? body : JSON.stringify(body) }), envS);
avisos.length = 0;
r = await pideS("/pedido", { lineas: cesta, cliente, metodo: "tarjeta", acepta: true, origen: "kids" });
assert.equal(r.status, 200); const s1 = await r.json();
assert.equal(s1.ir, "https://checkout.stripe.com/c/pay/cs_test_1");
const c1 = sesiones[0];
assert.equal(c1.get("line_items[0][price_data][unit_amount]"), "1490", "precio del catálogo, no el del navegador");
assert.equal(c1.get("line_items[0][quantity]"), "2"); assert.equal(c1.get("line_items[0][price_data][currency]"), "eur");
assert.equal(c1.get("line_items[0][price_data][product_data][description]"), "Negro · Marta");
assert.equal(c1.get("line_items[1][price_data][product_data][name]"), "Envío"); assert.equal(c1.get("line_items[1][price_data][unit_amount]"), "450");
assert.equal(c1.get("client_reference_id"), s1.numero); assert.equal(c1.get("customer_email"), cliente.email);
assert.equal(c1.get("success_url"), "https://tienda.example/kids/gracias/?pedido=" + s1.numero);
assert.equal(c1.get("cancel_url"), "https://tienda.example/kids/cesta/?pago=ko");
assert.match(c1.get("integration_identifier"), /^senva-kids-[a-z]{8}$/);
assert.equal(c1.get("payment_method_types[0]"), null, "los métodos (tarjeta, Apple Pay, Google Pay) se eligen en el panel de Stripe");
let reg = JSON.parse(kv.get("pedido:" + s1.numero)); assert.equal(reg.estado, "pendiente"); assert.equal(reg.stripe.sesion, "cs_test_1");
// sin envío cuando se supera el mínimo
assert.equal(camposStripe(envS, "1", construirPedido(cat, [{ ref: "EJ-02", color: "Blanco", uds: 2 }]), cliente, "").get("line_items[1][quantity]"), null);
assert.equal(camposStripe(envS, "1", construirPedido(cat, [{ ref: "EJ-02", color: "Blanco", uds: 2 }]), cliente, "").get("success_url"), "https://tienda.example/gracias.html?pedido=1");
// Bizum: no pasa por Stripe; queda pendiente de cobro a mano y se avisa
r = await pideS("/pedido", { lineas: cesta, cliente, metodo: "bizum", acepta: true, origen: "kids" }); const b1 = await r.json();
assert.equal(sesiones.length, 1); assert.match(b1.ir, /\/kids\/gracias\/\?pedido=\w+&bizum=1$/);
assert.equal(JSON.parse(kv.get("pedido:" + b1.numero)).estado, "bizum-pendiente"); assert.equal(avisos.length, 1); assert.equal(avisos[0].pedido.metodo, "bizum");
avisos.length = 0;
// Stripe falla: el cliente recibe un error claro
const fetchBueno = globalThis.fetch;
globalThis.fetch = async (url, opt) => String(url).includes("stripe") ? new Response(JSON.stringify({ error: { message: "Invalid API Key" } }), { status: 401 }) : fetchBueno(url, opt);
r = await pideS("/pedido", { lineas: cesta, cliente, acepta: true }); assert.equal(r.status, 400); assert.match((await r.json()).error, /No se ha podido iniciar el pago/);
globalThis.fetch = fetchBueno;
// webhook
const firmaS = (cuerpo, secreto = WH, t = Math.floor(Date.now() / 1000)) => "t=" + t + ",v1=" + nodeCrypto.createHmac("sha256", secreto).update(t + "." + cuerpo).digest("hex");
const evento = (o, tipo = "checkout.session.completed") => {
  const obj = { id: "cs_test_1", client_reference_id: s1.numero, payment_status: "paid", amount_total: 3430, currency: "eur", payment_intent: "pi_1", ...o };
  if (!o.viejo) enStripe[obj.id] = obj; // Stripe guarda el estado real; un evento viejo trae datos desfasados
  return JSON.stringify({ type: tipo, data: { object: obj } });
};
assert.ok(await firmaStripeValida(WH, firmaS("abc"), "abc"));
assert.ok(!await firmaStripeValida(WH, firmaS("abc", "whsec_otro"), "abc"), "otro secreto");
assert.ok(!await firmaStripeValida(WH, firmaS("abc"), "abcd"), "cuerpo cambiado");
assert.ok(!await firmaStripeValida(WH, firmaS("abc", WH, Math.floor(Date.now() / 1000) - 600), "abc"), "aviso viejo (repetición)");
assert.ok(!await firmaStripeValida(WH, "", "abc")); assert.ok(!await firmaStripeValida("", firmaS("abc"), "abc"));
let ev = evento({});
assert.equal((await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev, "whsec_otro") })).status, 400);
assert.equal(JSON.parse(kv.get("pedido:" + s1.numero)).estado, "pendiente", "un aviso falso no marca el pedido");
ev = evento({ payment_status: "unpaid" }); await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) });
assert.equal(JSON.parse(kv.get("pedido:" + s1.numero)).estado, "pendiente", "sin cobrar todavía");
ev = evento({ amount_total: 100 }); await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) });
assert.equal(JSON.parse(kv.get("pedido:" + s1.numero)).estado, "revisar-importe");
reg = JSON.parse(kv.get("pedido:" + s1.numero)); reg.estado = "pendiente"; kv.set("pedido:" + s1.numero, JSON.stringify(reg)); avisos.length = 0;
ev = evento({}); r = await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) }); assert.equal(await r.text(), "OK");
reg = JSON.parse(kv.get("pedido:" + s1.numero)); assert.equal(reg.estado, "pagado"); assert.equal(reg.stripe.pago, "pi_1"); assert.equal(avisos.length, 1);
await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) }); assert.equal(avisos.length, 1, "aviso repetido de Stripe no duplica");
ev = evento({ client_reference_id: "9999ZZZZ" }); assert.equal((await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) })).status, 404);
// pago diferido que falla: queda rechazado y no se avisa
r = await pideS("/pedido", { lineas: cesta, cliente, acepta: true }); const s2 = await r.json(); avisos.length = 0;
ev = evento({ id: "cs_test_2", client_reference_id: s2.numero, payment_status: "unpaid" }, "checkout.session.async_payment_failed"); await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) });
assert.equal(JSON.parse(kv.get("pedido:" + s2.numero)).estado, "rechazado"); assert.equal(avisos.length, 0);
// un aviso con datos viejos ("sin pagar") no gana al estado real que da Stripe
r = await pideS("/pedido", { lineas: cesta, cliente, acepta: true }); const s3 = await r.json(); avisos.length = 0;
evento({ id: "cs_test_3", client_reference_id: s3.numero }, "checkout.session.async_payment_succeeded");
ev = evento({ id: "cs_test_3", client_reference_id: s3.numero, payment_status: "unpaid", viejo: true }, "checkout.session.async_payment_failed");
await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) });
assert.equal(JSON.parse(kv.get("pedido:" + s3.numero)).estado, "pagado", "manda el estado que da Stripe al consultarlo"); assert.equal(avisos.length, 1);
// Stripe no responde: error para que reintente
r = await pideS("/pedido", { lineas: cesta, cliente, acepta: true }); const s4 = await r.json();
// sesión de otro pedido: rechazada
ev = evento({ id: "cs_test_2", client_reference_id: s4.numero, viejo: true }); assert.equal((await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) })).status, 400);
ev = evento({ id: "cs_test_4", client_reference_id: s4.numero, viejo: true }); assert.equal((await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) })).status, 502);
assert.equal(JSON.parse(kv.get("pedido:" + s4.numero)).estado, "pendiente");
ev = evento({}, "payment_intent.created"); assert.equal((await pideS("/stripe", ev, { "Stripe-Signature": firmaS(ev) })).status, 200);

// Dos dominios: Kids vuelve a su dominio y el CORS acepta las dos tiendas, con y sin www
{
  const envD = { ...envS, TIENDA_URL: "https://senvastudios.com", KIDS_URL: "https://senvakids.com" };
  const pk = construirPedido(cat, [{ ref: "EJ-02", color: "Blanco", uds: 1 }]);
  const ck = camposStripe(envD, "77", pk, cliente, "kids");
  assert.equal(ck.get("success_url"), "https://senvakids.com/gracias/?pedido=77");
  assert.equal(ck.get("cancel_url"), "https://senvakids.com/cesta/?pago=ko");
  assert.equal(camposStripe(envD, "77", pk, cliente, "").get("success_url"), "https://senvastudios.com/gracias.html?pedido=77");
  assert.deepEqual([...origenesPermitidos(envD)].sort(), ["https://senvakids.com", "https://senvastudios.com", "https://www.senvakids.com", "https://www.senvastudios.com"]);
  const pre = (o) => worker.fetch(new Request("https://pagos.example/pedido", { method: "OPTIONS", headers: { Origin: o } }), envD);
  assert.equal((await pre("https://www.senvakids.com")).headers.get("Access-Control-Allow-Origin"), "https://www.senvakids.com");
  assert.equal((await pre("https://senvastudios.com")).headers.get("Access-Control-Allow-Origin"), "https://senvastudios.com");
  assert.equal((await pre("https://malo.example")).headers.get("Access-Control-Allow-Origin"), "https://senvastudios.com");
}

// Guirnalda: 9 € + 4 €/letra, y +2 € con el modelo de osito
{
  const catG = { tienda: { envio: 4.5, envioGratisDesde: 60 }, productos: [{ ref: "SK-GUI", nombre: "Guirnalda", precio: 9, precioLetra: 4, letrasDe: "nombre",
    campos: [{ id: "modelo", nombre: "Modelo", tipo: "opcion", valores: ["Discos de color", "Osito y corazón"], defecto: "Discos de color", suplementos: { "Osito y corazón": 2 } },
             { id: "nombre", nombre: "Nombre", tipo: "texto", max: 10, obligatorio: true }] }] };
  const g = (modelo) => construirPedido(catG, [{ ref: "SK-GUI", uds: 1, datos: { modelo, nombre: "Hugo" } }]).items[0].centimos;
  assert.equal(g("Discos de color"), 2500, "9 + 4 x 4 letras");
  assert.equal(g("Osito y corazón"), 2700, "9 + 2 osito + 16 letras");
}

console.log("Todas las pruebas pasan");
