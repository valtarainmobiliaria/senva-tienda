// Pruebas del servidor de pagos sin tocar el banco: npm test
import assert from "node:assert/strict";
import nodeCrypto from "node:crypto";
import { readFileSync } from "node:fs";
import worker, { construirPedido, validarCliente, nuevoNumeroPedido, claveDePedido, firmar, firmasIguales } from "./worker.js";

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
const env = { TIENDA_URL: "https://tienda.example", REDSYS_URL: "https://sis-t.redsys.es:25443/sis/realizarPago", REDSYS_COMERCIO: "999008881", REDSYS_TERMINAL: "1",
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

console.log("Todas las pruebas pasan");
