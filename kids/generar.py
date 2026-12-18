#!/usr/bin/env python3
"""Genera la tienda SENVA Kids: portada, una página por pieza, cesta, gracias y ayuda.

Uso: python3 generar.py            (hay que repetirlo cada vez que cambie catalogo.json o este archivo)

Qué sale de dónde:
- ../catalogo.json  -> nombre, precio, disponibilidad y campos de personalización de cada pieza (linea «Kids»),
                       colores, combinaciones, envío, plazo, correo y dirección del servidor de pagos.
                       Lo lee también el servidor de pagos: los precios se cambian solo ahí.
- FICHAS (abajo)    -> textos e imágenes de cada pieza.
Las páginas no se editan a mano.
"""
import html
import json
import os
import pathlib
from urllib.parse import quote
import sys as _sys
_sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent.parent))
from marcas import franja as _franja
FRANJA = _franja("kids", "@R@img/")

AQUI = pathlib.Path(__file__).parent
SALIDA = pathlib.Path(os.environ.get("KIDS_SALIDA", AQUI))
PREVIA = bool(os.environ.get("KIDS_PREVIA"))  # vista previa sin servidor: enlaces a index.html
CAT = json.loads((AQUI.parent / "catalogo.json").read_text(encoding="utf-8"))
T = CAT["tienda"]
CORREO = T["email"]
PRODUCTOS = [p for p in CAT["productos"] if p.get("linea") == "Kids"]

# Textos e imágenes de cada pieza: (archivo sin extensión, texto alternativo)
FICHAS = {
    "SK-NAC": {
        "slug": "cuadro-de-nacimiento", "color": "salvia",
        "frase": "El día que llegó, para siempre en su pared.",
        "texto": "Su nombre en relieve con la fecha, la hora, el peso y la talla. Un recuerdo que se regala una vez y se queda toda la vida.",
        "fotos": [("nacimiento-leo-habitacion", "Cuadro de nacimiento con el nombre Leo, un osito y los datos del nacimiento"),
                  ("nacimiento-lucas-habitacion", "Cuadro de nacimiento con arcoíris y el nombre Lucas en verde salvia"),
                  ("nacimiento-lucas-luna", "Cuadro de nacimiento con luna y nubes en azul"),
                  ("nacimiento-lucas-arcoiris", "Cuadro de nacimiento con arcoíris en tonos rosa y terracota"),
                  ("nacimiento-leo-redondo", "Placa de nacimiento redonda «Hola, soy Leo»")],
    },
    "SK-EST": {
        "slug": "estrella-con-nombre", "color": "mostaza",
        "frase": "Para la puerta de su cuarto o encima de la cuna.",
        "texto": "Una estrella de bordes redondeados con su nombre en relieve, nubes y estrellitas. Dos colores a juego con la habitación.",
        "fotos": [("estrella-martin-pared", "Estrella decorativa verde con el nombre Martín colgada en la pared"),
                  ("estrella-lucas", "Estrella con el nombre Lucas en verde salvia y crema"),
                  ("estrella-martin", "Estrella con el nombre Martín")],
    },
    "SK-GUI": {
        "slug": "guirnalda-de-letras", "color": "rosa",
        "frase": "Su nombre, letra a letra.",
        "texto": "Discos con cada letra unidos por bolitas y rematados con cordón de algodón. Se cuelga en la pared, bajo una balda o en el cabecero.",
        "fotos": [("guirnalda-hugo", "Guirnalda con el nombre Hugo en verde, azul y crema bajo una balda"),
                  ("guirnalda-noa", "Guirnalda con el nombre Noa en tonos rosa y amarillo con un osito"),
                  ("guirnalda-varias", "Tres guirnaldas con los nombres Mateo, Lucía y Hugo")],
    },
    "SK-ANI": {
        "slug": "animalitos-de-pared", "color": "terracota",
        "frase": "Una pandilla que vigila sus sueños.",
        "texto": "Catorce animalitos en capas de color: zorro, oso, mapache, panda, ciervo, conejo, jirafa, león, elefante, cebra y sus caritas. Uno solo o varios para llenar una pared: añade a la cesta los que quieras.",
        "fotos": [("animalitos-pared", "Placas de animales en una habitación infantil de estilo nórdico"),
                  ("animalitos-pastel", "Placas de animales en tonos pastel")],
    },
    "SK-GLO": {
        "slug": "globo-con-nombre", "color": "azul",
        "frase": "Para soñar a lo grande.",
        "texto": "Un globo aerostático en relieve con su nombre en una nube, acompañado de nubes y estrellas sueltas.",
        "fotos": [("globo-leo-habitacion", "Globo aerostático azul con el nombre Leo en una nube"),
                  ("globo-martina", "Globo aerostático rosa con un conejito y el nombre Martina"),
                  ("globo", "Globo aerostático de pared")],
    },
    "SK-LES": {
        "slug": "estrella-con-luz", "color": "mostaza",
        "frase": "Una luz suave para dormirse tranquilo.",
        "texto": "La estrella con su nombre, en versión luz de compañía. La estamos terminando: no la pondremos a la venta hasta haberla probado bien en casa.",
        "fotos": [("lampara-lucas", "Estrella luminosa con el nombre Lucas y un arcoíris"),
                  ("lampara-martin", "Estrella luminosa con el nombre Martín y nubes azules"),
                  ("lampara-mateo", "Estrella luminosa en crema con el nombre Mateo")],
    },
    "SK-LLE": {
        "slug": "cuadro-de-letras-con-luz", "color": "rosa",
        "frase": "Su nombre en letras gorditas y luces cálidas.",
        "texto": "Un marco con luz y las letras de su nombre en colores de golosina. También en preparación.",
        "fotos": [("bubble-mateo", "Cuadro luminoso con el nombre Mateo en letras de colores"),
                  ("bubble-noa", "Cuadro luminoso con el nombre Noa"),
                  ("bubble-lucia", "Cuadro luminoso con el nombre Lucía")],
    },
}

