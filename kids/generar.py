#!/usr/bin/env python3
"""Genera tienda/kids/index.html a partir de la lista FAMILIAS.
Uso: python3 generar.py
Para añadir una pieza: imagen .webp en img/ (y su miniatura -m.webp) y una entrada en FAMILIAS.
"""
import html
import pathlib
from urllib.parse import quote

AQUI = pathlib.Path(__file__).parent
CORREO = "senvastudios@gmail.com"

# (archivo sin extensión, texto alternativo, ancho, alto)
FAMILIAS = [
    {
        "id": "nacimiento", "color": "salvia",
        "titulo": "Cuadro de nacimiento",
        "frase": "El día que llegó, para siempre en su pared.",
        "texto": "Su nombre en relieve con la fecha, la hora, el peso y la talla. Un recuerdo que se regala una vez y se queda toda la vida.",
        "eliges": ["Nombre", "Fecha y hora", "Peso y talla", "Colores", "Dibujo"],
        "estado": "Por encargo", "nota": "Medida orientativa: 25 × 20 cm.",
        "fotos": [
            ("nacimiento-leo-habitacion", "Cuadro de nacimiento con el nombre Leo, un osito y los datos del nacimiento", 1200, 1200),
            ("nacimiento-lucas-habitacion", "Cuadro de nacimiento con arcoíris y el nombre Lucas en verde salvia", 1200, 1200),
            ("nacimiento-lucas-luna", "Cuadro de nacimiento con luna y nubes en azul", 1200, 1200),
            ("nacimiento-lucas-arcoiris", "Cuadro de nacimiento con arcoíris en tonos rosa y terracota", 1200, 1200),
            ("nacimiento-leo-redondo", "Placa de nacimiento redonda «Hola, soy Leo»", 1200, 1200),
            ("nacimiento-leo", "Cuadro de nacimiento con el nombre Leo", 1200, 1200),
        ],
    },
    {
        "id": "estrella", "color": "mostaza",
        "titulo": "Estrella con nombre",
        "frase": "Para la puerta de su cuarto o encima de la cuna.",
        "texto": "Una estrella de bordes redondeados con su nombre en relieve, nubes y estrellitas. Dos colores a juego con la habitación.",
        "eliges": ["Nombre", "Color del marco", "Color del fondo"],
        "estado": "Por encargo", "nota": "Medida orientativa: 18 cm de ancho.",
        "fotos": [
            ("estrella-martin-pared", "Estrella decorativa verde con el nombre Martín colgada en la pared", 1200, 800),
            ("estrella-lucas", "Estrella con el nombre Lucas en verde salvia y crema", 1200, 800),
            ("estrella-martin", "Estrella con el nombre Martín", 1200, 800),
        ],
    },
    {
        "id": "guirnalda", "color": "rosa",
        "titulo": "Guirnalda de letras",
        "frase": "Su nombre, letra a letra.",
        "texto": "Discos con cada letra unidos por bolitas y rematados con cordón de algodón. Se cuelga en la pared, bajo una balda o en el cabecero.",
        "eliges": ["Nombre", "Combinación de colores", "Remate: osito, corazón o bolas"],
        "estado": "Por encargo", "nota": "",
        "fotos": [
            ("guirnalda-hugo", "Guirnalda con el nombre Hugo en verde, azul y crema bajo una balda", 1200, 1200),
            ("guirnalda-noa", "Guirnalda con el nombre Noa en tonos rosa y amarillo con un osito", 1200, 1200),
            ("guirnalda-varias", "Tres guirnaldas con los nombres Mateo, Lucía y Hugo", 1200, 1200),
        ],
    },
    {
        "id": "animalitos", "color": "terracota",
        "titulo": "Animalitos de pared",
        "frase": "Una pandilla que vigila sus sueños.",
        "texto": "Zorro, oso, mapache, panda, ciervo y conejo en capas de color. Sueltos o en conjunto para llenar una pared.",
        "eliges": ["Animal", "Tamaño", "Paleta nórdica o pastel"],
        "estado": "Por encargo", "nota": "",
        "fotos": [
            ("animalitos-pared", "Cinco placas de animales en una habitación infantil de estilo nórdico", 1200, 800),
            ("animalitos-pastel", "Placas de animales en tonos pastel", 1200, 800),
            ("animalito-zorro", "Placa de zorro en capas naranja y crema", 1200, 1097),
            ("animalito-oso", "Placa de oso con bufanda verde", 1200, 1097),
            ("animalito-mapache", "Placa de mapache en grises", 1200, 800),
            ("animalito-panda", "Placa de panda con bambú", 1200, 1097),
        ],
    },
    {
        "id": "globo", "color": "azul",
        "titulo": "Globo con su nombre",
        "frase": "Para soñar a lo grande.",
        "texto": "Un globo aerostático en relieve con su nombre en una nube o en la cesta, acompañado de nubes y estrellas sueltas.",
        "eliges": ["Nombre", "Colores", "Con conejito o sin él"],
        "estado": "Por encargo", "nota": "",
        "fotos": [
            ("globo-leo-habitacion", "Globo aerostático azul con el nombre Leo en una nube", 1200, 1200),
            ("globo-martina", "Globo aerostático rosa con un conejito y el nombre Martina", 1200, 1200),
            ("globo", "Globo aerostático de pared", 1200, 1200),
        ],
    },
    {
        "id": "luz-estrella", "color": "mostaza", "luz": True,
        "titulo": "Estrella con luz",
        "frase": "Una luz suave para dormirse tranquilo.",
        "texto": "La estrella con su nombre, en versión luz de compañía. La estamos terminando: no la pondremos a la venta hasta haberla probado bien en casa.",
        "eliges": ["Nombre", "Colores", "Nubes o arcoíris"],
        "estado": "Muy pronto", "nota": "",
        "fotos": [
            ("lampara-lucas", "Estrella luminosa con el nombre Lucas y un arcoíris", 1200, 800),
            ("lampara-martin", "Estrella luminosa con el nombre Martín y nubes azules", 1200, 800),
            ("lampara-mateo", "Estrella luminosa en crema con el nombre Mateo", 1200, 800),
        ],
    },
    {
        "id": "luz-letras", "color": "rosa", "luz": True,
        "titulo": "Cuadro de letras con luz",
        "frase": "Su nombre en letras gorditas y luces cálidas.",
        "texto": "Un marco con luz y las letras de su nombre en colores de golosina. También en preparación.",
        "eliges": ["Nombre", "Colores de las letras"],
        "estado": "Muy pronto", "nota": "",
        "fotos": [
            ("bubble-mateo", "Cuadro luminoso con el nombre Mateo en letras de colores", 1200, 1200),
            ("bubble-noa", "Cuadro luminoso con el nombre Noa", 1200, 1200),
            ("bubble-lucia", "Cuadro luminoso con el nombre Lucía", 1200, 1200),
        ],
    },
]

