# Tienda SENVA Studios

Tienda estática (sin cuotas). Pago con Stripe (tarjeta, Apple Pay, Google Pay) y Bizum cobrado a mano.
El servidor también sabe trabajar con el TPV virtual Redsys del banco (`PASARELA = "redsys"`), con Bizum automático.

## Identidad
Sigue el manual de identidad de SENVA Studios: paleta de nueve tonos, DejaVu Serif para titulares y Lato para
texto (servidas desde `fonts/`), logo en `img/logo.png` y `img/logo-claro.png`.

## Qué se cambia en `catalogo.json`
- `tienda`: textos de portada, WhatsApp, correo, envío, pieza destacada, textos de estudio y encargos.
- `productos`: una entrada por pieza. Los campos que más vas a tocar:
  - `disponible`: `false` = "Próximamente" con botón "Avísame cuando esté" (no se puede comprar).
    Ponlo en `true` cuando la pieza esté impresa, probada, fotografiada y con precio decidido.
  - `concepto`: `true` muestra el sello "Concepto" sobre la imagen. Ponlo en `false` al subir la foto real.
  - `precio`: ahora es provisional, sacado del rango `pvpOrientativo` del catálogo.
  - `imagen`: sustituye el render por la foto real (misma ruta o una nueva dentro de `img/`).

## Archivos
- `catalogo.json`: marca, WhatsApp, envío y productos. Es lo único que se toca para cambiar la tienda.
  Lo leen la web y el servidor de pagos: los precios salen siempre de aquí.
- `index.html` (tienda), `gracias.html` (tras pagar), `legal.html` (textos legales, borrador).
- `img/`: fotos de producto. En el catálogo, `"imagen": "img/nombre.jpg"`.
- `pagos/worker.js`: servidor de pagos para Cloudflare Workers (plan gratuito).
- `pagos/prueba.mjs`: sus pruebas. Dentro de `pagos/`: `npm install` y `npm test`.
- `pagos/aviso-pedidos.gs`: script para la hoja de Google que apunta cada pedido pagado y manda un correo.

## Cómo funciona una compra
1. El cliente llena la cesta, pulsa "Finalizar compra" y rellena sus datos de envío.
2. La web envía al servidor referencia, color, texto, unidades y datos de envío. Nunca precios.
3. El servidor valida todo contra `catalogo.json`, calcula el total y guarda el pedido como "pendiente".
4. Tarjeta: el servidor abre una sesión de pago en Stripe con esos importes y el cliente paga allí
   (tarjeta, Apple Pay o Google Pay). La tienda no ve la tarjeta.
   Stripe avisa al servidor (`/stripe`). Se comprueban firma e importe; si cuadran, el pedido pasa a "pagado",
   se apunta en la hoja de control y llega un correo.
5. Bizum: el pedido queda como "bizum-pendiente", llega el correo y hay que mandar al cliente una
   solicitud de pago por Bizum desde la app del banco al teléfono del pedido, en menos de 24 h laborables.
   No se fabrica hasta cobrarlo.

Mientras `pagoUrl` esté vacío en `catalogo.json`, el botón hace el pedido por WhatsApp.

## Puesta en marcha con Stripe (la que se usa ahora)
1. Publicar la tienda y anotar su dirección.
2. Alta en stripe.com como autónomo (DNI, cuenta bancaria, descripción del negocio). En el panel,
   Configuración > Métodos de pago: dejar activas tarjeta, Apple Pay y Google Pay.
3. Cuenta gratuita de Cloudflare. En `pagos/`: rellenar `TIENDA_URL` en `wrangler.toml` (con `PASARELA = "stripe"`),
   crear el almacén (`npx wrangler kv namespace create PEDIDOS`) y `npx wrangler deploy`.
4. En Stripe, Desarrolladores > Webhooks: añadir `https://<dirección del Worker>/stripe` con los eventos
   `checkout.session.completed`, `checkout.session.async_payment_succeeded` y `checkout.session.async_payment_failed`. Copiar su secreto `whsec_...`.
5. Secretos (nunca en archivos ni en chats). En Stripe, Desarrolladores > Claves de API > Crear clave restringida,
   solo con **Checkout Sessions: escritura** (empieza por `rk_`; no usar la clave completa `sk_`). Primero en un
   *sandbox* (entorno de pruebas de Stripe) y luego otra igual en real.
   `npx wrangler secret put STRIPE_CLAVE` y `npx wrangler secret put STRIPE_WEBHOOK_SECRET`.
