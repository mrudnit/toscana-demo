(() => {
  /* Управление для владельца: обеды, праздники и часы, блюда и цены. Хранение в data.js */
  const DB = window.TOSCANA, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const STALE = [['Kuracie prsia na nivovej omáčke, hranolky', '8,90'], ['Kuracie prsia na šampiňónovej omáčke, ryža', '8,90'], ['Kačacie prsia na šípkovej omáčke, trhané lokše, pečené gaštany', '12,90']];
  const DEN = ['Nedeľa', 'Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota'], WD = ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'];
  const dnes = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bratislava' }).format(new Date());
  const dt = d => new Date(d + 'T12:00Z'), datum = d => `${dt(d).getUTCDate()}. ${dt(d).getUTCMonth() + 1}.`;
  const cena = t => { const v = parseFloat(String(t).replace(/[€\s]/g, '').replace(',', '.')); return v > 0 && v < 500 ? v.toFixed(2).replace('.', ',') : ''; };
  const bez = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let obedy, hodiny, menu; const zmenene = new Set();

  const stav = (t, ch) => { const s = $('.s-ulozit .s-stav'); s.textContent = t; s.classList.toggle('chyba', !!ch); };
  const zmena = k => { zmenene.add(k); stav('Nezverejnené zmeny'); };
  const pole = (tag, attrs, val, fn) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.value = val; if (fn) e.addEventListener('input', () => { e.classList.remove('zle'); fn(e.value); }); return e; };
  const btn = (cls, txt, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  const rast = n => { n.style.height = 'auto'; n.style.height = n.scrollHeight + 4 + 'px'; };
  const cenaPole = (val, label, set) => {
    const w = document.createElement('div'); w.className = 'cena';
    const c = pole('input', { inputmode: 'decimal', autocomplete: 'off', 'aria-label': label, placeholder: '9,00' }, val, set);
    c.addEventListener('blur', () => { const v = cena(c.value); if (v && v !== c.value) { c.value = v; set(v); } }); w.append(c); return w;
  };

  /* ---------- вкладки ---------- */
  const cast = k => { $$('.s-hlavne button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cast === k)); $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== k; }); $$('textarea').forEach(rast); };
  $$('.s-hlavne button').forEach(b => { b.onclick = () => { cast(b.dataset.cast); scrollTo(0, 0); }; });

  /* ---------- обеды ---------- */
  const dni = [];
  for (const d = dt(dnes); dni.length < 5; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() % 6) dni.push(d.toISOString().slice(0, 10));
  let akt = dni[0];
  const den = d => obedy.dni[d] ||= { polievka: '', jedla: [], zatvorene: false, dovod: '' };
  const plny = d => { const x = obedy.dni[d]; return !!x && (x.zatvorene || !!x.polievka.trim() || x.jedla.some(j => j[0].trim())); };
  const sviatok = d => hodiny.dni.find(x => x.zatv && x.od && x.od <= d && (x.do || x.od) >= d);
  const tabs = () => $('.s-dni').replaceChildren(...dni.map(d => {
    const b = btn(plny(d) || sviatok(d) ? 'plny' : '', d === dnes ? 'Dnes' : WD[dt(d).getUTCDay()], `${DEN[dt(d).getUTCDay()]} ${datum(d)}${plny(d) ? ', vyplnené' : ''}`, () => { akt = d; obedyKresli(); });
    const s = document.createElement('small'); s.textContent = datum(d); b.append(s); b.setAttribute('aria-selected', d === akt); return b;
  }));
  const riadky = (ul, arr) => ul.replaceChildren(...arr.map((j, i) => {
    const li = document.createElement('li');
    const n = pole('textarea', { rows: 1, 'aria-label': 'Názov jedla', placeholder: 'Názov jedla' }, j[0], v => { j[0] = v.replace(/\n/g, ' '); rast(n); zmena('obedy'); tabs(); });
    li.append(n, cenaPole(j[1], 'Cena v eurách', v => { j[1] = v; zmena('obedy'); }), btn('s-x', '×', 'Odstrániť jedlo', () => { arr.splice(i, 1); riadky(ul, arr); zmena('obedy'); tabs(); }));
    requestAnimationFrame(() => rast(n)); return li;
  }));
  const obedyKresli = () => {
    const x = den(akt), sv = sviatok(akt); tabs();
    $('#s-den').textContent = `${DEN[dt(akt).getUTCDay()]} ${datum(akt)}`;
    $('#polievka').value = x.polievka; $('#zatv').checked = x.zatvorene || !!sv; $('#zatv').disabled = !!sv; $('#dovod').value = sv ? sv.text : x.dovod; $('#dovod').disabled = !!sv;
    $('.s-otv').hidden = x.zatvorene || !!sv; $('.s-dovod').hidden = !x.zatvorene && !sv;
    if (!x.jedla.length) x.jedla.push(['', ''], ['', '']);
    riadky($('#denne'), x.jedla);
    const zdroj = Object.keys(obedy.dni).filter(d => d < akt && plny(d) && !obedy.dni[d].zatvorene).sort().pop(), k = $('#kopia');
    k.hidden = !zdroj || plny(akt);
    if (zdroj) { k.textContent = `Skopírovať z ${datum(zdroj)}`; k.onclick = () => { obedy.dni[akt] = structuredClone(obedy.dni[zdroj]); obedyKresli(); zmena('obedy'); }; }
  };
  $('#polievka').oninput = e => { den(akt).polievka = e.target.value; zmena('obedy'); tabs(); };
  $('#dovod').oninput = e => { den(akt).dovod = e.target.value; zmena('obedy'); };
  $('#zatv').onchange = e => { den(akt).zatvorene = e.target.checked; obedyKresli(); zmena('obedy'); };
  $$('.s-plus[data-pre]').forEach(b => { b.onclick = () => {
    const ul = $('#' + b.dataset.pre), arr = b.dataset.pre === 'stale' ? obedy.stale : den(akt).jedla;
    arr.push(['', '']); riadky(ul, arr); $('textarea', ul.lastElementChild).focus();
  }; });

  /* ---------- праздники и часы ---------- */
  const casy = (h, set) => {
    const w = document.createElement('div'); w.className = 's-casy';
    [0, 1].forEach(i => { if (i) w.append('–'); w.append(pole('input', { type: 'time', step: 900, 'aria-label': i ? 'Zatvárame' : 'Otvárame' }, h[i].padStart(5, '0'), v => { h[i] = v; set(); })); });
    return w;
  };
  const vynKresli = () => $('#vynimky').replaceChildren(...hodiny.dni.map((x, i) => {
    const li = document.createElement('li'), z = () => zmena('hodiny');
    const L = (t, e) => { const l = document.createElement('label'); l.className = 'pole'; l.append(t, e); return l; };
    const r = document.createElement('div'); r.className = 's-dva';
    r.append(L('Od', pole('input', { type: 'date', class: 'od' }, x.od, v => { x.od = v; z(); })), L('Do (nepovinné)', pole('input', { type: 'date', class: 'do' }, x.do || '', v => { x.do = v; z(); })));
    const v = document.createElement('div'); v.className = 'prep s-prep';
    [['Zatvorené', true], ['Iné hodiny', false]].forEach(([t, zv]) => { const b = btn('', t, '', () => { x.zatv = zv; vynKresli(); z(); }); b.setAttribute('aria-pressed', x.zatv === zv); v.append(b); });
    li.append(r, v);
    if (!x.zatv) li.append(casy(x.h, z));
    li.append(L('Čo napísať hosťom (nepovinné)', pole('input', { placeholder: 'Napr. Šťastný nový rok!', maxlength: 120 }, x.text || '', t => { x.text = t; z(); })), btn('link s-zmaz', 'Odstrániť', '', () => { hodiny.dni.splice(i, 1); vynKresli(); z(); }));
    return li;
  }));
  const tyzKresli = () => $('#tyzden').replaceChildren(...hodiny.tyzden.map((h, i) => {
    const li = document.createElement('li'), l = document.createElement('label'), c = document.createElement('input');
    c.type = 'checkbox'; c.checked = !!h; l.append(c, DEN[(i + 1) % 7]);
    c.onchange = () => { hodiny.tyzden[i] = c.checked ? ['10:00', '22:00'] : null; tyzKresli(); zmena('hodiny'); };
    li.append(l, h ? casy(h, () => zmena('hodiny')) : 'Zatvorené'); return li;
  }));
  $('#pridat-den').onclick = () => { hodiny.dni.push({ od: '', do: '', zatv: true, h: ['11:00', '15:00'], text: '' }); vynKresli(); zmena('hodiny'); $('#vynimky').lastElementChild.querySelector('.od').focus(); };

  /* ---------- блюда и цены ---------- */
  const sekcie = () => [...menu.jedla, ...menu.napoje];
  const jedloLi = (s, i) => {
    const li = document.createElement('li'), z = () => zmena('menu'); li.classList.toggle('vyp', !!i.x); li._i = i;
    const n = pole('textarea', { rows: 1, 'aria-label': 'Názov' , placeholder: 'Názov jedla' }, i.n, v => { i.n = v.replace(/\n/g, ' '); rast(n); z(); });
    const c = document.createElement('div'); c.className = 's-ceny';
    i.p.forEach((p, k) => { const w = cenaPole(p, i.p.length > 1 ? `Cena ${k ? 40 : 33} cm` : 'Cena', v => { i.p[k] = v; z(); }); if (i.p.length > 1) { const e = document.createElement('small'); e.textContent = k ? '40 cm' : '33 cm'; w.prepend(e); } c.append(w); });
    const l = document.createElement('label'), ch = document.createElement('input'); l.className = 's-zatv'; ch.type = 'checkbox'; ch.checked = !i.x;
    ch.onchange = () => { ch.checked ? delete i.x : i.x = true; li.classList.toggle('vyp', !!i.x); z(); }; l.append(ch, 'Máme v ponuke');
    const d = document.createElement('details'), sm = document.createElement('summary'); sm.textContent = 'Popis, gramáž, alergény';
    const L = (t, e) => { const q = document.createElement('label'); q.className = 'pole'; q.append(t, e); return q; };
    d.append(sm, L('Popis', pole('input', {}, i.d, v => { i.d = v; z(); })), L('Gramáž', pole('input', { placeholder: '350g' }, i.w.join(' / '), v => { i.w = v.split('/').map(t => t.trim()).filter(Boolean); z(); })),
      L('Alergény (čísla)', pole('input', { placeholder: '1, 3, 7' }, i.a.join(', '), v => { i.a = (v.match(/\d+/g) || []).map(Number).filter(q => q > 0 && q < 15); z(); })),
      btn('link s-zmaz', 'Odstrániť jedlo', '', () => { if (!confirm(`Odstrániť „${i.n || 'jedlo'}“ z menu?`)) return; s.items.splice(s.items.indexOf(i), 1); z(); jedlaKresli(); }));
    li.append(n, c, l, d); requestAnimationFrame(() => rast(n)); return li;
  };
  const jedlaKresli = () => {
    const q = bez($('#hladat').value.trim()), k = $('#kateg').value;
    const von = sekcie().flatMap(s => q ? s.items.filter(i => bez(i.n + ' ' + i.d).includes(q)).map(i => jedloLi(s, i)) : s.sk === k ? s.items.map(i => jedloLi(s, i)) : []);
    $('#kateg').closest('label').hidden = !!q; $('#pridat-jedlo').hidden = !!q;
    if (!von.length) { const li = document.createElement('li'); li.textContent = 'Nič sme nenašli. Skúste kratšie slovo.'; von.push(li); }
    $('#jedla').replaceChildren(...von);
  };
  $('#hladat').oninput = jedlaKresli; $('#kateg').onchange = jedlaKresli;
  $('#pridat-jedlo').onclick = () => {
    const s = sekcie().find(x => x.sk === $('#kateg').value);
    s.items.push({ n: '', d: '', a: [], p: s.sk === 'Pizza' ? ['', ''] : [''], w: [] }); zmena('menu'); jedlaKresli();
    const li = $('#jedla').lastElementChild; $('details', li).open = true; $('textarea', li).focus();
  };

  /* ---------- проверка и сохранение ---------- */
  const zle = (el, t) => { el.classList.add('zle'); el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); return t; };
  const chyba = () => {
    if (zmenene.has('obedy')) {
      const i0 = a => a.findIndex(j => !!j[0].trim() !== !!cena(j[1]));
      const oznac = (ul, a, i) => { const li = $(ul).children[i], m = a[i][0].trim(); return zle($(m ? '.cena input' : 'textarea', li), m ? 'Doplňte cenu' : 'Doplňte názov jedla'); };
      for (const d of dni) {
        const x = obedy.dni[d]; if (!plny(d) || x.zatvorene || sviatok(d)) continue;
        const i = i0(x.jedla);
        if (i >= 0) { cast('obedy'); akt = d; obedyKresli(); return oznac('#denne', x.jedla, i); }
        if (!x.polievka.trim()) { cast('obedy'); akt = d; obedyKresli(); return zle($('#polievka'), 'Doplňte polievku'); }
      }
      const i = i0(obedy.stale); if (i >= 0) { cast('obedy'); return oznac('#stale', obedy.stale, i); }
    }
    if (zmenene.has('hodiny')) {
      for (const [i, x] of hodiny.dni.entries()) {
        const li = () => { cast('hodiny'); return $('#vynimky').children[i]; };
        if (!x.od) return zle($('.od', li()), 'Doplňte dátum');
        if (x.do && x.do < x.od) return zle($('.do', li()), 'Koniec je pred začiatkom');
        if (!x.zatv && !(x.h[0] && x.h[1] && x.h[0].padStart(5, '0') < x.h[1].padStart(5, '0'))) return zle($('.s-casy input', li()), 'Skontrolujte hodiny');
      }
      const i = hodiny.tyzden.findIndex(h => h && !(h[0] && h[1] && h[0].padStart(5, '0') < h[1].padStart(5, '0')));
      if (i >= 0) { cast('hodiny'); return zle($('.s-casy input', $('#tyzden').children[i]), 'Skontrolujte hodiny'); }
    }
    if (zmenene.has('menu')) for (const s of sekcie()) for (const i of s.items) {
      const t = !i.n.trim() ? 'Doplňte názov jedla' : !cena(i.p[0]) || i.p.slice(1).some(p => p && !cena(p)) ? 'Doplňte cenu' : '';
      if (t) { cast('menu'); $('#hladat').value = ''; $('#kateg').value = s.sk; jedlaKresli(); const li = $$('#jedla li').find(l => l._i === i); return zle($(!i.n.trim() ? 'textarea' : '.cena input', li), t); }
    }
    return '';
  };
  const cisto = {
    obedy: () => {
      const j = a => a.filter(x => x[0].trim()).map(([n, c]) => [n.trim(), cena(c)]), hranica = new Date(Date.parse(dnes + 'T12:00Z') - 30 * 864e5).toISOString().slice(0, 10), von = { stale: j(obedy.stale), dni: {} };
      Object.keys(obedy.dni).filter(d => d >= hranica && plny(d)).forEach(d => { const x = obedy.dni[d]; von.dni[d] = { polievka: x.polievka.trim().replace(/\.$/, ''), jedla: j(x.jedla), zatvorene: x.zatvorene, dovod: x.dovod.trim() }; });
      return von;
    },
    hodiny: () => { const h = a => a.map(t => t.replace(/^0/, '')); return { tyzden: hodiny.tyzden.map(x => x && h(x)), dni: hodiny.dni.filter(x => (x.do || x.od) >= dnes).map(x => ({ ...x, h: h(x.h), text: (x.text || '').trim() })) }; },
    menu: () => { const f = a => a.map(s => ({ ...s, items: s.items.map(i => ({ ...i, n: i.n.trim(), d: i.d.trim(), p: i.p.map(cena).filter(Boolean) })) })); return { jedla: f(menu.jedla), napoje: f(menu.napoje) }; }
  };
  const vsetko = $('.s-form');
  vsetko.onsubmit = async e => {
    e.preventDefault();
    if (!zmenene.size) return stav('Nič sa nezmenilo');
    const ch = chyba(); if (ch) return stav(ch, true);
    const b = $('.s-ulozit button'); b.disabled = true; stav('Ukladám…');
    try { for (const k of [...zmenene]) { await DB.uloz(k, cisto[k]()); zmenene.delete(k); } stav('Zverejnené ✓'); DB.citaj().then(d => { videne = JSON.stringify(d); }).catch(() => {}); }
    catch (err) {
      if (err.status === 401) { stav(''); $('.s-login').hidden = false; $('.s-login .s-stav').textContent = 'Prihlásenie vypršalo. Prihláste sa znova, zmeny ostali.'; $('.s-login').scrollIntoView(); }
      else stav(err.status === 403 ? 'Tento účet nemôže meniť web.' : 'Nepodarilo sa uložiť. Skontrolujte internet a skúste znova.', true);
    }
    b.disabled = false;
  };
  addEventListener('beforeunload', e => { if (zmenene.size) e.preventDefault(); });

  /* ---------- вход ---------- */
  let videne = '';
  /* iná karta alebo iný človek medzitým niečo zmenil: načítame čerstvé, ak tu nie sú rozpísané zmeny */
  const cerstve = async () => {
    if (document.hidden || !menu || zmenene.size) return;
    try { if (JSON.stringify(await DB.citaj()) !== videne && !zmenene.size) { await start(); stav('Načítané najnovšie údaje'); } } catch (e) {}
  };
  document.addEventListener('visibilitychange', cerstve); addEventListener('focus', cerstve);
  const start = async () => {
    try {
      const d = await DB.citaj(); videne = JSON.stringify(d);
      obedy = d.obedy || { stale: structuredClone(STALE), dni: {} }; hodiny = d.hodiny || structuredClone(DB.HODINY);
      menu = d.menu || await fetch('menu.json?v=3').then(r => r.json());
    } catch (e) { $('.s-ukazka').hidden = false; $('.s-ukazka').textContent = 'Údaje sa nenačítali. Skontrolujte internet a obnovte stránku.'; return; }
    $('#kateg').replaceChildren(...sekcie().map(s => new Option(s.sk, s.sk))); $('#kateg').value = 'Pizza';
    $('.s-hlavne').hidden = vsetko.hidden = false; $('.s-ukazka').hidden = DB.online; $('.s-odhlas').hidden = !DB.online;
    riadky($('#stale'), obedy.stale); obedyKresli(); vynKresli(); tyzKresli(); jedlaKresli();
  };
  $('.s-odhlas').onclick = () => { DB.odhlas(); location.reload(); };
  $('.s-login').onsubmit = async e => {
    e.preventDefault(); const f = e.target, s = $('.s-stav', f), b = $('button', f); b.disabled = true; s.textContent = '';
    try { await DB.prihlas(f.email.value.trim(), f.heslo.value); f.heslo.value = ''; f.hidden = true; if (!menu) await start(); }
    catch (err) { s.textContent = err.status === 400 ? 'Nesprávny e-mail alebo heslo.' : 'Prihlásenie sa nepodarilo. Skúste znova.'; }
    b.disabled = false;
  };
  DB.prihlaseny() ? start() : ($('.s-login').hidden = false);
})();
