"""Genera la sección «SENVA Personalizados» como páginas estáticas con SEO.

Uso (desde cualquier sitio):  python3 tienda/personalizados/generar.py

Lee:
  tienda/catalogo.json                 -> datos de la tienda y productos (linea «Personalizados»)
  tienda/personalizados/contenido.json -> textos de la portada y de cada categoría
Escribe:
  tienda/personalizados/index.html y una carpeta por categoría
  tienda/sitemap.xml y tienda/robots.txt (solo si catalogo.json tiene tienda.url)

Para añadir un producto: una entrada en catalogo.json con "linea": "Personalizados" y
"seccion": "<slug de la categoría>". Después se vuelve a ejecutar este archivo.
"""
import datetime
import html
import json
import os
import sys as _sys
_sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent.parent))
from marcas import franja as _franja
FRANJA = _franja("details", "@R@img/")

AQUI = os.path.dirname(os.path.abspath(__file__))
TIENDA = os.path.dirname(AQUI)
e = html.escape


def cargar(ruta):
    with open(ruta, encoding="utf-8") as f:
        return json.load(f)


def eur(n):
    return f"{n:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".") + " €"


def ld(dato):
    return ('<script type="application/ld+json">'
            + json.dumps(dato, ensure_ascii=False).replace("</", "<\\/") + "</script>")


def pagina(*, raiz, ruta, titulo, descripcion, cuerpo, datos, T, S, cats, actual=None):
    """raiz: prefijo relativo hasta tienda/ ("../" o "../../"). ruta: ruta pública de la página."""
    base = (T.get("url") or "").rstrip("/")
    canon = f'<link rel="canonical" href="{base}/{ruta}">\n<meta property="og:url" content="{base}/{ruta}">\n' if base else ""
    imagen = (base + "/" if base else raiz) + "personalizados/compartir.png"
    p = raiz + "personalizados/"
    grupos = {}
    for c in cats:
        grupos.setdefault(c["grupo"], []).append(c)
    menu = "".join(f'<a href="{p}{c["ruta"]}/"' + (' aria-current="page"' if c is actual else "") + f'>{e(c["corto"])}</a>' for c in cats)
    como = "#como" if actual else f'{p}{cats[0]["ruta"]}/#como'
    pie_cats = "".join(
        f'<div><strong>{e(g)}</strong>' + "".join(f'<a href="{p}{c["ruta"]}/">{e(c["nombre"])}</a>' for c in cs) + "</div>"
        for g, cs in grupos.items())
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titulo)}</title>
<meta name="description" content="{e(descripcion)}">
{canon}<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="{e(S["nombre"])}">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(descripcion)}">
<meta property="og:image" content="{imagen}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{raiz}img/icono.png">
<link rel="preload" href="{raiz}fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{raiz}fonts/lato-regular.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{{font-family:"Bricolage";src:url({raiz}fonts/bricolage.woff2) format("woff2");font-weight:200 800;font-display:swap}}
@font-face{{font-family:"DejaVu Serif";src:url({raiz}fonts/dejavu-serif-italic.woff2) format("woff2");font-style:italic;font-display:swap}}
@font-face{{font-family:"Lato";src:url({raiz}fonts/lato-regular.woff2) format("woff2");font-weight:400;font-display:swap}}
@font-face{{font-family:"Lato";src:url({raiz}fonts/lato-bold.woff2) format("woff2");font-weight:700;font-display:swap}}
</style>
<link rel="stylesheet" href="{p}estilo.css">
{"".join(ld(d) for d in datos)}
</head>
<body data-raiz="{raiz}" data-wa="{T["whatsapp"]}">
{FRANJA.replace("@R@", raiz)}
<div class="progreso" aria-hidden="true"></div><div class="foco" aria-hidden="true"></div><div class="grano" aria-hidden="true"></div>
<a class="salto" href="#contenido">Saltar al contenido</a>
<header class="top" id="top"><div class="barra">
  <a class="logo" href="{p}" aria-label="{e(S["nombre"])}, inicio"><img src="{raiz}img/logo.png" alt="SENVA" width="900" height="277"><span>Details</span></a>
  <nav aria-label="Principal"><a href="{p}disena/">Diseñador</a><a href="{como}">Cómo pedir</a><a class="pildora" href="#presupuesto">Presupuesto</a></nav>