# Modelos de cada pieza: (valor del campo «modelo», etiqueta de la tarjeta, foto, colores que pone al elegirlo)
MODELOS = {
    "SK-NAC": [("Inicial y osito", "Inicial y osito", "nacimiento-leo-habitacion", {"color": "Salvia", "detalle": "Mostaza"}),
               ("Arcoíris", "Arcoíris", "nacimiento-lucas-habitacion", {"color": "Salvia", "detalle": "Mostaza"}),
               ("Arcoíris", "Arcoíris rosa", "nacimiento-lucas-arcoiris", {"color": "Terracota", "detalle": "Rosa"}),
               ("Arcoíris en cursiva", "Arcoíris en cursiva", "nacimiento-leo", {"color": "Salvia", "detalle": "Mostaza"}),
               ("Luna", "Luna", "nacimiento-lucas-luna", {"color": "Azul niebla", "detalle": "Mostaza"}),
               ("Redondo", "Redondo «Hola, soy»", "nacimiento-leo-redondo", {"color": "Salvia", "detalle": "Arena"})],
    "SK-GUI": [("Discos de color", "Discos de color", "guirnalda-hugo", {"combinacion": "Bosque"}),
               ("Osito y corazón", "Osito y corazón", "guirnalda-noa", {"combinacion": "Algodón"}),
               ("Letras de color", "Letras de color", "guirnalda-varias", {"combinacion": "Bosque"})],
    "SK-ANI": [(v, v, "animal-" + a, {}) for v, a in [
        ("Zorro", "zorro"), ("Oso con bufanda", "oso"), ("Mapache", "mapache"), ("Panda", "panda"), ("Ciervo", "ciervo"),
        ("Conejo", "conejo"), ("Zorro (carita)", "zorro-carita"), ("Oso (carita)", "oso-carita"), ("Mapache (carita)", "mapache-carita"),
        ("Jirafa", "jirafa"), ("León", "leon"), ("Elefante", "elefante"), ("Cebra", "cebra"), ("Zorrito (carita)", "zorrito-carita")]],
    "SK-GLO": [("Nube", "Nombre en la nube", "globo-leo-habitacion", {"color": "Azul niebla", "segundo": "Arena"}),
               ("Conejito", "Conejito", "globo-martina", {"color": "Rosa", "segundo": "Terracota"}),
               ("Osito", "Osito", "globo", {"color": "Salvia", "segundo": "Arena"})],
    "SK-LES": [("Arcoíris", "Arcoíris", "lampara-lucas", {"color": "Salvia"}),
               ("Nubes", "Nubes", "lampara-martin", {"color": "Azul niebla"}),
               ("Nube", "Una nube", "lampara-mateo", {"color": "Arena"})],
}

e = html.escape
ACTIVA = ' class="activa"'


def eur(n):
    return (f"{n:.2f}".replace(".", ",").replace(",00", "")) + " €"


def correo(asunto, cuerpo=""):
    return f"mailto:{CORREO}?subject={quote(asunto)}" + (f"&body={quote(cuerpo)}" if cuerpo else "")


def u(raiz, ruta=""):
    """Enlace interno. En la vista previa no hay servidor que resuelva carpetas: se apunta al index.html."""
    if PREVIA and (ruta == "" or ruta.endswith("/")):
        return raiz + ruta + "index.html"
    return (raiz + ruta) or "./"


