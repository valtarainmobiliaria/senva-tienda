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


def pagina(*, raiz, ruta, titulo, descripcion, cuerpo, datos, T, S, cats):
    """raiz: prefijo relativo hasta tienda/ ("../" o "../../"). ruta: ruta pública de la página."""
    base = (T.get("url") or "").rstrip("/")
    canon = f'<link rel="canonical" href="{base}/{ruta}">\n<meta property="og:url" content="{base}/{ruta}">\n' if base else ""
    imagen = (base + "/" if base else raiz) + "personalizados/compartir.png"
    p = raiz + "personalizados/"
    grupos = {}
    for c in cats:
        grupos.setdefault(c["grupo"], []).append(c)
    menu = "".join(f'<a href="{p}{c["slug"]}/">{e(c["corto"])}</a>' for c in cats)
    pie_cats = "".join(
        f'<div><strong>{e(g)}</strong>' + "".join(f'<a href="{p}{c["slug"]}/">{e(c["nombre"])}</a>' for c in cs) + "</div>"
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
<body>
<a class="salto" href="#contenido">Saltar al contenido</a>
<header class="top" id="top"><div class="barra">
  <a class="logo" href="{p}" aria-label="{e(S["nombre"])}, inicio"><img src="{raiz}img/logo.png" alt="SENVA" width="900" height="277"><span>Personalizados</span></a>
  <nav aria-label="Principal"><a href="{p}#categorias">Qué hacemos</a><a href="{p}#como">Cómo pedir</a><a href="{raiz}index.html#cesta">Cesta</a><a class="pildora" href="#presupuesto">Presupuesto</a></nav>
</div></header>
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
<script>
const WA = "{T["whatsapp"]}";
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Cabecera que se compacta al bajar
addEventListener("scroll", () => document.getElementById("top").classList.toggle("baja", scrollY > 40), {{passive: true}});
// Aparición al entrar en pantalla
const ojo = new IntersectionObserver(es => es.forEach(x => {{ if (x.isIntersecting) {{ x.target.classList.add("visto"); ojo.unobserve(x.target); }} }}), {{threshold: .12}});
document.querySelectorAll(".rv").forEach(n => ojo.observe(n));
// Probador: el nombre que escribas, en grande y con el color elegido
const pr = document.getElementById("probador");
if (pr) {{
  const palabra = pr.querySelector(".palabra"), campo = pr.querySelector("input"), ejemplos = JSON.parse(pr.dataset.ejemplos);
  let i = 0, bucle;
  const pintar = txt => {{
    palabra.replaceChildren(...[...txt].map((ch, n) => {{ const s = document.createElement("span"); s.textContent = ch === " " ? "\\u00a0" : ch; s.style.setProperty("--n", n); return s; }}));
    palabra.style.setProperty("--largo", Math.max(txt.length, 4));
    palabra.setAttribute("aria-label", txt);
  }};
  const girar = () => {{ i = (i + 1) % ejemplos.length; pintar(ejemplos[i]); }};
  pintar(ejemplos[0]);
  if (!quieto) bucle = setInterval(girar, 2400);
  campo.addEventListener("input", () => {{ clearInterval(bucle); pintar(campo.value.trim() || ejemplos[i]); }});
  pr.querySelectorAll(".tonos button").forEach(b => b.addEventListener("click", () => {{
    pr.querySelectorAll(".tonos button").forEach(o => o.setAttribute("aria-pressed", o === b));
    document.documentElement.style.setProperty("--tono", b.dataset.c); document.documentElement.style.setProperty("--sobre", b.dataset.s);
  }}));
  pr.querySelector(".usar").addEventListener("click", () => {{
    const idea = document.querySelector("form.presu textarea");
    if (idea && campo.value.trim()) idea.value = "Texto: " + campo.value.trim() + "\\n";
  }});
}}
document.querySelectorAll("form.presu").forEach(f => f.addEventListener("submit", ev => {{
  ev.preventDefault();
  const d = new FormData(f), l = ["Hola, quiero un presupuesto de " + f.dataset.tema + ".", ""];
  [["nombre", "Nombre"], ["uds", "Unidades"], ["fecha", "Lo necesito para"], ["idea", "Qué necesito"]].forEach(([k, t]) => {{ if (d.get(k)) l.push(t + ": " + d.get(k)); }});
  window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(l.join("\\n")), "_blank", "noopener");
}}));
document.querySelectorAll("form.comprar").forEach(f => f.addEventListener("submit", ev => {{
  ev.preventDefault();
  const d = new FormData(f), item = {{ref: f.dataset.ref, nombre: f.dataset.nombre, precio: Number(f.dataset.precio), color: d.get("color") || "", texto: (d.get("texto") || "").trim(), uds: 1}};
  let cesta = [];
  try {{ cesta = JSON.parse(localStorage.getItem("cesta") || "[]"); }} catch (err) {{}}
  const igual = cesta.find(l => l.ref === item.ref && l.color === item.color && (l.texto || "") === item.texto);
  if (igual) igual.uds++; else cesta.push(item);
  try {{ localStorage.setItem("cesta", JSON.stringify(cesta)); }} catch (err) {{}}
  location.href = "{raiz}index.html#cesta";
}}));
</script>
</body>
</html>
"""


TONOS = [("Arcilla", "#B16A50", "#F2EFE8"), ("Cobalto", "#2848AA", "#F2EFE8"), ("Vino", "#682C3D", "#F2EFE8"), ("Oliva", "#777D60", "#F2EFE8"),
         ("Mantequilla", "#E9DB99", "#333333"), ("Lila", "#B6A8C5", "#333333"), ("Grafito", "#333333", "#F2EFE8")]


def heroe(*, etiqueta, h1, entrada, ejemplos, migas_html="", extra=""):
    tonos = "".join(f'<button type="button" data-c="{c}" data-s="{s2}" style="--c:{c}" aria-label="{n}" aria-pressed="{str(i == 0).lower()}"></button>'
                    for i, (n, c, s2) in enumerate(TONOS))
    return f"""<section class="hero"><div class="manchas" aria-hidden="true"><i></i><i></i><i></i></div><div class="ancho hero-rej">
  <div class="hero-txt">{migas_html}
    <span class="etq">{e(etiqueta)}</span>
    <h1>{e(h1)}</h1>
    <p class="intro">{e(entrada)}</p>
    <p class="botones"><a class="btn" href="#presupuesto">Pedir presupuesto <b>→</b></a>{extra}</p>
  </div>
  <div class="probador" id="probador" data-ejemplos='{e(json.dumps(ejemplos, ensure_ascii=False))}'>
    <span class="etq">Pruébalo</span>
    <div class="lienzo"><div class="palabra" role="img"></div></div>
    <div class="mandos"><input aria-label="Escribe un nombre" placeholder="Escribe un nombre…" maxlength="14" autocomplete="off">
      <div class="tonos" role="group" aria-label="Color">{tonos}</div></div>
    <a class="usar" href="#presupuesto">Lo quiero así →</a>
  </div>