</div><nav class="pestanas" aria-label="Ocasiones"><div>{menu}</div></nav></header>
<main id="contenido">
{cuerpo}
</main>
<footer><div class="ancho">
  <p class="pie-lema">Dinos un nombre.<br><em>Nosotros le damos forma.</em></p>
  <div class="pie-cats">{pie_cats}</div>
  <div class="pie-fin">
    <span>© {datetime.date.today().year} {e(T["marca"])} · {e(T["lugar"])}</span>
    <nav aria-label="Legal"><a href="{raiz}index.html">Colección SENVA Studios</a><a href="{raiz}legal.html#aviso">Aviso legal</a><a href="{raiz}legal.html#condiciones">Condiciones de venta</a><a href="{raiz}legal.html#privacidad">Privacidad</a></nav>
  </div>
</div></footer>
<script src="{p}app.js" defer></script>
</body>
</html>
"""


TONOS = [("Arcilla", "#B16A50", ""), ("Cobalto", "#3D63E0", ""), ("Mantequilla", "#E9DB99", ""), ("Lila", "#B6A8C5", ""),
         ("Oliva", "#8E9670", ""), ("Vino", "#9A3D58", ""), ("Cal", "#F2EFE8", "")]


# Promoción «Regalo con tu pedido» (aprobada por Javier el 19-12-2026). Se oculta sola el 01-02-2027.
PROMO = {
    "bodas": ("Con tu pedido de boda desde 150 €", "te regalamos la figura para la tarta", "La figura está valorada en 29 €."),
    "comunion": ("Con tu pedido de comunión o bautizo desde 100 €", "te regalamos la figura con nombre para la tarta", "La figura está valorada en 19 €."),
    "bautizo": ("Con tu pedido de comunión o bautizo desde 100 €", "te regalamos la figura con nombre para la tarta", "La figura está valorada en 19 €."),
    "empresas": ("Con tu pedido para tu negocio desde 80 €", "te regalamos un expositor de reseñas con QR", "El expositor está valorado en 14 €."),
}


def promo(ruta):
    if ruta not in PROMO:
        return ""
    a, b, c = PROMO[ruta]
    return (f'<section class="promo" id="promo"><div class="ancho"><div class="promo-caja rv">'
            f'<span class="etq">Hasta el 31 de enero</span>'
            f'<p class="promo-tit">{e(a)}, <em>{e(b)}</em></p>'
            f'<p class="promo-pie">{e(c)} Para pedidos confirmados hasta el 31-01-2027. Un regalo por pedido.</p>'
            f'<a class="btn" href="#presupuesto">Pedir presupuesto <b>→</b></a></div></div>'
            f'<script>if(new Date()>=new Date("2027-02-01T00:00:00+01:00"))document.getElementById("promo").remove()</script></section>')


def heroe(*, etiqueta, h1, entrada, ejemplos, migas_html="", extra="", fuente="great-vibes"):
    tonos = "".join(f'<button type="button" data-c="{c}" style="--c:{c}" aria-label="{n}" aria-pressed="{str(i == 0).lower()}"></button>'
                    for i, (n, c, s2) in enumerate(TONOS))
    return f"""<section class="hero"><div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="probador" id="probador" data-fuente="{fuente}" data-ejemplos='{e(json.dumps(ejemplos, ensure_ascii=False))}'>
    <canvas aria-hidden="true"></canvas>
    <div class="palabra" aria-live="polite"></div>
    <div class="mandos"><span class="vivo"><i></i>Imprimiendo en directo</span>
      <input aria-label="Escribe un nombre" placeholder="Escribe tu nombre…" maxlength="14" autocomplete="off">
      <div class="tonos" role="group" aria-label="Color">{tonos}</div>
      <a class="usar" href="#presupuesto">Lo quiero así →</a></div>
  </div>
  <div class="ancho hero-txt">{migas_html}
    <span class="etq">{e(etiqueta)}</span>
    <h1>{e(h1)}</h1>
    <div class="hero-pie"><p class="intro">{e(entrada)}</p>
    <p class="botones"><a class="btn" href="#presupuesto">Pedir presupuesto <b>→</b></a>{extra}</p></div>
  </div>