def legal(raiz):
    return "#" if PREVIA else "https://senvastudios.com/legal.html"


def precio_txt(p):
    if p.get("precioLetra"):
        return f'{eur(p["precio"])} + {eur(p["precioLetra"])} por letra'
    return eur(p["precio"])


LOGO = ('<span class="senva">SENVA</span><span class="kids" aria-hidden="true"><i>k</i><i>i</i><i>d</i><i>s</i></span>')


def pagina(raiz, titulo, desc, cuerpo, clase=""):
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta name="theme-color" content="#fbf5ea">
<link rel="preload" href="{raiz}fonts/fredoka.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{raiz}fonts/nunito.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{raiz}estilo.css">
</head>
<body data-raiz="{raiz}" class="{clase}">
{FRANJA.replace("@R@", raiz)}
<a class="salto" href="#contenido">Ir al contenido</a>
<header class="cabecera">
  <a class="logo" href="{u(raiz)}" aria-label="SENVA Kids, inicio">{LOGO}</a>
  <nav aria-label="Principal">
    <a href="{u(raiz)}#coleccion">Colección</a>
    <a class="ancho" href="{u(raiz, "ayuda/")}">Cómo se pide</a>
    <a class="ancho" href="{u(raiz, "ayuda/")}#preguntas">Preguntas</a>
  </nav>
  <a class="boton peque cesta-btn" href="{u(raiz, "cesta/")}">Cesta <span class="cuenta" data-cuenta hidden>0</span></a>
</header>
<main id="contenido">
{cuerpo}
</main>
<footer class="pie">
  <a class="logo" href="{u(raiz)}" aria-label="SENVA Kids, inicio">{LOGO}</a>
  <p>La línea infantil de SENVA Studios. Piezas impresas en 3D por encargo.</p>
  <p class="aviso">Artículos de decoración. No son juguetes: mantener fuera del alcance de bebés y niños pequeños.</p>
  <nav aria-label="Pie">
    <a href="{u(raiz)}#coleccion">Colección</a>
    <a href="{u(raiz, "ayuda/")}">Cómo se pide</a>
    <a href="{u(raiz, "cesta/")}">Cesta</a>
    <a href="{legal(raiz)}">Aviso legal y condiciones</a>
    <a href="mailto:{CORREO}">{CORREO}</a>
  </nav>
</footer>
<script src="{raiz}datos.js" defer></script>
<script src="{raiz}vista.js" defer></script>
<script src="{raiz}tienda.js" defer></script>
</body>
</html>
'''


def tarjeta(raiz, p, carga="lazy"):
    f = FICHAS[p["ref"]]
    a, alt = f["fotos"][0]
    pronto = p.get("disponible") is False
    return f'''<a class="tarjeta c-{f["color"]} aparece" href="{u(raiz, f["slug"] + "/")}">
  <span class="t-foto"><img src="{raiz}img/{a}.webp" alt="{e(alt)}" width="600" height="600" loading="{carga}">{'<span class="estado pronto">Muy pronto</span>' if pronto else ""}</span>
  <span class="t-txt"><strong>{e(p["nombre"])}</strong><span class="t-frase">{e(f["frase"])}</span>
  <span class="t-pie"><span class="t-precio">{"Próximamente" if pronto else e(precio_txt(p))}</span><span class="t-ir">{"Ver" if pronto else "Personalizar"} →</span></span></span>
</a>'''


# ---------- portada ----------
def portada():
    raiz = ""
    tarjetas = "".join(tarjeta(raiz, p) for p in PRODUCTOS)
    cinta = "".join(f"<span>{e(x)}</span><i>★</i>" for x in
                    ["Con su nombre", "Tú eliges los colores", "Impreso en Valladolid", "Pago con tarjeta o Bizum",
                     "Para regalar", "Decoración infantil"]) * 2
    temas = "".join(
        f'<button type="button" data-tema="{e(n)}"{ACTIVA if i == 0 else ""}>'
        + "".join(f'<span style="background:{c}"></span>' for c in cs[:3]) + f"{e(n)}</button>"
        for i, (n, cs) in enumerate(T["combinacionesKids"].items()))
    gui = next(p for p in PRODUCTOS if p["ref"] == "SK-GUI")
    cuerpo = f'''
