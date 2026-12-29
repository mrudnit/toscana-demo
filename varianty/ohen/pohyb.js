/* Návrh 3: z ohňa sa otvorí kruh s obedom, fotky sa otvárajú oblúkom pece (verzie 17. a 19. 12.) */
(() => {
  const $ = s => document.querySelector(s), root = document.documentElement;
  const obm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hlad = t => t * t * (3 - 2 * t);
  Promise.race([Promise.allSettled([document.fonts.load('700 40px Wix'), $('.ohen-foto img').decode(), window.toscanaReady]), new Promise(r => setTimeout(r, 1500))])
    .then(() => root.classList.remove('nacitava'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const brana = $('.brana'), obed = $('.obed'), kon = $('.brana-kon'), hero = $('.hero'), pizza = $('.kotuc img'), sek = [...document.querySelectorAll('[data-prog]')];
  let bezi = false;
  const kresli = () => {
    bezi = false; const w = root.clientWidth, h = innerHeight;
    const rs = sek.map(s => s.getBoundingClientRect()), t = brana.getBoundingClientRect().top, g = kon.offsetHeight, pt = pizza.closest('section').getBoundingClientRect().top;
    sek.forEach((s, i) => {
      const r = rs[i]; if (r.bottom < -h || r.top > h * 2) return;
      s.style.setProperty('--p', obm(s.dataset.prog === 'pin' ? (h * .35 - r.top) / Math.max(1, r.height - h * .65) : (h - r.top) / (h + r.height)).toFixed(4));
    });
    /* stred kruhu je v ohni */
    const p = obm(-t / g), x = w * (w >= 960 ? .55 : .5), y = h * (w >= 960 ? .55 : .3), max = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 4;
    obed.style.clipPath = p >= 1 ? 'none' : `circle(${(max * hlad(p)).toFixed(1)}px at ${x}px ${y}px)`;
    hero.style.setProperty('--z', p.toFixed(3)); hero.style.visibility = p >= 1 ? 'hidden' : '';   /* ďalej by oheň prekrýval pizzu */
    pizza.style.transform = `rotate(${(-pt * .14).toFixed(1)}deg)`;
  };
  const ziadaj = () => { if (!bezi) { bezi = true; requestAnimationFrame(kresli); } };
  addEventListener('scroll', ziadaj, { passive: true }); addEventListener('resize', ziadaj); addEventListener('load', ziadaj); kresli();
})();