</section>"""


def cinta(cats, prefijo, actual=None):
    una = "".join(f'<a href="{prefijo}{c["ruta"]}/">{e(c["corto"])}</a><i>✦</i>' for c in cats if c is not actual)
    return f'<div class="cinta" aria-label="Categorías"><div class="tira">{una}</div><div class="tira" aria-hidden="true">{una}</div></div>'


def bloque_presupuesto(tema, T):
    return f"""<section class="sec presu-sec" id="presupuesto"><div class="ancho dos">
  <div class="rv"><span class="etq">Presupuesto en el día</span><h2>Cuéntanos qué necesitas</h2>
  <p>Te respondemos con precio cerrado y una vista previa. Sin compromiso.</p>
  <p class="nota">También por correo: <a href="mailto:{e(T["email"])}">{e(T["email"])}</a></p></div>
  <form class="presu rv" data-tema="{e(tema)}">
    <label>Tu nombre<input name="nombre" required autocomplete="name"></label>
    <div class="par"><label>Unidades<input name="uds" inputmode="numeric" placeholder="Por ejemplo, 15"></label>
    <label>Lo necesitas para<input name="fecha" placeholder="Fecha o «sin prisa»"></label></div>
    <label>Qué necesitas<textarea name="idea" rows="4" required placeholder="Para quién es, qué texto lleva, colores…"></textarea></label>
    <button class="btn">Pedir presupuesto por WhatsApp</button>
    <p class="nota">Se abre WhatsApp con tu mensaje ya escrito.</p>
  </form>
</div></section>"""


def bloque_faq(faq):
    return ('<section class="sec"><div class="ancho estrecho rv"><span class="etq">Dudas</span><h2>Preguntas frecuentes</h2>'
            + "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in faq)
            + "</div></section>")


def ld_faq(faq):
    return {"@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}


def secciones(p):
    s = p.get("seccion")
    return s if isinstance(s, list) else [s]


def tarjeta_presupuesto(p, raiz, destino="#presupuesto"):
    precio = ("Desde " if p.get("porUnidad") else "") + eur(p["precio"]) + (" / ud" if p.get("porUnidad") else "")
    minimo = f'<span class="grupo">Mínimo {p["minimo"]} uds</span>' if p.get("minimo") else ""
    aviso = '<span class="orient">Imagen orientativa</span>' if p.get("imagenOrientativa") else ""
    colores = f'<p class="cols">{e(" · ".join(p["colores"]))}</p>' if p.get("colores") else ""
    mods = p.get("modelos") or []
    chips = ""
    if len(mods) > 1:
        chips = ('<div class="modelos" role="group" aria-label="Modelos">' + "".join(
            f'<button type="button" data-img="{raiz}{e(m["imagen"])}" data-m="{e(m["id"])}" aria-pressed="{str(i == 0).lower()}">'
            f'<img src="{raiz}{e(m["imagen"])}" alt="" width="52" height="52" loading="lazy"><span>{e(m["nombre"])}</span></button>'
            for i, m in enumerate(mods)) + "</div>")
    nmods = f'<span class="nmods">{len(mods)} modelos</span>' if len(mods) > 1 else ""
    disena = f'<a class="btn" href="{raiz}personalizados/disena/?p={e(p["ref"])}&amp;m={e(mods[0]["id"])}" data-disena>Diséñalo</a>' if mods else ""
    return f"""<article class="prod rv" id="{e(p["ref"])}">
  <div class="foto"><img src="{raiz}{e(p["imagen"])}" alt="{e(p["nombre"] + ", " + p.get("sub", "").lower())}" loading="lazy" width="900" height="900">{aviso}{nmods}</div>
  {chips}<h3>{e(p["nombre"])}</h3><p class="it">{e(p.get("sub", ""))}</p><p>{e(p.get("descripcion", ""))}</p>
  <p class="med">{e(p.get("medidas", ""))}</p>{colores}
  <p class="precio">{precio} {minimo}</p>
  <p class="acciones">{disena}<a class="btn linea" href="{destino}" data-pide="{e(p["nombre"])}">Presupuesto</a></p>
