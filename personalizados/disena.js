/* SENVA Details · Diseñador: vista previa en directo de cada pieza con tu texto, tipografía, colores y logotipo.
   Todo ocurre en el navegador: el logotipo no se sube a ningún servidor. */
(() => {
  const RAIZ = document.body.dataset.raiz || "../../";
  const WA = (document.body.dataset.wa || "").replace(/\D/g, "");
  const $ = s => document.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const COLORES = [["Blanco", "#EEEBE4"], ["Crema", "#F1E6D0"], ["Arena", "#C9A982"], ["Salvia", "#8FA287"], ["Terracota", "#B6694F"],
    ["Rosa", "#E2B2A8"], ["Azul", "#6F8BAE"], ["Negro", "#232221"], ["Oro", "#CFA45A"], ["Plata", "#B9BCC0"]];
  const HEX = Object.fromEntries(COLORES.map(([n, h]) => [n.toLowerCase(), h]));
  const FONDO = "#E9E3D8";

  let PRODS = [], FUENTES = [], prod, modelo, lineas = [], activa = 0, cPieza, cTexto, logo = null, logoOrig = null;
  const cargadas = {};

  function fuenteUrl(id) { return RAIZ + "personalizados/fuentes/" + id + ".woff2"; }
  function cargarFuente(id) {
    if (!cargadas[id]) {
      const f = new FontFace("F-" + id, `url(${fuenteUrl(id)}) format("woff2")`, { display: "swap" });
      cargadas[id] = f.load().then(x => { document.fonts.add(x); return x; }).catch(() => null);
    }
    return cargadas[id];
  }
  const nombreFuente = id => (FUENTES.find(f => f.id === id) || { nombre: id }).nombre;

  /* ---------- dibujo ---------- */
  const brillo = `<linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
  <filter id="sombra" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="3" dy="7" stdDeviation="6" flood-color="#3b2a18" flood-opacity=".28"/></filter>
  <filter id="rel" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx=".7" dy="1.1" stdDeviation=".5" flood-color="#000" flood-opacity=".38"/></filter>
  <filter id="enc" x="-15%" y="-15%" width="130%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius=".8" result="d"/><feFlood flood-color="#1a1410" flood-opacity=".45"/><feComposite in2="d" operator="in" result="junta"/><feDropShadow in="SourceGraphic" dx=".7" dy="1.1" stdDeviation=".5" flood-color="#000" flood-opacity=".38" result="letra"/><feMerge><feMergeNode in="junta"/><feMergeNode in="letra"/></feMerge></filter>`;
  const oscuro = (h, k = .72) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.substr(i, 2), 16) * k).toString(16).padStart(2, "0")).join("");

  // cuerpo de la pieza: forma con sombra, brillo y canto
  const cuerpo = (d, c) => `<g filter="url(#sombra)"><path d="${d}" fill="${oscuro(c)}" transform="translate(2.5 3.5)"/><path d="${d}" fill="${c}"/><path d="${d}" fill="url(#gb)"/></g>`;
  const rect = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
  const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0z`;
  const agujero = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FONDO}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2"/>`;
  const anilla = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#9EA2A6" stroke-width="3.2"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1" transform="translate(-.8 -.8)"/>`;
  const corazon = (cx, cy, s) => { const p = []; for (let i = 0; i <= 60; i++) { const t = Math.PI * 2 * i / 60; p.push([cx + 16 * Math.sin(t) ** 3 * s / 34, cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s / 34]); } return "M" + p.map(q => q.map(v => v.toFixed(1)).join(" ")).join("L") + "z"; };
  const VERDE = "#8FA287", ROSA = "#E2B2A8", TERRA = "#B6694F", ORO = "#CFA45A";
  const hojaSvg = (x, y, ang, l, c = VERDE) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${l / 2}" ry="${(l * .2).toFixed(1)}" fill="${c}" transform="rotate(${(ang * 180 / Math.PI).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  function laurel(cx, cy, r) {
    let o = `<g filter="url(#enc)">`;
    for (const s of [1, -1]) {
      let d = "";
      for (let k = 0; k <= 30; k++) { const a = (258 - 138 * k / 30) * Math.PI / 180; d += (k ? "L" : "M") + (cx + s * r * Math.cos(a)).toFixed(1) + " " + (cy - r * Math.sin(a)).toFixed(1); }
      o += `<path d="${d}" fill="none" stroke="${VERDE}" stroke-width="1.6"/>`;
      for (let k = 1; k <= 9; k++) { const a = (258 - 138 * k / 9.5) * Math.PI / 180;
        for (const l of [1, -1]) { const rr = r + l * 5, x = cx + s * rr * Math.cos(a), y = cy - rr * Math.sin(a);
          const tx = s * Math.sin(a), ty = Math.cos(a), dx = s * Math.cos(a), dy = -Math.sin(a), vx = tx + l * .6 * dx, vy = ty + l * .6 * dy;
          o += hojaSvg(x + vx * 4, y + vy * 4, Math.atan2(vy, vx), 13); } }
    }
    return o + "</g>";
  }
  const ramita = (cx, y) => `<g filter="url(#enc)"><path d="M${cx - 34} ${y}H${cx + 34}" stroke="${VERDE}" stroke-width="1.6"/>` + [-20, 0, 20].map(x => hojaSvg(cx + x - 5, y - 4, -.5, 12) + hojaSvg(cx + x + 5, y - 4, -2.64, 12)).join("") + "</g>";
  const florSvg = (x, y, r, c) => `<g>${[0, 1, 2, 3, 4].map(k => { const a = k * 1.2566 + .3; return `<circle cx="${(x + r * .62 * Math.cos(a)).toFixed(1)}" cy="${(y + r * .62 * Math.sin(a)).toFixed(1)}" r="${(r * .55).toFixed(1)}" fill="${c}"/>`; }).join("")}<circle cx="${x}" cy="${y}" r="${r * .32}" fill="${ORO}"/></g>`;
  const ramo = (x, y, s) => `<g filter="url(#enc)">` + hojaSvg(x + 14 * s, y + 12, .6 * s, 16) + hojaSvg(x - 4 * s, y + 22, 1.4, 15) + hojaSvg(x + 22 * s, y - 6, -.3 * s, 14)
    + florSvg(x, y, 14, ROSA) + florSvg(x + 26 * s, y + 10, 10, TERRA) + florSvg(x - 6 * s, y + 30, 9, ROSA) + "</g>";
  const arco = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`;

  const GRAF = "#38383A", CINTA = "#6F8BAE", FIG = ["#C8463A", "#3D63E0", "#E9C23D", "#4E9A62", "#EEEBE4", "#8C64A6"];
  const estrella = (cx, cy, re, ri) => "M" + Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? ri : re, a = (-90 + 36 * k) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1); }).join("L") + "z";
  const cuerpoPlano = (d, c) => `<path d="${d}" fill="${c}"/>`;
  const MANZANA = (() => { const p = []; for (let k = 0; k < 90; k++) { const t = 2 * Math.PI * k / 90, d = ((t + Math.PI) % (2 * Math.PI)) - Math.PI, db = t - Math.PI;
    const x = 56 * Math.sin(t), y = 50 * Math.cos(t) - 6 * Math.cos(2 * t) - 12 * Math.exp(-((d / .42) ** 2)) + 6 * Math.exp(-((db / .35) ** 2)); p.push([140 + x * 2.05, 196 - y * 2.05]); }
    return "M" + p.map(q => q.map(v => v.toFixed(1)).join(" ")).join("L") + "z"; })();
  // patrón tipo QR (ilustrativo): el definitivo se hace con el enlace que nos des
  function qr(x, y, lado, c) {
    const n = 25, m = lado / n; let o = `<g filter="url(#enc)" fill="${c}">`, sem = 7;
    const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const fin = (i, j) => { for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) if (i >= a && i < a + 7 && j >= b && j < b + 7) { const u = i - a, v = j - b; return u === 0 || u === 6 || v === 0 || v === 6 || (u >= 2 && u <= 4 && v >= 2 && v <= 4); } return null; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const f = fin(i, j), on = f === null ? rnd() < .48 : f; if (on) o += `<rect x="${(x + i * m).toFixed(1)}" y="${(y + j * m).toFixed(1)}" width="${(m + .3).toFixed(1)}" height="${(m + .3).toFixed(1)}"/>`; }
    return o + "</g>";
  }
  // texto en relieve (color de letra) o recortado (letra = pieza, con canto)
  function txt(i, x, y, s, mw, modo = "rel", extra = "", colorFijo) {
    if (i === 0 && logo && !modelo.logo) { const h = Math.max(s * 1.25, 40), w = Math.min(mw, h * 2.2); return hueco_logo(x - w / 2, y - h / 2, w, h); }
    const L = lineas[i]; if (!L || !L.texto) return "";
    const col = colorFijo || (modo === "rec" ? cPieza : cTexto), fam = `F-${L.fuente}`;
    const base = `x="${x}" y="${y}" font-family="'${fam}'" font-size="${s}" text-anchor="middle" dominant-baseline="central" data-mw="${mw}" data-s="${s}" ${extra}`;
    if (modo === "rec" || modo === "rec2") return `<g class="ajusta" filter="url(#sombra)"><text ${base} fill="${oscuro(col)}" transform="translate(2.2 3)">${esc(L.texto)}</text><text ${base} fill="${col}">${esc(L.texto)}</text><text ${base} fill="url(#gb)">${esc(L.texto)}</text></g>`;
    return `<g class="ajusta" filter="url(#enc)"><text ${base} fill="${col}">${esc(L.texto)}</text></g>`;
  }
  function hueco_logo(x, y, w, h) {
    if (logo) return `<image href="${logo}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" filter="url(#enc)"/>`;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="${cTexto}" stroke-width="2" stroke-dasharray="6 5" opacity=".8"/><text x="${x + w / 2}" y="${y + h / 2}" font-family="Lato,sans-serif" font-weight="700" font-size="${Math.min(16, h / 3)}" fill="${cTexto}" text-anchor="middle" dominant-baseline="central">TU LOGO</text>`;
  }
  const quiereLogo = () => modelo.logo && (logo || !lineas[0] || !lineas[0].def);

  const FORMAS = {
    peana: () => ({ W: 340, H: 180, svg: txt(0, 170, 82, 78, 300, "rec") + `<g id="peana"></g>` , despues: sv => { const t = sv.querySelector(".ajusta text"); if (!t) return; const b = t.getBBox(); const w = b.width * .8; sv.querySelector("#peana").outerHTML = cuerpo(rect(170 - w / 2, b.y + b.height - 10, w, 16, 3), cPieza); } }),
    placa: () => ({ W: 340, H: 160, svg: cuerpo(rect(20, 30, 300, 100, 12), cPieza) + txt(0, 170, 80, 52, 260) }),
    etiqueta: () => ({ W: 360, H: 160, svg: cuerpo("M20 35H270L320 80L270 125H20z", cPieza) + agujero(282, 80, 10) + txt(0, 145, 80, 50, 230) }),
    arco: () => ({ W: 260, H: 360, svg: cuerpo(rect(20, 318, 220, 26, 4), cTexto) + cuerpo(arco(35, 20, 190, 300), cPieza) + txt(0, 130, 120, 36, 160) + txt(1, 130, 228, 120, 160) }),
    "rect-v": () => ({ W: 260, H: 360, svg: cuerpo(rect(20, 318, 220, 26, 4), cTexto) + cuerpo(rect(40, 20, 180, 300, 4), cPieza) + txt(0, 130, 88, 34, 160) + txt(1, 130, 210, 110, 160) }),
    "arco-ramas": () => ({ W: 260, H: 360, svg: cuerpo(rect(20, 318, 220, 26, 4), cTexto) + cuerpo(arco(35, 20, 190, 300), cPieza)
      + `<path d="${arco(47, 32, 166, 276)}" fill="none" stroke="${cTexto}" stroke-width="2.6" filter="url(#enc)"/>` + laurel(130, 214, 64) + txt(0, 130, 118, 30, 150) + txt(1, 130, 214, 96, 100) }),
    doble: () => ({ W: 280, H: 380, svg: cuerpo(rect(15, 338, 250, 28, 4), cTexto) + cuerpo(arco(25, 12, 230, 330), cPieza === HEX.salvia ? HEX.blanco : HEX.salvia)
      + cuerpo(arco(48, 62, 184, 280), cPieza) + txt(0, 140, 140, 30, 150) + txt(1, 140, 238, 110, 130) + ramita(140, 324) }),
    flores: () => ({ W: 260, H: 360, svg: cuerpo(rect(20, 318, 220, 26, 4), cTexto) + cuerpo(rect(32, 18, 196, 302, 18), cPieza)
      + ramo(64, 56, 1) + ramo(196, 282, -1) + txt(0, 130, 160, 46, 160) + txt(1, 130, 214, 15, 140) }),
    numero: () => ({ W: 260, H: 330, svg: txt(0, 130, 160, 250, 230, "rec") + cuerpo(rect(45, 262, 170, 40, 5), cPieza) + `<text x="130" y="282" font-family="'F-great-vibes'" font-size="20" fill="${cTexto}" text-anchor="middle" dominant-baseline="central" filter="url(#rel)">Mesa</text>` }),
    barra: () => ({ W: 380, H: 280, svg: cuerpo(rect(105, 165, 9, 110), cPieza) + cuerpo(rect(266, 165, 9, 110), cPieza) + txt(0, 190, 98, 70, 340, "rec") + cuerpo(rect(40, 136, 300, 30, 3), cPieza) + txt(1, 190, 151, 17, 260) }),
    libre: () => ({ W: 380, H: 270, svg: cuerpo(rect(115, 128, 9, 140), cPieza) + cuerpo(rect(258, 128, 9, 140), cPieza) + txt(0, 190, 100, 84, 340, "rec") }),
    iniciales: () => ({ W: 380, H: 280, svg: cuerpo(rect(105, 170, 9, 105), cPieza) + cuerpo(rect(266, 170, 9, 105), cPieza) + cuerpo(rect(55, 160, 270, 12, 3), cPieza) + txt(0, 100, 108, 130, 130, "rec") + cuerpo(corazon(190, 112, 74), cTexto) + txt(1, 280, 108, 130, 130, "rec") }),
    redondo: () => ({ W: 260, H: 300, svg: anilla(130, 46, 24) + cuerpo(circ(130, 168, 110), cPieza) + agujero(130, 82, 12) +
      (quiereLogo() ? hueco_logo(70, 110, 120, 96) + txt(0, 130, 232, 18, 150, "rel", "") : txt(0, 130, 160, 66, 170) + txt(1, 130, 224, 20, 130)) }),
    corazon: () => ({ W: 280, H: 300, svg: anilla(140, 44, 24) + cuerpo(corazon(140, 170, 250), cPieza) + agujero(140, 86, 11) + txt(0, 140, 158, 60, 160) + txt(1, 140, 212, 19, 120) }),
    "rect-h": () => ({ W: 360, H: 220, svg: anilla(48, 110, 26) + cuerpo(rect(52, 30, 290, 160, 26), cPieza) + agujero(92, 110, 13) +
      (quiereLogo() ? hueco_logo(130, 50, 190, 96) + txt(0, 225, 166, 18, 190) : txt(0, 220, 96, 62, 200) + txt(1, 220, 152, 20, 160)) }),
    "cartel-h": () => ({ W: 420, H: 300, svg: cuerpo(rect(20, 20, 380, 260, 6), cPieza) + txt(0, 210, 78, 52, 330) + txt(1, 210, 122, 14, 300) + txt(2, 210, 170, 58, 340) + txt(3, 210, 228, 14, 300) }),
    "cartel-arco": () => ({ W: 300, H: 400, svg: cuerpo(arco(20, 15, 260, 370), cPieza) + txt(0, 150, 112, 42, 210) + txt(1, 150, 156, 12, 200) + txt(2, 150, 226, 50, 220) + txt(3, 150, 322, 13, 200) }),
    caja: () => ({ W: 320, H: 320, svg: cuerpo(circ(160, 160, 135), cPieza) + `<circle cx="160" cy="160" r="122" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="3"/>` + txt(0, 160, 140, 64, 200) + txt(1, 160, 212, 18, 150) }),
    posavasos: () => ({ W: 320, H: 320, svg: cuerpo(circ(160, 160, 140), cPieza) + `<circle cx="160" cy="160" r="128" fill="none" stroke="${cTexto}" stroke-opacity=".7" stroke-width="2.5" filter="url(#rel)"/>` +
      (logo ? hueco_logo(85, 90, 150, 120) + txt(1, 160, 240, 16, 150) : txt(0, 160, 145, 66, 210) + txt(1, 160, 212, 18, 150)) }),
    casa: () => ({ W: 300, H: 340, svg: anilla(150, 50, 24) + cuerpo("M150 52L285 150H262V320H38V150H15z", cPieza) + agujero(150, 96, 12) + txt(0, 150, 166, 40, 190) + txt(1, 150, 206, 18, 150) + hueco_logo(85, 232, 130, 66) }),
    llave: () => ({ W: 420, H: 220, svg: anilla(40, 110, 26) + cuerpo("M30 110a85 85 0 1 0 170 0a85 85 0 1 0 -170 0zM190 88H400V132H372V160H350V132H330V170H306V132H190z", cPieza) + agujero(62, 110, 13) + hueco_logo(85, 70, 100, 80) + txt(0, 290, 110, 24, 190) }),
    soporte: () => ({ W: 300, H: 380, svg: cuerpo("M70 20L230 20L248 230L52 230z", cPieza) + `<path d="M80 40h140l6 160h-152z" fill="#121212"/><rect x="84" y="46" width="132" height="148" rx="10" fill="#1d1f24"/>` + cuerpo(rect(25, 220, 250, 130, 14), cPieza) + (quiereLogo() || logo ? hueco_logo(90, 238, 120, 70) + txt(0, 150, 326, 16, 200) : txt(0, 150, 285, 34, 210)) }),
    tarjetero: () => ({ W: 360, H: 300, svg: `<g transform="rotate(-4 180 120)">${cuerpo(rect(52, 30, 256, 150, 4), "#F6F4EF")}</g>` + cuerpo(rect(25, 150, 310, 120, 10), cPieza) + (quiereLogo() || logo ? hueco_logo(115, 165, 130, 70) + txt(0, 180, 250, 15, 240) : txt(0, 180, 210, 34, 260)) }),
    sobremesa: () => ({ W: 460, H: 220, svg: cuerpo(rect(15, 150, 430, 42, 6), cPieza) + (logo ? `<g filter="url(#sombra)">${hueco_logo(25, 40, 110, 110)}</g>` : `<g filter="url(#sombra)"><circle cx="80" cy="96" r="44" fill="none" stroke="${cTexto}" stroke-width="20"/></g>`) + txt(0, 290, 104, 66, 290, "rec2") }),

    /* ---------- resto de categorías ---------- */
    "trofeo-estrella": () => ({ W: 300, H: 380, svg: cuerpo(rect(144, 214, 12, 70), cPieza) + cuerpo(estrella(150, 150, 98, 42), cPieza)
      + cuerpo(rect(72, 282, 156, 26, 3), GRAF) + cuerpo(rect(50, 306, 200, 58, 4), GRAF) + txt(0, 150, 158, 64, 70)
      + txt(2, 150, 295, 9, 140, "rel", "", cTexto) + txt(1, 150, 336, 20, 170, "rel", "", cPieza) }),
    copa: () => ({ W: 300, H: 380, svg: `<path d="M64 92q-34 6-30 34t42 34M236 92q34 6 30 34t-42 34" fill="none" stroke="${oscuro(cPieza)}" stroke-width="12" transform="translate(2 3)"/><path d="M64 92q-34 6-30 34t42 34M236 92q34 6 30 34t-42 34" fill="none" stroke="${cPieza}" stroke-width="12"/>`
      + cuerpo("M62 40H238Q236 126 182 164Q166 174 162 186V232Q166 244 196 250L202 276H98L104 250Q134 244 138 232V186Q134 174 118 164Q64 126 62 40z", cPieza)
      + hueco_logo(100, 66, 100, 84) + cuerpo(rect(40, 276, 220, 80, 5), GRAF) + txt(0, 150, 316, 26, 190, "rel", "", cPieza) }),
    "trofeo-laurel": () => ({ W: 260, H: 380, svg: cuerpo(rect(15, 318, 230, 50, 4), GRAF) + cuerpo(arco(35, 20, 190, 300), cPieza)
      + laurel(130, 196, 64) + txt(0, 130, 92, 32, 150) + txt(1, 130, 198, 96, 100) + txt(2, 130, 343, 12, 200, "rel", "", cTexto) }),
    medalla: () => ({ W: 300, H: 360, svg: `<path d="M118 0L136 96H164L182 0" fill="none"/><rect x="110" y="-10" width="34" height="118" fill="${CINTA}" transform="rotate(-8 127 50)"/><rect x="156" y="-10" width="34" height="118" fill="${oscuro(CINTA, .85)}" transform="rotate(8 173 50)"/>`
      + cuerpo(circ(150, 108, 22), cPieza) + agujero(150, 104, 9) + cuerpo(circ(150, 228, 118), cPieza)
      + `<circle cx="150" cy="228" r="102" fill="none" stroke="${oscuro(cPieza, .85)}" stroke-width="5" filter="url(#rel)"/>`
      + (logo ? hueco_logo(95, 150, 110, 80) + txt(0, 150, 258, 30, 160) + txt(1, 150, 292, 14, 150) : txt(0, 150, 212, 62, 170) + txt(1, 150, 272, 18, 150)) }),
    camiseta: () => ({ W: 300, H: 320, svg: anilla(150, 34, 22) + cuerpo(circ(150, 62, 22), cPieza) + agujero(150, 60, 9)
      + cuerpo("M102 70L46 86L18 142L50 162L66 140V290H234V140L250 162L282 142L254 86L198 70Q182 96 150 98Q118 96 102 70z", cPieza)
      + txt(0, 150, 140, 26, 140) + txt(1, 150, 220, 100, 150) }),
    escudo: () => ({ W: 300, H: 330, svg: anilla(150, 30, 22) + cuerpo(circ(150, 56, 22), cPieza) + agujero(150, 54, 9)
      + cuerpo("M58 70H242L250 140Q244 210 196 260L150 300L104 260Q56 210 50 140z", cPieza)
      + hueco_logo(90, 100, 120, 110) + txt(0, 150, 238, 18, 120) }),
    "placa-logo": () => ({ W: 280, H: 400, svg: cuerpo(rect(15, 340, 250, 44, 4), GRAF) + cuerpo(rect(30, 16, 220, 330, 16), cPieza)
      + hueco_logo(90, 44, 100, 96) + txt(0, 140, 196, 40, 190) + txt(1, 140, 248, 12, 190) + txt(2, 140, 292, 16, 170) }),
    nacimiento: () => ({ W: 260, H: 380, svg: cuerpo(rect(15, 334, 230, 32, 4), cTexto) + cuerpo(arco(30, 16, 200, 322), cPieza)
      + `<g filter="url(#enc)">${cuerpoPlano(estrella(104, 58, 10, 4.5), ORO)}${cuerpoPlano(estrella(130, 46, 14, 6), ORO)}${cuerpoPlano(estrella(156, 58, 10, 4.5), ORO)}</g>`
      + txt(0, 130, 138, 52, 170) + txt(1, 130, 202, 15, 160) + txt(2, 130, 236, 11, 170) + ramita(130, 284) }),
    pared: () => ({ W: 440, H: 280, fondo: "#E6E1D7", svg: txt(0, 220, 140, 130, 330, "rec")
      + cuerpo(estrella(50, 70, 30, 13), cTexto) + cuerpo(estrella(392, 60, 22, 10), cTexto) + cuerpo(estrella(372, 220, 15, 7), cTexto) }),
    manzana: () => ({ W: 280, H: 360, svg: cuerpo(rect(40, 308, 200, 36, 4), VERDE) + `<path d="M140 136q4 -26 16 -40" stroke="#5a3d28" stroke-width="7" fill="none" stroke-linecap="round"/>`
      + cuerpo(`M182 84q-30 6 -30 38q34 -2 30 -38z`, VERDE) + cuerpo(MANZANA, cPieza)
      + txt(0, 140, 150, 34, 190) + txt(1, 140, 200, 40, 190) + txt(2, 140, 246, 15, 170) }),
    marcapaginas: () => ({ W: 440, H: 200, svg: `<path d="M46 100q-24 30 -10 80" stroke="${cPieza}" stroke-width="4" fill="none"/>` + cuerpo(rect(20, 60, 400, 80, 14), cPieza) + agujero(52, 100, 8)
      + txt(0, 240, 100, 52, 300) }),
    mando: () => ({ W: 380, H: 330, svg: cuerpo(rect(60, 70, 260, 150, 6), oscuro(cPieza, .85))
      + cuerpo("M80 92Q190 70 300 92Q338 100 346 150Q356 228 318 244Q296 252 278 222L262 194H118L102 222Q84 252 62 244Q24 228 34 150Q42 100 80 92z", "#E4E3E0")
      + `<circle cx="138" cy="164" r="17" fill="#2b2b2e"/><circle cx="242" cy="164" r="17" fill="#2b2b2e"/>` + [[292, 116], [310, 134], [274, 134], [292, 152]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#2b2b2e"/>`).join("")
      + `<path d="M76 134h30M91 119v30" stroke="#2b2b2e" stroke-width="10"/>` + cuerpo(rect(30, 236, 320, 76, 8), cPieza) + txt(0, 190, 274, 40, 260) }),
    auris: () => ({ W: 300, H: 400, svg: cuerpo(rect(138, 72, 24, 260), cPieza) + cuerpo(rect(112, 60, 76, 22, 8), cPieza)
      + `<path d="M62 190Q62 66 150 66Q238 66 238 190" fill="none" stroke="#232326" stroke-width="16"/>` + cuerpo(rect(34, 160, 56, 104, 26), "#2b2b2e") + cuerpo(rect(210, 160, 56, 104, 26), "#2b2b2e")
      + cuerpo(rect(40, 322, 220, 60, 8), cPieza) + txt(0, 150, 352, 30, 190) }),
    grada: () => ({ W: 420, H: 300, svg: cuerpo(rect(30, 90, 360, 60, 3), cPieza) + cuerpo(rect(30, 150, 360, 60, 3), cPieza) + cuerpo(rect(30, 210, 360, 70, 3), cPieza)
      + [0, 1, 2].map(k => [0, 1, 2, 3, 4, 5].map(j => { const x = 70 + j * 56, y = 90 + k * 60, c = FIG[(j + k * 2) % FIG.length];
        return `<g filter="url(#rel)"><rect x="${x - 11}" y="${y - 36}" width="22" height="36" rx="8" fill="${c}"/><circle cx="${x}" cy="${y - 44}" r="12" fill="${c}"/></g>`; }).join("")).join("")
      + txt(0, 210, 248, 24, 300) }),
    medallero: () => ({ W: 460, H: 380, fondo: "#E6E1D7", svg: txt(0, 230, 76, 84, 380, "rec") + cuerpo(rect(20, 122, 420, 40, 4), cPieza) + txt(1, 230, 142, 13, 380)
      + [70, 150, 230, 310, 390].map((x, i) => { const c = [ORO, "#B9BCC0", TERRA, ORO, "#B9BCC0"][i], cin = [CINTA, TERRA, VERDE, CINTA, ORO][i], y = 300 + (i % 2) * 24;
        return `<path d="M${x - 10} 164L${x - 6} ${y - 34}M${x + 10} 164L${x + 6} ${y - 34}" stroke="${cin}" stroke-width="12"/>` + cuerpo(circ(x, y, 34), c); }).join("") }),

    /* ---------- más piezas para empresas ---------- */
    resenas: () => ({ W: 260, H: 400, svg: cuerpo(rect(15, 352, 230, 34, 4), GRAF) + cuerpo(rect(35, 14, 190, 342, 18), cPieza)
      + hueco_logo(85, 36, 90, 66) + txt(0, 130, 128, 26, 170) + txt(1, 130, 160, 10, 170) + qr(68, 182, 124, cTexto) }),
    puerta: () => ({ W: 460, H: 200, fondo: "#E2DED6", svg: cuerpo(rect(20, 40, 420, 120, 12), cPieza) + hueco_logo(44, 62, 82, 76)
      + `<line x1="146" y1="60" x2="146" y2="140" stroke="${cTexto}" stroke-opacity=".35" stroke-width="2"/>` + txt(0, 290, 88, 40, 260) + txt(1, 290, 128, 12, 260) }),
    chapa: () => ({ W: 440, H: 200, svg: cuerpo(rect(20, 40, 400, 120, 24), cPieza) + hueco_logo(42, 58, 90, 84)
      + txt(0, 280, 88, 34, 250) + txt(1, 280, 130, 13, 250) }),
    portamenu: () => ({ W: 300, H: 400, svg: `<g transform="rotate(-2 150 200)">${cuerpo(rect(60, 16, 180, 270, 2), "#F6F3EC")}<text x="150" y="58" font-family="'F-great-vibes'" font-size="26" fill="#9a8f80" text-anchor="middle">Carta</text>${[0, 1, 2, 3, 4, 5, 6].map(k => `<rect x="90" y="${88 + k * 24}" width="120" height="3" fill="#d9d2c6"/>`).join("")}</g>`
      + cuerpo(rect(40, 270, 220, 100, 10), cPieza) + (logo || !lineas[0].texto ? hueco_logo(110, 284, 80, 56) + txt(0, 150, 354, 11, 180) : txt(0, 150, 320, 28, 190)) }),
    carro: () => ({ W: 300, H: 320, svg: anilla(150, 40, 22) + cuerpo(circ(150, 84, 26), cPieza) + agujero(150, 80, 10) + cuerpo(circ(150, 196, 104), cPieza)
      + `<circle cx="150" cy="196" r="94" fill="none" stroke="${oscuro(cPieza, .85)}" stroke-width="3"/>` + hueco_logo(92, 142, 116, 88) + txt(0, 150, 254, 14, 130) }),
    cubilete: () => ({ W: 300, H: 380, svg: [["#26262A", 100, 40, -6], ["#B6694F", 150, 22, 3], ["#6F8BAE", 196, 34, 8], ["#CFA45A", 128, 52, -2]].map(([c, x, y, r]) => `<rect x="${x}" y="${y}" width="14" height="160" rx="7" fill="${c}" transform="rotate(${r} ${x} 200)"/>`).join("")
      + cuerpo(rect(50, 130, 200, 230, 8), cPieza) + `<rect x="50" y="130" width="200" height="12" fill="#000" opacity=".08"/>` + hueco_logo(85, 180, 130, 110) + txt(0, 150, 320, 16, 170) }),
    abierto: () => ({ W: 440, H: 300, fondo: "#E2E4E0", svg: `<path d="M70 150L220 40L370 150" fill="none" stroke="#C9B48F" stroke-width="3"/><circle cx="220" cy="40" r="5" fill="#999"/>`
      + cuerpo(rect(40, 130, 360, 150, 26), cPieza) + agujero(70, 152, 7) + agujero(370, 152, 7) + txt(0, 220, 200, 64, 300) + txt(1, 220, 252, 14, 280) }),
  };

  async function dibujar() {
    const f = FORMAS[modelo.forma]();
    await Promise.all(lineas.map(l => cargarFuente(l.fuente)).concat([cargarFuente("great-vibes")]));
    const sv = $("#lienzo");
    sv.setAttribute("viewBox", `0 0 ${f.W} ${f.H}`);
    sv.innerHTML = `<defs>${brillo}</defs><rect width="${f.W}" height="${f.H}" fill="${f.fondo || FONDO}"/>` + f.svg;
    sv.querySelectorAll(".ajusta").forEach(g => {
      const ts = g.querySelectorAll("text"), t = ts[0], mw = +t.dataset.mw, s = +t.dataset.s;
      const w = t.getComputedTextLength();
      if (w > mw) ts.forEach(x => x.setAttribute("font-size", (s * mw / w).toFixed(1)));
    });
    if (f.despues) f.despues(sv);
  }

  /* ---------- logotipo: a una sola tinta, como se fabrica en relieve ---------- */
  function procesarLogo() {
    if (!logoOrig) { logo = null; return dibujar(); }
    const umbral = +$("#d-umbral").value, inv = $("#d-invertir").checked;
    const c = document.createElement("canvas"), k = Math.min(1, 700 / Math.max(logoOrig.width, logoOrig.height));
    c.width = Math.round(logoOrig.width * k); c.height = Math.round(logoOrig.height * k);
    const x = c.getContext("2d"); x.drawImage(logoOrig, 0, 0, c.width, c.height);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
    const [r, g, b] = [1, 3, 5].map(i => parseInt(cTexto.substr(i, 2), 16));
    for (let i = 0; i < d.length; i += 4) {
      const lum = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
      let tinta = d[i + 3] > 128 && lum < umbral; if (inv && d[i + 3] > 128) tinta = !tinta;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = tinta ? 255 : 0;
    }
    x.putImageData(im, 0, 0); logo = c.toDataURL("image/png");
    return dibujar();
  }
  function subirLogo(file) {
    if (!file) return;
    if (file.size > 8e6) { alert("El archivo pesa más de 8 MB. Prueba con uno más ligero."); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { logoOrig = img; $("#d-logo-ajustes").hidden = false; $("#d-logo-nombre").textContent = file.name; procesarLogo(); };
    img.onerror = () => alert("No hemos podido leer la imagen. Usa PNG, JPG o SVG.");
    img.src = url;
  }

  /* ---------- panel ---------- */
  function pintarColores() {
    const fila = (id, actual, fn) => { $(id).innerHTML = COLORES.map(([n, h]) => `<button type="button" style="--c:${h}" aria-label="${n}" title="${n}" aria-pressed="${h === actual}"></button>`).join("");
      $(id).querySelectorAll("button").forEach((b, i) => b.onclick = () => { fn(COLORES[i][1]); pintarColores(); logoOrig ? procesarLogo() : dibujar(); }); };
    fila("#d-cpieza", cPieza, h => cPieza = h); fila("#d-ctexto", cTexto, h => cTexto = h);
  }
  function pintarLineas() {
    $("#d-lineas").innerHTML = lineas.map((l, i) => `<div class="d-linea${i === activa ? " activa" : ""}" data-i="${i}">
      <label>${esc(l.etq)}<input value="${esc(l.texto)}" maxlength="${l.max}" ${l.def ? "" : 'placeholder="Opcional"'}></label>
      <button type="button" class="d-fuente-btn" style="font-family:'F-${l.fuente}'">${esc(nombreFuente(l.fuente))} <b>Cambiar</b></button></div>`).join("");
    $("#d-lineas").querySelectorAll(".d-linea").forEach(div => {
      const i = +div.dataset.i;
      div.querySelector("input").oninput = ev => { lineas[i].texto = ev.target.value; dibujar(); muestras(); };
      div.querySelector("input").onfocus = () => elegirLinea(i, false);
      div.querySelector(".d-fuente-btn").onclick = () => { elegirLinea(i, true); };
    });
  }
  function elegirLinea(i, ir) {
    activa = i; document.querySelectorAll(".d-linea").forEach(d => d.classList.toggle("activa", +d.dataset.i === i));
    $("#d-fuente-para").textContent = lineas[i].etq.toLowerCase(); muestras();
    if (ir) $("#d-fuentes").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  let filtro = "Todas";
  function pintarFuentes() {
    const cats = ["Todas", ...new Set(FUENTES.map(f => f.cat))];
    $("#d-cats").innerHTML = cats.map(c => `<button type="button" aria-pressed="${c === filtro}">${c}</button>`).join("");
    $("#d-cats").querySelectorAll("button").forEach((b, i) => b.onclick = () => { filtro = cats[i]; pintarFuentes(); });
    const lista = FUENTES.filter(f => filtro === "Todas" || f.cat === filtro);
    $("#d-rej").innerHTML = lista.map(f => `<button type="button" class="d-f" data-id="${f.id}"><span class="m" style="font-family:'F-${f.id}',Lato,sans-serif"></span><small>${esc(f.nombre)} · ${f.cat}</small></button>`).join("");
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const b = e.target; obs.unobserve(b); cargarFuente(b.dataset.id); } }), { rootMargin: "200px" });
    $("#d-rej").querySelectorAll(".d-f").forEach(b => { obs.observe(b); b.onclick = () => { lineas[activa].fuente = b.dataset.id; pintarLineas(); muestras(); dibujar(); }; });
    muestras();
  }
  function muestras() {
    const t = (lineas[activa] && lineas[activa].texto) || "Lucía & Pablo";
    document.querySelectorAll(".d-f").forEach(b => { b.querySelector(".m").textContent = t; b.setAttribute("aria-pressed", lineas[activa] && b.dataset.id === lineas[activa].fuente); });
  }
  function elegirModelo(m) {
    modelo = m;
    const viejas = lineas;
    lineas = m.lineas.map((l, i) => ({ ...l, texto: viejas[i] && viejas[i].etq === l.etq ? viejas[i].texto : l.def, fuente: l.fuente }));
    activa = 0;
    $("#d-modelos").innerHTML = prod.modelos.map(x => `<button type="button" aria-pressed="${x === m}"><img src="${RAIZ + x.imagen}" alt="" width="64" height="64" loading="lazy"><span>${esc(x.nombre)}</span></button>`).join("");
    $("#d-modelos").querySelectorAll("button").forEach((b, i) => b.onclick = () => elegirModelo(prod.modelos[i]));
    if (m.colores) { cPieza = HEX[m.colores[0]] || cPieza; cTexto = HEX[m.colores[1]] || cTexto; pintarColores(); }
    $("#d-logo-nota").textContent = m.logo ? "Esta pieza tiene sitio para el logotipo." : "En esta pieza el logotipo o dibujo ocupa el lugar del texto principal.";
    $("#d-foto").src = RAIZ + m.imagen;
    const pr = m.precio || prod.precio;
    $("#d-precio").textContent = (prod.porUnidad ? "Desde " : "") + pr.toFixed(2).replace(".", ",") + " €" + (prod.porUnidad ? " / ud" : "") + (prod.minimo ? ` · mínimo ${prod.minimo} uds` : "");
    pintarLineas(); elegirLinea(0, false); dibujar(); guardarUrl();
  }
  function elegirProducto(ref, mid) {
    prod = PRODS.find(p => p.ref === ref) || PRODS[0];
    cPieza = HEX[prod.colorPieza] || "#EEEBE4"; cTexto = HEX[prod.colorTexto] || "#CFA45A";
    $("#d-prod").value = prod.ref;
    $("#d-precio").textContent = (prod.porUnidad ? "Desde " : "") + prod.precio.toFixed(2).replace(".", ",") + " €" + (prod.porUnidad ? " / ud" : "") + (prod.minimo ? ` · mínimo ${prod.minimo} uds` : "");
    $("#d-medidas").textContent = prod.medidas;
    lineas = []; pintarColores();
    elegirModelo(prod.modelos.find(m => m.id === mid) || prod.modelos[0]);
    if (logoOrig) procesarLogo();
  }
  function guardarUrl() { try { history.replaceState(null, "", `?p=${prod.ref}&m=${modelo.id}`); } catch (e) {} }

  /* ---------- salida ---------- */
  async function svgParaExportar() {
    const sv = $("#lienzo").cloneNode(true), usadas = [...new Set(lineas.map(l => l.fuente).concat(["great-vibes"]))];
    let css = "";
    for (const id of usadas) {
      const buf = await fetch(fuenteUrl(id)).then(r => r.arrayBuffer()); let bin = ""; const u = new Uint8Array(buf);
      for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      css += `@font-face{font-family:'F-${id}';src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2')}`;
    }
    const st = document.createElementNS(NS, "style"); st.textContent = css; sv.querySelector("defs").prepend(st);
    sv.setAttribute("xmlns", NS); return sv;
  }
  async function descargar() {
    const b = $("#d-descargar"); b.disabled = true; b.textContent = "Preparando…";
    try {
      const sv = await svgParaExportar(), vb = sv.viewBox.baseVal, k = 1400 / Math.max(vb.width, vb.height);
      sv.setAttribute("width", vb.width * k); sv.setAttribute("height", vb.height * k);
      const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(sv));
      const img = new Image(); await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; });
      const c = document.createElement("canvas"); c.width = vb.width * k; c.height = vb.height * k + 70;
      const x = c.getContext("2d"); x.fillStyle = FONDO; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0);
      x.fillStyle = "#6b5d4f"; x.font = "26px Lato, sans-serif"; x.fillText(`SENVA Details · ${prod.nombre} · ${modelo.nombre} · vista previa orientativa`, 30, c.height - 28);
      const a = document.createElement("a"); a.download = `senva-details-${prod.ref.toLowerCase()}.png`; a.href = c.toDataURL("image/png"); a.click();
    } catch (e) { alert("No se ha podido generar la imagen en este navegador. Haz una captura de pantalla de la vista previa."); }
    b.disabled = false; b.textContent = "Descargar vista previa";
  }
  function nombreColor(h) { return (COLORES.find(c => c[1] === h) || [h])[0]; }
  function pedir() {
    const l = [`Hola, quiero un presupuesto de SENVA Details.`, ``, `Pieza: ${prod.nombre} (${modelo.nombre})`];
    lineas.forEach(x => { if (x.texto) l.push(`${x.etq}: ${x.texto} · tipografía ${nombreFuente(x.fuente)}`); });
    l.push(`Colores: pieza ${nombreColor(cPieza)}, texto ${nombreColor(cTexto)}`);
    if (logoOrig) l.push(`Logotipo: os lo envío por aquí`);
    if (modelo.forma === "resenas") l.push(`Enlace del QR (Google, Instagram o carta): os lo envío por aquí`);
    const uds = $("#d-uds").value.trim(), fecha = $("#d-fecha").value.trim();
    if (uds) l.push(`Unidades: ${uds}`); if (fecha) l.push(`Lo necesito para: ${fecha}`);
    l.push(``, `Diseño: ${location.href}`);
    (window.enviarPedido || (t => window.open(`https://wa.me/${WA}?text=${encodeURIComponent(t)}`, "_blank", "noopener")))(l.join("\n"));
  }

  /* ---------- arranque ---------- */
  Promise.all([fetch(RAIZ + "catalogo.json").then(r => r.json()), fetch(RAIZ + "personalizados/fuentes/fuentes.json").then(r => r.json())]).then(([cat, fu]) => {
    PRODS = cat.productos.filter(p => p.linea === "Personalizados" && p.modelos); FUENTES = fu;
    let secs = []; try { secs = JSON.parse($("#d-secciones").textContent); } catch (e) {}
    const visto = new Set();
    $("#d-prod").innerHTML = secs.map(([slug, nom]) => { const ps = PRODS.filter(p => [].concat(p.seccion)[0] === slug && !visto.has(p.ref)); ps.forEach(p => visto.add(p.ref));
      return ps.length ? `<optgroup label="${esc(nom)}">` + ps.map(p => `<option value="${p.ref}">${esc(p.nombre)}</option>`).join("") + "</optgroup>" : ""; }).join("")
      + PRODS.filter(p => !visto.has(p.ref)).map(p => `<option value="${p.ref}">${esc(p.nombre)}</option>`).join("");
    $("#d-prod").onchange = e => elegirProducto(e.target.value);
    $("#d-archivo").onchange = e => subirLogo(e.target.files[0]);
    $("#d-umbral").oninput = procesarLogo; $("#d-invertir").onchange = procesarLogo;
    $("#d-quitar").onclick = () => { logoOrig = null; logo = null; $("#d-archivo").value = ""; $("#d-logo-ajustes").hidden = true; dibujar(); };
    $("#d-descargar").onclick = descargar; $("#d-pedir").onclick = pedir;
    const q = new URLSearchParams(location.search);
    pintarFuentes(); elegirProducto(q.get("p"), q.get("m"));
    $("#d-cargando").hidden = true;
  }).catch(() => { $("#d-cargando").textContent = "No se ha podido cargar el diseñador. Recarga la página."; });
})();
