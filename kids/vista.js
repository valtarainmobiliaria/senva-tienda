/* SENVA Kids · vista previa de la personalización.
   KidsVista.html(tipo, datos) devuelve el dibujo (SVG) de la pieza con el nombre y los colores elegidos.
   Es una ilustración orientativa: no sustituye a la foto de la pieza. */
(function () {
  'use strict';
  var K = window.KIDS || { colores: {}, combinaciones: {}, raiz: '' };
  var CREMA = '#f4ead6', BLANCO = '#fbfaf6', ARENA = '#d9c1a0', TINTA = '#7a6d62', LUZ = '#ffe9a8';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function col(n, def) { return K.colores[n] || def || '#9bb092'; }
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mezcla(a, b, t) { a = rgb(a); b = rgb(b); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function claro(h) { var c = rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 205; }
  function sombra(h) { return mezcla(h, '#4a4038', 0.16); }
  function n2(v) { return Math.round(v * 10) / 10; }

  function estrella(cx, cy, R, r, giro) {
    var p = [], i, a, rad;
    for (i = 0; i < 10; i++) { a = (giro || -90) * Math.PI / 180 + i * Math.PI / 5; rad = i % 2 ? r : R; p.push(n2(cx + rad * Math.cos(a)) + ',' + n2(cy + rad * Math.sin(a))); }
    return p.join(' ');
  }
  function estrellita(cx, cy, R, color, giro) {
    return '<polygon points="' + estrella(cx, cy, R, R * 0.52, giro) + '" fill="' + color + '" stroke="' + color + '" stroke-width="' + n2(R * 0.3) + '" stroke-linejoin="round"/>';
  }
  function nube(cx, cy, s, color) {
    return '<g fill="' + color + '"><rect x="' + n2(cx - 46 * s) + '" y="' + n2(cy - 4 * s) + '" width="' + n2(92 * s) + '" height="' + n2(26 * s) + '" rx="' + n2(13 * s) + '"/>' +
      '<circle cx="' + n2(cx - 20 * s) + '" cy="' + n2(cy - 4 * s) + '" r="' + n2(18 * s) + '"/><circle cx="' + n2(cx + 10 * s) + '" cy="' + n2(cy - 12 * s) + '" r="' + n2(24 * s) + '"/></g>';
  }
  function osito(cx, cy, s) {
    var c = '#d8b78c', m = '#f1dfc2', o = '#5a4638';
    return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')">' +
      '<circle cx="-26" cy="-24" r="13" fill="' + c + '"/><circle cx="26" cy="-24" r="13" fill="' + c + '"/><circle cx="-26" cy="-24" r="6.5" fill="' + m + '"/><circle cx="26" cy="-24" r="6.5" fill="' + m + '"/>' +
      '<circle r="34" fill="' + c + '"/><ellipse cy="10" rx="15" ry="12" fill="' + m + '"/><ellipse cy="5" rx="5.5" ry="4" fill="' + o + '"/>' +
      '<path d="M-5 12q5 5 10 0" fill="none" stroke="' + o + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M-19-6q5-5 10 0M9-6q5-5 10 0" fill="none" stroke="' + o + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="-21" cy="9" r="5" fill="#eeb7a6" opacity=".7"/><circle cx="21" cy="9" r="5" fill="#eeb7a6" opacity=".7"/></g>';
  }
  /* texto que se encoge si no cabe: data-max = ancho máximo en unidades del dibujo */
  function texto(t, x, y, tam, max, fuente, color, extra) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + tam + '" data-max="' + max + '" data-tam="' + tam + '" text-anchor="middle" ' +
      'font-family="' + fuente + '" fill="' + color + '" ' + (extra || '') + '>' + esc(t) + '</text>';
  }
  var CURSIVA = "'Lobster Two',cursive", REDONDA = 'Fredoka,system-ui,sans-serif';
  var F_CURSIVA = 'font-weight="700" font-style="italic"', F_REDONDA = 'font-weight="700"';

  function vEstrella(d, luz) {
    var c = luz ? BLANCO : col(d.color), f = luz ? '#fff3cf' : col(d.fondo, CREMA), tx = luz ? col(d.color) : c;
    var id = 'e' + Math.random().toString(36).slice(2, 7);
    var nb = luz ? mezcla(tx, BLANCO, .25) : c;
    var fuera = estrella(200, 212, 150, 84), dentro = estrella(200, 212, 124, 72);
    return '<svg viewBox="0 0 400 400" role="img" aria-label="Estrella con el nombre ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><polygon points="' + dentro + '" stroke="#000" stroke-width="16" stroke-linejoin="round"/></clipPath>' +
      (luz ? '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="' + LUZ + '"/></radialGradient>' +
        '<filter id="' + id + 'f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="22"/></filter>' : '') + '</defs>' +
      (luz ? '<circle cx="200" cy="212" r="150" fill="#ffd97a" opacity=".55" filter="url(#' + id + 'f)"/>' : '') +
      '<polygon points="' + fuera + '" fill="' + sombra(c) + '" stroke="' + sombra(c) + '" stroke-width="44" stroke-linejoin="round" transform="translate(0 7)"/>' +
      '<polygon points="' + fuera + '" fill="' + c + '" stroke="' + c + '" stroke-width="44" stroke-linejoin="round"/>' +
      '<polygon points="' + dentro + '" fill="' + (luz ? 'url(#' + id + 'g)' : f) + '" stroke="' + (luz ? LUZ : f) + '" stroke-width="16" stroke-linejoin="round"/>' +
      '<g clip-path="url(#' + id + ')"><rect x="60" y="306" width="280" height="110" fill="' + nb + '"/>' + nube(150, 296, 1.2, nb) + nube(236, 304, 1.0, nb) + nube(292, 314, 0.7, nb) + '</g>' +
      estrellita(200, 124, 13, tx) + estrellita(284, 262, 8, tx, -100) +
      '<g transform="rotate(-6 200 212)">' + texto(d.nombre || 'Nombre', 200, 234, 70, 176, CURSIVA, tx, F_CURSIVA) + '</g></svg>';
  }

  var ICONOS = {
    fecha: '<rect x="-11" y="-9" width="22" height="20" rx="4"/><path d="M-11-2h22M-5-13v6M5-13v6"/>',
    hora: '<circle r="11"/><path d="M0-6v6l4 3"/>',
    peso: '<path d="M-10 10h20l-3-15h-14z"/><circle cy="-10" r="4"/>',
    talla: '<rect x="-13" y="-5" width="26" height="10" rx="2" transform="rotate(-35)"/>'
  };
  function vNacimiento(d) {
    var c = col(d.color), det = col(d.detalle, '#e8bd5a'), id = 'n' + Math.random().toString(36).slice(2, 7), s = '';
    s += '<svg viewBox="0 0 500 400" role="img" aria-label="Cuadro de nacimiento de ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><rect x="24" y="24" width="452" height="352" rx="6"/></clipPath></defs>' +
      '<rect x="4" y="8" width="492" height="388" rx="14" fill="#e2d8c6"/><rect x="4" y="4" width="492" height="388" rx="14" fill="' + BLANCO + '"/>' +
      '<rect x="24" y="24" width="452" height="352" rx="6" fill="' + CREMA + '"/><g clip-path="url(#' + id + ')">';
    var dib = d.dibujo || 'Arcoíris';
    if (dib === 'Luna') {
      s += '<circle cx="262" cy="92" r="50" fill="' + det + '"/><circle cx="286" cy="78" r="44" fill="' + CREMA + '"/>' + nube(238, 138, 1.15, BLANCO) +
        nube(110, 96, 0.8, mezcla(c, BLANCO, .45)) + nube(398, 110, 0.75, mezcla(c, BLANCO, .45));
    } else if (dib === 'Osito') {
      s += nube(250, 150, 1.5, BLANCO) + osito(250, 104, 1.05) +
        '<ellipse cx="226" cy="140" rx="13" ry="10" fill="#d8b78c"/><ellipse cx="274" cy="140" rx="13" ry="10" fill="#d8b78c"/>' +
        '<circle cx="386" cy="84" r="30" fill="' + det + '"/><circle cx="400" cy="76" r="26" fill="' + CREMA + '"/>';
    } else {
      s += '<g fill="none" stroke-linecap="butt"><path d="M174 150a76 76 0 0 1 152 0" stroke="' + c + '" stroke-width="20"/>' +
        '<path d="M194 150a56 56 0 0 1 112 0" stroke="' + ARENA + '" stroke-width="20"/><path d="M214 150a36 36 0 0 1 72 0" stroke="' + BLANCO + '" stroke-width="20"/></g>' +
        nube(176, 148, 1.0, BLANCO) + nube(326, 148, 1.0, BLANCO);
    }
    s += estrellita(88, 64, 13, det) + estrellita(416, 58, 11, det, -70) + estrellita(70, 170, 8, det, -100) + estrellita(432, 168, 8, det);
    s += texto((d.nombre || 'Nombre').toUpperCase(), 250, 256, 82, 400, REDONDA, c, F_REDONDA + ' letter-spacing="2"');
    var datos = ['fecha', 'hora', 'peso', 'talla'].filter(function (k) { return d[k]; });
    var ancho = 104, x0 = 250 - (datos.length - 1) * ancho / 2;
    datos.forEach(function (k, i) {
      var x = x0 + i * ancho;
      s += '<g transform="translate(' + x + ' 292)" fill="none" stroke="#a88f6c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + ICONOS[k] + '</g>' +
        texto(d[k], x, 326, 16, ancho - 12, 'Nunito,system-ui,sans-serif', '#8a7558', 'font-weight="800"');
      if (i) s += '<path d="M' + (x - ancho / 2) + ' 280v48" stroke="#d6c4a4" stroke-width="1.6"/>';
    });
    s += '<g fill="' + c + '"><rect x="24" y="362" width="452" height="20"/>';
    for (var i = 0; i < 6; i++) s += '<circle cx="' + (62 + i * 76) + '" cy="368" r="30"/>';
    return s + '</g></g></svg>';
  }

  function paleta(nombre) { return K.combinaciones[nombre] || K.combinaciones[Object.keys(K.combinaciones)[0]] || ['#9bb092', '#9fb9cf', CREMA]; }
  function vGuirnalda(d) {
    var letras = Array.from((d.nombre || 'Nombre').toUpperCase()).filter(function (c) { return /\S/.test(c); }).slice(0, 10);
    var p = paleta(d.combinacion), n = letras.length, D = Math.min(80, 436 / (n * 1.2)), paso = D * 1.2, x0 = 250 - (n - 1) * paso / 2;
    var cae = function (x) { var t = (x - 250) / 232; return 52 + (1 - t * t) * 96; };
    var s = '<svg viewBox="0 0 500 250" role="img" aria-label="Guirnalda con el nombre ' + esc(d.nombre) + '">' +
      '<path d="M18 52Q250 244 482 52" fill="none" stroke="#cdb892" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>' +
      '<circle cx="18" cy="40" r="11" fill="' + ARENA + '"/><circle cx="482" cy="40" r="11" fill="' + ARENA + '"/>';
    function bola(x, r, c) { s += '<circle cx="' + n2(x) + '" cy="' + n2(cae(x) + 1.5) + '" r="' + n2(r) + '" fill="' + sombra(c) + '"/><circle cx="' + n2(x) + '" cy="' + n2(cae(x)) + '" r="' + n2(r) + '" fill="' + c + '"/>'; }
    var izq = x0 - D / 2, der = x0 + (n - 1) * paso + D / 2, r = Math.min(11, D * 0.17);
    var rem = d.remate || 'Bolas';
    bola(Math.max(izq - r * 1.2, 34), r, p[1 % p.length]); bola(Math.min(der + r * 1.2, 466), r, p[1 % p.length]);
    if (rem === 'Bolas') { bola(Math.max(izq - r * 3.4, 26), r * 0.8, p[2 % p.length]); bola(Math.min(der + r * 3.4, 474), r * 0.8, p[2 % p.length]); }
    letras.forEach(function (ch, i) {
      var x = x0 + i * paso, y = cae(x), c = p[i % p.length], giro = (x - 250) / 232 * -14;
      if (i) bola(x - paso / 2, r * 0.85, p[(i + 2) % p.length]);
      s += '<g transform="rotate(' + n2(giro) + ' ' + n2(x) + ' ' + n2(y) + ')"><circle cx="' + n2(x) + '" cy="' + n2(y + D * 0.06) + '" r="' + n2(D / 2) + '" fill="' + sombra(c) + '"/>' +
        '<circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(D / 2) + '" fill="' + c + '"/>' +
        '<text x="' + n2(x) + '" y="' + n2(y + D * 0.2) + '" font-size="' + n2(D * 0.58) + '" text-anchor="middle" font-family="' + REDONDA + '" font-weight="700" fill="' + (claro(c) ? TINTA : BLANCO) + '">' + esc(ch) + '</text></g>';
    });
    if (rem === 'Corazón') {
      var hx = Math.min(der + r * 3.6, 470), hy = cae(hx) + 4;
      s += '<path transform="translate(' + n2(hx) + ' ' + n2(hy) + ') scale(' + n2(r / 9) + ')" d="M0 13C-16 2-15-11-7-12c4-1 6 2 7 4 1-2 3-5 7-4 8 1 9 14-7 25z" fill="' + p[0] + '"/>';
    } else if (rem === 'Osito') {
      var ox = Math.max(izq - r * 3.8, 34); s += osito(n2(ox), n2(cae(ox) + 6), n2(r / 15));
    }
    return s + '</svg>';
  }

  function vGlobo(d) {
    var c = col(d.color, '#9fb9cf'), c2 = col(d.segundo, ARENA), id = 'g' + Math.random().toString(36).slice(2, 7);
    return '<svg viewBox="0 0 400 460" role="img" aria-label="Globo con el nombre ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><path d="M200 22c88 0 140 62 140 136 0 70-52 128-98 168h-84C112 286 60 228 60 158 60 84 112 22 200 22z"/></clipPath></defs>' +
      '<g stroke="' + BLANCO + '" stroke-width="7" stroke-linecap="round"><path d="M160 322l8 64M240 322l-8 64M186 326l2 60M214 326l-2 60"/></g>' +
      '<g clip-path="url(#' + id + ')"><rect width="400" height="340" fill="' + c + '"/><ellipse cx="200" cy="170" rx="108" ry="190" fill="' + CREMA + '"/>' +
      '<ellipse cx="200" cy="170" rx="70" ry="190" fill="' + c2 + '"/><ellipse cx="200" cy="170" rx="30" ry="190" fill="' + CREMA + '"/></g>' +
      '<rect x="150" y="314" width="100" height="18" rx="6" fill="' + BLANCO + '"/>' +
      '<path d="M158 384h84l-8 52a10 10 0 0 1-10 8h-48a10 10 0 0 1-10-8z" fill="' + sombra(c2) + '"/><rect x="152" y="376" width="96" height="18" rx="7" fill="' + c2 + '"/>' +
      '<g transform="translate(0 4)" opacity=".16">' + nube(196, 196, 2.5, '#4a4038') + '</g>' + nube(196, 190, 2.5, BLANCO) +
      texto(d.nombre || 'Nombre', 204, 212, 64, 188, CURSIVA, c, F_CURSIVA) +
      nube(52, 318, 0.7, BLANCO) + nube(352, 372, 0.75, BLANCO) + estrellita(348, 60, 13, c) + estrellita(58, 392, 11, c2, -70) + '</svg>';
  }

  function vLetras(d) {
    var p = paleta(d.combinacion), letras = Array.from((d.nombre || 'Nombre').toUpperCase()).slice(0, 8), id = 'l' + Math.random().toString(36).slice(2, 7), s, i;
    s = '<svg viewBox="0 0 500 290" role="img" aria-label="Cuadro con luz y el nombre ' + esc(d.nombre) + '">' +
      '<defs><filter id="' + id + '" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter></defs>' +
      '<rect x="4" y="8" width="492" height="278" rx="12" fill="#e2d8c6"/><rect x="4" y="4" width="492" height="278" rx="12" fill="' + BLANCO + '"/><rect x="24" y="24" width="452" height="238" rx="5" fill="#fbeecb"/>';
    for (i = 0; i < 5; i++) [58, 228].forEach(function (y, f) {
      var x = 70 + i * 90 + (f ? 0 : 0);
      s += '<circle cx="' + x + '" cy="' + y + '" r="15" fill="#ffd97a" filter="url(#' + id + ')"/><circle cx="' + x + '" cy="' + y + '" r="8" fill="#fffbe9"/>';
    });
    s += '<text x="250" y="182" font-size="100" data-max="376" data-tam="100" text-anchor="middle" font-family="' + REDONDA + '" font-weight="700" stroke-width="8" letter-spacing="9" stroke-linejoin="round" paint-order="stroke">';
    letras.forEach(function (ch, j) { var c = p[j % p.length]; if (claro(c)) c = mezcla(c, '#e8bd5a', .45); s += '<tspan fill="' + c + '" stroke="' + c + '">' + esc(ch) + '</tspan>'; });
    return s + '</text></svg>';
  }

  var ANIMALES = { 'Zorro': 'animalito-zorro', 'Oso': 'animalito-oso', 'Mapache': 'animalito-mapache', 'Panda': 'animalito-panda' };
  function vAnimal(d) {
    var a = ANIMALES[d.animal] || 'animalito-zorro';
    return '<img class="vista-foto" src="' + K.raiz + 'img/' + a + '.webp" alt="Placa de ' + esc((d.animal || 'zorro').toLowerCase()) + ' para la pared">';
  }

  var TIPOS = { 'estrella': function (d) { return vEstrella(d, false); }, 'estrella-luz': function (d) { return vEstrella(d, true); },
    'nacimiento': vNacimiento, 'guirnalda': vGuirnalda, 'globo': vGlobo, 'letras-luz': vLetras, 'animal': vAnimal };

  /* Encoge los textos que no caben en su hueco. Hay que llamarlo con el dibujo ya en la página. */
  function ajusta(raiz) {
    raiz.querySelectorAll('text[data-max]').forEach(function (t) {
      var max = +t.dataset.max, tam = +t.dataset.tam;
      t.setAttribute('font-size', tam);
      var w = t.getComputedTextLength();
      if (w > max) t.setAttribute('font-size', n2(tam * max / w));
    });
  }
  function pinta(el, tipo, datos) {
    el.innerHTML = (TIPOS[tipo] || vEstrella)(datos || {});
    ajusta(el);
  }
  window.KidsVista = { pinta: pinta, ajusta: ajusta, html: function (tipo, d) { return (TIPOS[tipo] || vEstrella)(d || {}); } };
})();