</article>"""


def tarjeta(p, raiz, T):
    if p.get("presupuesto"):
        return tarjeta_presupuesto(p, raiz)
    hay = p.get("disponible") is not False
    campos = ""
    if p.get("personalizable"):
        m = p.get("maxLetras", 15)
        campos += f'<label>Texto (máx. {m})<input name="texto" required maxlength="{m}"></label>'
    if p.get("colores"):
        campos += '<label>Color<select name="color">' + "".join(f"<option>{e(c)}</option>" for c in p["colores"]) + "</select></label>"
    boton = '<button class="btn">Añadir a la cesta</button>' if hay else '<a class="btn linea" href="#presupuesto">Próximamente · Avísame</a>'
    grupo = f'<span class="grupo">Desde {p["udsGrupo"]} uds: {eur(p["precioGrupo"])}/ud</span>' if p.get("precioGrupo") else ""
    return f"""<article class="prod rv" id="{e(p["ref"])}">
  <div class="foto"><img src="{raiz}{e(p["imagen"])}" alt="{e(p["nombre"] + ", " + p.get("sub", "").lower())}" loading="lazy" width="800" height="800"></div>
  <h3>{e(p["nombre"])}</h3><p class="it">{e(p.get("sub", ""))}</p><p>{e(p.get("descripcion", ""))}</p>
  <p class="precio">{eur(p["precio"])} {grupo}</p>
  <form class="comprar" data-ref="{e(p["ref"])}" data-nombre="{e(p["nombre"])}" data-precio="{p["precio"]}">{campos if hay else ""}{boton}</form>
</article>"""


def ld_producto(p, T, url):
    base = (T.get("url") or "").rstrip("/")
    d = {"@context": "https://schema.org", "@type": "Product", "name": p["nombre"], "sku": p["ref"],
         "description": p.get("descripcion", ""), "brand": {"@type": "Brand", "name": "SENVA"},
         "offers": {"@type": "Offer", "price": f'{p["precio"]:.2f}', "priceCurrency": "EUR",
                    "availability": "https://schema.org/" + ("PreOrder" if p.get("disponible") is False else "InStock"),
                    "itemCondition": "https://schema.org/NewCondition"}}
    if base:
        d["image"] = base + "/" + p["imagen"]
        d["offers"]["url"] = url + "#" + p["ref"]
    return d


def migas(pasos, base):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [dict({"@type": "ListItem", "position": i + 1, "name": n}, **({"item": base + "/" + r} if base else {}))
                                for i, (n, r) in enumerate(pasos)]}


def main():
    cat = cargar(os.path.join(TIENDA, "catalogo.json"))
    con = cargar(os.path.join(AQUI, "contenido.json"))
    T, S, cats = cat["tienda"], con["sitio"], con["categorias"]
    base = (T.get("url") or "").rstrip("/")
    prods = [p for p in cat["productos"] if p.get("linea") == "Personalizados"]
    comunes = dict(T=T, S=S, cats=cats)
    rutas = []

    # ---------- Portada ----------
    colores = ["#B16A50", "#3D63E0", "#E9DB99", "#B6A8C5", "#8E9670", "#9A3D58", "#C9B59C"]
    claros = {"#E9DB99", "#B6A8C5", "#C9B59C"}

    def carta(c, n, prefijo):
        col = colores[n % len(colores)]
        return (f'<a class="cat rv{" ancha" if n in (0, 5) else ""}" href="{prefijo}{c["ruta"]}/" style="--c:{col};--s:{"#333333" if col in claros else "#F2EFE8"};--i:{n % 4}">'
                f'<small>{n + 1:02d} · {e(c["grupo"])}</small><strong>{e(c["nombre"])}</strong><span>{e(c["entrada"])}</span><em>Ver más <b>→</b></em></a>')

    def ficha_cat(c):
        mios = [p for p in prods if c["slug"] in secciones(p)]
        if not mios:
            return ""
        propio = [p for p in mios if secciones(p)[0] == c["slug"]] or mios
        img = propio[0]["imagen"]
        minimo = min(min([m.get("precio", p["precio"]) for m in p.get("modelos") or [p]] + [p["precio"]]) for p in mios)
        nmod = sum(len(p.get("modelos") or [1]) for p in mios)
        return (f'<a class="catf rv" href="{c["slug"]}/"><span class="catf-foto"><img src="../{e(img)}" alt="" loading="lazy" width="900" height="900"></span>'
                f'<small>{e(c["grupo"])}</small><strong>{e(c["corto"])}</strong>'
                f'<span class="catf-dato">{len(mios)} piezas · {nmod} modelos · desde {eur(minimo)}</span><em>Ver piezas <b>→</b></em></a>')
    grupos_orden = []
    for c in cats:
        if c["grupo"] not in grupos_orden:
            grupos_orden.append(c["grupo"])
    catalogo = ('<section class="sec" id="catalogo"><div class="ancho"><div class="cab rv"><span class="etq">Catálogo</span><h2>Elige tu<br><em>ocasión</em></h2>'
                '<p class="intro-cat">Cada ocasión tiene su página con sus piezas, modelos y precios. En todas puedes probar tu texto con más de 60 tipografías y subir tu logotipo o tu dibujo. <a href="disena/">Abrir el diseñador →</a></p></div>'
                + '<div class="rej-catf">' + "".join(ficha_cat(c) for g in grupos_orden for c in cats if c["grupo"] == g) + "</div>"
                + '<p class="nota rv">Las imágenes son orientativas: cada pieza se fabrica con vuestro texto y vuestros colores, y antes de fabricar os enviamos la vista previa.</p></div></section>')
    pasos = "".join(f'<li class="rv" style="--i:{n}"><strong>{e(a)}</strong><span>{e(b)}</span></li>' for n, (a, b) in enumerate(S["pasos"]))
    cuerpo = f"""{heroe(etiqueta="Taller propio · " + T["lugar"], h1=S["h1"], entrada=S["entrada"],
                  ejemplos=["Lucía", "Ana & Luis", "Mesa 7", "Bienvenidos", "Marta & Dani", "12.09.27"],
                  extra=' <a class="btn linea" href="#catalogo">Ver categorías</a> <a class="btn linea" href="disena/">Diséñalo tú</a>')}
{cinta(cats, "")}
{catalogo}
<section class="sec panel" id="como"><div class="ancho"><div class="cab rv"><span class="etq">Cómo pedir</span><h2>Tres pasos,<br><em>sin sorpresas</em></h2></div>
  <ol class="pasos">{pasos}</ol></div></section>
