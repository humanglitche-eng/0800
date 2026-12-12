/* ═══════════════════════════════════════════════════════════
   portada.js — lo que mueve la portada nueva de 0800 (debajo de la entrada).
   Los datos son los publicados: rubros.js (rubros, variantes, planes) y lo que el armador
   copió de la portada (PANEL, ESTADO, DESDE). Las piezas de vidrio están en vidrio.js (VD).
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var doc = document, VD = window.VD, CFG = window.CFG || {};
  if (!VD) return;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
  var R = window.RUBROS || [], V = window.VARIANTES || {}, P = window.PLANES || {}, ESTADO = window.ESTADO || {}, DESDE = window.DESDE || {};
  var QUIETO = VD.QUIETO;
  var wa = function (t) { return 'https://wa.me/' + CFG.WA + '?text=' + encodeURIComponent(t); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pesos = function (n) { return '$' + n.toLocaleString('es-AR'); };

  /* ── WhatsApp: cada [data-wa] ya lleva escrito lo que dice ── */
  function conWa(raiz) { $$('[data-wa]', raiz).forEach(function (a) { a.href = wa(a.getAttribute('data-wa')); a.target = '_blank'; a.rel = 'noopener'; }); }
  conWa();

  /* ── el portfolio, tal como está en el HTML: de acá salen las webs de cada rubro ── */
  var OBRAS = {};
  $$('#obras .obra').forEach(function (li) {
    var a = $('a', li);
    OBRAS[li.getAttribute('data-id')] = { nombre: $('h3', li).firstChild.textContent.trim(), vivo: li.getAttribute('data-estado') === 'vivo', href: a.href, wa: a.getAttribute('data-wa') };
  });

  /* ── 00 · Tu rubro ── */
  var QUIEN = { gastronomia: 'nelly', tiendas: 'tito', oficios: 'rulo', ferreterias: 'graciela', hospedaje: 'beto', estudios: 'luz', artistas: 'nico' };
  var lista = $('#rubros-lista'), rubroTabs = null, modoTabs = null, modo = 'arranque', actual = 0;
  function pintarVariante(r, rodando) {
    var n = r[modo], v = V[n];
    if (!v) return;
    $('#r-vnom').textContent = v.nombre;
    if (rodando) VD.rodar($('#r-abono'), pesos(v.abono)); else { $('#r-abono').textContent = pesos(v.abono); $('#r-abono').vdTexto = pesos(v.abono); }
    $('#r-setup').textContent = '+ ' + pesos(v.setup) + ' de setup, una sola vez';
    $('#r-porque').textContent = r.porque[n] || '';
    $('#r-ver').setAttribute('data-v', n);
  }
  function pintarRubro(i, rodando) {
    var r = R[i]; if (!r) return;
    actual = i;
    $('#rubro-panel').setAttribute('aria-labelledby', 'tab-' + r.slug);
    $('#r-quien').textContent = r.quien;
    $('#r-tit').textContent = r.titular;
    $('#r-bajada').textContent = r.bajada;
    var ve = $('#r-vecino'), q = QUIEN[r.slug];
    if (q && ve.getAttribute('src').indexOf('/' + q + '.') < 0) { ve.removeAttribute('width'); ve.removeAttribute('height'); ve.src = 'img/elenco/' + q + '.webp'; }
    $('#r-features').innerHTML = r.features.map(function (f) {
      var e = ESTADO[f.e] || ['ok', ''], desde = f.e === 'content' ? '0800 Content' : DESDE[f.v] || '';
      return '<article class="feat"><h4>' + esc(f.t) + '</h4><p>' + esc(f.d) + '</p><div class="pie-f"><span class="estado ' + e[0] + '">' + esc(e[1]) + '</span><span class="desde">' + esc(desde) + '</span></div></article>';
    }).join('');
    pintarVariante(r, rodando);
    $('#r-plan').textContent = 'plan ' + r.content.plan + ' de Content · ' + pesos(P[r.content.plan]) + ' / mes';
    $('#r-piezas').innerHTML = r.content.piezas.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var c = $('#r-wa'); c.href = wa(r.wa); c.target = '_blank'; c.rel = 'noopener';
    var obras = r.obras.map(function (id) { return OBRAS[id]; }).filter(Boolean);
    $('.r-obras').hidden = !obras.length;
    $('#r-obras-tit').textContent = obras.length === 1 ? 'Una web de este rubro' : obras.length + ' webs de este rubro';
    $('#r-obras').innerHTML = obras.map(function (o) {
      return '<li><a class="' + (o.vivo ? 'vivo' : 'demo') + '" href="' + esc(o.wa ? wa(o.wa) : o.href) + '" target="_blank" rel="noopener">' + esc(o.nombre) + ' <i>' + (o.vivo ? 'En vivo' : 'Demo') + '</i></a></li>';
    }).join('');
  }
  if (lista && R.length) {
    lista.innerHTML = R.map(function (r, i) {
      return '<button type="button" role="tab" id="tab-' + r.slug + '" aria-controls="rubro-panel" aria-selected="' + (i === 0) + '">' + esc(r.nombre) + '</button>';
    }).join('');
    rubroTabs = VD.tabs(lista);
    lista.addEventListener('vd:cambio', function (e) { pintarRubro(e.detail.i, true); });
    modoTabs = VD.tabs($('#r-modo'));
    $('#r-modo').addEventListener('vd:cambio', function (e) { modo = e.detail.el.getAttribute('data-modo'); pintarVariante(R[actual], true); });
    pintarRubro(0, false);
  }
  /* «Ver qué incluye» abre esa variante en Commerce */
  var variantes = $('#variantes');
  $('#r-ver') && $('#r-ver').addEventListener('click', function () {
    var n = +this.getAttribute('data-v'), t = variantes && $('.vd-tabs', variantes);
    if (t && t.vdTabs) t.vdTabs.elegir(n - 1);
  });
  /* la dirección (#oficios, #tiendas…) abre ese rubro: así llegan los carteles de la entrada */
  function desdeHash(mover) {
    var slug = location.hash.slice(1), i = -1;
    R.forEach(function (r, k) { if (r.slug === slug) i = k; });
    if (i < 0 || !rubroTabs) return;
    rubroTabs.elegir(i);
    if (mover === false) return;
    var directo = mover === 'directo' || QUIETO, raiz = document.documentElement, antes = raiz.style.scrollBehavior;
    if (directo) raiz.style.scrollBehavior = 'auto';
    $('#rubros').scrollIntoView({ behavior: directo ? 'auto' : 'smooth' });
    if (directo) raiz.style.scrollBehavior = antes;
  }
  addEventListener('hashchange', desdeHash);
  /* quien entra con la dirección de un rubro (0800webs.com/#tiendas) cae directo en la sección, y recién cuando
     la entrada ya tomó su alto: antes de eso «Tu rubro» está más arriba y el salto quedaba corto */
  if (location.hash) {
    var alEntrar = function () { desdeHash('directo'); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', alEntrar); else setTimeout(alEntrar, 0);
  }

  /* ── tarjetas de precio (variantes y planes): al cambiar de pestaña la cifra rueda desde la anterior ── */
  $$('[data-precios]').forEach(function (caja) {
    var t = $('.vd-tabs', caja), paneles = $$('.vd-panel', caja);
    VD.tabs(t);
    t.addEventListener('vd:cambio', function (e) {
      var a = paneles[e.detail.antes], b = paneles[e.detail.i];
      if (!b) return;
      var rb = $('[data-rod]', b), ra = a && $('[data-rod]', a);
      VD.rodar(rb, rb.vdTexto || rb.textContent, ra ? (ra.vdTexto || ra.textContent) : null);
    });
  });

  /* ── el panel según el rubro (la pantalla es una simulación, y la página lo dice) ── */
  var PANEL = window.PANEL || {}, pills = $('#pn-pills');
  if (pills) {
    VD.tabs(pills);
    pills.addEventListener('vd:cambio', function (e) {
      var r = PANEL[e.detail.el.getAttribute('data-r')]; if (!r) return;
      var el = function (tag, texto, clase) { var x = doc.createElement(tag); x.textContent = texto; if (clase) x.className = clase; return x; };
      $('#pn-donde').textContent = 'El panel en ' + r.nombre;
      $('#pn-tit').textContent = r.tit;
      $('#pn-lugar').textContent = r.lugar;
      var s = $('#pn-suma'); s.textContent = ''; r.suma.forEach(function (x) { s.appendChild(el('li', x)); });
      var c = $('#pn-cola'); c.textContent = '';
      r.cola.forEach(function (f) { var li = doc.createElement('li'); li.appendChild(el('b', f[0])); li.appendChild(el('span', f[1])); li.appendChild(el('i', f[3], f[2])); c.appendChild(li); });
    });
  }

  /* ── portfolio: por defecto, lo que está en vivo ── */
  var filtro = $('#filtro'), croma = null;
  function filtrar(cual) { $$('#obras .obra').forEach(function (li) { li.hidden = cual !== 'todas' && li.getAttribute('data-estado') !== cual; }); }
  if (filtro) {
    VD.tabs(filtro);
    filtro.addEventListener('vd:cambio', function (e) { filtrar(e.detail.el.getAttribute('data-filtro')); if (croma) croma.colocar(); });
    filtrar('vivo');
  }

  /* ── Content: los videos de la muestra se cargan y corren solo mientras se ven ── */
  var videos = $$('.muestra video[data-src]');
  if (videos.length && 'IntersectionObserver' in window && !QUIETO) {
    var iv = new IntersectionObserver(function (v) {
      v.forEach(function (x) {
        var vd = x.target;
        if (x.isIntersecting) { if (!vd.src) vd.src = vd.getAttribute('data-src'); var p = vd.play(); if (p && p.catch) p.catch(function () {}); } else if (vd.src) vd.pause();
      });
    }, { threshold: .35 });
    videos.forEach(function (v) { iv.observe(v); });
  }

  /* ── cierre: «¿Qué tenés?» → WhatsApp con el rubro ya escrito ── */
  var qt = $('#que-tenes');
  if (qt) qt.innerHTML = R.map(function (r) {
    return '<a class="vd" href="' + esc(wa(r.wa)) + '" target="_blank" rel="noopener" aria-label="Escribinos por WhatsApp: tengo ' + esc(r.rota) + '">' + esc(r.nombre) + ' <span class="fl" aria-hidden="true">→</span></a>';
  }).join('');

  /* ── «Tengo una hamburguesería / una tienda de ropa…» en el botón de la entrada ── */
  var rota = $('#tengo-rota'), tengo = $('#tengo'), B = window.BITS;
  if (rota && R.length && B) {
    /* RotatingText: la palabra sale por arriba y entra la otra por abajo; la primera es la que ya estaba escrita */
    var destinos = [tengo.getAttribute('href')].concat(R.map(function (r) { return '#' + r.slug; }));
    B.rotar(rota, [rota.textContent].concat(R.map(function (r) { return r.rota; })), { cada: 2200, alCambiar: function (i) { tengo.setAttribute('href', destinos[i]); } });
  } else if (rota && R.length && !QUIETO) {
    var k = -1;
    setInterval(function () {
      if (doc.hidden || scrollY > innerHeight) return;
      k = (k + 1) % R.length;
      var fin = function () { rota.textContent = R[k].rota; tengo.setAttribute('href', '#' + R[k].slug); };
      if (rota.animate) { rota.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = function () { fin(); rota.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); }; } else fin();
    }, 2200);
  }
  if (tengo) tengo.addEventListener('click', function (e) {
    if (location.hash === tengo.getAttribute('href')) { e.preventDefault(); desdeHash(); }
  });

  /* ── navegación: la lente marca en qué sección estás ── */
  var navSec = $('#nav-sec'), entrada = $('.barrio');
  if (navSec) {
    var nt = VD.tabs(navSec), secs = nt.items.map(function (a) { return $(a.getAttribute('href')); }), pend = 0;
    var espiar = function () {
      pend = 0;
      var medio = innerHeight * .42, cual = -1;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= medio) cual = i; });
      var fin = $('#hablemos'); if (fin && fin.getBoundingClientRect().top <= medio) cual = -1;
      nt.elegir(cual, { mudo: true });
      doc.body.classList.toggle('pasada', !entrada || entrada.getBoundingClientRect().bottom < innerHeight * .6);
    };
    addEventListener('scroll', function () { if (!pend) pend = requestAnimationFrame(espiar); }, { passive: true });
    addEventListener('resize', espiar);
    espiar();
  }

  /* ── React Bits (bits.js, con su aviso de licencia): las piezas que van sobre el vidrio ──
     Si bits.js no cargó, la página queda igual de usable: esto es todo movimiento, nada de contenido. */
  if (B) {
    var con = function (sel, fn) { var el = $(sel); if (el) fn(el); };
    /* los encabezados entran con su propia animación: el bloque ya no sube entero */
    $$('.cabeza > .sube').forEach(function (el) { el.classList.remove('sube'); });
    $$('.rotulo').forEach(function (el) { B.descifrar(el); });                                             /* DecryptedText */
    $$('.cabeza h2, .cierre h2').forEach(function (el) { if (el.id !== 't-como') B.partirLetras(el); });   /* SplitText */
    $$('.cabeza .lede, .cierre .lede').forEach(function (el) { if (!el.closest('#como')) B.desenfocar(el, { paso: 16 }); });   /* BlurText */
    con('#t-como', function (el) { B.enfocar(el); });                                                      /* TrueFocus */
    con('#como .lede', function (el) { B.revelarScroll(el); });                                            /* ScrollReveal */
    con('.br-tramo .lede', function (el) { B.proximidad(el); });                                           /* VariableProximity */
    con('.cierre .tel', function (el) { B.descifrar(el, { juego: '0123456789' }); });
    con('.vd-desliza-txt', B.brilloTexto);                                                                 /* ShinyText */
    con('#tira', function (el) { B.velocidad(el); });                                                      /* ScrollVelocity */
    con('#gigante', function (el) { el.classList.add('b-presion'); B.presion(el); });                      /* TextPressure */

    B.chispas();                                                                                           /* ClickSpark */
    $$('.nav .btn, #r-wa, .cierre .acciones .btn, .pn-cta .btn, .pp-izq .btn').forEach(function (el) { B.iman(el); });   /* Magnet */
    $$('#r-wa, .cierre .acciones .btn').forEach(function (el) { B.estrella(el, { fuera: true, vel: 5 }); });             /* StarBorder */
    $$('.pasos > .vd, .vd.ficha, .mes .vd, .recorrido .vd, .condiciones .vd, .tambien .vd').forEach(function (el) { B.foco(el); });   /* SpotlightCard */
    $$('#obras .obra').forEach(function (li) {
      var f = $('.foto', li), vivo = li.getAttribute('data-estado') === 'vivo';
      B.reflejo(li);                                                                                       /* GlareHover */
      if (!f) return;
      f.setAttribute('data-croma', '');
      B.inclinar(f, { amp: 7, escala: 1.02, leyenda: vivo ? 'Abrir ↗' : 'Pedir invitación ↗', contenedor: li });   /* TiltedCard */
      li.addEventListener('pointermove', function (e) { var r = li.getBoundingClientRect(); li.classList.toggle('tip-izq', e.clientX - r.left > r.width / 2); });
    });
    if (B.FINO) con('#obras', function (el) { croma = B.croma(el, { radio: 320 }); });                      /* ChromaGrid */
    con('#puntos', function (cv) { B.puntos(cv, { gap: 28 }); });                                          /* DotGrid */
    con('#hilos', function (cv) { B.hilos(cv, { lineas: 28, amplitud: 1.1 }); });                          /* Threads */
  }

  VD.revelar();
})();
