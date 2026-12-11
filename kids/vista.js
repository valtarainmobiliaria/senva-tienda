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

  function uid(p) { return p + Math.random().toString(36).slice(2, 7); }
  function luna(cx, cy, r, color, fondo) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + color + '"/><circle cx="' + n2(cx + r * 0.48) + '" cy="' + n2(cy - r * 0.28) + '" r="' + n2(r * 0.88) + '" fill="' + fondo + '"/>';
  }
  function corazon(cx, cy, s, color) {
    return '<path transform="translate(' + n2(cx) + ' ' + n2(cy) + ') scale(' + n2(s) + ')" d="M0 13C-16 2-15-11-7-12c4-1 6 2 7 4 1-2 3-5 7-4 8 1 9 14-7 25z" fill="' + color + '"/>';
  }
  function conejito(cx, cy, s) {
    var c = '#f6efe4', m = '#f2c9c0', o = '#5a4638';
    return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')">' +
      '<ellipse cx="-14" cy="-46" rx="10" ry="26" fill="' + c + '" transform="rotate(-10 -14 -46)"/><ellipse cx="14" cy="-46" rx="10" ry="26" fill="' + c + '" transform="rotate(10 14 -46)"/>' +
      '<ellipse cx="-14" cy="-44" rx="4.5" ry="17" fill="' + m + '" transform="rotate(-10 -14 -44)"/><ellipse cx="14" cy="-44" rx="4.5" ry="17" fill="' + m + '" transform="rotate(10 14 -44)"/>' +
      '<circle r="32" fill="' + c + '"/><ellipse cy="9" rx="4.5" ry="3.4" fill="' + o + '"/>' +
      '<path d="M-5 14q5 5 10 0" fill="none" stroke="' + o + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M-18-4q5-5 10 0M8-4q5-5 10 0" fill="none" stroke="' + o + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="-20" cy="9" r="5" fill="#eeb7a6" opacity=".8"/><circle cx="20" cy="9" r="5" fill="#eeb7a6" opacity=".8"/></g>';
  }
  /* contorno claro alrededor del texto, como las letras en relieve */
  var BORDE = function (c, w) { return 'stroke="' + c + '" stroke-width="' + (w || 8) + '" stroke-linejoin="round" paint-order="stroke"'; };

  /* ---------- estrella (de pared y con luz) ---------- */
  function vEstrella(d, luz) {
    var c = luz ? BLANCO : col(d.color), f = luz ? '#fff3cf' : col(d.fondo, CREMA), tx = luz ? col(d.color) : c;
    var id = uid('e'), mod = luz ? (d.modelo || 'Nubes') : 'Nubes';
    var nb = luz ? mezcla(tx, BLANCO, .25) : c;
    var fuera = estrella(200, 212, 150, 84), dentro = estrella(200, 212, 124, 72);
    var s = '<svg viewBox="0 0 400 400" role="img" aria-label="Estrella con el nombre ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><polygon points="' + dentro + '" stroke="#000" stroke-width="16" stroke-linejoin="round"/></clipPath>' +
      (luz ? '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="' + LUZ + '"/></radialGradient>' +
        '<filter id="' + id + 'f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="22"/></filter>' : '') + '</defs>' +
      (luz ? '<circle cx="200" cy="212" r="150" fill="#ffd97a" opacity=".55" filter="url(#' + id + 'f)"/>' : '') +
      '<polygon points="' + fuera + '" fill="' + sombra(c) + '" stroke="' + sombra(c) + '" stroke-width="44" stroke-linejoin="round" transform="translate(0 7)"/>' +
      '<polygon points="' + fuera + '" fill="' + c + '" stroke="' + c + '" stroke-width="44" stroke-linejoin="round"/>' +
      '<polygon points="' + dentro + '" fill="' + (luz ? 'url(#' + id + 'g)' : f) + '" stroke="' + (luz ? LUZ : f) + '" stroke-width="16" stroke-linejoin="round"/>';
    var yNombre = 234;
    if (mod === 'Arcoíris') {
      s += '<g fill="none"><path d="M140 330a60 60 0 0 1 120 0" stroke="' + tx + '" stroke-width="17"/>' +
        '<path d="M157 330a43 43 0 0 1 86 0" stroke="' + ARENA + '" stroke-width="17"/><path d="M174 330a26 26 0 0 1 52 0" stroke="' + BLANCO + '" stroke-width="17"/></g>' +
        estrellita(186, 118, 12, tx) + estrellita(214, 132, 7, mezcla(tx, BLANCO, .3)) + estrellita(282, 248, 7, tx, -100);
      yNombre = 226;
    } else if (mod === 'Nube') {
      s += '<g transform="translate(0 3)" opacity=".18">' + nube(212, 296, 1.15, '#8a7a5c') + '</g>' + nube(212, 292, 1.15, BLANCO) +
        estrellita(150, 290, 9, tx) + estrellita(262, 168, 8, tx, -100) + estrellita(200, 124, 11, tx);
      yNombre = 230;
    } else {
      s += '<g clip-path="url(#' + id + ')"><rect x="60" y="306" width="280" height="110" fill="' + nb + '"/>' + nube(150, 296, 1.2, nb) + nube(236, 304, 1.0, nb) + nube(292, 314, 0.7, nb) + '</g>' +
        estrellita(200, 124, 13, tx) + estrellita(284, 262, 8, tx, -100);
    }
    return s + '<g transform="rotate(-6 200 212)">' + texto(d.nombre || 'Nombre', 200, yNombre, 70, 176, CURSIVA, tx, F_CURSIVA + (luz ? ' ' + BORDE(BLANCO, 7) : '')) + '</g></svg>';
  }

  /* ---------- cuadro de nacimiento ---------- */
  var ICONOS = {
    fecha: '<rect x="-11" y="-9" width="22" height="20" rx="4"/><path d="M-11-2h22M-5-13v6M5-13v6"/>',
    hora: '<circle r="11"/><path d="M0-6v6l4 3"/>',
    peso: '<path d="M-10 10h20l-3-15h-14z"/><circle cy="-10" r="4"/>',
    talla: '<rect x="-13" y="-5" width="26" height="10" rx="2" transform="rotate(-35)"/>'
  };
  /* fila de datos (fecha, hora, peso, talla) centrada en cx */
  function datosFila(d, cx, y, ancho, max, colorIcono, colorLetra, colorLinea) {
    var s = '', datos = ['fecha', 'hora', 'peso', 'talla'].filter(function (k) { return d[k]; }).slice(0, max || 4);
    var x0 = cx - (datos.length - 1) * ancho / 2;
    datos.forEach(function (k, i) {
      var x = x0 + i * ancho;
      s += '<g transform="translate(' + n2(x) + ' ' + y + ')" fill="none" stroke="' + colorIcono + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + ICONOS[k] + '</g>' +
        texto(d[k], n2(x), y + 34, 16, ancho - 12, 'Nunito,system-ui,sans-serif', colorLetra, 'font-weight="800"');
      if (i) s += '<path d="M' + n2(x - ancho / 2) + ' ' + (y - 12) + 'v48" stroke="' + colorLinea + '" stroke-width="1.6"/>';
    });
    return s;
  }
  function colinas(c, y) {
    var s = '<g fill="' + c + '"><rect x="24" y="' + (y - 6) + '" width="452" height="40"/>';
    for (var i = 0; i < 6; i++) s += '<circle cx="' + (62 + i * 76) + '" cy="' + y + '" r="30"/>';
    return s + '</g>';
  }
  function arcoiris(cx, y, R, grosor, colores) {
    return '<g fill="none">' + colores.map(function (c, i) { var r = R - i * grosor; return '<path d="M' + (cx - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0" stroke="' + c + '" stroke-width="' + grosor + '"/>'; }).join('') + '</g>';
  }
  function vNacimiento(d) {
    var mod = d.modelo || 'Arcoíris';
    if (mod === 'Redondo') return vRedondo(d);
    var c = col(d.color), det = col(d.detalle, '#e8bd5a'), id = uid('n'), s = '', nombre = d.nombre || 'Nombre';
    s += '<svg viewBox="0 0 500 400" role="img" aria-label="Cuadro de nacimiento de ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><rect x="24" y="24" width="452" height="352" rx="6"/></clipPath></defs>' +
      '<rect x="4" y="8" width="492" height="388" rx="14" fill="#e2d8c6"/><rect x="4" y="4" width="492" height="388" rx="14" fill="' + BLANCO + '"/>' +
      '<rect x="24" y="24" width="452" height="352" rx="6" fill="' + CREMA + '"/><g clip-path="url(#' + id + ')">';
    if (mod === 'Inicial y osito') {
      var ini = Array.from(nombre)[0].toUpperCase();
      s += luna(388, 74, 24, det, CREMA) + estrellita(286, 62, 11, det) + estrellita(330, 96, 7, det, -100) + estrellita(70, 84, 8, det) +
        '<text x="160" y="250" font-size="250" text-anchor="middle" font-family="' + REDONDA + '" font-weight="700" fill="' + sombra(c) + '" transform="translate(0 5)">' + esc(ini) + '</text>' +
        '<text x="160" y="250" font-size="250" text-anchor="middle" font-family="' + REDONDA + '" font-weight="700" fill="' + c + '">' + esc(ini) + '</text>' +
        '<g transform="rotate(-6 200 190)">' + texto(nombre, 200, 206, 84, 260, CURSIVA, BLANCO, F_CURSIVA + ' ' + BORDE(mezcla(c, '#4a4038', .1), 9)) + '</g>' +
        nube(392, 236, 1.3, BLANCO) + osito(388, 186, 0.95) +
        '<ellipse cx="366" cy="218" rx="12" ry="9" fill="#d8b78c"/><ellipse cx="410" cy="218" rx="12" ry="9" fill="#d8b78c"/>' +
        '<g fill="' + BLANCO + '"><rect x="60" y="282" width="380" height="76" rx="22"/>' + nube(100, 284, 0.8, BLANCO) + nube(400, 284, 0.8, BLANCO) + '</g>' +
        datosFila(d, 250, 306, 92, 4, '#a88f6c', '#8a7558', '#e2d6c0');
      return s + '</g></svg>';
    }
    var cursiva = mod === 'Arcoíris en cursiva';
    if (mod === 'Luna') {
      s += luna(270, 92, 50, det, CREMA) + nube(238, 138, 1.15, BLANCO) +
        nube(110, 96, 0.8, mezcla(c, BLANCO, .45)) + nube(398, 110, 0.75, mezcla(c, BLANCO, .45));
    } else {
      s += arcoiris(250, 150, 76, 20, [c, ARENA, BLANCO]) + nube(176, 148, 1.0, BLANCO) + nube(326, 148, 1.0, BLANCO);
    }
    s += estrellita(88, 64, 13, det) + estrellita(416, 58, 11, det, -70) + estrellita(70, 170, 8, det, -100) + estrellita(432, 168, 8, det);
    s += cursiva ? '<g transform="rotate(-5 250 240)">' + texto(nombre, 250, 258, 100, 380, CURSIVA, c, F_CURSIVA) + '</g>'
      : texto(nombre.toUpperCase(), 250, 256, 82, 400, REDONDA, c, F_REDONDA + ' letter-spacing="2"');
    s += datosFila(d, 250, 292, 104, 4, '#a88f6c', '#8a7558', '#d6c4a4') + colinas(c, 368);
    return s + '</g></svg>';
  }
  function vRedondo(d) {
    var c = col(d.color), det = col(d.detalle, ARENA), id = uid('r'), nombre = d.nombre || 'Nombre';
    var s = '<svg viewBox="0 0 400 400" role="img" aria-label="Placa redonda de nacimiento de ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><circle cx="200" cy="200" r="172"/></clipPath><path id="' + id + 'a" d="M92 128A124 124 0 0 1 308 128"/></defs>' +
      '<circle cx="200" cy="205" r="192" fill="#e2d8c6"/><circle cx="200" cy="200" r="192" fill="' + BLANCO + '"/>' +
      '<circle cx="200" cy="200" r="172" fill="' + CREMA + '"/><g clip-path="url(#' + id + ')">' +
      '<text font-size="34" font-family="' + REDONDA + '" font-weight="700" fill="' + c + '" text-anchor="middle"><textPath href="#' + id + 'a" startOffset="50%">Hola, soy</textPath></text>' +
      '<g transform="rotate(-6 200 150)">' + texto(nombre, 200, 168, 74, 240, CURSIVA, det, F_CURSIVA + ' ' + BORDE(BLANCO, 6)) + '</g>' +
      estrellita(76, 190, 9, det) + estrellita(326, 184, 9, det, -100) + estrellita(108, 122, 7, det) + estrellita(298, 116, 7, det) +
      nube(112, 236, 0.8, BLANCO) + nube(292, 232, 0.75, BLANCO) +
      osito(200, 222, 0.82) +
      '<path d="M20 266Q200 226 380 266V400H20z" fill="' + c + '"/>' +
      '<ellipse cx="178" cy="250" rx="11" ry="8" fill="#d8b78c"/><ellipse cx="222" cy="250" rx="11" ry="8" fill="#d8b78c"/>' +
      datosFila(d, 200, 290, 76, 3, BLANCO, BLANCO, mezcla(c, BLANCO, .4)) +
      corazon(200, 344, 0.7, BLANCO) + '</g></svg>';
    return s;
  }

  /* ---------- guirnalda ---------- */
  function paleta(nombre) { return K.combinaciones[nombre] || K.combinaciones[Object.keys(K.combinaciones)[0]] || ['#9bb092', '#9fb9cf', CREMA]; }
  function vGuirnalda(d) {
    var letras = Array.from((d.nombre || 'Nombre').toUpperCase()).filter(function (c) { return /\S/.test(c); }).slice(0, 10);
    var mod = d.modelo || 'Discos de color', p = paleta(d.combinacion), n = letras.length;
    var hueco = mod === 'Osito y corazón' ? 360 : 436, D = Math.min(80, hueco / (n * 1.2)), paso = D * 1.2, x0 = 250 - (n - 1) * paso / 2;
    var cae = function (x) { var t = (x - 250) / 232; return 52 + (1 - t * t) * 96; };
    var s = '<svg viewBox="0 0 500 250" role="img" aria-label="Guirnalda con el nombre ' + esc(d.nombre) + '">' +
      '<path d="M18 52Q250 244 482 52" fill="none" stroke="#cdb892" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>' +
      '<circle cx="18" cy="40" r="11" fill="' + ARENA + '"/><circle cx="482" cy="40" r="11" fill="' + ARENA + '"/>';
    function bola(x, r, c) { s += '<circle cx="' + n2(x) + '" cy="' + n2(cae(x) + 1.5) + '" r="' + n2(r) + '" fill="' + sombra(c) + '"/><circle cx="' + n2(x) + '" cy="' + n2(cae(x)) + '" r="' + n2(r) + '" fill="' + c + '"/>'; }
    var izq = x0 - D / 2, der = x0 + (n - 1) * paso + D / 2, r = Math.min(11, D * 0.17);
    if (mod === 'Osito y corazón') {
      bola(izq - r * 1.2, r, p[1 % p.length]); bola(der + r * 1.2, r, p[2 % p.length]);
    } else {
      [1, 3.4, 5.6].forEach(function (k, j) {
        var rr = r * (1 - j * 0.12), cc = mod === 'Letras de color' ? (j % 2 ? ARENA : p[j % p.length]) : p[(j + 1) % p.length];
        if (izq - r * k > 30) bola(izq - r * k, rr, cc);
        if (der + r * k < 470) bola(der + r * k, rr, cc);
      });
    }
    letras.forEach(function (ch, i) {
      var x = x0 + i * paso, y = cae(x), c = p[i % p.length], giro = (x - 250) / 232 * -14, fondo, letra;
      if (mod === 'Letras de color') { fondo = BLANCO; letra = claro(c) ? mezcla(c, '#7a6d62', .35) : c; }
      else { fondo = c; letra = claro(c) ? TINTA : BLANCO; }
      if (i) bola(x - paso / 2, r * 0.85, mod === 'Letras de color' ? ARENA : p[(i + 2) % p.length]);
      s += '<g transform="rotate(' + n2(giro) + ' ' + n2(x) + ' ' + n2(y) + ')"><circle cx="' + n2(x) + '" cy="' + n2(y + D * 0.06) + '" r="' + n2(D / 2) + '" fill="' + sombra(fondo) + '"/>' +
        '<circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(D / 2) + '" fill="' + fondo + '"/>' +
        '<text x="' + n2(x) + '" y="' + n2(y + D * 0.2) + '" font-size="' + n2(D * 0.58) + '" text-anchor="middle" font-family="' + REDONDA + '" font-weight="700" fill="' + letra + '">' + esc(ch) + '</text></g>';
    });
    if (mod === 'Osito y corazón') {
      var ox = Math.max(izq - r * 2.4 - 26, 44); s += osito(n2(ox), n2(cae(ox) + 14), 0.8);
      var hx = Math.min(der + r * 2.4 + 16, 458); s += corazon(hx, cae(hx) + 2, 1.5, p[0]);
    }
    return s + '</svg>';
  }

  /* ---------- globo ---------- */
  function vGlobo(d) {
    var mod = d.modelo || 'Nube', c = col(d.color, '#9fb9cf'), c2 = col(d.segundo, ARENA), id = uid('g');
    var s = '<svg viewBox="0 0 400 460" role="img" aria-label="Globo con el nombre ' + esc(d.nombre) + '">' +
      '<defs><clipPath id="' + id + '"><path d="M200 22c88 0 140 62 140 136 0 70-52 128-98 168h-84C112 286 60 228 60 158 60 84 112 22 200 22z"/></clipPath></defs>' +
      '<g stroke="' + BLANCO + '" stroke-width="7" stroke-linecap="round"><path d="M160 322l8 64M240 322l-8 64M186 326l2 60M214 326l-2 60"/></g>' +
      '<g clip-path="url(#' + id + ')"><rect width="400" height="340" fill="' + c + '"/><ellipse cx="200" cy="170" rx="108" ry="190" fill="' + CREMA + '"/>' +
      '<ellipse cx="200" cy="170" rx="70" ry="190" fill="' + c2 + '"/><ellipse cx="200" cy="170" rx="30" ry="190" fill="' + CREMA + '"/>';
    if (mod === 'Conejito') {
      s += '<path d="M40 92Q200 150 360 92" fill="none" stroke="' + BLANCO + '" stroke-width="5"/>';
      [92, 146, 200, 254, 308].forEach(function (x, i) {
        var y = 92 + 58 * (1 - Math.pow((x - 200) / 160, 2)) * 0.98;
        s += '<path d="M' + (x - 20) + ' ' + n2(y - 3) + 'L' + (x + 20) + ' ' + n2(y - 3) + 'L' + x + ' ' + n2(y + 32) + 'z" fill="' + (i % 2 ? CREMA : mezcla(c, '#4a4038', .1)) + '"/>';
      });
    }
    s += '</g><rect x="150" y="314" width="100" height="18" rx="6" fill="' + BLANCO + '"/>';
    if (mod === 'Nube') {
      return s + '<path d="M158 384h84l-8 52a10 10 0 0 1-10 8h-48a10 10 0 0 1-10-8z" fill="' + sombra(c2) + '"/><rect x="152" y="376" width="96" height="18" rx="7" fill="' + c2 + '"/>' +
        '<g transform="translate(0 4)" opacity=".16">' + nube(196, 196, 2.5, '#4a4038') + '</g>' + nube(196, 190, 2.5, BLANCO) +
        texto(d.nombre || 'Nombre', 204, 212, 64, 188, CURSIVA, c, F_CURSIVA) +
        nube(52, 318, 0.7, BLANCO) + nube(352, 372, 0.75, BLANCO) + estrellita(348, 60, 13, c) + estrellita(58, 392, 11, c2, -70) + '</svg>';
    }
    /* Conejito y Osito: el animal asoma en la cesta y el nombre va en la cesta */
    var cesta = mod === 'Conejito' ? mezcla(c, '#a0583c', .35) : c2;
    s += (mod === 'Conejito' ? conejito(200, 372, 0.72) : osito(200, 376, 0.78)) +
      '<path d="M132 386h136l-12 58a10 10 0 0 1-10 8h-92a10 10 0 0 1-10-8z" fill="' + sombra(cesta) + '"/>' +
      '<path d="M134 384h132l-12 56a10 10 0 0 1-10 8h-88a10 10 0 0 1-10-8z" fill="' + cesta + '"/>' +
      '<rect x="126" y="376" width="148" height="18" rx="8" fill="' + BLANCO + '"/>' +
      '<ellipse cx="178" cy="384" rx="10" ry="8" fill="' + (mod === 'Conejito' ? '#f6efe4' : '#d8b78c') + '"/><ellipse cx="222" cy="384" rx="10" ry="8" fill="' + (mod === 'Conejito' ? '#f6efe4' : '#d8b78c') + '"/>' +
      texto(d.nombre || 'Nombre', 200, 428, 34, 118, CURSIVA, BLANCO, F_CURSIVA) +
      nube(70, 250, 0.85, BLANCO) + nube(336, 196, 0.8, BLANCO) + estrellita(348, 60, 13, c) + estrellita(60, 400, 11, c2, -70) + '</svg>';
    return s;
  }

  function vLetras(d) {
    var p = paleta(d.combinacion), letras = Array.from((d.nombre || 'Nombre').toUpperCase()).slice(0, 8), id = uid('l'), s, i;
    s = '<svg viewBox="0 0 500 290" role="img" aria-label="Cuadro con luz y el nombre ' + esc(d.nombre) + '">' +
      '<defs><filter id="' + id + '" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter></defs>' +
      '<rect x="4" y="8" width="492" height="278" rx="12" fill="#e2d8c6"/><rect x="4" y="4" width="492" height="278" rx="12" fill="' + BLANCO + '"/><rect x="24" y="24" width="452" height="238" rx="5" fill="#fbeecb"/>';
    for (i = 0; i < 5; i++) [58, 228].forEach(function (y) {
      var x = 70 + i * 90;
      s += '<circle cx="' + x + '" cy="' + y + '" r="15" fill="#ffd97a" filter="url(#' + id + ')"/><circle cx="' + x + '" cy="' + y + '" r="8" fill="#fffbe9"/>';
    });
    s += '<text x="250" y="182" font-size="100" data-max="376" data-tam="100" text-anchor="middle" font-family="' + REDONDA + '" font-weight="700" stroke-width="8" letter-spacing="9" stroke-linejoin="round" paint-order="stroke">';
    letras.forEach(function (ch, j) { var c = p[j % p.length]; if (claro(c)) c = mezcla(c, '#e8bd5a', .45); s += '<tspan fill="' + c + '" stroke="' + c + '">' + esc(ch) + '</tspan>'; });
    return s + '</text></svg>';
  }

  /* los animalitos son piezas cerradas: se enseña la imagen del modelo elegido */
  function vAnimal(d) {
    var pr = (K.productos || {})['SK-ANI'] || {}, fotos = pr.fotos || {}, a = fotos[d.modelo] || fotos[Object.keys(fotos)[0]] || 'animalito-zorro';
    return '<img class="vista-foto" src="' + K.raiz + 'img/' + a + '.webp" alt="Placa de pared: ' + esc((d.modelo || '').toLowerCase()) + '">';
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