<section class="sec"><div class="ancho"><div class="cab rv"><span class="etq">Por qué SENVA</span><h2>Lo que nos <em>diferencia</em></h2></div>
  <div class="rej-raz">{"".join(f'<div class="rv" style="--i:{n}"><h3>{e(a)}</h3><p>{e(b)}</p></div>' for n, (a, b) in enumerate(S["razones"]))}</div></div></section>
<div class="cinta grande" aria-hidden="true"><div class="tira">{"".join(f"<span>{x}</span><i>✦</i>" for x in ["Vuestros nombres", "Vuestra fecha", "Vuestros colores", "Tu logotipo", "Tu empresa", "Tu celebración"]) * 2}</div></div>
{bloque_faq(S["faq"])}
{bloque_presupuesto("un pedido personalizado", T)}"""
    org = {"@context": "https://schema.org", "@type": "OnlineStore", "name": S["nombre"], "description": S["descripcion"],
           "email": T["email"], "areaServed": "ES", "parentOrganization": {"@type": "Organization", "name": T["marca"]},
           "address": {"@type": "PostalAddress", "addressLocality": "Valladolid", "addressCountry": "ES"}}
    if base:
        org["url"] = base + "/personalizados/"
        org["logo"] = base + "/img/logo.png"
    escribir("index.html", redireccion(cats[0]["ruta"] + "/", S["titulo"]))
    for c in cats:  # direcciones antiguas (largas) -> nuevas
        escribir(os.path.join(c["slug"], "index.html"), redireccion("../" + c["ruta"] + "/", c["titulo"]))

    # ---------- Categorías ----------
    for c in cats:
        ruta = f'personalizados/{c["ruta"]}/'
        mios = [p for p in prods if c["slug"] in secciones(p)]
        if mios:
            tienda = ('<section class="sec" id="tienda"><div class="ancho"><div class="cab rv"><span class="etq">Catálogo</span><h2>Piezas para <em>pedir ya</em></h2><p class="intro-cat">Pulsa «Diséñalo» para probar tu texto, la tipografía, los colores o tu logotipo.</p></div><div class="rejilla">'
                      + "".join(tarjeta(p, "../../", T) for p in mios) + "</div></div></section>")
        else:
            tienda = ""
        otras = [o for o in cats if o["grupo"] == c["grupo"] and o is not c] + [o for o in cats if o["grupo"] != c["grupo"]]
        cuerpo = f"""{heroe(etiqueta=c["grupo"], h1=c["h1"], entrada=c["entrada"], ejemplos=c.get("ejemplos") or ["Álex", "Lucía", "Equipo 7", "Marta & Dani"],
                  migas_html=f'<nav class="migas" aria-label="Estás en"><span>SENVA Details</span> › <span>{e(c["nombre"])}</span></nav>',
                  fuente="great-vibes" if c["grupo"] == "Celebraciones" or c["ruta"] == "regalos" else "playfair-display",
                  extra=' <a class="btn linea" href="#tienda">Ver piezas y precios</a>' if mios else "")}
{promo(c["ruta"])}
{cinta(cats, "../", c)}
{tienda}
<section class="sec"><div class="ancho dos">
  <div class="rv"><span class="etq">Qué hacemos</span><h2>{e(c["nombre"])} <em>a tu medida</em></h2>{"".join(f"<p>{e(t)}</p>" for t in c["texto"])}</div>
  <ul class="lista">{"".join(f'<li class="rv" style="--i:{n}"><b>{n + 1:02d}</b>{e(q)}</li>' for n, q in enumerate(c["que"]))}</ul>