</div></section>"""


def cinta(cats, prefijo, actual=None):
    una = "".join(f'<a href="{prefijo}{c["slug"]}/">{e(c["corto"])}</a><i>✦</i>' for c in cats if c is not actual)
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


def tarjeta(p, raiz, T):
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
    colores = ["#B16A50", "#2848AA", "#682C3D", "#777D60", "#E9DB99", "#B6A8C5", "#333333", "#C9B59C"]
    claros = {"#E9DB99", "#B6A8C5", "#C9B59C"}

    def carta(c, n, prefijo):
        col = colores[n % len(colores)]
        return (f'<a class="cat rv" href="{prefijo}{c["slug"]}/" style="--c:{col};--s:{"#333333" if col in claros else "#F2EFE8"};--i:{n % 4}">'
                f'<small>{n + 1:02d} · {e(c["grupo"])}</small><strong>{e(c["nombre"])}</strong><span>{e(c["entrada"])}</span><em>Ver más <b>→</b></em></a>')

    pasos = "".join(f'<li class="rv" style="--i:{n}"><strong>{e(a)}</strong><span>{e(b)}</span></li>' for n, (a, b) in enumerate(S["pasos"]))
    cuerpo = f"""{heroe(etiqueta="Taller propio · " + T["lugar"], h1=S["h1"], entrada=S["entrada"],
                  ejemplos=["Álex", "Coraima", "Equipo 7", "Lucía", "4.º B", "Marta & Dani"],
                  extra=' <a class="btn linea" href="#categorias">Ver qué hacemos</a>')}
{cinta(cats, "")}
<section class="sec" id="categorias"><div class="ancho"><div class="cab rv"><span class="etq">Qué hacemos</span><h2>Un personalizado<br><em>para cada ocasión</em></h2></div>
  <div class="rej-cat">{"".join(carta(c, n, "") for n, c in enumerate(cats))}</div></div></section>
<section class="sec oscuro" id="como"><div class="ancho"><div class="cab rv"><span class="etq">Cómo pedir</span><h2>Tres pasos,<br><em>sin sorpresas</em></h2></div>
  <ol class="pasos">{pasos}</ol></div></section>
