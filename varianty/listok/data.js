/* Данные, которые меняет владелец: obedy, hodiny, menu. Supabase, а без него память браузера (показ) */
window.TOSCANA = (() => {
  const { url, key } = window.TOSCANA_DB || {}, online = !!(url && key), SES = 'toscana-sprava';
  const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
  const HODINY = { tyzden: [['10:00', '21:00'], ['10:00', '21:00'], ['10:00', '22:00'], ['10:00', '22:00'], ['10:00', '22:00'], ['11:00', '22:00'], ['11:00', '20:00']], dni: [] };
  const zober = async (cesta, o = {}, token) => {
    const r = await fetch(url.replace(/\/$/, '') + cesta, { ...o, signal: AbortSignal.timeout(o.method ? 12000 : 6000), headers: { apikey: key, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...o.headers } });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(j?.message || j?.msg || j?.error_description || String(r.status)), { status: r.status });
    return j;
  };
  const uloz_ses = j => ls.set(SES, { a: j.access_token, r: j.refresh_token, do: Date.now() + (j.expires_in - 60) * 1000 });
  const token = async () => {
    const s = ls.get(SES);
    if (!s) throw Object.assign(new Error('login'), { status: 401 });
    if (Date.now() < s.do) return s.a;
    try { const j = await zober('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.r }) }); uloz_ses(j); return j.access_token; }
    catch (e) { if (e.status) localStorage.removeItem(SES); throw e; }
  };
  return {
    online, HODINY,
    prihlaseny: () => !online || !!ls.get(SES),
    prihlas: async (email, password) => uloz_ses(await zober('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) })),
    odhlas: () => localStorage.removeItem(SES),
    /* naposledy načítané údaje, aby sa stránka ukázala hneď */
    cache: () => online ? ls.get('toscana-cache') : null,
    /* vráti { obedy, hodiny, menu }, čo chýba, je null */
    citaj: async () => {
      const von = { obedy: null, hodiny: null, menu: null };
      if (!online) { for (const k in von) von[k] = ls.get('toscana-obsah-' + k); return von; }
      (await zober('/rest/v1/obsah?select=kluc,data')).forEach(r => { von[r.kluc] = r.data; });
      try { ls.set('toscana-cache', von); } catch (e) {}
      return von;
    },
    uloz: async (kluc, data) => {
      if (!online) return ls.set('toscana-obsah-' + kluc, data);
      const r = await zober('/rest/v1/obsah?on_conflict=kluc', { method: 'POST', body: JSON.stringify({ kluc, data }), headers: { Prefer: 'resolution=merge-duplicates,return=representation' } }, await token());
      if (!r?.length) throw new Error('neulozene');
    }
  };
})();
