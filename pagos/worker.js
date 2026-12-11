// Servidor de pagos de la tienda (Cloudflare Worker, plan gratuito).
// Dos pasarelas, según PASARELA en wrangler.toml:
//   "stripe" (por defecto): tarjeta, Apple Pay y Google Pay en la página de pago de Stripe.
//            Bizum se cobra a mano: el pedido se guarda como «bizum-pendiente» y se avisa al dueño.
//   "redsys": TPV virtual del banco, con tarjeta y Bizum automático.
//
//   POST /pedido        valida la cesta y los datos del cliente, pone los precios desde el catálogo
//                       publicado (nunca los del navegador), guarda el pedido y devuelve a dónde
//                       tiene que ir el navegador para pagar ({ir} con Stripe, {accion, campos} con Redsys).
//   POST /stripe        aviso de Stripe (webhook). Se comprueba la firma y el importe antes de marcar
//                       el pedido como pagado y avisar al dueño.
//   POST /notificacion  aviso de Redsys, con las mismas comprobaciones.
//
// Configuración (wrangler.toml): TIENDA_URL, KIDS_URL, PASARELA, AVISO_URL y, si se usa Redsys, REDSYS_URL, REDSYS_COMERCIO, REDSYS_TERMINAL
// Secretos (wrangler secret put): STRIPE_CLAVE, STRIPE_WEBHOOK_SECRET, AVISO_TOKEN y, con Redsys, REDSYS_CLAVE
// Almacén: espacio KV enlazado como PEDIDOS
import des from "des.js";

const MAX_LINEAS = 30, MAX_UDS = 20;
const CP_SIN_ENVIO = ["35", "38", "51", "52"]; // Canarias, Ceuta y Melilla: aduana, se gestionan a mano

// ---------- pedido ----------
export function construirPedido(catalogo, lineas) {
  if (!Array.isArray(lineas) || !lineas.length) throw new Error("La cesta está vacía");
  if (lineas.length > MAX_LINEAS) throw new Error("Demasiados productos en un pedido");
  const t = catalogo.tienda;
  const items = lineas.map(l => {
    const p = catalogo.productos.find(x => x.ref === l.ref);
    if (!p) throw new Error("Producto no disponible: " + String(l.ref).slice(0, 30));
    if (p.disponible === false) throw new Error(p.nombre + " todavía no está a la venta");
    const uds = Number(l.uds);
    if (!Number.isInteger(uds) || uds < 1 || uds > MAX_UDS) throw new Error("Cantidad no válida");
    let color = "";
    if (p.colores && p.colores.length) {
      if (!p.colores.includes(l.color)) throw new Error("Color no disponible en " + p.nombre);
      color = l.color;
    }
    let texto = "";
    if (p.personalizable) {
      texto = String(l.texto || "").trim();
      if (!texto) throw new Error("Falta el texto de personalización en " + p.nombre);
      if (texto.length > (p.maxLetras || 15)) throw new Error("Texto demasiado largo en " + p.nombre);
    }
    // Piezas con varios campos de personalización (línea Kids): cada campo se valida contra el catálogo.
    let datos, extra = 0;
    if (p.campos) {
      datos = validarCampos(p, l.datos, t);
      texto = p.campos.map(c => datos[c.id] ? c.nombre + ": " + datos[c.id] : "").filter(String).join(" · ");
      if (p.precioLetra) extra = Math.round(p.precioLetra * 100) * contarLetras(datos[p.letrasDe || "nombre"]);
      // Suplemento de una opción concreta (p. ej. guirnalda con osito: +2 €)
      for (const c of p.campos) if (c.suplementos && c.suplementos[datos[c.id]]) extra += Math.round(c.suplementos[datos[c.id]] * 100);
    }
    const item = { ref: p.ref, nombre: p.nombre, centimos: Math.round(p.precio * 100) + extra, uds, color, texto };
    if (datos) item.datos = datos;
    return item;
  });
  const subtotal = items.reduce((s, i) => s + i.centimos * i.uds, 0);
  const gratis = t.envioGratisDesde > 0 && subtotal >= Math.round(t.envioGratisDesde * 100);
  const envio = gratis ? 0 : Math.round(t.envio * 100);
  return { items, subtotal, envio, total: subtotal + envio };
}

export const contarLetras = s => Array.from(String(s || "")).filter(ch => /\S/.test(ch)).length;

