// Toscana Nitra, demo
// 1) ciferník dňa s časom v Nitre, 2) jeden kruh: pec → tanier → slnko, 3) farba pozadia ráno → večer.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------- čas v Nitre ---------- */
  function nitraNow() {
    var parts = new Intl.DateTimeFormat('sk-SK', { timeZone: 'Europe/Bratislava', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
    var h = parseInt(o.hour, 10) % 24, m = parseInt(o.minute, 10);
    var day = o.weekday.charAt(0).toUpperCase() + o.weekday.slice(1);
    return { h: h + m / 60, label: day + ', ' + o.hour + ':' + o.minute + ' v Nitre' };
  }

  /* ---------- ciferník ---------- */
  var STOPS = [
    { h: 7, t: 'Raňajky', href: '#pripravujeme' },
    { h: 10, t: 'Obed', href: '#obed' },
    { h: 15, t: 'Pizza', href: '#pripravujeme' },
    { h: 17, t: 'Donáška', href: '#pripravujeme' },
    { h: 19, t: 'Terasa', href: '#vecer' },
    { h: 22, t: 'Izby', href: '#pripravujeme' }
  ];
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pt(h, r) { var a = (h / 24) * 2 * Math.PI - Math.PI / 2; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; }

  function drawDial() {
    var svg = document.querySelector('.dial');
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var wide = window.matchMedia('(min-width: 960px)').matches;
    var now = nitraNow();
    var R = 170, fs = wide ? 13 : 15;
    document.querySelector('.now-text').textContent = now.label;

    el('circle', { cx: 200, cy: 200, r: R, fill: 'none', stroke: '#1F8A3B', 'stroke-opacity': '.7', 'stroke-width': 1.4 }, svg);
    for (var i = 0; i < 24; i++) { var a = pt(i, R - 4), b = pt(i, R + 4); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#1F8A3B', 'stroke-opacity': '.45' }, svg); }
    // prejdená časť dňa od 7:00
    var start = 7, end = now.h < start ? now.h + 24 : now.h;
    if (end - start > 0.05) {
      var p0 = pt(start, R), p1 = pt(end, R), large = (end - start) > 12 ? 1 : 0;
      el('path', { d: 'M' + p0[0] + ',' + p0[1] + ' A' + R + ',' + R + ' 0 ' + large + ' 1 ' + p1[0] + ',' + p1[1], fill: 'none', stroke: '#E0261B', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, svg);
    }
    // najbližšia zastávka teraz (pre krátke popisy na telefóne)
    var cur = STOPS[0]; STOPS.forEach(function (s) { if (now.h >= s.h) cur = s; });
    STOPS.forEach(function (s) {
      var a = el('a', { href: s.href }, svg);
      el('title', {}, a).textContent = s.t;
      var c = pt(s.h, R); el('circle', { cx: c[0], cy: c[1], r: 5, fill: '#ffffff', stroke: '#1F8A3B', 'stroke-width': 1.3 }, a);
      var l = pt(s.h, R + (wide ? 16 : 18)); var cos = Math.cos((s.h / 24) * 2 * Math.PI - Math.PI / 2);
      var anchor = cos > 0.2 ? 'start' : (cos < -0.2 ? 'end' : 'middle');
      var txt = el('text', { x: l[0], y: l[1] + fs * 0.35, 'text-anchor': anchor, 'font-size': fs }, a);
      var num = el('tspan', { 'font-weight': 700 }, txt); num.textContent = (s.h < 10 ? '0' : '') + s.h;
      if (wide || s === cur) { var w = el('tspan', {}, txt); w.textContent = ' ' + s.t; }
    });
    var d = pt(now.h, R); el('circle', { cx: d[0], cy: d[1], r: 8, fill: '#E0261B' }, svg);
  }
  drawDial();
  setInterval(drawDial, 60000);
  window.addEventListener('resize', drawDial);

  if (reduce) return; // bez pohybu: kruhy stoja na svojich miestach, farby dávajú sekcie

  /* ---------- kruh a farba dňa ---------- */
  root.classList.add('motion');
  var orb = document.querySelector('.orb');
  var layers = [orb.querySelector('.orb-oven'), orb.querySelector('.orb-plate'), orb.querySelector('.orb-sun')];
  var anchors = ['oven', 'plate', 'sun'].map(function (n) { return document.querySelector('[data-anchor="' + n + '"]'); });
  var secs = Array.prototype.slice.call(document.querySelectorAll('.sec'));
  var cols = secs.map(function (s) { return hex(s.getAttribute('data-bg')); });

  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function box(e) { var r = e.getBoundingClientRect(); return { x: r.left, y: r.top, s: r.width, cy: r.top + r.height / 2 }; }

  var ticking = false;
  function frame() {
    ticking = false;
    var f = window.innerHeight * 0.45, sy = window.scrollY;
    var b = anchors.map(box);
    // fokus v súradniciach dokumentu; na začiatku stránky stojí presne na peci
    var d = b.map(function (q) { return q.cy + sy; });
    var focus = sy + Math.min(f, d[0]);
    var i = 0, t = 0;
    if (focus <= d[0]) { i = 0; t = 0; }
    else if (focus >= d[d.length - 1]) { i = d.length - 2; t = 1; }
    else { for (var k = 0; k < d.length - 1; k++) { if (focus > d[k] && focus <= d[k + 1]) { i = k; t = (focus - d[k]) / (d[k + 1] - d[k]); } } }
    var e = ease(t), A = b[i], B = b[i + 1];
    var x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e, s = A.s + (B.s - A.s) * e;
    orb.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (s / 100) + ')';
    layers.forEach(function (l, n) { l.style.opacity = n === i ? 1 - e : (n === i + 1 ? e : 0); });
    // v strede cesty kruh stíši, aby neprekrýval text
    orb.style.opacity = (1 - 0.65 * Math.sin(Math.PI * e)).toFixed(3);

    // farba pozadia: prelína sa, keď hranica sekcií ide hore cez horné 3/10 obrazovky
    // (text predošlej sekcie je už preč, text ďalšej ešte nie je)
    var vh = window.innerHeight, cur = cols[0].slice();
    for (var j = 0; j < secs.length - 1; j++) {
      var y = secs[j + 1].getBoundingClientRect().top;
      var tj = ease((vh * 0.3 - y) / (vh * 0.25));
      if (tj > 0) cur = cur.map(function (v, n) { return v + (cols[j + 1][n] - v) * tj; });
      // text tmavej sekcie je tmavomodrý, kým je pozadie svetlé, a zbelie spolu s pozadím
      if (secs[j + 1].classList.contains('sec-vecer')) root.style.setProperty('--vecer-ink', mix([22, 24, 29], [255, 255, 255], tj));
    }
    var out = mix(cur, cur, 0);
    document.body.style.backgroundColor = out;
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', frame);
  frame();
})();
