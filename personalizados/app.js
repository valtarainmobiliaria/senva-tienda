// SENVA Personalizados · interacción y escena 3D. Sin dependencias salvo three.js (se carga solo si hay WebGL).
(() => {
  const B = document.body.dataset, RAIZ = B.raiz, WA = B.wa;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = matchMedia("(pointer: fine)").matches;
  const raizCss = document.documentElement.style;

  // ---------- Barra de progreso y cabecera ----------
  const top = document.getElementById("top");
  const alBajar = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    raizCss.setProperty("--avance", max > 0 ? scrollY / max : 0);
    top.classList.toggle("baja", scrollY > 40);
  };
  addEventListener("scroll", alBajar, {passive: true}); alBajar();

  // ---------- Aparición al entrar en pantalla ----------
  const ojo = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("visto"); ojo.unobserve(x.target); } }), {threshold: .12});
  document.querySelectorAll(".rv").forEach(n => ojo.observe(n));

  // ---------- Foco que sigue al puntero, tarjetas que se inclinan, botones imán ----------
  if (fino && !quieto) {
    addEventListener("pointermove", e => { raizCss.setProperty("--px", e.clientX + "px"); raizCss.setProperty("--py", e.clientY + "px"); }, {passive: true});
    document.querySelectorAll(".cat, .pasos li, .rej-raz > div, .prod").forEach(t => {
      t.addEventListener("pointermove", e => {
        const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty("--mx", x * 100 + "%"); t.style.setProperty("--my", y * 100 + "%");
        t.style.setProperty("--rx", (.5 - y) * 9 + "deg"); t.style.setProperty("--ry", (x - .5) * 11 + "deg");
      });
      t.addEventListener("pointerleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
    });
    document.querySelectorAll(".btn, .pildora").forEach(b => {
      b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .3}px`; });
      b.addEventListener("pointerleave", () => { b.style.translate = ""; });
    });
  }

  // ---------- Titulares que entran palabra a palabra ----------
  document.querySelectorAll("h2").forEach(h => {
    if (h.closest(".d-paso")) return;
    let n = 0;
    const partir = nodo => [...nodo.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(t => { if (!t.trim()) { f.append(t); return; } const s = document.createElement("span"); s.className = "pal"; s.style.setProperty("--n", n++); s.textContent = t; f.append(s); });
        c.replaceWith(f);
      } else if (c.nodeName !== "BR") partir(c);
    });
    partir(h);
  });

  // ---------- Probador: el nombre, impreso en 3D en directo ----------
  const pr = document.getElementById("probador");
  if (pr) {
    const palabra = pr.querySelector(".palabra"), campo = pr.querySelector("input"), lienzo = pr.querySelector("canvas");
    const ejemplos = JSON.parse(pr.dataset.ejemplos);
    let i = 0, escribiendo = false, escena = null, color = "#B16A50";
    const tipo = pr.dataset.fuente || "great-vibes";
    try { const ff = new FontFace("F3D", `url(${RAIZ}personalizados/fuentes/${tipo}.woff2) format("woff2")`); ff.load().then(x => { document.fonts.add(x); palabra.style.fontFamily = "F3D"; }).catch(() => {}); } catch (e) {}
    const plano = txt => { palabra.textContent = txt; palabra.style.setProperty("--largo", Math.max(txt.length, 4)); };
    const pintar = txt => { plano(txt); if (escena) escena.nombre(txt); };
    const siguiente = () => { if (escribiendo) return; i = (i + 1) % ejemplos.length; pintar(ejemplos[i]); };
    plano(ejemplos[0]);
    let reloj = quieto ? 0 : setInterval(() => { if (!escena) siguiente(); }, 2600);
    campo.addEventListener("input", () => { escribiendo = !!campo.value.trim(); pintar(campo.value.trim() || ejemplos[i]); });
    pr.querySelectorAll(".tonos button").forEach(b => b.addEventListener("click", () => {
      pr.querySelectorAll(".tonos button").forEach(o => o.setAttribute("aria-pressed", o === b));
      color = b.dataset.c; raizCss.setProperty("--tono", color);
      if (escena) escena.color(color);
    }));
    pr.querySelector(".usar").addEventListener("click", () => {
      const idea = document.querySelector("form.presu textarea");
      if (idea && campo.value.trim()) idea.value = "Texto: " + campo.value.trim() + "\n";
    });

    const hayGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
    if (hayGL && !quieto) {
      const cargar = src => new Promise((ok, mal) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = mal; document.head.append(s); });
      const arrancar = () => cargar(RAIZ + "vendor/three.min.js").then(() => fetch(RAIZ + "personalizados/letra3d-" + tipo + ".json")).then(r => r.json()).then(letra => {
        escena = montar(lienzo, letra, color, siguiente);
        clearInterval(reloj); pr.classList.add("en3d"); escena.nombre(palabra.textContent);
      }).catch(() => {});
      (window.requestIdleCallback || (f => setTimeout(f, 300)))(arrancar);
    }
  }

  function montar(lienzo, letra, color0, alTerminar) {
    const T = THREE, fuente = new T.Font(letra);
    const r = new T.WebGLRenderer({canvas: lienzo, antialias: true, alpha: true});
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.localClippingEnabled = true; r.outputEncoding = T.sRGBEncoding;
    const esc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 100);
    cam.position.set(0, 1.5, 11); let zMeta = 11;
    esc.add(new T.HemisphereLight(0xffffff, 0x1a1512, .9));
    const sol = new T.DirectionalLight(0xffffff, 1.5); sol.position.set(4, 7, 6); esc.add(sol);
    const contra = new T.PointLight(0x2848AA, 2.2, 30); contra.position.set(-6, 2, -4); esc.add(contra);
    const calida = new T.PointLight(0xE9DB99, 1.3, 30); calida.position.set(6, -1, 4); esc.add(calida);

    const corte = new T.Plane(new T.Vector3(0, -1, 0), 0);
    const mat = new T.MeshStandardMaterial({color: color0, roughness: .42, metalness: .08, clippingPlanes: [corte], side: T.DoubleSide});
    const grupo = new T.Group(); esc.add(grupo);
    // Cama de impresión y línea de capa
    const cama = new T.GridHelper(14, 28, 0xffffff, 0xffffff); cama.material.transparent = true; cama.material.opacity = .09; grupo.add(cama);
    const capa = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .0, side: T.DoubleSide}));
    capa.rotation.x = -Math.PI / 2; grupo.add(capa);
    const boquilla = new T.Mesh(new T.SphereGeometry(.09, 16, 16), new T.MeshBasicMaterial({color: 0xffffff})); grupo.add(boquilla);

    let malla = null, alto = 1, ancho = 1, t0 = 0, avisado = true;
    const DUR = 2.3, PAUSA = 2.6;
    function nombre(txt) {
      if (malla) { grupo.remove(malla); malla.geometry.dispose(); }
      const g = new T.TextGeometry(txt || " ", {font: fuente, size: 1, height: .2, curveSegments: 8, bevelEnabled: true, bevelThickness: .018, bevelSize: .01, bevelSegments: 3});
      g.computeBoundingBox(); const b = g.boundingBox;
      const esc0 = Math.min(7.4 / Math.max(b.max.x - b.min.x, .1), 2.6);
      g.translate(-(b.max.x + b.min.x) / 2, -b.min.y, -.1); g.scale(esc0, esc0, esc0);
      g.computeBoundingBox(); alto = g.boundingBox.max.y; ancho = g.boundingBox.max.x - g.boundingBox.min.x;
      malla = new T.Mesh(g, mat); grupo.add(malla);
      capa.scale.set(ancho + .5, 1.3, 1);
      grupo.position.y = -alto / 2;
      encuadrar();
      t0 = performance.now() / 1000; avisado = false;
    }
    const tono = new T.Color(color0).convertSRGBToLinear(), meta = tono.clone();
    function colorear(hex) { meta.set(hex).convertSRGBToLinear(); }

    let mx = 0, my = 0, visible = true;
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, {passive: true});
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(lienzo);
    // La cámara se acerca o se aleja para que el nombre llene el lienzo sin salirse
    function encuadrar() { const k = 2 * Math.tan(16 * Math.PI / 180); zMeta = Math.max(ancho / .74 / (k * cam.aspect), alto / .5 / k, 4); }
    function medir() {
      const w = lienzo.clientWidth, h = lienzo.clientHeight;
      if (lienzo.width !== Math.round(w * r.getPixelRatio()) || lienzo.height !== Math.round(h * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); encuadrar(); }
    }
    let gy = 0, gx = 0;
    (function cuadro() {
      requestAnimationFrame(cuadro);
      if (!visible || document.hidden) return;
      medir();
      const t = performance.now() / 1000, p = Math.min((t - t0) / DUR, 1), sube = p * p * (3 - 2 * p);
      // El plano de corte sube: la pieza se «imprime» de abajo arriba
      corte.constant = grupo.position.y + sube * (alto + .06) + .001;
      capa.position.y = sube * alto; capa.material.opacity = p < 1 ? .5 : Math.max(0, capa.material.opacity - .04);
      boquilla.visible = p < 1; boquilla.position.set(Math.sin(t * 9) * ancho / 2, sube * alto + .1, .2);
      tono.lerp(meta, .08); mat.color.copy(tono); boquilla.material.color.copy(tono).lerp(new T.Color(0xffffff), .6);
      gy += ((mx * .9 + Math.sin(t * .6) * .28) - gy) * .06; gx += ((my * .35 + .08) - gx) * .06;
      grupo.rotation.set(gx, gy, 0);
      cam.position.z += (zMeta - cam.position.z) * .08; cam.position.y = cam.position.z * .12; cam.lookAt(0, 0, 0);
      r.render(esc, cam);
      if (p >= 1 && !avisado && t - t0 > DUR + PAUSA) { avisado = true; alTerminar(); }
    })();
    return {nombre, color: colorear};
  }

  // ---------- Formularios ----------
  document.querySelectorAll("form.presu").forEach(f => f.addEventListener("submit", ev => {
    ev.preventDefault();
    const d = new FormData(f), l = ["Hola, quiero un presupuesto de " + f.dataset.tema + ".", ""];
    [["nombre", "Nombre"], ["uds", "Unidades"], ["fecha", "Lo necesito para"], ["idea", "Qué necesito"]].forEach(([k, t]) => { if (d.get(k)) l.push(t + ": " + d.get(k)); });
    enviarPedido(l.join("\n"));
  }));
  document.querySelectorAll("form.comprar").forEach(f => f.addEventListener("submit", ev => {
    ev.preventDefault();
    const d = new FormData(f), item = {ref: f.dataset.ref, nombre: f.dataset.nombre, precio: Number(f.dataset.precio), color: d.get("color") || "", texto: (d.get("texto") || "").trim(), uds: 1};
    let cesta = [];
    try { cesta = JSON.parse(localStorage.getItem("cesta") || "[]"); } catch (err) {}
    const igual = cesta.find(l => l.ref === item.ref && l.color === item.color && (l.texto || "") === item.texto);
    if (igual) igual.uds++; else cesta.push(item);
    try { localStorage.setItem("cesta", JSON.stringify(cesta)); } catch (err) {}
    location.href = RAIZ + "index.html#cesta";
  }));
})();

// «Pedir presupuesto» desde una pieza del catálogo: deja escrita la pieza en el formulario
document.querySelectorAll("a[data-pide]").forEach(a => a.addEventListener("click", () => {
  const idea = document.querySelector("form.presu textarea");
  if (idea) idea.value = "Pieza: " + a.dataset.pide + "\nTexto: \nColores: \n";
}));

// Modelos de cada pieza: cambia la foto y el enlace al diseñador
document.querySelectorAll(".prod .modelos").forEach(g => g.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
  const art = g.closest(".prod");
  art.querySelector(".foto img").src = b.dataset.img;
  g.querySelectorAll("button").forEach(o => o.setAttribute("aria-pressed", o === b));
  const d = art.querySelector("[data-disena]");
  if (d) d.href = d.href.replace(/m=[^&]*/, "m=" + b.dataset.m);
})));

// Mientras no haya número real de WhatsApp, los pedidos llegan por correo
function enviarPedido(texto) {
  const wa = (document.body.dataset.wa || "").replace(/\D/g, "");
  if (!wa || /^34600000000$/.test(wa)) {
    location.href = "mailto:senvastudios@gmail.com?subject=" + encodeURIComponent("Presupuesto SENVA Details") + "&body=" + encodeURIComponent(texto);
  } else window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
}
/* pestañas: deja a la vista la de la página actual (móvil) */
(() => { const a = document.querySelector('.pestanas a[aria-current]'), c = a && a.parentElement;
  if (c && c.scrollWidth > c.clientWidth) c.scrollLeft = a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2; })();