export function validarCampos(p, datos, tienda) {
  datos = datos && typeof datos === "object" ? datos : {};
  const limpio = {};
  for (const c of p.campos) {
    let v = String(datos[c.id] == null ? "" : datos[c.id]).replace(/[\u0000-\u001f\u007f<>]/g, "").trim().replace(/\s+/g, " ");
    if (c.tipo === "texto") {
      if (!v && c.obligatorio) throw new Error("Falta «" + c.nombre + "» en " + p.nombre);
      if (Array.from(v).length > (c.max || 20)) throw new Error("«" + c.nombre + "» es demasiado largo en " + p.nombre);
    } else {
      const validos = c.tipo === "color" ? (c.valores || Object.keys((tienda && tienda.coloresKids) || {})) : (c.valores || []);
      if (!validos.includes(v)) throw new Error("Elige «" + c.nombre + "» en " + p.nombre);
    }
    if (v) limpio[c.id] = v;
  }
  return limpio;
}

export function validarCliente(c) {
  c = c || {};
  const campo = (k, nombre, min, max) => {
    const v = String(c[k] || "").trim().replace(/\s+/g, " ");
    if (v.length < min) throw new Error("Falta " + nombre);
    if (v.length > max) throw new Error(nombre + " es demasiado largo");
    return v;
  };
  const cliente = {
    nombre: campo("nombre", "el nombre y apellidos", 3, 80),
    email: campo("email", "el correo", 5, 120),
    telefono: campo("telefono", "el teléfono", 9, 20),
    direccion: campo("direccion", "la dirección", 5, 140),
    cp: campo("cp", "el código postal", 5, 5),
    ciudad: campo("ciudad", "la localidad", 2, 60),
    provincia: campo("provincia", "la provincia", 2, 40),
    notas: String(c.notas || "").trim().slice(0, 300),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cliente.email)) throw new Error("El correo no es válido");
  if (!/^\+?[\d ]{9,19}$/.test(cliente.telefono)) throw new Error("El teléfono no es válido");
  if (!/^\d{5}$/.test(cliente.cp)) throw new Error("El código postal no es válido");
  if (CP_SIN_ENVIO.includes(cliente.cp.slice(0, 2))) throw new Error("Para envíos a Canarias, Ceuta o Melilla escríbenos por WhatsApp");
  return cliente;
}

// Redsys exige 4 cifras al principio y 12 caracteres alfanuméricos como máximo.
export function nuevoNumeroPedido(ahora = Date.now()) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const azar = crypto.getRandomValues(new Uint8Array(8));
  return String(ahora % 10000).padStart(4, "0") + Array.from(azar, b => abc[b % abc.length]).join("");
}

// ---------- firma Redsys (HMAC_SHA256_V1) ----------
const b64 = bytes => btoa(String.fromCharCode(...bytes));
const deB64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
const b64Texto = s => b64(new TextEncoder().encode(s));
const textoDeB64 = s => new TextDecoder().decode(deB64(s.replace(/-/g, "+").replace(/_/g, "/")));

// Clave propia de cada pedido: 3DES-CBC (IV a ceros, relleno con ceros) del número de pedido con la clave del comercio.
export function claveDePedido(claveComercioB64, numeroPedido) {
  const datos = new TextEncoder().encode(numeroPedido);
  const bloque = new Uint8Array(Math.ceil(datos.length / 8) * 8);
  bloque.set(datos);
  const cifrador = des.CBC.instantiate(des.EDE).create({ type: "encrypt", key: Array.from(deB64(claveComercioB64)), iv: new Array(8).fill(0), padding: false });
  return Uint8Array.from(cifrador.update(Array.from(bloque)).concat(cifrador.final()));
}

export async function firmar(claveComercioB64, numeroPedido, parametrosB64) {
  const k = await crypto.subtle.importKey("raw", claveDePedido(claveComercioB64, numeroPedido), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(parametrosB64))));
}