<section class="portada">
  <div class="cielo" aria-hidden="true">
    <span class="nube n1"></span><span class="nube n2"></span><span class="nube n3"></span>
    <span class="est e1">★</span><span class="est e2">★</span><span class="est e3">★</span><span class="est e4">★</span><span class="est e5">★</span>
  </div>
  <div class="portada-texto">
    <p class="sobre">Decoración infantil personalizada</p>
    <h1>Su <em>nombre</em>,<br>en su habitación.</h1>
    <p class="entrada">Cuadros de nacimiento, estrellas, guirnaldas y animalitos con su nombre y en los colores de su cuarto. Los personalizas aquí y ves cómo quedan antes de pedir.</p>
    <div class="acciones">
      <a class="boton" href="#coleccion">Ver la colección</a>
      <a class="boton linea" href="#probador">Probar con su nombre</a>
    </div>
  </div>
  <div class="collage" aria-hidden="true">
    <div class="foto f1"><img src="img/nacimiento-leo-habitacion.webp" alt="" width="1200" height="1200"></div>
    <div class="foto f2"><img src="img/guirnalda-hugo.webp" alt="" width="1200" height="1200"></div>
    <div class="foto f3"><img src="img/globo-martina.webp" alt="" width="1200" height="1200"></div>
    <svg class="sello" viewBox="0 0 120 120"><defs><path id="circ" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/></defs>
      <circle cx="60" cy="60" r="59"/><text><textPath href="#circ">con su nombre ★ en sus colores ★ </textPath></text>
      <path class="cora" d="M60 74c-14-9-20-16-20-23a10 10 0 0 1 20-4a10 10 0 0 1 20 4c0 7-6 14-20 23z"/></svg>
  </div>
</section>

<div class="cinta" aria-hidden="true"><div>{cinta}</div></div>

<section class="coleccion" id="coleccion">
  <header class="titulo aparece">
    <p class="sobre">La colección</p>
    <h2>Elige la suya</h2>
    <p class="entrada">Entra en cada pieza, escribe su nombre y cambia los colores: la ves al momento.</p>
  </header>
  <div class="tarjetas">{tarjetas}</div>
</section>

<section class="probador" id="probador">
  <div class="aparece">
    <p class="sobre">Pruébalo</p>
    <h2>Escribe su nombre</h2>
    <p class="entrada">Así quedaría en una guirnalda. Cambia la combinación hasta dar con la suya.</p>
    <div class="campo">
      <label for="nombre">Nombre</label>
      <input id="nombre" type="text" maxlength="10" value="Lucía" autocomplete="off" spellcheck="false">
    </div>
    <div class="temas" role="group" aria-label="Combinación de colores">{temas}</div>
  </div>
  <div class="tendedero aparece">
    <div class="guirnalda" id="guirnalda" aria-live="polite"></div>
    <a class="boton" id="pedir-nombre" data-base="{u(raiz, "guirnalda-de-letras/")}" href="{u(raiz, "guirnalda-de-letras/")}">Personalizar esta guirnalda</a>
    <p class="nota">{e(precio_txt(gui))}</p>
  </div>
</section>

{pasos_html(raiz)}

<section class="cierre">
  <div class="panel aparece">
    <span class="est e1" aria-hidden="true">★</span><span class="est e2" aria-hidden="true">★</span><span class="est e3" aria-hidden="true">★</span>
    <h2>¿Lo hacemos con su nombre?</h2>
    <p>Elige una pieza, ponle su nombre y sus colores, y la fabricamos para ti.</p>
    <a class="boton claro" href="#coleccion">Empezar</a>
  </div>
</section>'''
    return pagina(raiz, "SENVA Kids · Decoración infantil con su nombre",
                  "Decoración infantil personalizada con su nombre: cuadros de nacimiento, estrellas, guirnaldas, "
                  "animalitos y globos. Elige nombre y colores y mira cómo queda antes de pedir.", cuerpo)


def pasos_html(raiz, enlace=True):
    pasos = [
        ("Elige la pieza", "Mira la colección y quédate con la que más encaje en su habitación."),
        ("Ponle su nombre y sus colores", "En cada pieza escribes el nombre y eliges los colores. La vista previa cambia al momento."),
        ("Paga y la fabricamos", f"Pago seguro con tarjeta o Bizum. {T['plazo']}."),
    ]
    li = "".join(f'<li class="aparece"><span class="n">{i + 1}</span><h3>{e(t)}</h3><p>{e(x)}</p></li>' for i, (t, x) in enumerate(pasos))
    mas = f'<p class="mas"><a href="{u(raiz, "ayuda/")}#preguntas">Envíos, plazos y preguntas frecuentes →</a></p>' if enlace else ""
    return f'''<section class="como" id="como">
  <header class="titulo aparece">
    <p class="sobre">Cómo se pide</p>
    <h2>Tres pasos y es suyo</h2>
  </header>
  <ol class="pasos">{li}</ol>
  {mas}