PALETA = [("Salvia", "#9bb092"), ("Crema", "#f4ead6"), ("Arena", "#d9c1a0"), ("Mostaza", "#e8bd5a"),
          ("Rosa empolvado", "#e8b1a8"), ("Terracota", "#c98468"), ("Azul niebla", "#9fb9cf"), ("Gris nube", "#b9b6b2")]

PASOS = [
    ("Elige el diseño", "Mira la colección y quédate con el que más encaje en su habitación."),
    ("Dinos su nombre y los colores", "Escríbenos con el nombre, los datos que quieras poner y la combinación de colores."),
    ("Lo fabricamos para ti", "Te confirmamos precio y plazo. Cuando das el visto bueno, lo imprimimos en nuestro taller de Valladolid y te lo enviamos."),
]

PREGUNTAS = [
    ("¿Es un juguete?", "No. Son piezas de decoración para pared o estantería. Colócalas siempre fuera del alcance de bebés y niños pequeños: llevan piezas pequeñas y cordones."),
    ("¿De qué están hechas?", "De PLA, un plástico de origen vegetal, impreso en 3D capa a capa en nuestro taller. Cada color es una pieza del propio material, no pintura."),
    ("¿Puedo elegir otros colores?", "Sí. La paleta de esta página es orientativa; dinos qué tonos tiene su habitación y te confirmamos los colores disponibles antes de fabricar."),
    ("¿Cuánto cuesta y cuánto tarda?", "Depende del diseño, el tamaño y el número de letras. Escríbenos y te damos precio cerrado y plazo antes de empezar, sin compromiso."),
    ("¿Las piezas con luz ya se pueden pedir?", "Todavía no. Las estamos terminando y probando; puedes escribirnos y te avisamos en cuanto estén listas."),
    ("¿Las imágenes son fotos de la pieza real?", "Son imágenes de diseño que enseñan cómo es cada modelo. La pieza se fabrica por encargo y el acabado real puede variar ligeramente; te enviamos foto de la tuya antes del envío."),
]