// Comparación en tiempo constante, admitiendo base64 normal o "url-safe" (así llega en la notificación).
export function firmasIguales(a, b) {
  const n = s => String(s || "").replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  a = n(a); b = n(b);
  if (a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// SENVA Kids vive en su propio dominio (KIDS_URL); sin él, en TIENDA_URL/kids
export const baseKids = (env) => env.KIDS_URL || env.TIENDA_URL + "/kids";
// Orígenes que pueden crear pedidos: las dos tiendas, con y sin www
export function origenesPermitidos(env) {
  const o = new Set();
  for (const u of [env.TIENDA_URL, env.KIDS_URL]) {
    if (!u) continue;
    const url = new URL(u); o.add(url.origin);
    o.add(url.protocol + "//" + (url.hostname.startsWith("www.") ? url.hostname.slice(4) : "www." + url.hostname));
  }
  return o;
}

export async function formularioRedsys(env, numero, pedido, metodo, urlWorker, origen) {
  const p = {
    DS_MERCHANT_AMOUNT: String(pedido.total),
    DS_MERCHANT_ORDER: numero,
    DS_MERCHANT_MERCHANTCODE: env.REDSYS_COMERCIO,
    DS_MERCHANT_CURRENCY: "978",
    DS_MERCHANT_TRANSACTIONTYPE: "0",
    DS_MERCHANT_TERMINAL: env.REDSYS_TERMINAL,
    DS_MERCHANT_MERCHANTURL: urlWorker + "/notificacion",
    DS_MERCHANT_URLOK: origen === "kids" ? baseKids(env) + "/gracias/" : env.TIENDA_URL + "/gracias.html",
    DS_MERCHANT_URLKO: origen === "kids" ? baseKids(env) + "/cesta/?pago=ko" : env.TIENDA_URL + "/index.html?pago=ko",
    DS_MERCHANT_PRODUCTDESCRIPTION: ("Pedido " + numero).slice(0, 125),
    DS_MERCHANT_CONSUMERLANGUAGE: "001",
  };
  if (metodo === "bizum") p.DS_MERCHANT_PAYMETHODS = "z";
  const parametros = b64Texto(JSON.stringify(p));
  return {
    accion: env.REDSYS_URL,
    campos: { Ds_SignatureVersion: "HMAC_SHA256_V1", Ds_MerchantParameters: parametros, Ds_Signature: await firmar(env.REDSYS_CLAVE, numero, parametros) },
  };
}

// ---------- aviso al dueño (hoja de Google mediante Apps Script) ----------
// ---------- Stripe ----------
export const STRIPE_VERSION = "2026-11-18.endive"; // versión de la API fijada: los cambios de Stripe no nos pillan por sorpresa
// Etiqueta de cada flujo de pago para compararlos en el panel de Stripe (sufijo de 8 letras al azar, fijo)
const FLUJO = { kids: "senva-kids-qkzrmwbt", tienda: "senva-tienda-hdlpxnye" };
const urlsVuelta = (env, origen, numero, extra = "") => origen === "kids"
  ? { ok: baseKids(env) + "/gracias/?pedido=" + numero + extra, ko: baseKids(env) + "/cesta/?pago=ko" }
  : { ok: env.TIENDA_URL + "/gracias.html?pedido=" + numero + extra, ko: env.TIENDA_URL + "/index.html?pago=ko" };

// Campos de la sesión de pago (Checkout). Los importes salen del pedido ya calculado en el servidor.
export function camposStripe(env, numero, pedido, cliente, origen, ahora = Date.now()) {
  const f = new URLSearchParams(), v = urlsVuelta(env, origen, numero);
  f.set("mode", "payment");
  f.set("locale", "es");
  f.set("success_url", v.ok);
  f.set("cancel_url", v.ko);
  f.set("client_reference_id", numero);
  f.set("customer_email", cliente.email);
  f.set("metadata[pedido]", numero);
  f.set("payment_intent_data[metadata][pedido]", numero);
  f.set("payment_intent_data[description]", "Pedido " + numero);
  f.set("expires_at", String(Math.floor(ahora / 1000) + 3600));
  f.set("integration_identifier", origen === "kids" ? FLUJO.kids : FLUJO.tienda);
  const lineas = pedido.items.map(i => ({ nombre: i.nombre, centimos: i.centimos, uds: i.uds, detalle: [i.color, i.texto].filter(Boolean).join(" · ") }));
  if (pedido.envio) lineas.push({ nombre: "Envío", centimos: pedido.envio, uds: 1, detalle: "" });
  lineas.forEach((l, n) => {
    const k = "line_items[" + n + "]";
    f.set(k + "[quantity]", String(l.uds));
    f.set(k + "[price_data][currency]", "eur");
    f.set(k + "[price_data][unit_amount]", String(l.centimos));
    f.set(k + "[price_data][product_data][name]", l.nombre);
    if (l.detalle) f.set(k + "[price_data][product_data][description]", l.detalle.slice(0, 450));
  });
  return f;
}

async function sesionStripe(env, numero, pedido, cliente, origen) {
  const r = await fetch((env.STRIPE_API || "https://api.stripe.com") + "/v1/checkout/sessions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.STRIPE_CLAVE, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": "pedido-" + numero, "Stripe-Version": STRIPE_VERSION },
    body: camposStripe(env, numero, pedido, cliente, origen),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.url) { console.log("Stripe:", r.status, d.error && d.error.message); throw new Error("No se ha podido iniciar el pago. Inténtalo de nuevo en unos minutos."); }
  return d;
}

// Estado actual de la sesión, pedido a Stripe: un aviso viejo o repetido no puede dejar datos desfasados.
async function leerSesion(env, id) {
  if (!/^cs_[A-Za-z0-9_]+$/.test(String(id))) throw new Error("Sesión no válida");
  const r = await fetch((env.STRIPE_API || "https://api.stripe.com") + "/v1/checkout/sessions/" + id, {
    headers: { "Authorization": "Bearer " + env.STRIPE_CLAVE, "Stripe-Version": STRIPE_VERSION } });
  if (!r.ok) throw new Error("Stripe no devuelve la sesión " + id + ": " + r.status);
  return r.json();
}

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
// Firma del webhook: cabecera Stripe-Signature "t=...,v1=..." con HMAC-SHA256 de "t.cuerpo". Máximo 5 minutos de diferencia.
export async function firmaStripeValida(secreto, cabecera, cuerpo, ahora = Date.now()) {
  if (!secreto || !cabecera) return false;
  const partes = String(cabecera).split(",").map(p => p.trim().split("="));
  const t = (partes.find(p => p[0] === "t") || [])[1], v1 = partes.filter(p => p[0] === "v1").map(p => p[1]);
  if (!t || !v1.length || Math.abs(ahora / 1000 - Number(t)) > 300) return false;
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const esperada = hex(await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(t + "." + cuerpo)));
  return v1.some(f => firmasIguales(f, esperada));
}