6. Instalar `aviso-pedidos.gs` en la hoja, poner su dirección en `AVISO_URL` y `npx wrangler secret put AVISO_TOKEN`.
7. Poner la dirección del Worker en `pagoUrl` de `catalogo.json` y regenerar Kids.
8. Compra de prueba en modo test (tarjeta 4242 4242 4242 4242, cualquier fecha futura y CVC), una con
   tarjeta rechazada (4000 0000 0000 0002) y un pedido con Bizum. Comprobar correo y hoja.
9. Cambiar a la clave `sk_live_...` y al secreto del webhook en modo real.

## Puesta en marcha con el TPV del banco (Redsys, si llega)
1. Publicar la tienda y anotar su dirección.
2. Pedir al banco el TPV virtual Redsys con Bizum. Entregan: código de comercio, terminal y
   clave SHA-256, primero de pruebas y luego reales.
3. Cuenta gratuita de Cloudflare. En `pagos/`: rellenar `wrangler.toml`, crear el almacén
   (`npx wrangler kv namespace create PEDIDOS`), guardar los secretos y `npx wrangler deploy`.
4. Instalar `aviso-pedidos.gs` en la hoja y poner su dirección en `AVISO_URL`.
5. Poner la dirección del Worker en `pagoUrl` de `catalogo.json`.
6. Hacer compras de prueba en el entorno de pruebas del banco (pago aceptado, pago denegado, Bizum).
   El banco suele exigir esas pruebas antes de pasar a real.
7. Cambiar `REDSYS_URL` y las claves a las reales.

## Pendiente de verificar
Stripe: probado con un Stripe simulado (importes, Bizum a mano, firma del webhook, avisos repetidos);
falta la compra de prueba real en modo test (paso 8 de Stripe).
Redsys: la firma está comprobada contra la criptografía estándar (3DES + HMAC-SHA256) y sigue la
especificación HMAC_SHA256_V1 de Redsys, pero todavía no se ha probado contra el banco:
esa es la primera prueba del paso 6.

## SENVA Personalizados (línea de entrada, con SEO)
Sección aparte en `personalizados/`: una portada y una página por categoría (trofeos, equipos, comunión, boda,
bautizo, empresas, colegios, soportes, expositores y regalos con nombre). Son páginas estáticas generadas:
no se editan a mano.

- Textos: `personalizados/contenido.json` (título, descripción, H1, preguntas frecuentes de cada categoría).
- Productos: en `catalogo.json`, con `"linea": "Personalizados"` y `"seccion": "<slug de la categoría>"`.
  Campos propios: `personalizable: true`, `maxLetras`, y opcionales `precioGrupo` y `udsGrupo`.
  No salen en la portada de la colección; comparten cesta y pago con el resto de la tienda.
- Generar: `python3 personalizados/generar.py`. Hay que repetirlo cada vez que cambie un texto, un producto,
  el WhatsApp o el correo.
- Dominio: al poner `"url": "https://…"` en `tienda` dentro de `catalogo.json`, el generador añade las
  direcciones canónicas y crea `sitemap.xml` y `robots.txt`. Sin eso no se generan.
- Cada página lleva datos estructurados (preguntas frecuentes, migas, tienda y producto con precio).
- Una categoría sin productos enseña solo el formulario de presupuesto por WhatsApp.

## SENVA Kids (línea infantil, tienda con personalización)
Tienda aparte en `kids/`: portada, una página por pieza, cesta, gracias y ayuda. Son páginas generadas: no se editan a mano.

- Piezas y precios: en `catalogo.json`, con `"linea": "Kids"`. Cada pieza lleva `campos` (textos, colores y opciones que
  elige el cliente), `vista` (qué dibujo de vista previa usa) y, si se cobra por letra, `precioLetra`.
  Colores y combinaciones: `tienda.coloresKids` y `tienda.combinacionesKids`.
- Textos e imágenes de cada pieza: diccionario `FICHAS` dentro de `kids/generar.py`.
- Generar: `python3 kids/generar.py` cada vez que cambie el catálogo o un texto.
- Vista previa: `kids/vista.js` dibuja la pieza con el nombre y los colores elegidos. Es un dibujo orientativo, no una foto.
- Cesta propia (`cesta-kids` en el navegador), separada de la de la tienda principal.
- Pago: el mismo servidor (`pagos/worker.js`). Recibe referencia, unidades y personalización; valida cada campo contra
  el catálogo y pone el precio. Mientras `pagoUrl` esté vacío, el pedido sale por correo.
- Pendiente antes de publicar: precios definitivos (los actuales son provisionales), fotos reales de las piezas,
  TPV del banco y dominio (mismos pasos de «Puesta en marcha»).