e = html.escape


def correo(asunto, cuerpo=""):
    return f"mailto:{CORREO}?subject={quote(asunto)}" + (f"&body={quote(cuerpo)}" if cuerpo else "")


def familia(n, f):
    fotos = f["fotos"]
    a, alt, w, h = fotos[0]
    minis = "".join(
        f'<button type="button" class="mini{" activa" if i == 0 else ""}" data-src="img/{x}.webp" data-alt="{e(t)}" '
        f'data-w="{ww}" data-h="{hh}" aria-label="Ver imagen {i + 1} de {len(fotos)}">'
        f'<img src="img/{x}-m.webp" alt="" loading="lazy" width="120" height="120"></button>'
        for i, (x, t, ww, hh) in enumerate(fotos))
    chips = "".join(f"<li>{e(x)}</li>" for x in f["eliges"])
    luz = f.get("luz")
    cuerpo = f"Hola, me interesa: {f['titulo']}.\n\nNombre: \nColores: \nOtros datos: \n"
    boton = (f'<a class="boton suave" href="{correo("SENVA Kids · Avisadme: " + f["titulo"])}">Avisadme cuando esté</a>'
             if luz else
             f'<a class="boton" href="{correo("SENVA Kids · " + f["titulo"], cuerpo)}">Quiero el mío</a>')
    nota = f'<p class="nota">{e(f["nota"])}</p>' if f["nota"] else ""
    return f'''
<article class="pieza c-{f["color"]}{" con-luz" if luz else ""} aparece" id="{f["id"]}">
  <div class="galeria">
    <div class="mancha" aria-hidden="true"></div>
    <figure class="marco" style="aspect-ratio:{w}/{h}">
      <img class="grande" src="img/{a}.webp" alt="{e(alt)}" width="{w}" height="{h}" {"" if n == 1 else 'loading="lazy"'}>
      <span class="estado{" pronto" if luz else ""}">{e(f["estado"])}</span>
    </figure>
    <div class="minis">{minis}</div>
  </div>
  <div class="ficha">
    <p class="num">{n:02d}</p>
    <h3>{e(f["titulo"])}</h3>
    <p class="frase">{e(f["frase"])}</p>
    <p>{e(f["texto"])}</p>
    <p class="tu">Tú eliges</p>
    <ul class="chips">{chips}</ul>
    {nota}
    {boton}
  </div>
</article>'''