<section class="sec"><div class="ancho"><div class="cab rv"><span class="etq">Por qué SENVA</span><h2>Lo que nos <em>diferencia</em></h2></div>
  <div class="rej-raz">{"".join(f'<div class="rv" style="--i:{n}"><h3>{e(a)}</h3><p>{e(b)}</p></div>' for n, (a, b) in enumerate(S["razones"]))}</div></div></section>
<div class="cinta grande" aria-hidden="true"><div class="tira">{"".join(f"<span>{x}</span><i>✦</i>" for x in ["Tu nombre", "Tu dorsal", "Tu fecha", "Tus colores", "Tu equipo", "Tu logotipo"]) * 2}</div></div>
{bloque_faq(S["faq"])}
{bloque_presupuesto("un pedido personalizado", T)}"""
    org = {"@context": "https://schema.org", "@type": "OnlineStore", "name": S["nombre"], "description": S["descripcion"],
           "email": T["email"], "areaServed": "ES", "parentOrganization": {"@type": "Organization", "name": T["marca"]},
           "address": {"@type": "PostalAddress", "addressLocality": "Valladolid", "addressCountry": "ES"}}
    if base:
        org["url"] = base + "/personalizados/"
        org["logo"] = base + "/img/logo.png"
    escribir("index.html", pagina(raiz="../", ruta="personalizados/", titulo=S["titulo"], descripcion=S["descripcion"],
                                  cuerpo=cuerpo, datos=[org, ld_faq(S["faq"])], **comunes))
    rutas.append("personalizados/")

    # ---------- Categorías ----------
    for c in cats:
        ruta = f'personalizados/{c["slug"]}/'
        mios = [p for p in prods if p.get("seccion") == c["slug"]]
        if mios:
            tienda = ('<section class="sec" id="tienda"><div class="ancho"><div class="cab rv"><span class="etq">Tienda</span><h2>Disponibles <em>ahora</em></h2></div><div class="rejilla">'
                      + "".join(tarjeta(p, "../../", T) for p in mios) + "</div></div></section>")
        else:
            tienda = ""
        otras = [o for o in cats if o["grupo"] == c["grupo"] and o is not c] + [o for o in cats if o["grupo"] != c["grupo"]]
        cuerpo = f"""{heroe(etiqueta=c["grupo"], h1=c["h1"], entrada=c["entrada"], ejemplos=c.get("ejemplos") or ["Álex", "Lucía", "Equipo 7", "Marta & Dani"],
                  migas_html=f'<nav class="migas" aria-label="Estás en"><a href="../">Personalizados</a> › <span>{e(c["nombre"])}</span></nav>',
                  extra=' <a class="btn linea" href="#tienda">Comprar ahora</a>' if mios else "")}
{cinta(cats, "../", c)}
{tienda}
<section class="sec"><div class="ancho dos">
  <div class="rv"><span class="etq">Qué hacemos</span><h2>{e(c["nombre"])} <em>a tu medida</em></h2>{"".join(f"<p>{e(t)}</p>" for t in c["texto"])}</div>
  <ul class="lista">{"".join(f'<li class="rv" style="--i:{n}"><b>{n + 1:02d}</b>{e(q)}</li>' for n, q in enumerate(c["que"]))}</ul>
</div></section>
<section class="sec oscuro"><div class="ancho"><div class="cab rv"><span class="etq">Cómo pedir</span><h2>Tres pasos,<br><em>sin sorpresas</em></h2></div>
  <ol class="pasos">{pasos}</ol></div></section>
{bloque_faq(c["faq"] + S["faq"][3:5])}
{bloque_presupuesto(c["nombre"].lower(), T)}
<section class="sec"><div class="ancho"><div class="cab rv"><span class="etq">También hacemos</span><h2>Sigue <em>mirando</em></h2></div><div class="rej-cat">{"".join(carta(o, cats.index(o), "../") for o in otras[:4])}</div></div></section>"""
        datos = [migas([("Personalizados", "personalizados/"), (c["nombre"], ruta)], base), ld_faq(c["faq"] + S["faq"][3:5])]
        datos += [ld_producto(p, T, base + "/" + ruta) for p in mios]
        escribir(os.path.join(c["slug"], "index.html"),
                 pagina(raiz="../../", ruta=ruta, titulo=c["titulo"], descripcion=c["descripcion"], cuerpo=cuerpo, datos=datos, **comunes))
        rutas.append(ruta)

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


def escribir(rel, texto):
    destino = os.path.join(AQUI, rel)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    with open(destino, "w", encoding="utf-8") as f:
        f.write(texto)


if __name__ == "__main__":
    main()