</section>'''


# ---------- ficha de producto ----------
def campo_modelo(ref, c):
    tarjetas, sup = "", c.get("suplementos", {})
    for i, (v, etq, foto, preset) in enumerate(MODELOS[ref]):
        if v in sup: etq = f"{etq} (+{eur(sup[v])})"
        tarjetas += (f'<label class="mod"><input type="radio" name="modelo" value="{e(v)}"{" checked" if i == 0 else ""} '
                     f'data-etq="{e(etq)}" data-foto="{foto}" data-preset="{e(json.dumps(preset, ensure_ascii=False))}">'
                     f'<img src="../img/{foto}-m.webp" alt="" loading="lazy" width="120" height="120"><b>{e(etq)}</b></label>')
    return (f'<fieldset class="grupo modelos"><legend>{e(c["nombre"])}: <span class="elegido" data-de="modelo"></span></legend>'
            f'<div class="mods{" muchos" if len(MODELOS[ref]) > 6 else ""}">{tarjetas}</div></fieldset>')


def campo_html(c):
    cid, nom = c["id"], e(c["nombre"])
    if c["tipo"] == "texto":
        return (f'<div class="campo{"" if c.get("obligatorio") else " corto"}"><label for="c-{cid}">{nom}</label>'
                f'<input id="c-{cid}" name="{cid}" type="text" maxlength="{c["max"]}" placeholder="{e(c.get("ejemplo", ""))}" '
                f'autocomplete="off" spellcheck="false"></div>')
    if c["tipo"] == "color":
        ops = "".join(
            f'<label class="tono" title="{e(n)}"><input type="radio" name="{cid}" value="{e(n)}"{" checked" if n == c["defecto"] else ""}>'
            f'<span style="background:{h}"></span><b class="oculto">{e(n)}</b></label>' for n, h in T["coloresKids"].items())
        return f'<fieldset class="grupo"><legend>{nom}: <span class="elegido" data-de="{cid}"></span></legend><div class="tonos-sel">{ops}</div></fieldset>'
    ops = ""
    for v in c["valores"]:
        puntos = "".join(f'<i style="background:{h}"></i>' for h in T["combinacionesKids"].get(v, [])[:3]) if cid == "combinacion" else ""
        ops += (f'<label class="pildora"><input type="radio" name="{cid}" value="{e(v)}"{" checked" if v == c["defecto"] else ""}>'
                f'<span>{puntos}{e(v)}</span></label>')
    return f'<fieldset class="grupo"><legend>{nom}</legend><div class="pildoras">{ops}</div></fieldset>'


def ficha(p):
    raiz, f = "../", FICHAS[p["ref"]]
    pronto = p.get("disponible") is False
    obligatorios = "".join(campo_html(c) for c in p["campos"] if c["tipo"] == "texto" and c.get("obligatorio"))
    cortos = "".join(campo_html(c) for c in p["campos"] if c["tipo"] == "texto" and not c.get("obligatorio"))
    resto = "".join(campo_html(c) for c in p["campos"] if c["tipo"] != "texto" and c["id"] != "modelo")
    modelo = campo_modelo(p["ref"], next(c for c in p["campos"] if c["id"] == "modelo")) if p["ref"] in MODELOS else ""
    if cortos:
        cortos = f'<div class="cortos">{cortos}</div><p class="ayuda">Los datos son opcionales: deja en blanco los que no quieras poner.</p>'
    minis = ('<button type="button" class="mini tuya activa" aria-label="Ver tu diseño"><span>Tu<br>diseño</span></button>' + "".join(
        f'<button type="button" class="mini" data-src="{raiz}img/{a}.webp" data-alt="{e(alt)}" aria-label="Ver imagen de ejemplo {i + 1}">'
        f'<img src="{raiz}img/{a}-m.webp" alt="" loading="lazy" width="120" height="120"></button>' for i, (a, alt) in enumerate(f["fotos"])))
    if pronto:
        compra = (f'<p class="pronto-txt">Todavía no se puede pedir. Puedes ir probando cómo quedaría con su nombre.</p>'
                  f'<a class="boton suave" href="{correo("SENVA Kids · Avisadme: " + p["nombre"])}">Avisadme cuando esté</a>'
                  f'<input type="hidden" name="uds" value="1">')
    else:
        compra = (f'<div class="compra"><label class="uds"><span class="oculto">Unidades</span>'
                  f'<input name="uds" type="number" min="1" max="20" value="1" inputmode="numeric"></label>'
                  f'<button class="boton" type="submit">Añadir a la cesta · <span data-precio>{eur(p["precio"])}</span></button></div>'
                  f'<p class="error" role="alert"></p>'
                  f'<div class="anadido" id="anadido" hidden><strong>Añadido a tu cesta.</strong> '
                  f'<span class="anadido-bot"><a class="boton peque" href="{u(raiz, "cesta/")}">Ver la cesta y pagar</a> '
                  f'<a class="boton peque contorno" href="{u(raiz)}#coleccion">Seguir comprando</a></span></div>')
    medida = f'<li><strong>Medida</strong>{e(p["medidas"])} (orientativa)</li>' if p.get("medidas") else ""
    otros = "".join(tarjeta(raiz, o) for o in [x for x in PRODUCTOS if x["ref"] != p["ref"]][:3])
    precio = ('<p class="precio">Muy pronto</p>' if pronto else
              f'<p class="precio"><span data-precio>{eur(p["precio"])}</span>'
              + (f' <small>{e(precio_txt(p))}</small>' if p.get("precioLetra") else "") + "</p>")
    cuerpo = f'''