def pagina():
    piezas = "".join(familia(i + 1, f) for i, f in enumerate(FAMILIAS))
    paleta = "".join(f'<li><span style="background:{c}"></span>{e(n)}</li>' for n, c in PALETA)
    pasos = "".join(f'<li class="aparece"><span class="n">{i + 1}</span><h3>{e(t)}</h3><p>{e(x)}</p></li>'
                    for i, (t, x) in enumerate(PASOS))
    faq = "".join(f"<details><summary>{e(p)}</summary><p>{e(r)}</p></details>" for p, r in PREGUNTAS)
    cinta = "".join(f"<span>{e(x)}</span><i>★</i>" for x in
                    ["Con su nombre", "Hecho por encargo", "Impreso en Valladolid", "Colores a tu gusto",
                     "Para regalar", "Decoración infantil"]) * 2
    nav = "".join(f'<a href="#{f["id"]}">{e(f["titulo"])}</a>' for f in FAMILIAS)
    desc = ("Decoración infantil personalizada con su nombre: cuadros de nacimiento, estrellas, guirnaldas, "
            "animalitos y globos. Hecha por encargo en Valladolid.")
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SENVA Kids · Decoración infantil con su nombre</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="SENVA Kids · Decoración infantil con su nombre">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:image" content="img/nacimiento-leo-habitacion.webp">
<meta name="theme-color" content="#fbf5ea">
<link rel="preload" href="../fonts/fredoka.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../fonts/nunito.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<a class="salto" href="#coleccion">Ir a la colección</a>

<header class="cabecera">
  <a class="logo" href="#inicio" aria-label="SENVA Kids, inicio">
    <span class="senva">SENVA</span><span class="kids" aria-hidden="true"><i>k</i><i>i</i><i>d</i><i>s</i></span>
  </a>
  <nav aria-label="Principal">
    <a href="#coleccion">Colección</a>
    <a href="#probador">Pruébalo</a>
    <a href="#como">Cómo se pide</a>
    <a href="#preguntas">Preguntas</a>
  </nav>
  <a class="boton peque" href="{correo("SENVA Kids · Quiero un presupuesto")}">Pedir</a>
</header>

<main id="inicio">
<section class="portada">
  <div class="cielo" aria-hidden="true">
    <span class="nube n1"></span><span class="nube n2"></span><span class="nube n3"></span>
    <span class="est e1">★</span><span class="est e2">★</span><span class="est e3">★</span><span class="est e4">★</span><span class="est e5">★</span>
  </div>
  <div class="portada-texto">
    <p class="sobre">Decoración infantil personalizada</p>
    <h1>Su <em>nombre</em>,<br>en su habitación.</h1>
    <p class="entrada">Cuadros de nacimiento, estrellas, guirnaldas y animalitos hechos por encargo, con su nombre y en los colores de su cuarto.</p>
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
      <circle cx="60" cy="60" r="59"/><text><textPath href="#circ">hecho por encargo ★ con su nombre ★ </textPath></text>
      <path class="cora" d="M60 74c-14-9-20-16-20-23a10 10 0 0 1 20-4a10 10 0 0 1 20 4c0 7-6 14-20 23z"/></svg>
  </div>
</section>

<div class="cinta" aria-hidden="true"><div>{cinta}</div></div>

<section class="probador" id="probador">
  <div class="aparece">
    <p class="sobre">Pruébalo</p>
    <h2>Escribe su nombre</h2>
    <p class="entrada">Así quedaría en una guirnalda. Cambia la combinación hasta dar con la suya.</p>
    <div class="campo">
      <label for="nombre">Nombre</label>
      <input id="nombre" type="text" maxlength="10" value="Lucía" autocomplete="off" spellcheck="false">
    </div>
    <div class="temas" role="group" aria-label="Combinación de colores">
      <button type="button" data-tema="bosque" class="activa"><span style="background:#9bb092"></span><span style="background:#9fb9cf"></span><span style="background:#f4ead6"></span>Bosque</button>
      <button type="button" data-tema="algodon"><span style="background:#e8b1a8"></span><span style="background:#f3c9a5"></span><span style="background:#f0d98a"></span>Algodón</button>
      <button type="button" data-tema="tierra"><span style="background:#c98468"></span><span style="background:#d9c1a0"></span><span style="background:#e8bd5a"></span>Tierra</button>
      <button type="button" data-tema="arcoiris"><span style="background:#9fb9cf"></span><span style="background:#a9cbb0"></span><span style="background:#f0d98a"></span>Arcoíris</button>
    </div>
  </div>
  <div class="tendedero aparece">
    <div class="guirnalda" id="guirnalda" aria-live="polite"></div>
    <a class="boton" id="pedir-nombre" href="{correo("SENVA Kids · Guirnalda de letras")}">Pedir esta guirnalda</a>
  </div>
