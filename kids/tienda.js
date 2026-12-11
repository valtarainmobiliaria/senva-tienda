/* SENVA Kids · tienda: cesta, personalización en directo y pago.
   Los precios que se ven aquí son informativos: el servidor de pagos los vuelve a calcular desde catalogo.json. */
(function () {
  'use strict';
  var K = window.KIDS, V = window.KidsVista, RAIZ = K.raiz, CLAVE = 'cesta-kids';
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var eur = function (n) { return n.toFixed(2).replace('.', ',').replace(',00', '') + ' €'; };
  var letras = function (s) { return Array.from(String(s || '')).filter(function (c) { return /\S/.test(c); }).length; };
  function el(tag, props, hijos) { var e = document.createElement(tag); Object.assign(e, props || {}); (hijos || []).forEach(function (h) { e.append(h); }); return e; }

  /* ---------- cesta ---------- */
  var cesta = [];
  try { cesta = JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch (e) {}
  cesta = cesta.filter(function (l) { return l && K.productos[l.ref] && K.productos[l.ref].disponible !== false && l.uds > 0; });
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(cesta)); } catch (e) {} contar(); }
  function precio(ref, datos) {
    var p = K.productos[ref], d = datos || {}, sup = 0;
    (p.campos || []).forEach(function (c) { if (c.suplementos && c.suplementos[d[c.id]]) sup += c.suplementos[d[c.id]]; });
    return p.precio + sup + (p.precioLetra ? p.precioLetra * letras(d[p.letrasDe || 'nombre']) : 0);
  }
  function cuentas() {
    var sub = cesta.reduce(function (s, l) { return s + precio(l.ref, l.datos) * l.uds; }, 0);
    var env = !cesta.length ? 0 : (K.gratisDesde > 0 && sub >= K.gratisDesde ? 0 : K.envio);
    return { sub: sub, env: env, total: sub + env };
  }
  function resumen(ref, datos) {
    return K.productos[ref].campos.map(function (c) { return datos[c.id] ? c.nombre + ': ' + datos[c.id] : ''; }).filter(String).join(' · ');
  }
  function contar() { var n = cesta.reduce(function (s, l) { return s + l.uds; }, 0); $$('[data-cuenta]').forEach(function (e) { e.textContent = n; e.hidden = !n; }); }
  contar();

  /* ---------- detalles comunes ---------- */
  var els = $$('.aparece');
  if ('IntersectionObserver' in window && !quieto) {
    document.documentElement.classList.add('con-js');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (x) { io.observe(x); });
  }
  var cab = $('.cabecera');
  function baja() { cab.classList.toggle('baja', window.scrollY > 12); }
  window.addEventListener('scroll', baja, { passive: true }); baja();
  var collage = $('.collage');
  if (collage && !quieto && window.matchMedia('(hover:hover)').matches) {
    window.addEventListener('pointermove', function (e) {
      collage.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3)); collage.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }
  /* Las tipografías del dibujo tienen que estar cargadas para medir bien los nombres */
  var repintar = [];
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('italic 700 40px "Lobster Two"'), document.fonts.load('700 40px Fredoka'), document.fonts.load('800 16px Nunito')])
      .then(function () { repintar.forEach(function (f) { f(); }); }).catch(function () {});
  }

  /* ---------- portada: probador de guirnalda ---------- */
  var prob = $('#probador');
  if (prob) {
    var pn = $('#nombre', prob), pv = $('#guirnalda', prob), pl = $('#pedir-nombre', prob), comb = Object.keys(K.combinaciones)[0];
    var pp = function () {
      var n = pn.value.trim();
      V.pinta(pv, 'guirnalda', { nombre: n || 'Nombre', combinacion: comb, modelo: 'Discos de color' });
      pl.href = pl.dataset.base + '?nombre=' + encodeURIComponent(n) + '&combinacion=' + encodeURIComponent(comb);
    };
    pn.addEventListener('input', pp);
    $$('.temas button', prob).forEach(function (b) { b.addEventListener('click', function () { $('.temas .activa', prob).classList.remove('activa'); b.classList.add('activa'); comb = b.dataset.tema; pp(); }); });
    repintar.push(pp); pp();
  }

  /* ---------- ficha de producto ---------- */
  var form = $('form.personaliza');
  if (form) {
    var ref = form.dataset.ref, P = K.productos[ref], vista = $('#vista'), foto = $('#foto'), escenario = $('.escenario');
    var q = new URLSearchParams(location.search);
    P.campos.forEach(function (c) {
      var v = q.get(c.id); if (!v) return;
      if (c.tipo === 'texto') form.elements[c.id].value = v.slice(0, c.max);
      else { var r = $$('input[name="' + c.id + '"]', form).filter(function (i) { return i.value === v; })[0]; if (r) r.checked = true; }
    });
    /* Cada modelo trae sus colores de foto; al elegirlo se ponen (lo que venga en el enlace manda al cargar) */
    var preset = function (dejar) {
      var m = $('input[name="modelo"]:checked', form); if (!m) return;
      var p = JSON.parse(m.dataset.preset || '{}');
      Object.keys(p).forEach(function (k) {
        if (dejar && q.get(k)) return;
        var r = $$('input[name="' + k + '"]', form).filter(function (i) { return i.value === p[k]; })[0]; if (r) r.checked = true;
      });
    };
    preset(true);
    $$('input[name="modelo"]', form).forEach(function (r) { r.addEventListener('change', function () { preset(false); pintar(); }); });
    var leer = function () {
      var d = {};
      P.campos.forEach(function (c) {
        if (c.tipo === 'texto') { var v = form.elements[c.id].value.trim().replace(/\s+/g, ' '); if (v) d[c.id] = v; }
        else { var m = $('input[name="' + c.id + '"]:checked', form); if (m) d[c.id] = m.value; }
      });
      return d;
    };
    /* Para el dibujo: si un texto está vacío se enseña su ejemplo */
    var conEjemplos = function (d) {
      var x = Object.assign({}, d), opc = P.campos.filter(function (c) { return c.tipo === 'texto' && !c.obligatorio; });
      var sinDatos = opc.every(function (c) { return !x[c.id]; });
      P.campos.forEach(function (c) { if (c.tipo === 'texto' && !x[c.id] && (c.obligatorio || sinDatos)) x[c.id] = c.ejemplo || c.nombre; });
      return x;
    };
    var pintar = function () {
      var d = leer();
      V.pinta(vista, P.vista, conEjemplos(d));
      $$('[data-precio]').forEach(function (e) { e.textContent = eur(precio(ref, d)); });
      $$('.elegido', form).forEach(function (e) {
        var m = e.dataset.de === 'modelo' && $('input[name="modelo"]:checked', form);
        e.textContent = m ? m.dataset.etq : (d[e.dataset.de] || '');
      });
    };
    var verTuya = function () { escenario.classList.remove('con-foto'); $$('.mini').forEach(function (m) { m.classList.toggle('activa', m.classList.contains('tuya')); }); };
    form.addEventListener('input', function () { var er = $('.error', form); if (er) er.textContent = ''; pintar(); verTuya(); });
    $$('.mini').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.mini').forEach(function (m) { m.classList.toggle('activa', m === b); });
        if (b.classList.contains('tuya')) { escenario.classList.remove('con-foto'); return; }
        foto.src = b.dataset.src; foto.alt = b.dataset.alt; escenario.classList.add('con-foto');
      });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (P.disponible === false) return;
      var d = leer(), falta = P.campos.filter(function (c) { return c.tipo === 'texto' && c.obligatorio && !d[c.id]; })[0];
      if (falta) { $('.error', form).textContent = 'Escribe ' + falta.nombre.toLowerCase() + ' para poder añadirlo.'; form.elements[falta.id].focus(); return; }
      var uds = Math.max(1, Math.min(20, parseInt(form.elements.uds.value, 10) || 1)), clave = JSON.stringify(d);
      var igual = cesta.filter(function (l) { return l.ref === ref && JSON.stringify(l.datos) === clave; })[0];
      if (igual) igual.uds = Math.min(20, igual.uds + uds); else cesta.push({ ref: ref, uds: uds, datos: d });
      guardar();
      var aviso = $('#anadido'); aviso.hidden = false; aviso.classList.remove('entra'); void aviso.offsetWidth; aviso.classList.add('entra');
    });
    repintar.push(pintar); pintar();
  }

  /* ---------- cesta y pago ---------- */
  var caja = $('#cesta');
  if (caja) {
    var lista = $('#lineas'), compra = $('#form-compra'), err = $('#error-compra'), boton = $('#btn-pagar');
    if (new URLSearchParams(location.search).get('pago') === 'ko') $('#aviso-ko').hidden = false;
    if (!K.pagoUrl) { $$('.solo-pago').forEach(function (e) { e.hidden = true; }); $$('.solo-correo').forEach(function (e) { e.hidden = false; }); boton.textContent = 'Enviar pedido por correo'; }
    var pintaCesta = function () {
      caja.classList.toggle('vacia', !cesta.length);
      lista.replaceChildren.apply(lista, cesta.map(function (l, i) {
        var p = K.productos[l.ref], dib = el('a', { className: 'dib', href: RAIZ + p.url }), menos, mas, quitar;
        V.pinta(dib, p.vista, l.datos);
        var fila = el('li', { className: 'linea' }, [dib,
          el('div', { className: 'que' }, [el('a', { className: 'nom', href: RAIZ + p.url, textContent: p.nombre }), el('p', { className: 'res', textContent: resumen(l.ref, l.datos) }),
            el('div', { className: 'cant' }, [menos = el('button', { type: 'button', textContent: '−', ariaLabel: 'Una menos' }), el('span', { textContent: l.uds }), mas = el('button', { type: 'button', textContent: '+', ariaLabel: 'Una más' }),
              quitar = el('button', { type: 'button', className: 'quitar', textContent: 'Quitar' })])]),
          el('strong', { className: 'imp', textContent: eur(precio(l.ref, l.datos) * l.uds) })]);
        menos.onclick = function () { l.uds--; if (l.uds < 1) cesta.splice(i, 1); guardar(); pintaCesta(); };
        mas.onclick = function () { if (l.uds < 20) l.uds++; guardar(); pintaCesta(); };
        quitar.onclick = function () { cesta.splice(i, 1); guardar(); pintaCesta(); };
        return fila;
      }));
      var c = cuentas();
      $('#subtotal').textContent = eur(c.sub); $('#envio').textContent = c.env ? eur(c.env) : 'Gratis'; $('#total').textContent = eur(c.total);
      var falta = K.gratisDesde - c.sub;
      $('#falta').textContent = c.env && falta > 0 ? 'Te faltan ' + eur(falta) + ' para el envío gratis.' : '';
    };
    repintar.push(pintaCesta); pintaCesta();

    compra.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!cesta.length) return;
      var f = new FormData(compra), cliente = {};
      ['nombre', 'email', 'telefono', 'direccion', 'cp', 'ciudad', 'provincia', 'notas'].forEach(function (k) { cliente[k] = f.get(k); });
      err.textContent = '';
      if (!K.pagoUrl) {
        var c = cuentas(), t = ['Hola, quiero hacer este pedido:', ''];
        cesta.forEach(function (l) { t.push('• ' + l.uds + ' x ' + K.productos[l.ref].nombre + ' (' + l.ref + ') · ' + resumen(l.ref, l.datos) + ' = ' + eur(precio(l.ref, l.datos) * l.uds)); });
        t.push('', 'Envío: ' + (c.env ? eur(c.env) : 'gratis'), 'Total: ' + eur(c.total), '', 'Enviar a: ' + cliente.nombre + ', ' + cliente.direccion + ', ' + cliente.cp + ' ' + cliente.ciudad + ' (' + cliente.provincia + ')', 'Teléfono: ' + cliente.telefono);
        if (cliente.notas) t.push('Notas: ' + cliente.notas);
        location.href = 'mailto:' + K.email + '?subject=' + encodeURIComponent('Pedido SENVA Kids') + '&body=' + encodeURIComponent(t.join('\n'));
        return;
      }
      boton.disabled = true; var antes = boton.textContent; boton.textContent = 'Conectando con el pago seguro…';
      /* Solo viajan referencia, personalización y unidades: el precio lo pone el servidor. */
      fetch(K.pagoUrl + '/pedido', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        origen: 'kids', lineas: cesta.map(function (l) { return { ref: l.ref, uds: l.uds, datos: l.datos }; }),
        cliente: cliente, metodo: f.get('metodo'), acepta: f.get('acepta') === 'on' }) })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok || !(d.ir || d.accion)) throw new Error(d.error || 'No se ha podido iniciar el pago'); return d; }); })
        .then(function (d) {
          if (d.ir) { location.href = d.ir; return; }
          var salto = el('form', { method: 'POST', action: d.accion, hidden: true });
          Object.keys(d.campos).forEach(function (k) { salto.append(el('input', { type: 'hidden', name: k, value: d.campos[k] })); });
          document.body.append(salto); salto.submit();
        })
        .catch(function (e) { err.textContent = (e.message || 'No se ha podido iniciar el pago') + '.'; boton.disabled = false; boton.textContent = antes; });
    });
  }

  /* ---------- gracias: el pedido está pagado, la cesta se vacía ---------- */
  if ($('#gracias')) {
    cesta = []; guardar();
    var qg = new URLSearchParams(location.search), num = (qg.get('pedido') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
    if (num) { $('#num-pedido').textContent = num; $('#con-numero').hidden = false; }
    if (qg.get('bizum')) { $('#gracias-pagado').hidden = true; $('#gracias-bizum').hidden = false; }
  }
})();