<nav class="migas" aria-label="Estás en"><a href="{u(raiz)}">Inicio</a> <span>›</span> <a href="{u(raiz)}#coleccion">Colección</a> <span>›</span> {e(p["nombre"])}</nav>
<section class="producto c-{f["color"]}">
  <div class="galeria">
    <div class="escenario">
      <div class="mancha" aria-hidden="true"></div>
      <div class="vista" id="vista" aria-live="polite"></div>
      <img class="foto-ej" id="foto" alt="" src="{raiz}img/{f["fotos"][0][0]}.webp" loading="lazy">
      <span class="estado en-vivo">Vista previa</span>
    </div>
    <div class="minis">{minis}</div>
    <p class="nota centro">La vista previa es un dibujo orientativo; las otras imágenes son ideas de diseño. El acabado real puede variar ligeramente.</p>
  </div>
  <div class="ficha">
    <h1>{e(p["nombre"])}</h1>
    <p class="frase">{e(f["frase"])}</p>
    {precio}
    <p>{e(f["texto"])}</p>
    <form class="personaliza" data-ref="{p["ref"]}" novalidate>
      <h2>{"Elige el tuyo" if p["ref"] == "SK-ANI" else "Hazlo suyo"}</h2>
      {modelo}{obligatorios}{cortos}{resto}
      {compra}
    </form>
    <ul class="datos">
      {medida}
      <li><strong>Material</strong>PLA, un plástico de origen vegetal, impreso en 3D capa a capa.</li>
      <li><strong>Plazo</strong>{e(T["plazo"])}.</li>
      <li><strong>Envío</strong>{eur(T["envio"])}; gratis a partir de {eur(T["envioGratisDesde"])}.</li>
      <li><strong>Uso</strong>Decoración. No es un juguete: colócalo fuera del alcance de bebés y niños pequeños.</li>
    </ul>
  </div>
</section>
<section class="coleccion otras">
  <header class="titulo aparece"><h2>También le va a gustar</h2></header>
  <div class="tarjetas">{otros}</div>
</section>'''
    return pagina(raiz, f'{p["nombre"]} personalizado · SENVA Kids',
                  f'{p["nombre"]} con su nombre y en los colores que elijas. {f["frase"]} Personalízalo y mira cómo queda.', cuerpo)


# ---------- cesta ----------
def cesta():
    raiz = "../"
    campo = lambda k, t, tipo="text", extra="": (f'<div class="campo"><label for="f-{k}">{t}</label>'
                                                  f'<input id="f-{k}" name="{k}" type="{tipo}" required {extra}></div>')
    cp = campo("cp", "Código postal", extra='autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{5}" maxlength="5"')
    cuerpo = f'''