</section>

<section class="coleccion" id="coleccion">
  <header class="titulo aparece">
    <p class="sobre">La colección</p>
    <h2>Siete ideas para su cuarto</h2>
    <p class="entrada">Todas se hacen por encargo, con su nombre. Imágenes de diseño: el acabado de la pieza real puede variar ligeramente.</p>
    <nav class="indice" aria-label="Colección">{nav}</nav>
  </header>
  {piezas}
</section>

<section class="paleta" id="colores">
  <div class="aparece">
    <p class="sobre">Colores</p>
    <h2>A juego con su habitación</h2>
    <p class="entrada">Tonos suaves que combinan entre sí. La paleta es orientativa: te confirmamos los colores disponibles antes de fabricar.</p>
  </div>
  <ul class="tonos aparece">{paleta}</ul>
</section>

<section class="como" id="como">
  <header class="titulo aparece">
    <p class="sobre">Cómo se pide</p>
    <h2>Tres pasos y es suyo</h2>
  </header>
  <ol class="pasos">{pasos}</ol>
</section>

<section class="preguntas" id="preguntas">
  <header class="titulo aparece">
    <p class="sobre">Preguntas</p>
    <h2>Antes de pedir</h2>
  </header>
  <div class="faq aparece">{faq}</div>
</section>

<section class="cierre">
  <div class="panel aparece">
    <span class="est e1" aria-hidden="true">★</span><span class="est e2" aria-hidden="true">★</span><span class="est e3" aria-hidden="true">★</span>
    <h2>¿Lo hacemos con su nombre?</h2>
    <p>Cuéntanos qué diseño te gusta, el nombre y los colores. Te respondemos con precio y plazo.</p>
    <a class="boton claro" href="{correo("SENVA Kids · Quiero un presupuesto", "Hola, me interesa:\n\nDiseño: \nNombre: \nColores: \n")}">Escribir a {CORREO}</a>
  </div>
</section>
</main>

<footer class="pie">
  <a class="logo" href="#inicio" aria-label="SENVA Kids, inicio">
    <span class="senva">SENVA</span><span class="kids" aria-hidden="true"><i>k</i><i>i</i><i>d</i><i>s</i></span>
  </a>
  <p>La línea infantil de SENVA Studios. Piezas impresas en 3D por encargo en Valladolid.</p>
  <p class="aviso">Artículos de decoración. No son juguetes: mantener fuera del alcance de bebés y niños pequeños.</p>
  <nav aria-label="Pie">
    <a href="../">SENVA Studios</a>
    <a href="../personalizados/">Personalizados</a>
    <a href="../legal.html">Aviso legal</a>
    <a href="mailto:{CORREO}">{CORREO}</a>
  </nav>
</footer>
<script src="app.js" defer></script>
</body>
</html>
'''


if __name__ == "__main__":
    (AQUI / "index.html").write_text(pagina(), encoding="utf-8")
    faltan = [x for f in FAMILIAS for x, *_ in f["fotos"]
              if not (AQUI / "img" / f"{x}.webp").exists() or not (AQUI / "img" / f"{x}-m.webp").exists()]
    print(f"index.html: {len(FAMILIAS)} familias, {sum(len(f['fotos']) for f in FAMILIAS)} imágenes."
          + (f" FALTAN: {faltan}" if faltan else ""))
