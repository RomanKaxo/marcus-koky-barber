// Správce → záložka E-shop: ceny, skladem, skrytí, přidání a smazání produktů a parfémů, fotky.
// Ostrý režim volá api/eshop-admin.php (stejné přihlášení jako newsletter). Na GitHub Pages nebo bez PHP běží náhled
// nad výchozím katalogem assets/data/eshop-katalog.json: nic se neukládá, změny žijí jen v tomhle okně.
// Skript musí být v HTML před spravce-newsletter.js, ten při otevření adresy #eshop hned pošle událost přepnutí záložky.
(() => {
  'use strict';
  const API = 'api/eshop-admin.php';
  const VEREJNE = 'api/eshop-katalog.php';
  const SEED = 'assets/data/eshop-katalog.json';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KAT = {
    vouchery: { nazev: 'Vouchery', pridat: '', hint: 'Vouchery mají vlastní grafiku, takže jde měnit cenu, dostupnost a zobrazení v e-shopu.', prazdno: 'Žádné vouchery.' },
    produkty: { nazev: 'Produkty', pridat: 'Přidat produkt', hint: 'Prázdná cena = v e-shopu se ukáže „cena bude doplněna“. Skrytá položka se zákazníkům nezobrazí.', prazdno: 'Zatím tu nic není. Přidej první produkt.' },
    parfemy: { nazev: 'Parfémy', pridat: 'Přidat parfém', hint: 'Prázdná cena = v e-shopu se ukáže „cena bude doplněna“. Skrytá položka se zákazníkům nezobrazí.', prazdno: 'Zatím tu nic není. Přidej první parfém.' },
  };
  let demo = /github\.io$/.test(location.hostname) || location.protocol === 'file:';
  let csrf = '';
  let items = [];
  let cat = 'produkty';
  let started = false;

  /* ---------- server ---------- */
  async function api(action, fields = {}, file = null) {
    const body = new FormData();
    body.set('a', action);
    for (const [k, v] of Object.entries(fields)) body.set(k, v);
    if (file) body.set('foto', file, file.name);
    const res = await fetch(API, { method: 'POST', body, credentials: 'same-origin', headers: { Accept: 'application/json', 'X-CSRF': csrf } });
    const json = await res.json().catch(() => null);
    if (!json) { const e = new Error('Server neodpovídá.'); e.noApi = true; throw e; }
    if (res.status === 401 && action !== 'prihlasit') { showLogin(); throw new Error('Přihlášení vypršelo.'); }
    if (!res.ok || !json.ok) throw new Error(json.error || 'Něco se nepovedlo.');
    return json;
  }
  // Náhled: stejné odpovědi jako server, jen v paměti.
  async function demoApi(action, f, file) {
    const it = items.find((x) => x.id === f.id);
    const cena = (v) => { const n = parseInt(String(v).replace(/\D/g, ''), 10); return n > 0 ? n : null; };
    const bool = (v) => v === '1';
    const merge = (o) => { for (const k of ['nazev', 'popis']) if (k in f) o[k] = String(f[k]).trim(); if ('cena' in f) o.cena = cena(f.cena); for (const k of ['skladem', 'skryto']) if (k in f) o[k] = bool(f[k]); return o; };
    if (action === 'ulozit') return { polozka: merge(it) };
    if (action === 'pridat') {
      if (!String(f.nazev).trim()) throw new Error('Doplň název.');
      const novy = merge({ id: `nova-${Date.now()}`, kategorie: f.kategorie, nazev: '', cena: null, skladem: true, skryto: false, foto: '', popis: '' });
      items.push(novy);
      return { polozka: novy };
    }
    if (action === 'smazat') { items = items.filter((x) => x !== it); return {}; }
    if (action === 'foto') { it.nahled = URL.createObjectURL(file); return { polozka: it }; }
    throw new Error('Neznámá akce.');
  }
  const call = (action, f = {}, file = null) => (demo ? demoApi(action, f, file) : api(action, f, file));

  /* ---------- start a přihlášení ---------- */
  async function start() {
    if (!demo) {
      // PHP běží, když veřejný katalog vrátí JSON; statický server tam podá text nebo 404
      const verejne = await fetch(VEREJNE, { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
      if (verejne?.ok !== true) demo = true;
    }
    if (!demo) {
      try {
        const s = await api('stav');
        if (!s.prihlasen) { showLogin(s.nastaveno ? '' : 'Na serveru zatím není nastavené heslo (api/config.php).'); return; }
        csrf = s.csrf;
        await openApp();
        return;
      } catch (err) { showLogin(err.message); return; }
    }
    $('#ea-demo-note').hidden = false;
    const seed = await fetch(SEED).then((r) => r.json()).catch(() => null);
    items = (seed?.polozky || []).map((it) => ({ cena: null, skladem: true, skryto: false, foto: '', popis: '', ...it }));
    await openApp();
  }
  function showLogin(msg = '') {
    $('#ea-app').hidden = true;
    $('#ea-login').hidden = false;
    $('#ea-login .nl-amsg').textContent = msg;
    $('#ea-login input').focus();
  }
  $('#ea-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = $('#ea-login .nl-amsg');
    const btn = e.target.querySelector('button');
    btn.disabled = true; out.textContent = '';
    try {
      csrf = (await api('prihlasit', { heslo: e.target.elements.heslo.value })).csrf;
      e.target.reset();
      await openApp();
    } catch (err) { out.textContent = err.message; } finally { btn.disabled = false; }
  });
  $('#ea-logout').addEventListener('click', async () => {
    try { await api('odhlasit'); } catch { /* i tak zpět na přihlášení */ }
    csrf = '';
    showLogin('Odhlášeno.');
  });
  async function openApp() {
    if (!demo) items = (await api('seznam')).polozky;
    $('#ea-login').hidden = true;
    $('#ea-app').hidden = false;
    $('#ea-logout').hidden = demo;
    render();
  }

  /* ---------- výpis ---------- */
  const fotoSrc = (it) => it.nahled || (it.kategorie === 'vouchery' ? `assets/img/vouchery/${it.id}.webp` : it.foto ? `assets/img/eshop/${it.foto}` : '');
  const flaska = '<svg viewBox="0 0 64 64" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="22" y="8" width="20" height="8" rx="2"/><path d="M28 16v6M36 16v6"/><rect x="14" y="22" width="36" height="34" rx="6"/><path d="M22 34h20"/></svg>';
  const badges = (it) => `${it.skladem ? '' : '<span class="nl-badge nl-badge--sold">Vyprodáno</span>'}${it.skryto ? '<span class="nl-badge nl-badge--hidden">Skryto</span>' : ''}`;

  function card(it) {
    const v = it.kategorie === 'vouchery';
    const src = fotoSrc(it);
    return `<li class="ea-item" data-id="${esc(it.id)}">
      <div class="ea-thumb${v ? ' ea-thumb--voucher' : ''}">${src ? `<img src="${esc(src)}" alt="">` : flaska}</div>
      <div class="ea-body">
        <div class="ea-head"><h3>${esc(it.nazev)}</h3><span class="ea-badges">${badges(it)}</span></div>
        <div class="ea-fields">
          ${v ? '' : `<label class="nl-afield"><span>Název</span><input name="nazev" maxlength="80" value="${esc(it.nazev)}"></label>`}
          <label class="nl-afield ea-price"><span>Cena v Kč</span><input name="cena" inputmode="numeric" autocomplete="off" placeholder="cena bude doplněna" value="${it.cena ?? ''}"></label>
          ${v ? '' : `<label class="nl-afield ea-wide"><span>Popis</span><textarea name="popis" rows="3" maxlength="600">${esc(it.popis)}</textarea></label>`}
        </div>
        <div class="ea-toggles">
          <label class="nl-check"><input type="checkbox" data-toggle="skladem"${it.skladem ? ' checked' : ''}><span>Skladem</span></label>
          <label class="nl-check"><input type="checkbox" data-toggle="skryto"${it.skryto ? ' checked' : ''}><span>Skrýt v e-shopu</span></label>
        </div>
        <div class="nl-actions">
          <button type="button" class="button button--yellow" data-act="save">Uložit</button>
          ${v ? '' : `<label class="button button--outline ea-file"><input class="sr-only" type="file" data-foto accept="image/jpeg,image/png,image/webp">${it.foto || it.nahled ? 'Vyměnit fotku' : 'Nahrát fotku'}</label>
          <button type="button" class="nl-del" data-act="del">Smazat</button>`}
        </div>
        <p class="nl-amsg" role="status" aria-live="polite"></p>
      </div>
    </li>`;
  }

  const count = (f) => items.filter(f).length;
  const stats = () => {
    $('#ea-stats').innerHTML = [['Položek', items.length], ['Skladem', count((i) => i.skladem)], ['Vyprodáno', count((i) => !i.skladem)], ['Skryto', count((i) => i.skryto)]]
      .map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('');
  };

  function render() {
    stats();
    $('#ea-cats').innerHTML = Object.entries(KAT).map(([id, k]) => `<button type="button" data-cat="${id}" aria-pressed="${id === cat}">${k.nazev} (${count((i) => i.kategorie === id)})</button>`).join('');
    $('#ea-lists').innerHTML = Object.entries(KAT).map(([id, k]) => {
      const rows = items.filter((i) => i.kategorie === id);
      return `<ul class="ea-list" data-list="${id}"${id === cat ? '' : ' hidden'}>${rows.length ? rows.map(card).join('') : `<li class="ea-empty">${k.prazdno}</li>`}</ul>`;
    }).join('');
    const k = KAT[cat];
    $('#ea-hint').textContent = k.hint;
    $('#ea-add-open').hidden = !k.pridat;
    $('#ea-add-open').textContent = k.pridat;
    $('#ea-add').hidden = true;
  }

  /* ---------- akce ---------- */
  const say = (li, text, ok) => { const m = $('.nl-amsg', li); m.textContent = text; m.className = `nl-amsg ${ok ? 'is-ok' : ''}`; };
  const replace = (it) => { const i = items.findIndex((x) => x.id === it.id); items[i] = { ...items[i], ...it }; };
  async function guard(li, work) {
    li.querySelectorAll('button, input').forEach((b) => { b.disabled = true; });
    try { await work(); } catch (err) { say(li, err.message, false); } finally { li.querySelectorAll('button, input').forEach((b) => { b.disabled = false; }); }
  }

  // Ve fotce z mobilu jsou metadata (i poloha) a bývá velká: JPG vždy a cokoli nad 1,5 MB se přepíše na 1600 px a bez metadat.
  async function priprav(file) {
    if (file.type !== 'image/jpeg' && file.size <= 1.5 * 1024 * 1024) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .88));
      return blob ? new File([blob], 'foto.jpg', { type: 'image/jpeg' }) : file;
    } catch { return file; }   // formát, který prohlížeč neumí přečíst: nechá rozhodnout server
  }

  $('#ea-cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    cat = b.dataset.cat;
    document.querySelectorAll('#ea-cats button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll('.ea-list').forEach((l) => { l.hidden = l.dataset.list !== cat; });
    $('#ea-hint').textContent = KAT[cat].hint;
    $('#ea-add-open').hidden = !KAT[cat].pridat;
    $('#ea-add-open').textContent = KAT[cat].pridat;
    $('#ea-add').hidden = true;
  });

  const lists = $('#ea-lists');
  lists.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    const li = e.target.closest('.ea-item');
    if (!b || !li) return;
    const id = li.dataset.id;
    if (b.dataset.act === 'save') {
      const f = { id, cena: li.querySelector('[name=cena]').value };
      for (const n of ['nazev', 'popis']) if (li.querySelector(`[name=${n}]`)) f[n] = li.querySelector(`[name=${n}]`).value;
      guard(li, async () => { replace((await call('ulozit', f)).polozka); update(id, 'Uloženo.'); });
    }
    if (b.dataset.act === 'del') {
      if (!b.classList.contains('is-armed')) {
        b.classList.add('is-armed'); b.textContent = 'Opravdu smazat?';
        setTimeout(() => { if (b.isConnected) { b.classList.remove('is-armed'); b.textContent = 'Smazat'; } }, 4000);
        return;
      }
      guard(li, async () => { await call('smazat', { id }); items = items.filter((x) => x.id !== id); render(); });
    }
  });
  lists.addEventListener('change', (e) => {
    const li = e.target.closest('.ea-item');
    if (!li) return;
    const id = li.dataset.id;
    if (e.target.dataset.toggle) {   // skladem a skryto se ukládají hned, text a cena tlačítkem Uložit
      const f = { id, [e.target.dataset.toggle]: e.target.checked ? '1' : '0' };
      guard(li, async () => { replace((await call('ulozit', f)).polozka); update(id, 'Uloženo.'); });
    }
    if (e.target.matches('[data-foto]') && e.target.files[0]) {
      const file = e.target.files[0];
      guard(li, async () => { replace((await call('foto', { id }, await priprav(file))).polozka); update(id, 'Fotka je nahraná.'); });
    }
  });
  // Překreslí jen jednu kartu (ostatní mohou mít rozepsaný text) a obnoví počty nahoře.
  function update(id, text) {
    const it = items.find((x) => x.id === id);
    const old = $(`.ea-item[data-id="${CSS.escape(id)}"]`);
    old.outerHTML = card(it);
    say($(`.ea-item[data-id="${CSS.escape(id)}"]`), text, true);
    stats();
  }

  /* ---------- přidání ---------- */
  const form = $('#ea-add');
  $('#ea-add-open').addEventListener('click', () => { form.hidden = false; form.elements.nazev.focus(); });
  $('#ea-add-cancel').addEventListener('click', () => { form.hidden = true; form.reset(); $('.nl-amsg', form).textContent = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = $('.nl-amsg', form);
    const btn = form.querySelector('[type=submit]');
    const file = form.elements.foto.files[0];
    btn.disabled = true; out.textContent = ''; out.className = 'nl-amsg';
    try {
      const it = (await call('pridat', { kategorie: cat, nazev: form.elements.nazev.value, cena: form.elements.cena.value, popis: form.elements.popis.value })).polozka;
      items.push(it);
      form.reset(); form.hidden = true;
      if (file) {
        try { replace((await call('foto', { id: it.id }, await priprav(file))).polozka); } catch (err) { render(); say($(`.ea-item[data-id="${CSS.escape(it.id)}"]`), `Položka je přidaná, ale fotka ne: ${err.message}`, false); return; }
      }
      render();
      say($(`.ea-item[data-id="${CSS.escape(it.id)}"]`), 'Přidáno.', true);
    } catch (err) { out.textContent = err.message; } finally { btn.disabled = false; }
  });

  document.addEventListener('spravce:tab', (e) => {
    if (e.detail !== 't-eshop' || started) return;
    started = true;
    start();
  });
})();