async function avisar(env, registro) {
  if (!env.AVISO_URL) return false;
  try {
    const r = await fetch(env.AVISO_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: env.AVISO_TOKEN, pedido: registro }) });
    return r.ok;
  } catch (e) { console.log("Aviso fallido:", e.message); return false; }
}

// ---------- rutas ----------
async function crearPedido(req, env) {
  const cuerpo = await req.json();
  if (cuerpo.acepta !== true) throw new Error("Tienes que aceptar las condiciones de venta");
  const metodo = cuerpo.metodo === "bizum" ? "bizum" : "tarjeta";
  const cliente = validarCliente(cuerpo.cliente);
  const r = await fetch(env.TIENDA_URL + "/catalogo.json", { cf: { cacheTtl: 60 } });
  if (!r.ok) throw new Error("Catálogo no disponible");
  const pedido = construirPedido(await r.json(), cuerpo.lineas);
  const numero = nuevoNumeroPedido();
  const registro = { numero, estado: "pendiente", creado: new Date().toISOString(), metodo, origen: cuerpo.origen === "kids" ? "kids" : "tienda", cliente, ...pedido };
  await env.PEDIDOS.put("pedido:" + numero, JSON.stringify(registro));
  if (env.PASARELA === "redsys") return formularioRedsys(env, numero, pedido, metodo, new URL(req.url).origin, registro.origen === "kids" ? "kids" : "");
  if (metodo === "bizum") {
    // Sin TPV del banco, el Bizum se cobra a mano: avisamos al dueño y no se fabrica hasta cobrarlo.
    registro.estado = "bizum-pendiente";
    registro.avisado = await avisar(env, registro);
    await env.PEDIDOS.put("pedido:" + numero, JSON.stringify(registro));
    return { ir: urlsVuelta(env, registro.origen, numero, "&bizum=1").ok, numero };
  }
  const sesion = await sesionStripe(env, numero, pedido, cliente, registro.origen);
  registro.stripe = { sesion: sesion.id };
  await env.PEDIDOS.put("pedido:" + numero, JSON.stringify(registro));
  return { ir: sesion.url, numero };
}

