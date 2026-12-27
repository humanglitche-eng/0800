/* sitio.js — lo poco que la página necesita además del HTML */
(function () {
  // Las direcciones viejas de la portada (/#panel, /#tiendas…) llevan a su pantalla nueva.
  if (location.pathname === '/' || location.pathname === '/index.html') {
    var a = { variantes: '/precios/', commerce: '/commerce/', panel: '/commerce/#panel', rubros: '/commerce/#rubros', content: '/content/', portfolio: '/trabajos/', como: '/precios/#como',
      gastronomia: 1, tiendas: 1, oficios: 1, ferreterias: 1, hospedaje: 1, estudios: 1, artistas: 1 }[location.hash.slice(1)];
    if (a) { location.replace(a === 1 ? '/commerce/' + location.hash : a); return; }
  }
  // Un enlace a un desplegable lo abre.
  function abrir() {
    var id = decodeURIComponent(location.hash.slice(1)), e = id && document.getElementById(id);
    if (e && e.tagName === 'DETAILS') { e.open = true; e.scrollIntoView(); }
  }
  addEventListener('hashchange', abrir); abrir();
  // El menú del teléfono se cierra al tocar afuera o con Escape.
  var menu = document.querySelector('.menu');
  if (menu) {
    document.addEventListener('click', function (e) { if (!menu.contains(e.target) || e.target.closest('.menu a')) menu.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
  }
  // Precios: por mes o pagando el año.
  document.querySelectorAll('input[name="pago"]').forEach(function (r) {
    r.addEventListener('change', function () {
      document.querySelectorAll('[data-mes]').forEach(function (e) { e.textContent = e.getAttribute(r.value === 'anual' ? 'data-anual' : 'data-mes'); });
    });
  });
  // Los videos de muestra andan solo mientras se ven.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var o = new IntersectionObserver(function (l) {
      l.forEach(function (x) { if (x.isIntersecting) { var p = x.target.play(); if (p) p.catch(function () {}); } else x.target.pause(); });
    }, { threshold: .3 });
    document.querySelectorAll('video').forEach(function (v) { o.observe(v); });
  }
})();
