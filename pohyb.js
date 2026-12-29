(() => {
  /* Движение главной. Блоки движутся вместе с прокруткой.
     При «меньше движения» всё сразу в готовом виде, кнопки работают */
  const EN = document.documentElement.lang === 'en', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!still) document.documentElement.classList.add('pohyb');

  const obm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  /* 1. История: сколько лет, столько сантиметров. p = 0..1 */
  const hist = $('.hist'), vek = $('.hist-vek b'), vekT = $('.hist-vek span'), cm = $('.hist-meter em');
  const hl = $$('.hist-line li'), hb = $$('.hist-bg img'), hr = $$('.hist-roky span');
  const [Y, M, D] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bratislava' }).format(new Date()).split('-').map(Number);
  const ROKOV = Y - 1993 - (M < 8 || (M === 8 && D < 8) ? 1 : 0);
  if (ROKOV === 33) $('.hist-dnes').textContent = EN ? '33 years, a centimetre for each. Exactly the size of our pizza: 33 cm.' : 'Za každý rok centimeter. Presne toľko má naša pizza: 33 cm.';
  let bolo = -1;
  const historia = p => {
    const x = obm((p - .04) / .82) * ROKOV, n = Math.round(x);
    hist.style.setProperty('--n', obm(x / ROKOV, .03).toFixed(4)); hist.style.setProperty('--r', (x * 11).toFixed(1) + 'deg');
    if (n === bolo) return; bolo = n;
    vek.textContent = n; cm.textContent = n + ' cm';
    vekT.textContent = EN ? (n === 1 ? 'year' : 'years') : n === 1 ? 'rok' : n > 1 && n < 5 ? 'roky' : 'rokov';
    const k = n < 19 ? 0 : n < ROKOV - 2 ? 1 : 2;
    [hl, hr].forEach(a => a.forEach((e, i) => e.classList.toggle('on', i === k)));
    hb.forEach((e, i) => e.classList.toggle('on', i === k - 1));
  };
  historia(1);

  /* 4. Первый экран: пиццы сменяют друг друга, каждую можно взять */
  const hero = $('.hero'), hp = $('.hero-pizza'), him = $('img', hp);
  const menu = () => $$('.list-red li').filter(li => !li.hidden).map(li => ({ img: `img/p/${li.dataset.img}.webp`, n: $('.pick', li).firstChild.textContent.trim(), p: $('b', li).dataset.p.split('|')[0] }));
  const chip = document.createElement('div'); chip.className = 'hero-chip';
  chip.innerHTML = '<span><b></b><small></small></span><button class="add" type="button">+</button>';
  $('.hero-cta').prepend(chip);
  let ter0 = 'Margherita', stoj = false, vidno = true;
  const popis = () => {
    const a = menu(), m = a.find(x => x.n === ter0) || a[0]; chip.hidden = !m; if (!m) return;
    if (m.n !== ter0) { ter0 = m.n; him.src = m.img; }
    $('b', chip).textContent = m.n; $('small', chip).textContent = `33 cm, ${m.p} €`;
    $('.add', chip).setAttribute('aria-label', (EN ? 'Add to order: Pizza ' : 'Pridať do objednávky: Pizza ') + m.n);
    $('.add', chip).onclick = () => window.toscanaAdd(`Pizza ${m.n} 33 cm`, parseFloat(m.p.replace(',', '.')), false);
  };
  popis(); addEventListener('toscana-ceny', popis);

  if (still) return;
  [chip, hp].forEach(x => { x.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') stoj = true; }); x.addEventListener('pointerleave', () => { stoj = false; }); });
  chip.addEventListener('focusin', () => { stoj = true; }); chip.addEventListener('focusout', () => { stoj = false; });
  new IntersectionObserver(e => { vidno = e[0].isIntersecting; }, { threshold: .3 }).observe(hero);
  setInterval(async () => {
    const a = menu(); if (stoj || !vidno || document.hidden || a.length < 2) return;
    const m = a[(a.findIndex(x => x.n === ter0) + 1) % a.length], im = new Image(); im.src = m.img;
    try { await im.decode(); } catch (e) { return; }
    chip.classList.add('meni');
    hp.animate([{ transform: 'none' }, { transform: 'translate(75%, 12%) rotate(150deg)' }], { duration: 380, easing: 'cubic-bezier(.6,0,.9,.4)' }).onfinish = () => {
      him.src = m.img; ter0 = m.n; popis(); chip.classList.remove('meni');
      hp.animate([{ transform: 'translate(75%, 12%) rotate(150deg)' }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
  }, 5000);

  /* 5. Заголовки разбиты на слова, поднимаются вместе с прокруткой */
  const slova = $$('main h2:not(.sr), footer h2').map(h => {
    const w = [];
    h.replaceChildren(...[...h.childNodes].flatMap(u => u.nodeType !== 3 ? [u] : u.textContent.split(/( +)/).filter(Boolean).map(t => {
      if (!t.trim()) return t;
      const o = document.createElement('span'), i = document.createElement('span');
      o.className = 'sl'; i.textContent = t; w.push(i); o.append(i); return o;
    })));
    return { h, w };
  });

  /* 6. На компьютере пицца меняется при наведении на строку */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) $$('.list-red li').forEach(li => {
    let t; li.addEventListener('pointerenter', () => { t = setTimeout(() => $('.pick', li).click(), 140); });
    li.addEventListener('pointerleave', () => clearTimeout(t));
  });

  /* 7. Всё движение от прокрутки. Значения мягко догоняют палец или колесо */
  const sek = $$('[data-prog]').map(el => ({ el, pin: el.dataset.prog === 'pin', p: -1 }));
  const toc = [him, $('.kotuc img')], kruh = $('.pizza-kruh'), nadpis = $('.hero h1'), ter = $('.terasa');
  let terP = 0;
  let y = scrollY, bezi = false;
  const kresli = () => {
    const d = scrollY - y; y = Math.abs(d) < .5 || Math.abs(d) > innerHeight * 1.5 ? scrollY : y + d * .22;
    const vh = innerHeight, posun = scrollY - y;   /* насколько картинка отстаёт от реальной прокрутки */
    /* сначала все замеры, потом все записи */
    const rs = sek.map(s => s.el.getBoundingClientRect()), rh = slova.map(s => s.h.getBoundingClientRect().top + posun), rk = kruh.parentNode.getBoundingClientRect().top + posun;
    const ot = toc.map(im => im.closest('header, section').offsetTop);
    sek.forEach((s, i) => {
      const t = rs[i].top + posun, v = rs[i].height;
      const p = obm(s.pin ? (vh * .35 - t) / Math.max(1, v - vh * .65) : (vh - t) / (vh + v));
      if (Math.abs(p - s.p) < .0004) return; s.p = p; s.el.style.setProperty('--p', p.toFixed(4));
      if (s.el === hist) historia(p);
      if (s.el === ter) terP = p;
    });
    slova.forEach((s, i) => { const t = ter.contains(s.h) ? terP * 6 : (vh * .99 - rh[i]) / (vh * .26); s.w.forEach((w, k) => { const q = 1 - obm(t - k * .14); w.style.transform = q ? `translateY(${(q * 125).toFixed(1)}%) rotate(${(q * 5).toFixed(2)}deg)` : 'none'; }); });
    kruh.style.setProperty('--in', obm((vh - rk) / (vh * .55)).toFixed(3));
    toc.forEach((im, i) => { im.style.transform = `rotate(${((y - ot[i]) * .16).toFixed(1)}deg)`; });
    if (y < vh) nadpis.style.translate = `0 ${(y * .28).toFixed(1)}px`;
    if (y !== scrollY) requestAnimationFrame(kresli); else bezi = false;
  };
  const ziadaj = () => { if (!bezi) { bezi = true; requestAnimationFrame(kresli); } };
  addEventListener('scroll', ziadaj, { passive: true }); addEventListener('resize', ziadaj); addEventListener('load', ziadaj); kresli();
})();
