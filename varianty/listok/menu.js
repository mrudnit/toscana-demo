(() => {
  /* Полное меню из menu.json: разделы, поиск, «+» в корзину */
  const ORDER = ['Pizza', 'Predjedlá', 'Polievky', 'Cestoviny', 'Čerstvé cestoviny', 'Rizoto', 'Mäsité jedlá', 'Omáčky k mäsu', 'Ryby', 'Šaláty', 'Prílohy', 'Dezerty', 'Navyše na pizzu'];
  const list = document.querySelector('.mlist'), kat = document.querySelector('.mkat'), q = document.querySelector('.mhladaj input');
  const slug = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const num = t => parseFloat(t.replace(',', '.'));
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const zaklad = () => fetch('menu.json?v=3').then(r => r.json());
  window.TOSCANA.citaj().then(d => d.menu || zaklad(), zaklad).then(({ jedla, napoje }) => {
    const mame = a => a.map(s => ({ ...s, items: s.items.filter(i => !i.x) })).filter(s => s.items.length);
    jedla = mame(jedla); napoje = mame(napoje);
    jedla.sort((a, b) => ORDER.indexOf(a.sk) - ORDER.indexOf(b.sk));
    const secs = [...jedla.map(s => ({ ...s, food: true })), { sk: 'Nápoje', it: 'Bevande', head: true }, ...napoje.map(s => ({ ...s, food: false }))];
    kat.innerHTML = secs.filter(s => !s.food || true).filter(s => s.food || s.head).map(s => `<a href="#${slug(s.sk)}">${esc(s.sk)}</a>`).join('');
    list.innerHTML = secs.map(s => s.head ? `<h2 class="mnapoje big" id="${slug(s.sk)}">Nápoje</h2>` : `
      <section class="msec" id="${slug(s.sk)}">
        <h2 class="mid">${esc(s.sk)}${s.it ? `<small>${esc(s.it)}</small>` : ''}</h2>
        ${s.sk === 'Pizza' ? '<p class="msize">Priemer 33 cm alebo 40 cm</p>' : ''}
        <ul class="mitems">${s.items.map(i => `
          <li data-q="${esc(slug(i.n + ' ' + i.d))}">
            <div class="mi-t"><b>${esc(i.n)}</b>${i.d ? `<span>${esc(i.d)}</span>` : ''}
              <small>${[esc(i.w.join(' / ')), i.a.length ? 'Alergény ' + esc(i.a.join(', ')) : ''].filter(Boolean).join(' · ')}</small></div>
            <div class="mi-p">${i.p.map((p, k) => `
              <span class="mi-c">${i.p.length > 1 ? `<em>${k ? '40' : '33'} cm</em>` : ''}${esc(p)} €${s.food ? `<button class="add" type="button" data-n="${esc((s.sk === 'Navyše na pizzu' ? 'Navyše: ' : s.sk === 'Pizza' && !/^pizza|grissini/i.test(i.n) ? 'Pizza ' : '') + i.n + (i.p.length > 1 ? (k ? ' 40 cm' : ' 33 cm') : ''))}" data-p="${esc(p)}" aria-label="Pridať do objednávky: ${esc(i.n)}${i.p.length > 1 ? (k ? ' 40 cm' : ' 33 cm') : ''}">+</button>` : ''}</span>`).join('')}
            </div>
          </li>`).join('')}
        </ul>
      </section>`).join('');
    list.addEventListener('click', e => {
      const b = e.target.closest('.add');
      if (b && window.toscanaAdd) window.toscanaAdd(b.dataset.n, num(b.dataset.p), false);
    });
    /* поиск без диакритики */
    q.addEventListener('input', () => {
      const t = slug(q.value.trim());
      list.querySelectorAll('.msec').forEach(sec => {
        let any = false;
        sec.querySelectorAll('li').forEach(li => { const ok = !t || li.dataset.q.includes(t); li.hidden = !ok; any ||= ok; });
        sec.hidden = !any;
      });
      list.querySelector('.mnapoje').hidden = !!t;
    });
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    /* активная категория при прокрутке */
    const links = [...kat.querySelectorAll('a')];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
      kat.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }), { rootMargin: '-40% 0px -55% 0px' });
    list.querySelectorAll('.msec, .mnapoje').forEach(s => io.observe(s));
  });
})();
