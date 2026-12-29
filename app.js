(() => {
  const EN = document.documentElement.lang === 'en', T = (sk, en) => EN ? en : sk;
  /* Вкладки меню дня: 21.–25. 12. 2026, открывается сегодняшний день */
  const tabs = [...document.querySelectorAll('[data-day]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  const show = i => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    const fo = document.querySelectorAll('.obed-foto img');
    fo.forEach((f, k) => f.classList.toggle('on', k === i % fo.length));
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { const n = (i + d + tabs.length) % tabs.length; show(n); tabs[n].focus(); }
    });
  });
  /* Какой день открыть: до 14:00 сегодня, потом следующий. Прошедшая неделя: без «+» и с честной подписью */
  const nitraDen = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bratislava', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    return { d: `${p.year}-${p.month}-${p.day}`, h: +p.hour };
  };
  const obedDni = () => {
    if (!tabs.length) return;
    const { d, h } = nitraDen(), live = t => t.dataset.date > d || (t.dataset.date === d && h < 14);
    const zije = i => live(tabs[i]) && panels[i].querySelector('.list');
    let i = tabs.findIndex((t, k) => zije(k));
    const stare = i < 0;
    if (stare) i = 0;
    const zajtra = new Date(d + 'T12:00Z'); zajtra.setUTCDate(zajtra.getUTCDate() + 1);
    const kedy = tabs[i].dataset.date;
    document.querySelector('.obed h2').textContent = stare ? T('Menu týždňa', 'Weekly lunch')
      : kedy === d ? T('Obed dnes', 'Lunch today') : kedy === zajtra.toISOString().slice(0, 10) ? T('Obed zajtra', 'Lunch tomorrow') : T('Najbližší obed', 'Next lunch');
    document.querySelector('.obed-stare').hidden = !stare;
    panels.forEach((p, k) => p.classList.toggle('minule', !live(tabs[k])));
    show(i); listok(i, stare);
  };
  /* Листок на первом экране: ближайший обед */
  const listok = (i, stare) => {
    const h = document.querySelector('.hero-obed'); if (!h) return;
    const dt = new Date(tabs[i].dataset.date + 'T12:00Z'), wd = (EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'])[dt.getUTCDay()];
    h.querySelector('.ho-h b').textContent = document.querySelector('.obed h2').textContent;
    h.querySelector('.ho-h small').textContent = `${wd} ${dt.getUTCDate()}. ${dt.getUTCMonth() + 1}.` + (stare ? T(', naposledy', ', last served') : ', 10:00 – 14:00');
    h.querySelector('.ho-soup').textContent = (panels[i].querySelector('.soup')?.textContent || '').replace(/^.*?14:00\. /, '');
    h.querySelector('.ho-list').replaceChildren(...[...panels[i].querySelectorAll('.list li')].slice(0, 5).map(li => {
      const r = document.createElement('span'), a = document.createElement('span'), b = document.createElement('b');
      a.textContent = li.querySelector('span').textContent; b.textContent = li.querySelector('b').textContent; r.append(a, b); return r;
    }));
  };
  obedDni();

  /* Размер пиццы меняет цену */
  const sizes = [...document.querySelectorAll('[data-size]')];
  sizes.forEach(b => b.addEventListener('click', () => {
    sizes.forEach(x => x.setAttribute('aria-checked', x === b));
    document.querySelectorAll('[data-p]').forEach(el => { el.textContent = el.dataset.p.split('|')[+b.dataset.size] + ' €'; });
    document.querySelector('.pizza-kruh').classList.toggle('velka', b.dataset.size === '1');
  }));

  /* Выбор пиццы из списка меняет фото */
  const kruh = document.querySelector('.pizza-kruh img');
  const picks = [...document.querySelectorAll('.pick')];
  picks.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    picks.forEach(x => x.setAttribute('aria-pressed', x === b));
    const li = b.closest('li'), name = b.firstChild.textContent.trim();
    const src = `img/p/${li.dataset.img}.webp`, alt = T(`Pizza ${name} zhora`, `Pizza ${name} from above`);
    const kotuc = kruh.parentElement, tichy = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (tichy) { kruh.src = src; kruh.alt = alt; return; }
    /* старая выкатывается влево, новая вкатывается справа */
    kotuc.getAnimations().forEach(a => a.cancel());
    kotuc.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-70%) rotate(-150deg)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => {
      kruh.src = src; kruh.alt = alt;
      kotuc.animate([{ transform: 'translateX(75%) rotate(170deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
  }));
  const pz = document.querySelector('.pizza');
  if (pz) new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return;
    o.disconnect(); document.querySelectorAll('[data-img]').forEach(li => { new Image().src = `img/p/${li.dataset.img}.webp`; });
  }, { rootMargin: '300px' }).observe(pz);

  /* Фото-ленты: стрелки для мыши, пальцем листается само */
  document.querySelectorAll('.fotky').forEach(f => {
    const w = document.createElement('div'); w.className = 'fotky-w'; f.replaceWith(w); w.append(f);
    [[-1, '‹', T('Predchádzajúca fotka', 'Previous photo')], [1, '›', T('Ďalšia fotka', 'Next photo')]].forEach(([d, z, l]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sipka ' + (d < 0 ? 'vl' : 'vp'); b.textContent = z; b.setAttribute('aria-label', l);
      b.onclick = () => f.scrollBy({ left: d * f.firstElementChild.offsetWidth, behavior: 'smooth' });
      w.append(b);
    });
    const upd = () => {
      w.querySelector('.vl').disabled = f.scrollLeft < 8;
      w.querySelector('.vp').disabled = f.scrollLeft > f.scrollWidth - f.clientWidth - 8;
    };
    f.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  });

  /* Прехлядка 360°: Google-панорама грузится только по нажатию */
  const p360 = document.querySelector('.p360');
  if (p360) {
    const tabs3 = document.querySelector('.p360-tabs');
    const open = v => {
      let f = p360.querySelector('iframe');
      if (!f) {
        f = document.createElement('iframe');
        f.title = T('Prehliadka reštaurácie 360°', 'Restaurant 360° tour'); f.allowFullscreen = true; f.loading = 'lazy';
        f.referrerPolicy = 'no-referrer-when-downgrade';
        p360.replaceChildren(f); p360.classList.add('zive'); tabs3.hidden = false;
      }
      f.src = p360.dataset['src' + v];
      tabs3.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v)));
    };
    p360.querySelector('.p360-go').onclick = () => open(1);
    tabs3.querySelectorAll('button').forEach(b => b.onclick = () => open(b.dataset.v));
  }

  /* Время в Нитре, где бы ни был посетитель */
  const nitra = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Bratislava', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    return +p.hour * 60 + +p.minute;
  };
  const OBJ = [9 * 60 + 30, 21 * 60 + 45];   /* приём заказов */
  let hodiny = window.TOSCANA.HODINY;
  const vynimka = d => hodiny.dni.find(x => x.od <= d && (x.do || x.od) >= d);
  const min = t => +t.split(':')[0] * 60 + +t.split(':')[1];
  /* принимаем ли заказ сейчас, с учётом праздников */
  const objStav = () => {
    const m = nitra(), v = vynimka(nitraDen().d);
    if (v?.zatv) return T('Dnes máme zatvorené.', 'We are closed today.') + (v.text ? ' ' + v.text : '');
    const [a, b] = v ? [Math.max(OBJ[0], min(v.h[0]) - 30), Math.min(OBJ[1], min(v.h[1]) - 15)] : OBJ;
    const f = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
    return m >= a && m < b ? '' : T(`Teraz objednávky neprijímame. Dnes prijímame ${f(a)} – ${f(b)}.`, `We are not taking orders right now. Today's orders: ${f(a)} – ${f(b)}.`);
  };

  /* Корзина: «+» у блюд, итог внизу, отправка SMS с готовым текстом */
  const eur = n => n.toFixed(2).replace('.', ',') + ' €';
  const num = t => parseFloat(t.replace(/[^\d,]/g, '').replace(',', '.'));
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('toscana-kosik')) || []; } catch (e) {}
  const kosik = document.querySelector('.kosik'), dlg = document.querySelector('.obj');
  const list = dlg.querySelector('.obj-list'), form = dlg.querySelector('form');
  const DONASKA = 1, BALENIE = .5;
  const text = () => {
    const f = new FormData(form), lines = cart.map(i => `${i.q}× ${i.n} (${eur(i.p * i.q)})`);
    const sum = cart.reduce((a, i) => a + i.p * i.q, 0), obedy = cart.filter(i => i.o).reduce((a, i) => a + i.q, 0);
    return ['Objednávka z webu:', ...lines,
      obedy ? `Balenie obedov: ${eur(obedy * BALENIE)}` : '', `Donáška: ${eur(DONASKA)}`,
      `Spolu: ${eur(sum + obedy * BALENIE + DONASKA)}`,
      `Adresa: ${f.get('adresa') || '...'}`, `Platba: ${f.get('platba')}`, f.get('pozn') ? `Poznámka: ${f.get('pozn')}` : '']
      .filter(Boolean).join('\n');
  };
  const draw = () => {
    localStorage.setItem('toscana-kosik', JSON.stringify(cart));
    const n = cart.reduce((a, i) => a + i.q, 0), sum = cart.reduce((a, i) => a + i.p * i.q, 0);
    const obedy = cart.filter(i => i.o).reduce((a, i) => a + i.q, 0);
    kosik.hidden = !n;
    document.body.classList.toggle('s-kosikom', !!n);
    kosik.querySelector('.k-n').textContent = n;
    kosik.querySelector('.k-sum').textContent = eur(sum);
    list.innerHTML = '';
    cart.forEach((i, k) => {
      const li = document.createElement('li');
      li.innerHTML = `<span></span><div class="qty"><button type="button" aria-label="${T('Menej', 'Less')}">−</button><b></b><button type="button" aria-label="${T('Viac', 'More')}">+</button></div><b class="cena"></b>`;
      li.querySelector('span').textContent = i.n;
      li.querySelector('.qty b').textContent = i.q;
      li.querySelector('.cena').textContent = eur(i.p * i.q);
      const [minus, plus] = li.querySelectorAll('button');
      minus.onclick = () => { i.q--; if (!i.q) cart.splice(k, 1); draw(); if (!cart.length) dlg.close(); };
      plus.onclick = () => { i.q++; draw(); };
      list.append(li);
    });
    dlg.querySelector('.obj-sum').innerHTML = (obedy ? `${T('Balenie', 'Packaging')} ${eur(obedy * BALENIE)}<br>` : '') + `${T('Donáška', 'Delivery')} ${eur(DONASKA)}<br><b>${T('Spolu', 'Total')} ${eur(sum + obedy * BALENIE + DONASKA)}</b>`;
    dlg.querySelector('.obj-stav').textContent = objStav();
    dlg.querySelector('.obj-sms').href = 'sms:+421902065265?&body=' + encodeURIComponent(text());
  };
  const add = window.toscanaAdd = (n, p, o) => {
    const i = cart.find(x => x.n === n);
    i ? i.q++ : cart.push({ n, p, q: 1, o });
    draw();
    kosik.classList.remove('bump'); void kosik.offsetWidth; kosik.classList.add('bump');
  };
  const plusBtn = label => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'add'; b.textContent = '+';
    b.setAttribute('aria-label', T('Pridať do objednávky: ', 'Add to order: ') + label);
    return b;
  };
  document.querySelectorAll('.obed .list li').forEach(li => {
    const n = li.querySelector('span').textContent, b = plusBtn(n);
    b.onclick = () => add(n, num(li.querySelector('b').textContent), true);
    li.append(b);
  });
  document.querySelectorAll('.list-red li').forEach(li => {
    const name = li.querySelector('.pick').firstChild.textContent.trim(), b = plusBtn(name);
    b.onclick = () => {
      const big = document.querySelector('[data-size="1"]').getAttribute('aria-checked') === 'true';
      add(`Pizza ${name} ${big ? '40' : '33'} cm`, num(li.querySelector('b').textContent), false);
    };
    li.append(b);
  });
  kosik.querySelector('button').onclick = () => { draw(); dlg.showModal(); };
  form.addEventListener('input', draw);
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector('.obj-copy').onclick = async e => {
    try { await navigator.clipboard.writeText(text()); e.target.textContent = T('Skopírované', 'Copied'); } catch (err) {}
  };
  draw();

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = txt; return e; };
  const ukazDni = days => {
    const { d: dnes } = nitraDen();
    /* неделя с понедельника; если в таблице только старое, показываем последние дни */
    const po = new Date(dnes + 'T12:00Z'); po.setUTCDate(po.getUTCDate() - (po.getUTCDay() + 6) % 7);
    const all = Object.keys(days).sort(), od = po.toISOString().slice(0, 10);
    let keys = all.filter(k => k >= od);
    if (!keys.some(k => k >= dnes)) keys = all.slice(-5);
    const prvy = keys.findIndex(k => k >= dnes), od5 = prvy > 4 ? prvy : 0;
    keys = keys.slice(od5, od5 + 5);
    tabs.forEach((tab, i) => {
      const d = keys[i], panel = panels[i];
      tab.hidden = !d;
      if (!d) { tab.dataset.date = ''; panel.replaceChildren(); return; }
      const dt = new Date(d + 'T12:00Z'), wd = (EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'])[dt.getUTCDay()];
      tab.dataset.date = d;
      tab.replaceChildren(wd, el('small', '', `${dt.getUTCDate()}. ${dt.getUTCMonth() + 1}.`));
      const { soup, items } = days[d];
      if (!items.length) { panel.replaceChildren(el('p', 'closed', soup || T('Zatvorené.', 'Closed.'))); return; }
      const ul = el('ul', 'list', '');
      items.forEach(([n, c]) => {
        const li = el('li', '', ''), b = plusBtn(n), cena = c.replace(/\s*€/, '').replace('.', ',');
        b.onclick = () => add(n, num(cena), true);
        li.append(el('span', '', n), el('b', '', cena + ' €'), b); ul.append(li);
      });
      panel.replaceChildren(el('p', 'soup', `10:00 – 14:00. ${T('Polievka v cene', 'Soup included')}${soup ? ': ' + soup : ''}.`), ul);
    });
    obedDni();
  };
  const datum = d => `${+d.slice(8)}. ${+d.slice(5, 7)}.`;
  const ukazHodiny = () => {
    const box = document.querySelector('.hodiny'), W = EN ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];
    if (box) {
      const sk = [];
      hodiny.tyzden.forEach((h, i) => { const t = h ? h.join(' – ') : T('zatvorené', 'closed'), l = sk.at(-1); l && l.t === t ? l.b = i : sk.push({ a: i, b: i, t }); });
      box.replaceChildren(...sk.flatMap((x, i) => [...(i ? [document.createElement('br')] : []), `${W[x.a]}${x.b > x.a ? ' – ' + W[x.b] : ''} ${x.t}`]));
    }
    const o = document.querySelector('.oznam'); if (!o) return;
    const { d } = nitraDen(), do10 = new Date(Date.parse(d + 'T12:00Z') + 10 * 864e5).toISOString().slice(0, 10);
    const bude = hodiny.dni.filter(x => (x.do || x.od) >= d && x.od <= do10).sort((a, b) => a.od < b.od ? -1 : 1);
    o.hidden = !bude.length;
    o.replaceChildren(...bude.slice(0, 3).map(x => el('span', '', `${datum(x.od)}${x.do && x.do !== x.od ? ' – ' + datum(x.do) : ''} ${x.zatv ? T('zatvorené', 'closed') : T('otvorené ', 'open ') + x.h.join(' – ')}${x.text ? '. ' + x.text : ''}`)));
  };
  /* цены пицц на главной берутся из того же меню */
  const ukazCeny = menu => document.querySelectorAll('.list-red li').forEach(li => {
    const n = li.querySelector('.pick').firstChild.textContent.trim().toLowerCase();
    const i = menu.jedla.find(s => s.sk === 'Pizza')?.items.find(x => x.n.trim().toLowerCase() === n);
    li.hidden = !i || !!i.x;
    if (!i) return;
    const b = li.querySelector('b'), k = document.querySelector('[data-size="1"]').getAttribute('aria-checked') === 'true' ? 1 : 0, p = [i.p[0], i.p[1] || i.p[0]];
    b.dataset.p = p.join('|'); b.textContent = p[k] + ' €';
  });
  const pouzi = d => {
    if (d.hodiny) hodiny = d.hodiny;
    ukazHodiny();
    if (d.menu) { ukazCeny(d.menu); dispatchEvent(new Event('toscana-ceny')); }
    if (tabs.length) {
      const f = d.obedy || { stale: [], dni: {} }, days = {};
      Object.entries(f.dni).forEach(([k, x]) => { days[k] = x.zatvorene ? { soup: x.dovod, items: [] } : { soup: x.polievka, items: [...x.jedla, ...f.stale] }; });
      /* stále jedlá platia každý pracovný deň, aj keď deň ešte nie je vyplnený */
      if (f.stale.length) for (let t = Date.parse(nitraDen().d + 'T12:00Z'), n = 0; n < 5; t += 864e5) {
        const x = new Date(t), k = x.toISOString().slice(0, 10);
        if (x.getUTCDay() % 6) { n++; days[k] ||= { soup: '', items: f.stale }; }
      }
      Object.keys(days).forEach(k => { const v = vynimka(k); if (v?.zatv) days[k] = { soup: v.text, items: [] }; });
      if (Object.keys(days).length) ukazDni(days);
    }
    draw();
  };
  let mam = '';
  const obnov = () => window.TOSCANA.citaj().then(d => { const t = JSON.stringify(d); if (t !== mam) { mam = t; pouzi(d); } }).catch(() => {});
  const ulozene = window.TOSCANA.cache();
  if (ulozene) { mam = JSON.stringify(ulozene); try { pouzi(ulozene); } catch (e) { mam = ''; } }
  const cerstve = obnov();
  window.toscanaReady = ulozene ? null : cerstve;   /* pohyb.js на это ждёт */
  addEventListener('storage', e => { if (e.key?.startsWith('toscana-obsah-')) obnov(); });

  /* Видео грузятся и играют только на экране; при «меньше движения» стоит постер */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nacitaj = v => { if (!v.src) v.src = v.dataset.src; };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (still) return;
    if (e.isIntersecting) { nacitaj(e.target); if (!e.target.classList.contains('raz')) e.target.play().catch(() => {}); }
    else e.target.pause();
  }), { rootMargin: '200px' });
  const raz = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !still) { nacitaj(e.target); if (!e.target.ended) e.target.play().catch(() => {}); }
  }), { threshold: .6 });
  document.querySelectorAll('.lazy-v').forEach(v => { v.addEventListener('playing', () => v.classList.add('hra'), { once: true }); io.observe(v); if (v.classList.contains('raz')) raz.observe(v); });
})();
