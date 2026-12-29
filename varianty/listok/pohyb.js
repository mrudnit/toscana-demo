/* Návrh 2: všetko ide za prstom. Nič sa nespúšťa samo, pri posúvaní späť sa všetko vráti */
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const obm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), usek = (p, a, b) => obm((p - a) / (b - a));

  Promise.race([Promise.allSettled([document.fonts.load('800 40px Wix'), window.toscanaReady]), new Promise(r => setTimeout(r, 1500))])
    .then(() => root.classList.remove('nacitava'));

  /* 1. Päť krokov pizze. p = 0..1 */
  const et = $('.etapy'), imgs = $$('.etapy-img img', et), kroky = $$('.etapy-kroky li', et), pas = $('.etapy-pas', et), N = imgs.length - 1;
  const etapy = p => {
    const k = usek(p, .04, .9) * N, n = Math.round(k);
    et.style.setProperty('--k', k.toFixed(3)); et.style.setProperty('--h', usek(k, N - .75, N - .1).toFixed(3));
    imgs.forEach((im, i) => {
      const q = i ? usek(k, i - .75, i - .2) : 1;
      im.style.opacity = i < N - 1 && k > i + 1 ? 0 : q;                  /* hotové vrstvy pod novou už netreba */
      im.style.transform = `scale(${(i === 1 ? .5 + q * .5 : .94 + q * .06).toFixed(3)})`;   /* cesto sa naozaj naťahuje */
    });
    kroky.forEach((li, i) => li.classList.toggle('on', i === n));
    $$('button', pas).forEach((b, i) => { b.style.setProperty('--b', obm(k - i + 1).toFixed(3)); b.setAttribute('aria-pressed', i === n); });
  };

  /* 2. Roky 1993, 2012, dnes */
  const hist = $('.hist'), cisla = $$('.hist-rok i'), hl = $$('.hist-line li'), hf = $$('.hist-foto img'), hp = $('.hist-prep'), TERAZ = new Date().getFullYear();
  const roky = p => {
    const a = usek(p, .08, .42), b = usek(p, .56, .9), k = b > .5 ? 2 : a > .5 ? 1 : 0;
    String(Math.round(1993 + 19 * a + (TERAZ - 2012) * b)).split('').forEach((c, i) => { if (cisla[i].textContent !== c) cisla[i].textContent = c; });
    [1, a, b].forEach((q, i) => { hf[i].style.clipPath = `inset(${((1 - q) * 100).toFixed(1)}% 0 0 0 round 6px)`; });
    hl.forEach((l, i) => l.classList.toggle('on', i === k)); $$('button', hp).forEach((x, i) => x.setAttribute('aria-pressed', i === k));
  };

  /* 3. Terasa: deň prejde do večera */
  const ter = $('.terasa'), tb = $$('.terasa-prep button');
  const terasa = p => {
    const v = usek(p, .3, .75); ter.style.setProperty('--v', v.toFixed(3));
    tb.forEach((b, i) => b.setAttribute('aria-pressed', i === +(v > .5)));
  };

  /* Tlačidlá posunú stránku na správne miesto scény */
  const sceny = [[et, etapy, '.etapy-in'], [hist, roky, '.hist-in'], [ter, terasa, '.terasa-in']].map(([el, fn, v]) => ({ el, fn, v: $(v, el), p: -1 }));
  const chod = (s, p) => still ? s.fn(p) : scrollTo({ top: s.el.getBoundingClientRect().top + scrollY + p * (s.el.offsetHeight - s.v.offsetHeight), behavior: 'smooth' });
  pas.append(...kroky.map((li, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', $('b', li).textContent); b.onclick = () => chod(sceny[0], .04 + .86 * i / N); return b; }));
  hp.append(...hl.map((li, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = i ? $('b', li).textContent : '1993'; b.onclick = () => chod(sceny[1], [0, .48, .95][i]); return b; }));
  tb.forEach((b, i) => { b.onclick = () => chod(sceny[2], [.05, .9][i]); });

  if (still) { etapy(1); roky(1); terasa(0); return; }

  /* 4. Nadpisy po slovách, tiež podľa posúvania */
  const slova = $$('main h2:not(.sr)').map(h => {
    const w = [];
    h.replaceChildren(...[...h.childNodes].flatMap(u => u.nodeType !== 3 ? [u] : u.textContent.split(/( +)/).filter(Boolean).map(t => {
      if (!t.trim()) return t;
      const o = document.createElement('span'), i = document.createElement('span'); o.className = 'sl'; i.textContent = t; w.push(i); o.append(i); return o;
    })));
    return { h, w };
  });

  /* 5. Jeden výpočet pre celú stránku, jemne dobieha prst alebo koliesko */
  const vid = $$('[data-prog]').filter(e => e !== ter), kotuc = $('.kotuc img');
  let y = scrollY, bezi = false, zivy = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { zivy = true; }, { passive: true, once: true }));
  const kresli = () => {
    const vh = innerHeight, d = scrollY - y; y = !zivy || Math.abs(d) < .5 || Math.abs(d) > vh * 1.5 ? scrollY : y + d * .25;
    const pos = scrollY - y;
    const rs = sceny.map(s => [s.el.getBoundingClientRect(), s.v.offsetHeight]), rv = vid.map(e => e.getBoundingClientRect()), rh = slova.map(s => s.h.getBoundingClientRect().top + pos), rk = kotuc.closest('section').getBoundingClientRect().top + pos;
    sceny.forEach((s, i) => { const p = obm(-(rs[i][0].top + pos) / Math.max(1, rs[i][0].height - rs[i][1])); if (Math.abs(p - s.p) > .0004) { s.p = p; s.fn(p); } });
    ter.style.setProperty('--p', obm((vh - rs[2][0].top - pos) / (vh * 2)).toFixed(4));
    vid.forEach((e, i) => e.style.setProperty('--p', obm((vh - rv[i].top - pos) / (vh + rv[i].height)).toFixed(4)));
    slova.forEach((s, i) => { const t = (vh * .99 - rh[i]) / (vh * .26); s.w.forEach((w, k) => { const q = 1 - obm(t - k * .14); w.style.transform = q ? `translateY(${(q * 125).toFixed(1)}%) rotate(${(q * 5).toFixed(2)}deg)` : 'none'; }); });
    kotuc.style.transform = `rotate(${(-rk * .14).toFixed(1)}deg)`;
    if (y !== scrollY) requestAnimationFrame(kresli); else bezi = false;
  };
  const ziadaj = () => { if (!bezi) { bezi = true; requestAnimationFrame(kresli); } };
  addEventListener('scroll', ziadaj, { passive: true }); addEventListener('resize', ziadaj); addEventListener('load', ziadaj); kresli();
})();