</div></section>
<section class="sec panel" id="como"><div class="ancho"><div class="cab rv"><span class="etq">Cómo pedir</span><h2>Tres pasos,<br><em>sin sorpresas</em></h2></div>
  <ol class="pasos">{pasos}</ol></div></section>
{bloque_faq(c["faq"] + S["faq"][3:7])}
{bloque_presupuesto(c["nombre"].lower(), T)}
<section class="sec"><div class="ancho"><div class="cab rv"><span class="etq">También hacemos</span><h2>Sigue <em>mirando</em></h2></div><div class="rej-cat">{"".join(carta(o, cats.index(o), "../") for o in otras[:4])}</div></div></section>"""
        datos = [migas([("SENVA Details", "personalizados/"), (c["nombre"], ruta)], base), ld_faq(c["faq"] + S["faq"][3:7])]
        datos += [ld_producto(p, T, base + "/" + ruta) for p in mios]
        escribir(os.path.join(c["ruta"], "index.html"),
                 pagina(raiz="../../", ruta=ruta, titulo=c["titulo"], descripcion=c["descripcion"], cuerpo=cuerpo, datos=datos, actual=c, **comunes))
        rutas.append(ruta)

    # ---------- Diseñador ----------
    cuerpo = """<section class="sec dise"><div class="ancho">
  <nav class="migas" aria-label="Estás en"><span>SENVA Details</span> › <span>Diseñador</span></nav>
  <div class="cab"><span class="etq">Diseñador</span><h1>Diséñalo y <em>míralo</em> antes de pedirlo</h1>
  <p class="intro">Elige la pieza y el modelo, escribe tu texto, prueba las tipografías y los colores o sube tu logotipo. La vista previa es orientativa: antes de fabricar te enviamos la definitiva.</p></div>
  <p id="d-cargando" class="nota">Cargando el diseñador…</p>
  <script type="application/json" id="d-secciones">""" + json.dumps([[c["slug"], c["nombre"]] for c in cats], ensure_ascii=False).replace("</", "<\\/") + """</script>
  <div class="d-rej">
    <div class="d-vista"><div class="d-lienzo"><svg id="lienzo" role="img" aria-label="Vista previa de tu pieza"></svg></div>
      <p class="d-datos"><strong id="d-precio"></strong> <span id="d-medidas"></span></p>
      <div class="d-pedido"><label>Unidades<input id="d-uds" inputmode="numeric" placeholder="Por ejemplo, 120"></label><label>Lo necesitas para<input id="d-fecha" placeholder="Fecha del evento"></label></div>
      <p class="d-botones"><button type="button" class="btn" id="d-pedir">Pedir presupuesto por WhatsApp</button><button type="button" class="btn linea" id="d-descargar">Descargar vista previa</button></p>
      <p class="nota">Si subes tu logotipo, descarga la vista previa y envíanosla por WhatsApp junto con el archivo original.</p>
      <figure class="d-foto"><img id="d-foto" alt="Imagen orientativa del modelo" width="900" height="900"><figcaption>Así queda el modelo (imagen orientativa)</figcaption></figure>
    </div>
    <div class="d-panel">
      <div class="d-paso"><h2><b>1</b> Pieza</h2><select id="d-prod" aria-label="Pieza"></select></div>
      <div class="d-paso"><h2><b>2</b> Modelo</h2><div id="d-modelos" class="d-modelos"></div></div>
      <div class="d-paso"><h2><b>3</b> Texto</h2><div id="d-lineas"></div></div>
      <div class="d-paso" id="d-logo"><h2><b>4</b> Tu logotipo o dibujo <small>(opcional)</small></h2><p class="nota" id="d-logo-nota"></p>
        <label class="d-subir"><input type="file" id="d-archivo" accept="image/png,image/jpeg,image/svg+xml,image/webp"><span>Subir logotipo, escudo o dibujo</span><small>PNG, JPG o SVG. Se queda en tu navegador: no se sube a ningún sitio.</small></label>
        <div id="d-logo-ajustes" hidden><p class="nota">Archivo: <span id="d-logo-nombre"></span>. Se fabrica en relieve a una sola tinta: ajusta qué parte del dibujo sale en relieve.</p>
          <label>Qué entra en el relieve<input type="range" id="d-umbral" min="30" max="245" value="160"></label>
          <label class="d-check"><input type="checkbox" id="d-invertir"> Invertir (para logotipos claros sobre fondo oscuro)</label>
          <button type="button" class="btn linea" id="d-quitar">Quitar logotipo</button></div></div>
      <div class="d-paso"><h2><b>5</b> Colores</h2><p class="d-et">Pieza</p><div id="d-cpieza" class="d-col"></div><p class="d-et">Texto y relieve</p><div id="d-ctexto" class="d-col"></div></div>
      <div class="d-paso" id="d-fuentes"><h2><b>6</b> Tipografía <small>para «<span id="d-fuente-para"></span>»</small></h2>
        <div id="d-cats" class="d-cats"></div><div id="d-rej" class="d-frej"></div></div>
    </div>
  </div>