async function avisoStripe(req, env) {
  const cuerpo = await req.text();
  if (!await firmaStripeValida(env.STRIPE_WEBHOOK_SECRET, req.headers.get("Stripe-Signature"), cuerpo)) return new Response("Firma incorrecta", { status: 400 });
  const ev = JSON.parse(cuerpo);
  const tipos = ["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed"];
  if (!tipos.includes(ev.type)) return new Response("OK");
  const numero = String(ev.data.object.client_reference_id || (ev.data.object.metadata || {}).pedido || "");
  const guardado = await env.PEDIDOS.get("pedido:" + numero);
  if (!guardado) return new Response("Pedido desconocido", { status: 404 }); // si aún no está guardado, Stripe reintenta
  const registro = JSON.parse(guardado);
  if (registro.estado === "pagado") return new Response("OK"); // Stripe puede repetir el aviso
  // La sesión tiene que ser la que abrimos para este pedido
  if (registro.stripe && registro.stripe.sesion && registro.stripe.sesion !== ev.data.object.id) return new Response("Sesión que no corresponde al pedido", { status: 400 });
  let s;
  try { s = await leerSesion(env, ev.data.object.id); }
  catch (e) { console.log(e.message); return new Response("No se pudo consultar Stripe", { status: 502 }); } // Stripe reintenta
  if (s.client_reference_id !== numero) return new Response("Sesión que no corresponde al pedido", { status: 400 });
  if (ev.type === "checkout.session.async_payment_failed" && s.payment_status !== "paid") {
    registro.estado = "rechazado";
    registro.stripe = { sesion: s.id, fecha: new Date().toISOString() };
    await env.PEDIDOS.put("pedido:" + numero, JSON.stringify(registro));
    return new Response("OK");
  }
  if (s.payment_status === "unpaid") return new Response("OK"); // pago diferido: llegará async_payment_succeeded o _failed
  const importeOk = s.amount_total === registro.total && s.currency === "eur";
  registro.estado = importeOk ? "pagado" : "revisar-importe";
  registro.stripe = { sesion: s.id, pago: s.payment_intent || "", importe: s.amount_total, fecha: new Date().toISOString() };
  registro.avisado = await avisar(env, registro);
  await env.PEDIDOS.put("pedido:" + numero, JSON.stringify(registro));
  return new Response("OK");
}

async function notificacion(req, env) {
  const f = await req.formData();
  const parametros = String(f.get("Ds_MerchantParameters") || "");
  let d;
  try {
    const crudo = textoDeB64(parametros);
    try { d = JSON.parse(decodeURIComponent(crudo)); } catch (e) { d = JSON.parse(crudo); }
  } catch (e) { return new Response("Parámetros ilegibles", { status: 400 }); }
  const numero = String(d.Ds_Order || "");
  if (!/^[0-9]{4}[A-Za-z0-9]{0,8}$/.test(numero)) return new Response("Pedido no válido", { status: 400 });
  if (!firmasIguales(await firmar(env.REDSYS_CLAVE, numero, parametros), f.get("Ds_Signature"))) return new Response("Firma incorrecta", { status: 403 });
  const guardado = await env.PEDIDOS.get("pedido:" + numero);
  if (!guardado) return new Response("Pedido desconocido", { status: 404 });
  const registro = JSON.parse(guardado);
  if (registro.estado === "pagado") return new Response("OK"); // Redsys puede repetir el aviso
  const respuesta = parseInt(d.Ds_Response, 10);
  const autorizado = respuesta >= 0 && respuesta <= 99;
  const importeOk = String(d.Ds_Amount) === String(registro.total) && String(d.Ds_Currency) === "978";
  registro.estado = autorizado && importeOk ? "pagado" : (autorizado ? "revisar-importe" : "rechazado");
  registro.redsys = { respuesta: d.Ds_Response, autorizacion: d.Ds_AuthorisationCode || "", importe: d.Ds_Amount, fecha: new Date().toISOString() };
  if (registro.estado !== "rechazado") registro.avisado = await avisar(env, registro);
  await env.PEDIDOS.put("pedido:" + numero, JSON.stringify(registro));
  return new Response("OK");
}

export default {
  async fetch(req, env) {
    const ruta = new URL(req.url).pathname;
    if (ruta === "/notificacion" && req.method === "POST") return notificacion(req, env);
    if (ruta === "/stripe" && req.method === "POST") return avisoStripe(req, env);
    const origenPeticion = req.headers.get("Origin");
    const permitido = origenesPermitidos(env).has(origenPeticion) ? origenPeticion : new URL(env.TIENDA_URL).origin;
    const cors = { "Access-Control-Allow-Origin": permitido, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...cors } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (ruta !== "/pedido" || req.method !== "POST") return json({ error: "No encontrado" }, 404);
    try { return json(await crearPedido(req, env)); }
    catch (e) { return json({ error: e.message || "Pedido no válido" }, 400); }
  },
};
