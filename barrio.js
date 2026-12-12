/* ═══════════════════════════════════════════════════════════
   El barrio — motor de la entrada de la portada. Sin dependencias.

   · El scroll elige uno de 180 cuadros: horizontales en pantallas anchas (img/barrio/h,
     1920 px; en pantallas de mucha densidad img/barrio/hx, 2560 px) y verticales en el
     teléfono (img/barrio/v, 1080 px). Llegan de lo grueso a lo fino y primero los que
     están cerca de donde va el scroll: con los primeros doce ya se puede recorrer.
   · Cada cuadro trae en h.json / v.json dónde cae cada vecino, la caja y el celular:
     con eso los carteles de los rubros y las notas van pegados a la imagen.
   · Los textos son HTML: uno por parada (la cuadra, la vereda, el mostrador, la foto).
   · Con movimiento reducido no hay recorrido: queda el primer cuadro con sus carteles.

   La cocina (render en el kit de los cortos + empaquetado) está en el vault:
   proyectos/0800webs/reversion-home/barrio/
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var sec = document.querySelector('.barrio');
  if (!sec) return;
  var QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = 180, BASE = 'img/barrio/', NAV = 0;   /* la navegación flota: la escena ocupa toda la pantalla */
  /* cuadro ↔ scroll, en pantallas: los tramos planos son las paradas, donde se lee un texto */
  var RECORRIDO = [[0, 0], [10, .35], [46, 1.25], [60, 1.85], [104, 3.05], [118, 3.65], [142, 4.35], [158, 4.95], [179, 5.4]];
  var LARGO = RECORRIDO[RECORRIDO.length - 1][1];
  var PARADAS = [[0, 10], [46, 60], [104, 118], [142, 158]];   /* los cuadros donde la cámara frena: una parada por texto */
  var FOTO = 139;                                   /* el cuadro en que Mica saca la foto */

  var fija = sec.querySelector('.br-fija');
  var cv = sec.querySelector('.br-lienzo'), ctx = cv.getContext('2d');
  var velo = sec.querySelector('.br-velo'), flash = sec.querySelector('.br-flash');
  var chips = [].slice.call(sec.querySelectorAll('.br-chips li'));
  var par = function (s) { return s.split(',').map(Number); };
  var conVentana = function (el) { return { el: el, ent: par(el.dataset.in), sal: par(el.dataset.out), o: -1 }; };
  /* cada texto aparece y se va por sus partes (no por el bloque entero): así los botones de vidrio siguen viendo la escena */
  var tramos = [].slice.call(sec.querySelectorAll('.br-tramo')).map(function (el) {
    var t = conVentana(el);
    t.partes = [].slice.call(el.children).reduce(function (l, x) { return l.concat(x.classList.contains('acciones') ? [].slice.call(x.children) : [x]); }, []);
    return t;
  });
  var notas = [].slice.call(sec.querySelectorAll('.br-nota')).map(function (el) { var n = conVentana(el); n.ancla = el.dataset.ancla === 'caja' ? 8 : 9; return n; });
  var cajaPasos = sec.querySelector('.br-pasos'), pasos = [].slice.call(sec.querySelectorAll('.br-pasos button'));
  var lente = cajaPasos && window.VD ? window.VD.tabs(cajaPasos) : null, pasoAct = -1;
  var seguir = sec.querySelector('.br-ir'), saltar = sec.querySelector('.br-salto');

  var W = 0, H = 0, anchoVisto = 0, fmt = null, datos = {}, listos = { h: [], v: [] }, pedidos = {};
  var ff = 0, meta = 0, raf = 0, visible = true, dibujado = -1, dibujadoFmt = '';
  var suave = function (a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  var pad = function (i) { return ('00' + i).slice(-3); };
  var con = navigator.connection || {};
  /* en el teléfono alcanza con un cuadro de cada dos; si pidieron ahorrar datos o la conexión es lenta, uno de cada cuatro */
  var LENTA = con.saveData || /2g|3g/.test(con.effectiveType || '');
  var FINO = LENTA ? 4 : (matchMedia('(pointer:coarse)').matches && innerWidth < 900) ? 2 : 1;
  /* la carpeta de los horizontales: la de 2560 px solo si la pantalla la aprovecha y no hay que cuidar datos */
  var GRANDE = !LENTA && innerWidth * (devicePixelRatio || 1) >= 2200 && !/[?&]cuadros=h\b/.test(location.search);

  function cuadroDe(u) {
    for (var i = 0; i < RECORRIDO.length - 1; i++) {
      var a = RECORRIDO[i], b = RECORRIDO[i + 1];
      if (u <= b[1]) return a[0] + (b[0] - a[0]) * Math.max(0, (u - a[1]) / (b[1] - a[1]));
    }
    return N - 1;
  }
  function pantallasDe(f) {
    for (var i = 0; i < RECORRIDO.length - 1; i++) {
      var a = RECORRIDO[i], b = RECORRIDO[i + 1];
      if (f <= b[0]) return a[1] + (b[1] - a[1]) * Math.max(0, (f - a[0]) / (b[0] - a[0]));
    }
    return LARGO;
  }

  /* ── carga: primero las anclas y el cuadro 0; después de lo grueso a lo fino ── */
  function cargar(f, soloUno) {
    if (pedidos[f]) return;
    pedidos[f] = 1;
    (function anclas(intento) {
      fetch(BASE + f + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { datos[f] = j; pedir(); })
        .catch(function () { if (intento < 3) setTimeout(function () { anclas(intento + 1); }, 700 * intento); else rendirse(); });
    })(1);
    var carpeta = BASE + (f === 'h' && GRANDE ? 'hx' : f) + '/', tandas = [], visto = {}, otraVez = {}, enVuelo = 0;
    [16, 8, 4, 2, 1].forEach(function (paso) {
      if (paso < FINO) return;
      var t = [];
      for (var i = 0; i < N; i += paso) if (!visto[i]) { visto[i] = 1; t.push(i); }
      if (!visto[N - 1]) { visto[N - 1] = 1; t.push(N - 1); }
      tandas.push(t);
    });
    if (soloUno) tandas = [[0]];
    /* de la tanda más gruesa que falte, el cuadro más cerca de donde está el scroll */
    function siguiente() {
      for (var n = 0; n < tandas.length; n++) {
        var t = tandas[n]; if (!t.length) continue;
        var mejor = 0, d = 1e9;
        if (n > 0) for (var j = 0; j < t.length; j++) { var x = Math.abs(t[j] - meta); if (x < d) { d = x; mejor = j; } }
        return t.splice(mejor, 1)[0];
      }
      return -1;
    }
    function otro() {
      while (enVuelo < 6) {
        var i = siguiente(); if (i < 0) return;
        (function (i) {
          var im = new Image(); enVuelo++; im.decoding = 'async';
          im.onload = function () { listos[f][i] = im; enVuelo--; pedir(); otro(); };
          im.onerror = function () { enVuelo--; if (!otraVez[i]) { otraVez[i] = 1; tandas[tandas.length - 1].push(i); } otro(); };   /* un cuadro que no llegó se pide una vez más, al final */
          im.src = carpeta + pad(i) + '.webp';
        })(i);
      }
    }
    otro();
  }
  /* si las anclas no llegan no hay recorrido: queda la cabecera quieta, con el primer cuadro y el texto de siempre */
  function rendirse() {
    QUIETO = true; meta = ff = 0; sec.style.height = '';
    sec.classList.remove('vivo', 'con-js', 'pintado');
    tramos.forEach(function (t) { t.partes.forEach(function (x) { x.style.opacity = ''; }); t.el.style.transform = ''; t.el.classList.remove('fuera'); });
  }
  function cercano(f, k) {
    var l = listos[f];
    for (var d = 0; d < N; d++) { if (l[k - d]) return k - d; if (l[k + d]) return k + d; }
    return -1;
  }

  function medir() {
    W = fija.clientWidth; H = fija.clientHeight; anchoVisto = innerWidth;
    var nuevo = W / H < .9 ? 'v' : 'h';
    if (nuevo !== fmt) { fmt = nuevo; cargar(fmt, QUIETO); }
    if (!QUIETO) sec.style.height = Math.round(H * (1 + LARGO)) + 'px';
    chips.forEach(function (li) { li.medio = 0; });
    dibujado = -1; leer();
  }

  /* de una fracción del cuadro a píxeles de la pantalla: la imagen cubre la escena, centrada */
  function aPantalla(d, p) {
    var s = Math.max(W / d.w, H / d.h);
    return [(W - d.w * s) / 2 + p[0] * d.w * s, (H - d.h * s) / 2 + p[1] * d.h * s];
  }

  function pintar() {
    var d = datos[fmt], k = d ? cercano(fmt, Math.max(0, Math.min(N - 1, Math.round(ff)))) : -1;
    if (k >= 0 && (k !== dibujado || fmt !== dibujadoFmt)) {
      var im = listos[fmt][k], iw = im.naturalWidth || d.w, ih = im.naturalHeight || d.h;      /* el lienzo toma la medida del cuadro que llegó */
      if (cv.width !== iw || cv.height !== ih) { cv.width = iw; cv.height = ih; }
      ctx.drawImage(im, 0, 0, iw, ih);
      /* se adelanta a descomprimir los dos que siguen en el sentido del scroll: así no hay tirón al pasar */
      var dir = meta >= ff ? 1 : -1;
      for (var a = 1; a <= 2; a++) { var sig = listos[fmt][k + dir * a]; if (sig && sig.decode && !sig.vdDec) { sig.vdDec = 1; sig.decode().catch(function () {}); } }
      dibujado = k; dibujadoFmt = fmt; sec.classList.add('pintado');
      var fila = d.c[k];
      chips.forEach(function (li, i) {
        var a = fila[i], p = aPantalla(d, a), ve = a[2] > 0 && p[0] > 4 && p[0] < W - 4 && (a[2] === 2 || p[1] > 128);   /* ni afuera ni debajo de la navegación */
        li.classList.toggle('abajo', a[2] === 2);
        li.classList.toggle('ve', ve);
        if (!ve) return;
        var m = li.medio || (li.medio = li.firstElementChild.offsetWidth / 2 + 6);          /* cerca del borde el cartel se queda entero adentro */
        li.style.transform = 'translate(' + Math.min(W - m, Math.max(m, p[0])).toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
      });
      notas.forEach(function (n) { n.a = fila[n.ancla]; n.p = aPantalla(d, n.a); });
    }
    if (QUIETO) return;
    var f = ff;                                    /* los textos siguen al scroll aunque los cuadros todavía estén llegando */
    tramos.forEach(function (t) {
      var o = suave(t.ent[0], t.ent[1], f) * (1 - suave(t.sal[0], t.sal[1], f));
      if (Math.abs(o - t.o) < .004) return;
      t.o = o; t.el.style.transform = 'translateY(' + ((1 - o) * 14).toFixed(1) + 'px)';
      var op = o > .996 ? '' : o.toFixed(3);
      t.partes.forEach(function (x) { x.style.opacity = op; });
      t.el.classList.toggle('fuera', o < .04);
    });
    notas.forEach(function (n) {
      var o = n.a && n.a[2] === 1 && n.p[0] > 70 && n.p[0] < W - 70 && n.p[1] > 70 ? suave(n.ent[0], n.ent[1], f) * (1 - suave(n.sal[0], n.sal[1], f)) : 0;
      n.el.style.opacity = o.toFixed(3); n.el.style.visibility = o > .02 ? 'visible' : 'hidden';
      if (o > .02) n.el.style.transform = 'translate(' + n.p[0].toFixed(1) + 'px,' + n.p[1].toFixed(1) + 'px)';
    });
    velo.style.setProperty('--adentro', suave(82, 100, f).toFixed(3));
    flash.style.opacity = (Math.max(0, 1 - Math.abs(f - FOTO) / 2.6) * .5).toFixed(3);
    var act = 0; PARADAS.forEach(function (p, i) { if (f >= p[0] - 12) act = i; });
    if (act !== pasoAct) { pasoAct = act; if (lente) lente.elegir(act, { mudo: true }); else pasos.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === act)); }); }
    if (seguir) { seguir.hidden = f > 6; saltar.hidden = f <= 6 || f > 172; }
  }

  function tic() {
    raf = 0;
    var dif = meta - ff;
    ff = Math.abs(dif) < .02 ? meta : ff + dif * .2;
    pintar();
    if (ff !== meta) pedir();
  }
  function pedir() { if (!raf && visible) raf = requestAnimationFrame(tic); }
  function leer() {
    meta = QUIETO ? 0 : cuadroDe(Math.max(0, Math.min(LARGO, (scrollY - (sec.offsetTop - NAV)) / H)));
    pedir();
  }
  function irA(f, yaMismo) {
    var y = sec.offsetTop - NAV + pantallasDe(f) * H, raiz = document.documentElement, antes = raiz.style.scrollBehavior;
    if (yaMismo) raiz.style.scrollBehavior = 'auto';
    scrollTo(0, Math.round(y));
    if (yaMismo) { raiz.style.scrollBehavior = antes; ff = f; }
  }

  sec.classList.add('con-js');
  if (!QUIETO) sec.classList.add('vivo');
  medir();
  addEventListener('scroll', leer, { passive: true });
  /* en el teléfono la barra del navegador cambia el alto al scrollear: solo se vuelve a medir si cambia el ancho */
  addEventListener('resize', function () { if (innerWidth !== anchoVisto || !matchMedia('(pointer:coarse)').matches) medir(); });
  addEventListener('orientationchange', function () { setTimeout(medir, 250); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (v) { visible = v[0].isIntersecting; if (visible) pedir(); }).observe(sec);
  pasos.forEach(function (b, i) {
    b.addEventListener('click', function () { var p = PARADAS[i]; irA(i === 0 ? 0 : (p[0] + p[1]) / 2 + 1); });
  });
  /* cada cartel lleva a su rubro por la dirección (#oficios…), que la portada ya sabe abrir. Si ese rubro
     ya estaba elegido la dirección no cambia, así que se avisa a mano para que lo vuelva a mostrar */
  chips.forEach(function (li) {
    var a = li.querySelector('a');
    if (a) a.addEventListener('click', function (e) {
      if (location.hash === a.hash) { e.preventDefault(); dispatchEvent(new HashChangeEvent('hashchange')); }
    });
  });
  /* ?cuadro=110 en la dirección abre directo en ese cuadro (para revisar y para las capturas) */
  var q = /[?&]cuadro=(\d+)/.exec(location.search);
  if (q && !QUIETO) { history.scrollRestoration = 'manual'; requestAnimationFrame(function () { irA(Math.min(N - 1, +q[1]), true); leer(); }); }
})();