<section class="cesta-pag" id="cesta">
  <h1>Tu cesta</h1>
  <p class="aviso-ko" id="aviso-ko" hidden>El pago no se ha completado y no se te ha cobrado nada. Tu cesta sigue guardada: puedes intentarlo de nuevo.</p>
  <div class="vacio">
    <p>Todavía no has añadido nada.</p>
    <a class="boton" href="{u(raiz)}#coleccion">Ver la colección</a>
  </div>
  <div class="llena">
    <div>
      <ul class="lineas" id="lineas"></ul>
      <dl class="totales">
        <div><dt>Subtotal</dt><dd id="subtotal"></dd></div>
        <div><dt>Envío</dt><dd id="envio"></dd></div>
        <div class="total"><dt>Total</dt><dd id="total"></dd></div>
      </dl>
      <p class="nota" id="falta"></p>
      <p class="nota">Revisa bien el nombre y los datos: fabricamos la pieza tal y como aparecen aquí.</p>
    </div>
    <form class="compra-form" id="form-compra">
      <h2>Datos de envío</h2>
      {campo("nombre", "Nombre y apellidos", extra='autocomplete="name" maxlength="80"')}
      {campo("email", "Correo", "email", 'autocomplete="email" maxlength="120"')}
      {campo("telefono", "Teléfono", "tel", 'autocomplete="tel" maxlength="20"')}
      {campo("direccion", "Dirección", extra='autocomplete="street-address" maxlength="140"')}
      <div class="dos">
        {cp}
        {campo("ciudad", "Localidad", extra='autocomplete="address-level2" maxlength="60"')}
      </div>
      {campo("provincia", "Provincia", extra='autocomplete="address-level1" maxlength="40"')}
      <div class="campo"><label for="f-notas">Notas (opcional)</label><textarea id="f-notas" name="notas" rows="2" maxlength="300"></textarea></div>
      <fieldset class="grupo solo-pago"><legend>Forma de pago</legend>
        <p class="nota">Elige una y pulsa «Ir al pago seguro».</p>
        <div class="pildoras">
          <label class="pildora"><input type="radio" name="metodo" value="tarjeta" checked><span>Tarjeta · Apple Pay · Google Pay</span></label>
          <label class="pildora"><input type="radio" name="metodo" value="bizum"><span>Bizum</span></label>
        </div>
      </fieldset>
      <label class="acepta"><input type="checkbox" name="acepta" required> <span>He revisado la personalización y acepto las <a href="{legal(raiz)}">condiciones de venta</a>. Las piezas hechas con su nombre no admiten devolución, salvo defecto.</span></label>
      <p class="error" id="error-compra" role="alert"></p>
      <button class="boton" id="btn-pagar" type="submit">Ir al pago seguro</button>
      <p class="nota solo-pago">Con tarjeta pagas en la página segura de Stripe; no vemos ni guardamos los datos de tu tarjeta. Con Bizum te enviamos la solicitud de pago al teléfono que nos des.</p>
      <p class="nota solo-correo" hidden>Se abre tu correo con el pedido ya escrito. Te respondemos con la confirmación y la forma de pago antes de fabricar nada.</p>
    </form>
  </div>
</section>'''
    return pagina(raiz, "Tu cesta · SENVA Kids", "Tu cesta de SENVA Kids.", cuerpo)


def gracias():
    raiz = "../"
    cuerpo = f'''
<section class="gracias" id="gracias">
  <span class="est e1" aria-hidden="true">★</span><span class="est e2" aria-hidden="true">★</span>
  <h1>¡Gracias!</h1>
  <p class="entrada" id="gracias-pagado">Hemos recibido tu pedido y ya está en la cola del taller. Te escribiremos al correo que nos has dado cuando salga hacia tu casa.</p>
  <p class="entrada" id="gracias-bizum" hidden>Hemos recibido tu pedido. Has elegido pagar con Bizum: en menos de 24 horas laborables te enviaremos una solicitud de pago por Bizum al teléfono que nos has dado. Empezamos a fabricarlo en cuanto se reciba el pago.</p>
  <p class="nota" id="con-numero" hidden>Número de pedido: <strong id="num-pedido"></strong></p>
  <p class="nota">¿Has visto un error en el nombre o en los datos? Escríbenos cuanto antes a <a href="mailto:{CORREO}">{CORREO}</a>.</p>
  <a class="boton" href="{u(raiz)}">Volver a la tienda</a>
