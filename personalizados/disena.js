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

  // texto en relieve (color de letra) o recortado (letra = pieza, con canto)
  function txt(i, x, y, s, mw, modo = "rel", extra = "") {
    const L = lineas[i]; if (!L || !L.texto) return "";
    const col = modo === "rec" ? cPieza : cTexto, fam = `F-${L.fuente}`;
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
  };

  async function dibujar() {
    const f = FORMAS[modelo.forma]();
    await Promise.all(lineas.map(l => cargarFuente(l.fuente)).concat([cargarFuente("great-vibes")]));
    const sv = $("#lienzo");
    sv.setAttribute("viewBox", `0 0 ${f.W} ${f.H}`);
    sv.innerHTML = `<defs>${brillo}</defs><rect width="${f.W}" height="${f.H}" fill="${FONDO}"/>` + f.svg;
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
    $("#d-logo").hidden = !m.logo;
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
    const uds = $("#d-uds").value.trim(), fecha = $("#d-fecha").value.trim();
    if (uds) l.push(`Unidades: ${uds}`); if (fecha) l.push(`Lo necesito para: ${fecha}`);
    l.push(``, `Diseño: ${location.href}`);
    (window.enviarPedido || (t => window.open(`https://wa.me/${WA}?text=${encodeURIComponent(t)}`, "_blank", "noopener")))(l.join("\n"));
  }

  /* ---------- arranque ---------- */
  Promise.all([fetch(RAIZ + "catalogo.json").then(r => r.json()), fetch(RAIZ + "personalizados/fuentes/fuentes.json").then(r => r.json())]).then(([cat, fu]) => {
    PRODS = cat.productos.filter(p => p.linea === "Personalizados" && p.modelos); FUENTES = fu;
    const grupos = [["Para bodas", p => [].concat(p.seccion)[0].includes("boda")], ["Para empresas", p => ![].concat(p.seccion)[0].includes("boda")]];
    $("#d-prod").innerHTML = grupos.map(([g, f]) => `<optgroup label="${g}">` + PRODS.filter(f).map(p => `<option value="${p.ref}">${esc(p.nombre)}</option>`).join("") + "</optgroup>").join("");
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
