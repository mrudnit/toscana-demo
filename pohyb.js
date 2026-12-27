(() => {
  /* Движение главной. Сцены играют один раз сами и слушаются нажатия, прокрутку не держат.
     При «меньше движения» всё сразу в готовом виде, кнопки работают */
  const EN = document.documentElement.lang === 'en', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!still) document.documentElement.classList.add('pohyb');
  /* раз, когда блок на экране */
  const raz = (el, fn, threshold = .5) => new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold }).observe(el);

  /* 1. Этапы пиццы: 5 шагов по 0,9 с, полоски можно нажать */
  const et = $('.etapy'), imgs = $$('.etapy-img img', et), kroky = $$('.etapy-kroky li', et), pas = $('.etapy-pas', et);
  let etT;
  const etapa = k => {
    et.style.setProperty('--k', k);
    [imgs, kroky].forEach(a => a.forEach((x, i) => x.classList.toggle('on', i === k)));
    $$('button', pas).forEach((b, i) => { b.classList.toggle('bolo', i <= k); b.setAttribute('aria-pressed', i === k); });
    et.classList.toggle('hori', k === imgs.length - 1);
  };
  pas.append(...kroky.map((li, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', $('b', li).textContent);
    b.onclick = () => { clearInterval(etT); etapa(i); }; return b;
  }));
  if (still) etapa(imgs.length - 1);
  else { etapa(0); raz(et, () => { let k = 0; etT = setInterval(() => { etapa(++k); if (k >= imgs.length - 1) clearInterval(etT); }, 900); }); }

  /* 2. История: годы крутятся сами, кнопки 1993 / 2012 / сегодня */
  const hist = $('.hist'), cisla = $$('.hist-rok i'), hl = $$('.hist-line li'), hf = $$('.hist-foto img'), hp0 = $('.hist-prep');
  const ROKY = [1993, 2012, new Date().getFullYear()];
  let rok = 1993, beh = 0, hT;
  const pisRok = r => String(r).split('').forEach((c, i) => { cisla[i].textContent = c; });
  const doba = (k, hned) => {
    [hl, hf].forEach(a => a.forEach((x, i) => x.classList.toggle('on', i === k)));
    $$('button', hp0).forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    cancelAnimationFrame(beh);
    const od = rok, ciel = ROKY[k];
    if (hned || still) { rok = ciel; return pisRok(rok); }
    const t0 = performance.now(), krok = t => {
      const p = Math.min(1, Math.max(0, (t - t0) / 700)); rok = Math.round(od + (ciel - od) * (1 - (1 - p) ** 3)); pisRok(rok);
      if (p < 1) beh = requestAnimationFrame(krok);
    };
    beh = requestAnimationFrame(krok);
  };
  hp0.append(...hl.map((li, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = i ? $('b', li).textContent : '1993';
    b.onclick = () => { clearTimeout(hT); doba(i); }; return b;
  }));
  doba(0, true);
  if (!still) raz(hist, () => { hT = setTimeout(() => { doba(1); hT = setTimeout(() => doba(2), 2200); }, 1000); });

  /* 3. Терраса: день / вечер */
  const ter = $('.terasa'), tb = $$('.terasa-prep button'); let tT;
  const cas = v => { ter.classList.toggle('je-vecer', !!v); tb.forEach((b, i) => b.setAttribute('aria-pressed', i === v)); };
  tb.forEach((b, i) => { b.onclick = () => { clearTimeout(tT); cas(i); }; });
  if (!still) raz(ter, () => { tT = setTimeout(() => cas(1), 2400); }, .6);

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

  /* 5. Заголовки поднимаются из-под строки */
  $$('main h2:not(.sr)').forEach(h => {
    let n = 0;
    h.replaceChildren(...[...h.childNodes].flatMap(u => u.nodeType !== 3 ? [u] : u.textContent.split(/( +)/).filter(Boolean).map(t => {
      if (!t.trim()) return t;
      const o = document.createElement('span'), i = document.createElement('span');
      o.className = 'sl'; i.textContent = t; i.style.transitionDelay = n++ * 50 + 'ms'; o.append(i); return o;
    })));
    h.classList.add('slova'); raz(h, () => h.classList.add('tu'), 0);
  });

  /* 6. На компьютере пицца меняется при наведении на строку */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) $$('.list-red li').forEach(li => {
    let t; li.addEventListener('pointerenter', () => { t = setTimeout(() => $('.pick', li).click(), 140); });
    li.addEventListener('pointerleave', () => clearTimeout(t));
  });

  /* 7. Прокрутка: раскрытие террасы, сдвиг зала, вращение пицц */
  const sek = $$('[data-prog]'), toc = [him, $('.kotuc img')];
  let caka = false;
  const kresli = () => {
    caka = false; const vh = innerHeight;
    sek.forEach(s => { const r = s.getBoundingClientRect(); if (r.bottom > -vh && r.top < vh * 2) s.style.setProperty('--p', Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))).toFixed(4)); });
    toc.forEach(im => { im.style.transform = `rotate(${(scrollY - im.closest('header, section').offsetTop) * .12}deg)`; });
  };
  const ziadaj = () => { if (!caka) { caka = true; requestAnimationFrame(kresli); } };
  addEventListener('scroll', ziadaj, { passive: true }); addEventListener('resize', ziadaj); kresli();
})();
