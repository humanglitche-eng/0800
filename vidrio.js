/* ═══════════════════════════════════════════════════════════
   vidrio.js — las piezas de vidrio de la portada de 0800. Sin dependencias.
   Código propio. La idea (vidrio que dobla lo que tiene atrás, pestañas con una lente que viaja,
   píldoras que se abren en tarjeta, cifra que rueda, «deslizá para…») sale de
   liquidglass.onemorethink.dev, que es una librería para React: acá no se usa su código.

   Cómo dobla: cada pieza con [data-liq] recibe un filtro SVG propio (un mapa de desplazamiento
   dibujado a su medida: el borde empuja hacia adentro, como un vidrio grueso) y lo usa dentro de
   backdrop-filter. El centro queda esmerilado y el filo, nítido y doblado, como el canto de un vidrio. Eso hoy solo lo hace Chromium de escritorio; en Safari, Firefox y teléfonos
   queda el vidrio esmerilado de vidrio.css, que se ve bien y no cuesta nada.
   Para probar:  ?vidrio=0 fuerza el modo simple · ?vidrio=1 fuerza el que dobla.

   window.VD = { liquido, tabs, acordeon, rodar, desliza, revelar, LIQ }
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var doc = document, raiz = doc.documentElement;
  var QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ua = navigator.userAgent, q = /[?&]vidrio=(\d)/.exec(location.search);
  var LIQ = q ? q[1] === '1' : (/Chrome\/\d+/.test(ua) && !/Mobile|Android|iPhone|iPad/.test(ua) && !matchMedia('(pointer:coarse)').matches);
  LIQ = LIQ && !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(1px)')) && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
  raiz.classList.add('vd-js', LIQ ? 'vd-liq' : 'vd-simple');
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ───────── el vidrio que dobla ─────────
     bisel: ancho del borde que dobla (0 = toda la pieza) · fuerza: cuánto corre el borde, en px
     zoom: cuánto agranda el centro · blur: esmerilado del centro (el filo queda nítido) · sat: saturación */
  var TIPOS = {
    tarjeta: { bisel: 34, fuerza: 40, blur: 15, sat: 1.7 },
    barra:   { bisel: 24, fuerza: 28, blur: 10, sat: 1.7 },
    boton:   { bisel: 18, fuerza: 20, blur: 5,  sat: 1.5 },
    lente:   { bisel: 9,  fuerza: 4,  blur: 0,  sat: 1.2, zoom: .1 }
  };
  var NS = 'http://www.w3.org/2000/svg', defs = doc.getElementById('vd-defs'), hechos = {};
  if (LIQ && !defs) {
    var svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('class', 'vd-svg'); svg.setAttribute('aria-hidden', 'true');
    defs = doc.createElementNS(NS, 'defs'); svg.appendChild(defs); doc.body.appendChild(svg);
  }
  /* el mapa: en rojo cuánto se corre cada punto en x, en verde cuánto en y (128 = quieto).
     el filo: una máscara que vale 1 en el borde y 0 pasado el bisel (ahí manda el esmerilado) */
  function mapa(w, h, r, T) {
    var e = Math.min(1, 420 / Math.max(w, h)), cw = Math.max(4, Math.round(w * e)), ch = Math.max(4, Math.round(h * e));
    var c = doc.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d'), im = g.createImageData(cw, ch), d = im.data, hw = w / 2, hh = h / 2, o = 0;
    var c2 = doc.createElement('canvas'); c2.width = cw; c2.height = ch;
    var g2 = c2.getContext('2d'), im2 = g2.createImageData(cw, ch), d2 = im2.data;
    r = Math.min(r, hw, hh);
    var b = T.bisel || Math.min(hw, hh), z = T.zoom || 0, M = T.fuerza + z * Math.max(hw, hh);
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++, o += 4) {
      var px = (i + .5) / cw * w - hw, py = (j + .5) / ch * h - hh;
      var qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r), ex = Math.max(qx, 0), ey = Math.max(qy, 0), fuera = Math.sqrt(ex * ex + ey * ey);
      var dist = fuera + Math.min(Math.max(qx, qy), 0) - r, nx = 0, ny = 0;          /* dist < 0 adentro; n = hacia afuera */
      if (fuera > 0) { nx = ex / fuera; ny = ey / fuera; } else if (qx > qy) nx = 1; else ny = 1;
      if (px < 0) nx = -nx; if (py < 0) ny = -ny;
      var m = dist >= 0 ? 0 : Math.pow(Math.max(0, 1 + dist / b), 2.4) * T.fuerza;
      d[o] = 128 + 127 * (-nx * m - px * z) / M; d[o + 1] = 128 + 127 * (-ny * m - py * z) / M; d[o + 2] = 128; d[o + 3] = 255;
      var t = dist >= 0 ? 0 : Math.min(1, -dist / b), u = Math.min(1, Math.max(0, (t - .45) / .55));
      d2[o] = d2[o + 1] = d2[o + 2] = 255; d2[o + 3] = 255 * (1 - u * u * (3 - 2 * u));
    }
    g.putImageData(im, 0, 0); g2.putImageData(im2, 0, 0);
    return { url: c.toDataURL('image/png'), filo: c2.toDataURL('image/png'), escala: 2 * M };
  }
  function poner(el, a) { for (var k in a) el.setAttribute(k, a[k]); return el; }
  function filtro(w, h, r, tipo) {
    var id = 'vd-' + tipo + '-' + w + '-' + h + '-' + r;
    if (!hechos[id]) {
      var T = TIPOS[tipo], m = mapa(w, h, r, T);
      var f = poner(doc.createElementNS(NS, 'filter'), { id: id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB' });
      var pieza = function (nombre, a) { f.appendChild(poner(doc.createElementNS(NS, nombre), a)); };
      pieza('feImage', { href: m.url, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'mapa' });
      pieza('feDisplacementMap', { 'in': 'SourceGraphic', in2: 'mapa', scale: m.escala.toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'doblado' });
      if (T.blur) {   /* filo nítido y doblado + centro esmerilado: doblado·filo + esmerilado·(1 − filo) */
        pieza('feImage', { href: m.filo, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'filo' });
        pieza('feGaussianBlur', { 'in': 'SourceGraphic', stdDeviation: T.blur, edgeMode: 'duplicate', result: 'esm' });
        pieza('feComposite', { 'in': 'doblado', in2: 'filo', operator: 'in', result: 'a' });
        pieza('feComposite', { 'in': 'esm', in2: 'filo', operator: 'out', result: 'b' });
        pieza('feComposite', { 'in': 'a', in2: 'b', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0 });
      }
      defs.appendChild(f); hechos[id] = 1;
    }
    return id;
  }
  function liquido(el) {
    if (!LIQ || el.vdLiq) return;
    el.vdLiq = 1;
    var tipo = TIPOS[el.getAttribute('data-liq')] ? el.getAttribute('data-liq') : 'tarjeta', T = TIPOS[tipo];
    function medir() {
      var w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      if (w < 12 || h < 12) return;
      var r = Math.round(Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2));
      var v = 'url(#' + filtro(w, h, r, tipo) + ') saturate(' + T.sat + ')';
      el.style.setProperty('-webkit-backdrop-filter', v); el.style.setProperty('backdrop-filter', v);
    }
    if (window.ResizeObserver) new ResizeObserver(medir).observe(el); else medir();
  }

  /* ───────── pestañas con lente ─────────
     Sirve para tres cosas, según el marcado: role="tablist" (muestra y esconde sus paneles),
     botones con aria-pressed (filtros) y enlaces (navegación: la lente marca dónde estás). */
  function tabs(caja) {
    if (caja.vdTabs) return caja.vdTabs;
    var items = [].slice.call(caja.children).filter(function (x) { return x.tagName === 'BUTTON' || x.tagName === 'A'; });
    var lista = caja.getAttribute('role') === 'tablist', enlaces = !!items[0] && items[0].tagName === 'A';
    var attr = lista ? 'aria-selected' : enlaces ? 'aria-current' : 'aria-pressed', sigue = enlaces || caja.hasAttribute('data-sigue');   /* sigue = la lente la mueve otro (el scroll) */
    /* una barra de vidrio no deja ver desde adentro lo que tiene atrás: ahí la lente va afuera, encima de la barra,
       y dobla todo junto (la barra, sus letras y el fondo). Su padre tiene que ser position:relative|absolute|fixed. */
    var fuera = LIQ && caja.classList.contains('vd');
    var lente = poner(doc.createElement('span'), { 'class': 'vd-lente' + (fuera ? ' fuera' : ''), 'aria-hidden': 'true', 'data-liq': 'lente' });
    if (fuera) { caja.insertAdjacentElement('afterend', lente); caja.addEventListener('scroll', function () { ubicar(false); }, { passive: true }); } else caja.appendChild(lente);
    liquido(lente);
    var actual = -1, donde = null;
    function ubicar(animar) {
      var b = items[actual];
      if (!b) { lente.style.opacity = '0'; donde = null; return; }
      var c = { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }, a = donde;
      if (fuera) { c.x += caja.offsetLeft + caja.clientLeft - caja.scrollLeft; c.y += caja.offsetTop + caja.clientTop - caja.scrollTop; }
      if (!c.w) return;
      donde = c;
      lente.style.width = c.w + 'px'; lente.style.height = c.h + 'px';
      lente.style.transform = 'translate(' + c.x + 'px,' + c.y + 'px)'; lente.style.opacity = '1';
      if (animar && a && !QUIETO && lente.animate && (a.x !== c.x || a.y !== c.y || a.w !== c.w)) {
        /* la lente ya tiene la medida nueva: sale desde la caja vieja, se estira en el viaje y llega */
        var x0 = a.x + a.w / 2 - c.w / 2, y0 = a.y + a.h / 2 - c.h / 2, sx = a.w / c.w, sy = a.h / c.h, tira = Math.min(1.3, 1.08 + Math.abs(c.x - a.x) / 900);
        lente.animate([
          { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(' + sx + ',' + sy + ')' },
          { transform: 'translate(' + (x0 + c.x) / 2 + 'px,' + (y0 + c.y) / 2 + 'px) scale(' + (sx + 1) / 2 * tira + ',' + (sy + 1) / 2 * 1.2 + ')', offset: .42 },
          { transform: 'translate(' + c.x + 'px,' + c.y + 'px) scale(1,1)' }
        ], { duration: 560, easing: 'cubic-bezier(.3,.75,.25,1.12)' });
      }
      if (caja.scrollWidth > caja.clientWidth + 2) {
        var x = Math.max(0, c.x + c.w / 2 - caja.clientWidth / 2);
        if (caja.scrollTo) caja.scrollTo({ left: x, behavior: QUIETO || !animar ? 'auto' : 'smooth' }); else caja.scrollLeft = x;
      }
    }
    function elegir(i, o) {
      o = o || {};
      if (i === actual && !o.forzar) return;
      var antes = actual, panel = null; actual = i;
      items.forEach(function (b, k) {
        var si = k === i;
        if (enlaces) { if (si) b.setAttribute(attr, 'true'); else b.removeAttribute(attr); } else b.setAttribute(attr, String(si));
        if (lista) { b.tabIndex = si ? 0 : -1; if (si) panel = b.getAttribute('aria-controls'); }
      });
      if (lista) items.forEach(function (b) { var p = doc.getElementById(b.getAttribute('aria-controls') || ''); if (p) p.hidden = p.id !== panel; });
      ubicar(o.animar !== false && antes >= 0);
      if (!o.mudo) caja.dispatchEvent(new CustomEvent('vd:cambio', { bubbles: true, detail: { i: i, antes: antes, el: items[i] || null } }));
    }
    caja.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button,a') : null, i = items.indexOf(b);
      if (i >= 0 && !sigue) elegir(i);
    });
    if (lista) caja.addEventListener('keydown', function (e) {
      var n = items.length, i = e.key === 'ArrowRight' ? (actual + 1) % n : e.key === 'ArrowLeft' ? (actual + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (i < 0) return;
      e.preventDefault(); elegir(i); items[i].focus();
    });
    var ini = -1; items.forEach(function (b, k) { if (b.getAttribute(attr) === 'true') ini = k; });
    elegir(ini, { mudo: true, animar: false, forzar: true });
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { ubicar(false); }); ro.observe(caja); if (fuera) ro.observe(caja.parentNode); }
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { ubicar(false); });
    return (caja.vdTabs = { elegir: elegir, items: items, actual: function () { return actual; }, ubicar: ubicar });
  }

  /* ───────── acordeón ───────── una fila abierta por grupo */
  function acordeon(caja) {
    if (caja.vdAcc) return; caja.vdAcc = 1;
    var its = $$('.vd-acc-it', caja);
    function abrir(it, si) { it.classList.toggle('abierto', si); it.querySelector('button').setAttribute('aria-expanded', String(si)); }
    its.forEach(function (it) {
      var b = it.querySelector('button');
      abrir(it, b.getAttribute('aria-expanded') === 'true');
      b.addEventListener('click', function () {
        var si = !it.classList.contains('abierto');
        if (si) its.forEach(function (x) { if (x !== it) abrir(x, false); });
        abrir(it, si);
      });
    });
  }

  /* ───────── cifra que rueda ───────── rodar(el, '$234.000') gira cada dígito desde el que había */
  function rodar(el, texto, desde) {
    texto = String(texto);
    var antes = desde != null ? String(desde) : el.vdTexto != null ? el.vdTexto : el.textContent;
    el.vdTexto = texto;
    if (QUIETO || !el.animate) { el.textContent = texto; return; }
    el.innerHTML = '<span class="vd-rod-sr">' + esc(texto) + '</span><span class="vd-rod-v" aria-hidden="true"></span>';
    var vis = el.lastChild, n = texto.length, na = antes.length;
    for (var i = 0; i < n; i++) (function (ch, viejo, pos) {
      if (!/\d/.test(ch)) { var s = doc.createElement('span'); s.textContent = ch; vis.appendChild(s); return; }
      var col = poner(doc.createElement('span'), { 'class': 'vd-rod-c' }), cinta = poner(doc.createElement('span'), { 'class': 'vd-rod-t' });
      for (var k = 0; k < 10; k++) { var x = doc.createElement('b'); x.textContent = k; cinta.appendChild(x); }
      col.appendChild(cinta); vis.appendChild(col);
      var a = /\d/.test(viejo || '') ? +viejo : 0, hasta = 'translateY(' + (-ch * 10) + '%)';
      cinta.style.transform = hasta;
      if (a !== +ch) cinta.animate([{ transform: 'translateY(' + (-a * 10) + '%)' }, { transform: hasta }], { duration: 620 + pos * 70, easing: 'cubic-bezier(.16,1,.3,1)' });
    })(texto[i], antes[na - (n - i)], n - 1 - i);
  }

  /* ───────── deslizá para… ───────── es un enlace: con clic o Enter anda igual; arrastrando la perilla hasta el final, también */
  function desliza(a) {
    if (a.vdDesliza) return; a.vdDesliza = 1;
    var perilla = a.querySelector('.vd-desliza-perilla'), x = 0, x0 = 0, tope = 0, agarrada = false, movio = false;
    function ir(v, suelta) { x = v; a.classList.toggle('suelta', !!suelta); a.style.setProperty('--vd-x', v.toFixed(1) + 'px'); a.style.setProperty('--vd-p', tope ? (v / tope).toFixed(3) : '0'); }
    perilla.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      agarrada = true; movio = false; tope = a.clientWidth - perilla.offsetWidth - 12; x0 = e.clientX - x;
      try { perilla.setPointerCapture(e.pointerId); } catch (_) {}
    });
    perilla.addEventListener('pointermove', function (e) {
      if (!agarrada) return;
      var v = Math.max(0, Math.min(tope, e.clientX - x0));
      if (Math.abs(v - x) > 2 || v > 6) movio = true;
      ir(v);
    });
    function soltar() {
      if (!agarrada) return;
      agarrada = false;
      if (tope && x > tope * .86) {
        ir(tope, true); a.classList.add('hecho');
        window.open(a.href, '_blank', 'noopener');
        setTimeout(function () { a.classList.remove('hecho'); ir(0, true); }, 1500);
      } else ir(0, true);
    }
    perilla.addEventListener('pointerup', soltar); perilla.addEventListener('pointercancel', soltar);
    a.addEventListener('click', function (e) { if (movio) { e.preventDefault(); movio = false; } });
    a.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* ───────── entrar al llegar ───────── */
  function revelar(raizDe) {
    var els = $$('.sube:not(.ya)', raizDe);
    if (QUIETO || !('IntersectionObserver' in window)) { els.forEach(function (x) { x.classList.add('ya'); }); return; }
    var io = new IntersectionObserver(function (v) { v.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('ya'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (x) { io.observe(x); });
  }

  window.VD = { LIQ: LIQ, QUIETO: QUIETO, liquido: liquido, tabs: tabs, acordeon: acordeon, rodar: rodar, desliza: desliza, revelar: revelar };
  /* lo que está en el HTML se enciende solo; lo que arma la portada después, lo enciende ella */
  $$('[data-liq]').forEach(liquido);
  $$('[data-acc]').forEach(acordeon);
  $$('[data-desliza]').forEach(desliza);
})();