</section>'''
    return pagina(raiz, "Gracias por tu pedido · SENVA Kids", "Pedido recibido.", cuerpo)


def ayuda():
    raiz = "../"
    paleta = "".join(f'<li><span style="background:{c}"></span>{e(n)}</li>' for n, c in T["coloresKids"].items())
    preguntas = [
        ("¿Es un juguete?", "No. Son piezas de decoración para pared o estantería. Colócalas siempre fuera del alcance de bebés y niños pequeños: llevan piezas pequeñas y cordones."),
        ("¿De qué están hechas?", "De PLA, un plástico de origen vegetal, impreso en 3D capa a capa en nuestro taller. Cada color es una pieza del propio material, no pintura."),
        ("¿Los colores son como se ven en pantalla?", "Se parecen mucho, pero cada pantalla enseña los colores a su manera. Si necesitas igualar un tono concreto de su habitación, escríbenos antes de pedir."),
        ("¿Cuánto tarda?", T["plazo"] + ". Cada pieza se fabrica cuando la pides."),
        ("¿Cómo se paga?", "Con tarjeta, Apple Pay o Google Pay en la página segura de Stripe: no vemos ni guardamos los datos de tu tarjeta. Si prefieres Bizum, elígelo al pagar y te enviamos la solicitud de pago al móvil."),
        ("¿Cuánto cuesta el envío?", f"{eur(T['envio'])}, y gratis a partir de {eur(T['envioGratisDesde'])}. Enviamos a la Península y Baleares; para Canarias, Ceuta y Melilla, escríbenos."),
        ("¿Puedo devolverla?", "Al estar hechas con su nombre, las piezas personalizadas no admiten devolución por cambio de opinión. Si llega dañada o con un defecto, escríbenos con una foto y te la reponemos."),
        ("¿Las piezas con luz ya se pueden pedir?", "Todavía no. Las estamos terminando y probando; puedes escribirnos y te avisamos en cuanto estén listas."),
        ("¿Las imágenes son fotos de la pieza real?", "La vista previa es un dibujo que cambia con lo que eliges, y el resto son imágenes de diseño que enseñan cómo es cada modelo. El acabado real puede variar ligeramente."),
    ]
    faq = "".join(f"<details><summary>{e(p)}</summary><p>{e(r)}</p></details>" for p, r in preguntas)
    cuerpo = f'''
{pasos_html(raiz, enlace=False)}
<section class="paleta" id="colores">
  <div class="aparece">
    <p class="sobre">Colores</p>
    <h2>A juego con su habitación</h2>
    <p class="entrada">Tonos suaves que combinan entre sí. Los eliges en cada pieza.</p>
  </div>
  <ul class="tonos aparece">{paleta}</ul>
</section>
<section class="preguntas" id="preguntas">
  <header class="titulo aparece">
    <p class="sobre">Preguntas</p>
    <h2>Antes de pedir</h2>
  </header>
  <div class="faq aparece">{faq}</div>
  <p class="mas">¿Otra duda? Escríbenos a <a href="mailto:{CORREO}">{CORREO}</a></p>
</section>'''
    return pagina(raiz, "Cómo se pide · SENVA Kids", "Cómo pedir, colores, plazos, envíos y preguntas frecuentes de SENVA Kids.", cuerpo, "pag-ayuda")


def datos_js():
    prods = {p["ref"]: {"nombre": p["nombre"], "precio": p["precio"], "precioLetra": p.get("precioLetra", 0),
                        "letrasDe": p.get("letrasDe", "nombre"), "vista": p["vista"], "campos": p["campos"],
                        "disponible": p.get("disponible", True),
                        "fotos": {m[0]: m[2] for m in MODELOS.get(p["ref"], [])[::-1]}, "url": FICHAS[p["ref"]]["slug"] + ("/index.html" if PREVIA else "/")}
             for p in PRODUCTOS}
    d = {"colores": T["coloresKids"], "combinaciones": T["combinacionesKids"], "productos": prods, "envio": T["envio"],
         "gratisDesde": T["envioGratisDesde"], "pagoUrl": T.get("pagoUrl", ""), "email": CORREO}
    return ("/* Generado por generar.py desde ../catalogo.json. No editar a mano. */\n"
            "window.KIDS = " + json.dumps(d, ensure_ascii=False) + ";\nwindow.KIDS.raiz = document.body.dataset.raiz || '';\n")


def escribe(ruta, texto):
    f = SALIDA / ruta
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(texto, encoding="utf-8")


if __name__ == "__main__":
    escribe("index.html", portada())
    for p in PRODUCTOS:
        assert p["ref"] in FICHAS, "Falta la ficha de " + p["ref"]
        escribe(FICHAS[p["ref"]]["slug"] + "/index.html", ficha(p))
    escribe("cesta/index.html", cesta())
    escribe("gracias/index.html", gracias())
    escribe("ayuda/index.html", ayuda())
    escribe("datos.js", datos_js())
    faltan = [x for f in FICHAS.values() for x, _ in f["fotos"]] + [m[2] for ms in MODELOS.values() for m in ms]
    faltan = [x for x in faltan
              if not (AQUI / "img" / f"{x}.webp").exists() or not (AQUI / "img" / f"{x}-m.webp").exists()]
    print(f"{len(PRODUCTOS) + 4} páginas, {len(PRODUCTOS)} piezas ({sum(p.get('disponible') is not False for p in PRODUCTOS)} a la venta)."
          + ("" if T.get("pagoUrl") else " Sin pagoUrl: el pedido sale por correo.")
          + (f" FALTAN IMÁGENES: {faltan}" if faltan else ""))
