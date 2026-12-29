(() => {
  /* Движение главной. Блоки движутся вместе с прокруткой.
     При «меньше движения» всё сразу в готовом виде, кнопки работают */
  const EN = document.documentElement.lang === 'en', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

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

  /* 2. Первый экран: одна пицца. Показываем, когда готовы шрифт, картинка и меню, но не дольше 1,5 с */
  const him = $('.hero-pizza img'), root = document.documentElement;
  Promise.race([
    Promise.allSettled([document.fonts.load('400 40px Dela'), document.fonts.load('700 16px Wix'), him.decode(), window.toscanaReady]),
    new Promise(r => setTimeout(r, 1500))
  ]).then(() => root.classList.remove('nacitava'));

  if (still) return;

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

  /* 7. Всё движение от прокрутки. Значения мягко догоняют палец или колесо */
  const sek = $$('[data-prog]').map(el => ({ el, pin: el.dataset.prog === 'pin', p: -1 }));
  const toc = [him, $('.kotuc img')], kruh = $('.pizza-kruh'), nadpis = $('.hero h1'), ter = $('.terasa');
  let terP = 0;
  let y = scrollY, bezi = false, zivy = false;
  /* до первого действия человека ничего не догоняем: после перезагрузки всё сразу на своих местах */
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, () => { zivy = true; }, { passive: true, once: true }));
  const kresli = () => {
    const d = scrollY - y; y = !zivy || Math.abs(d) < .5 || Math.abs(d) > innerHeight * 1.5 ? scrollY : y + d * .22;
    const vh = innerHeight, posun = scrollY - y;   /* насколько картинка отстаёт от реальной прокрутки */
    /* сначала все замеры, потом все записи */
    const rs = sek.map(s => s.el.getBoundingClientRect()), rh = slova.map(s => s.h.getBoundingClientRect().top + posun), rk = kruh.parentNode.getBoundingClientRect().top + posun;
    const ot = toc.map(im => im.closest('header, section').offsetTop);
    sek.forEach((s, i) => {
      const t = rs[i].top + posun, v = rs[i].height;
      const z = s.el === hist ? .85 : .35;   /* история начинается раньше, чтобы не было пустого экрана с нулём */
      const p = obm(s.pin ? (vh * z - t) / Math.max(1, v - vh * (1 - z)) : (vh - t) / (vh + v));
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
