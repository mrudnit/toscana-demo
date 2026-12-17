// Toscana Nitra, demo: čas v Nitre + kruh, ktorý otvára ďalšiu scénu
(function () {
  var root = document.documentElement;
  function clock() {
    var t = new Intl.DateTimeFormat('sk-SK', { timeZone: 'Europe/Bratislava', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date());
    document.querySelector('.now-text').textContent = t.charAt(0).toUpperCase() + t.slice(1) + ' v Nitre';
  }
  clock(); setInterval(clock, 30000);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  root.classList.add('motion');
  var gates = [].slice.call(document.querySelectorAll('.gate'));
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  // stred kruhu: ohnisko pece na mobile a desktope, pri terase hrad, pri izbe lampa
  function centre(id, w) {
    if (id === 's-izba') return w >= 960 ? [52, 30] : [50, 20];
    return id === 's-obed' ? (w >= 960 ? [67, 55] : [50, 36]) : (w >= 960 ? [62, 28] : [60, 22]); }
  var plate = document.querySelector('.plate'), anchor = document.querySelector('[data-anchor="plate"]');
  function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  var busy = false;
  function frame() {
    busy = false;
    var w = window.innerWidth, h = window.innerHeight;
    gates.forEach(function (g) {
      var r = g.getBoundingClientRect(), id = g.getAttribute('data-opens');
      // 0: text predošlej sekcie je preč, 1: ďalší text ešte neprišiel
      var p = clamp(-r.top / (r.height - h));
      var c = centre(id, w), x = w * c[0] / 100, y = h * c[1] / 100;
      var max = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 2;
      var rad = max * ease(p);
      if (id === 's-obed') {
        // tanier sa narodí v ohni, narastie a presunie sa na svoje miesto pri menu
        var a = anchor.getBoundingClientRect(), k = ease((p - 0.45) / 0.55);
        var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
        var px = x + (ax - x) * k, py = Math.min(y + (h * 0.5 - y) * k, ay);
        var size = Math.min(rad * 2.02, a.width);
        plate.style.transform = 'translate(' + (px - 280) + 'px,' + (py - 280) + 'px) scale(' + size / 560 + ')';
      }
      document.querySelector('.' + id).style.clipPath = 'circle(' + rad.toFixed(1) + 'px at ' + x + 'px ' + y + 'px)';
    });
  }
  function ask() { if (!busy) { busy = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  frame();
})();
