/* SENVA Kids · interacción: aparición al hacer scroll, galerías y probador de guirnalda */
(function () {
  'use strict';
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Aparición */
  var els = document.querySelectorAll('.aparece');
  if ('IntersectionObserver' in window && !quieto) {
    document.documentElement.classList.add('con-js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* Cabecera con sombra al bajar */
  var cab = document.querySelector('.cabecera');
  function sombra() { cab.classList.toggle('baja', window.scrollY > 12); }
  window.addEventListener('scroll', sombra, { passive: true }); sombra();

  /* Galerías */
  document.querySelectorAll('.pieza').forEach(function (p) {
    var grande = p.querySelector('.grande'), marco = p.querySelector('.marco');
    p.querySelectorAll('.mini').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.classList.contains('activa')) return;
        p.querySelector('.mini.activa').classList.remove('activa');
        b.classList.add('activa');
        grande.classList.add('cambia');
        var img = new Image();
        img.onload = function () {
          grande.src = b.dataset.src; grande.alt = b.dataset.alt;
          marco.style.aspectRatio = b.dataset.w + '/' + b.dataset.h;
          grande.classList.remove('cambia');
        };
        img.src = b.dataset.src;
      });
    });
  });

  /* Probador de guirnalda */
  var TEMAS = {
    bosque: ['#9bb092', '#9fb9cf', '#f4ead6', '#d9c1a0'],
    algodon: ['#e8b1a8', '#f3c9a5', '#f0d98a', '#f4ead6'],
    tierra: ['#c98468', '#d9c1a0', '#e8bd5a', '#f4ead6'],
    arcoiris: ['#9fb9cf', '#a9cbb0', '#f0d98a', '#f3c9a5', '#e8b1a8']
  };
  var CLAROS = { '#f4ead6': 1, '#f0d98a': 1, '#f3c9a5': 1 };
  var entrada = document.getElementById('nombre'), caja = document.getElementById('guirnalda');
  var pedir = document.getElementById('pedir-nombre'), tema = 'bosque';
  var hrefBase = pedir.getAttribute('href');

  function pinta() {
    var letras = Array.from((entrada.value || '').trim().toUpperCase()).filter(function (c) { return c !== ' '; }).slice(0, 10);
    if (!letras.length) letras = Array.from('NOMBRE');
    var col = TEMAS[tema], n = letras.length, medio = (n - 1) / 2;
    caja.innerHTML = '';
    caja.style.setProperty('--n', n);
    letras.forEach(function (c, i) {
      var t = medio ? (i - medio) / (medio + 0.6) : 0;          /* -1..1 */
      var cae = (1 - t * t);                                      /* 0 en extremos, 1 en el centro */
      if (i) {
        var bola = document.createElement('span');
        bola.className = 'bola';
        var tb = medio ? (i - 0.5 - medio) / (medio + 0.6) : 0;
        bola.style.setProperty('--cae', (1 - tb * tb).toFixed(3));
        bola.style.background = col[(i + 2) % col.length];
        caja.appendChild(bola);
      }
      var d = document.createElement('span');
      d.className = 'disco' + (CLAROS[col[i % col.length]] ? ' claro' : '');
      d.textContent = c;
      d.style.background = col[i % col.length];
      d.style.setProperty('--cae', cae.toFixed(3));
      d.style.setProperty('--giro', (t * -9).toFixed(1) + 'deg');
      d.style.animationDelay = (i * 0.12) + 's';
      caja.appendChild(d);
    });
    var nombre = (entrada.value || '').trim();
    pedir.href = hrefBase + (nombre ? '&body=' + encodeURIComponent('Hola, quiero una guirnalda.\n\nNombre: ' + nombre + '\nColores: ' + tema + '\n') : '');
  }
  entrada.addEventListener('input', pinta);
  document.querySelectorAll('.temas button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelector('.temas .activa').classList.remove('activa');
      b.classList.add('activa'); tema = b.dataset.tema; pinta();
    });
  });
  pinta();

  /* Collage: ligero movimiento con el ratón */
  var collage = document.querySelector('.collage');
  if (collage && !quieto && window.matchMedia('(hover:hover)').matches) {
    window.addEventListener('pointermove', function (e) {
      var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      collage.style.setProperty('--mx', x.toFixed(3)); collage.style.setProperty('--my', y.toFixed(3));
    }, { passive: true });
  }
})();
