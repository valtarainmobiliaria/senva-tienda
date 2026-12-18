"""Franja común con las tres marcas de SENVA (Studios, Kids y Details).
La usan index.html (a mano), kids/generar.py y personalizados/generar.py."""
MARCAS = [
    ("studios", "SENVA Studios", "https://senvastudios.com/", 271),
    ("kids", "SENVA Kids", "https://senvakids.com/", 421),
    ("details", "SENVA Details", "https://senvastudios.com/personalizados/", 490),
]
CSS = ("<style>.mx{background:#333;display:flex;justify-content:center;align-items:center;gap:30px;"
       "padding:10px 16px;min-height:44px;box-sizing:border-box;position:relative;z-index:30}"
       ".mx a{display:flex;opacity:.62;transition:opacity .2s}"
       ".mx a:hover,.mx a:focus-visible,.mx a.mx-on{opacity:1}.mx img{height:var(--h);width:auto;display:block}"
       ".mx-studios{--h:19px}.mx-kids{--h:12px}.mx-details{--h:14px}.mx a.mx-on img{height:calc(var(--h)*1.45)}"
       "@media(max-width:480px){.mx{gap:18px;padding:9px 12px;min-height:38px}.mx-studios{--h:16px}"
       ".mx-kids{--h:10px}.mx-details{--h:12px}}</style>")

def franja(actual, carpeta_img):
    enlaces = []
    for clave, nombre, url, ancho in MARCAS:
        on = clave == actual
        enlaces.append(
            f'<a href="{url}" class="mx-{clave}{" mx-on" if on else ""}"'
            f'{" aria-current=\"page\"" if on else ""} title="{nombre}">'
            f'<img src="{carpeta_img}marcas/{clave}.png" alt="{nombre}" width="{ancho}" height="72"></a>')
    return CSS + '<nav class="mx" aria-label="Marcas de SENVA">' + "".join(enlaces) + "</nav>"

if __name__ == "__main__":
    print(franja("studios", "img/"))