</div></section>
""" + bloque_presupuesto("una pieza de SENVA Details", T)
    pag = pagina(raiz="../../", ruta="personalizados/disena/", titulo="Diseñador de detalles personalizados | SENVA Details",
                 descripcion="Prueba tu texto con más de 60 tipografías, elige colores y sube tu logotipo para ver cómo queda tu marcasitio, llavero o figura para la tarta antes de pedirlo.",
                 cuerpo=cuerpo, datos=[migas([("SENVA Details", "personalizados/"), ("Diseñador", "personalizados/disena/")], base)], **comunes)
    escribir(os.path.join("disena", "index.html"), pag.replace('<script src="../../personalizados/app.js" defer></script>', '<script src="../../personalizados/app.js" defer></script>\n<script src="../../personalizados/disena.js" defer></script>'))
    rutas.append("personalizados/disena/")

    # ---------- Mapa del sitio ----------
    if base:
        hoy = datetime.date.today().isoformat()
        urls = [""] + rutas
        mapa = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                + "".join(f"  <url><loc>{base}/{u}</loc><lastmod>{hoy}</lastmod></url>\n" for u in urls) + "</urlset>\n")
        with open(os.path.join(TIENDA, "sitemap.xml"), "w", encoding="utf-8") as f:
            f.write(mapa)
        with open(os.path.join(TIENDA, "robots.txt"), "w", encoding="utf-8") as f:
            f.write(f"User-agent: *\nAllow: /\nDisallow: /pagos/\n\nSitemap: {base}/sitemap.xml\n")
    print(f"{len(rutas)} páginas, {len(prods)} productos." + ("" if base else " Sin tienda.url: no se generan canónicas ni mapa del sitio."))
    for c in cats:
        for campo, tope in (("titulo", 60), ("descripcion", 160)):
            if len(c[campo]) > tope:
                print(f'  aviso: {c["slug"]} · {campo} tiene {len(c[campo])} caracteres (máx. {tope})')


def redireccion(destino, titulo):
    return (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><title>{e(titulo)}</title>'
            f'<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url={destino}">'
            f'<script>location.replace("{destino}" + location.search + location.hash)</script></head>'
            f'<body><a href="{destino}">Continuar</a></body></html>')


def escribir(rel, texto):
    destino = os.path.join(AQUI, rel)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, "w", encoding="utf-8") as f:
        f.write(texto)


if __name__ == "__main__":
    main()
