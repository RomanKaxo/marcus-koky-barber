/* E-shop (NÁVRH): vouchery, produkty a parfémy v okně ve stejném vzoru jako výběr holiče. Nic nikam neodesílá.
   Adresy: #eshop · #eshop/vouchery|produkty|parfemy[/polozka[/objednat]]
   Katalog (názvy, ceny, skladem, skryto, fotky) se čte z api/eshop-katalog.php, které plní správa salonu.
   Když PHP neběží (GitHub Pages, python http.server), vezme se assets/data/eshop-katalog.json jen pro čtení. */
(() => {
  'use strict';
  const dlg = document.getElementById('eshop-dialog');
  if (!dlg || typeof dlg.showModal !== 'function') return;

  const CENA_CHYBI = 'cena bude doplněna';
  const SALON = 'Ponávka Tower, Bratislavská 201/14, Brno';
  const IMG = 'assets/img/';
  const ZDROJE = ['api/eshop-katalog.php', 'assets/data/eshop-katalog.json'];
  const DRUHY = ['vouchery', 'produkty', 'parfemy'];
  const PREVZETI = {
    vouchery: [['V salonu', 'Vyzvednu osobně'], ['E-mailem', 'Pošlete mi ho']],
    produkty: [['Osobní odběr', 'Vyzvednu v salonu']],
    parfemy: [['Osobní odběr', 'Vyzvednu v salonu']]
  };
  const FLASKA = '<svg viewBox="0 0 64 64" style="width:62%;height:auto;margin:auto;color:#d4af37" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="22" y="8" width="20" height="8" rx="2"/><path d="M28 16v6M36 16v6"/><rect x="14" y="22" width="36" height="34" rx="6"/><path d="M22 34h20"/></svg>';

  /* ---------- katalog ---------- */
  // Jen viditelné položky, v pořadí ze souboru: { vouchery: [...], produkty: [...], parfemy: [...] }.
  let KATALOG = { vouchery: [], produkty: [], parfemy: [] };
  const postav = (polozky) => {
    const k = { vouchery: [], produkty: [], parfemy: [] };
    for (const it of polozky) {
      if (!it || it.skryto === true || !DRUHY.includes(it.kategorie) || !/^[a-z0-9-]+$/.test(String(it.id))) continue;
      k[it.kategorie].push({
        ...it,
        nazev: String(it.nazev ?? ''),
        cena: Number.isInteger(it.cena) && it.cena > 0 ? it.cena : null,
        skladem: it.skladem !== false,
        foto: /^(upload\/)?[\w-]+\.(webp|jpg|png)$/.test(it.foto) ? it.foto : '',
        popis: String(it.popis ?? ''),
        sluzby: Array.isArray(it.sluzby) ? it.sluzby.map(String) : []
      });
    }
    return k;
  };
  const nactiKatalog = async () => {
    for (const url of ZDROJE) {
      try {
        const res = await fetch(url, { cache: 'no-store', credentials: 'omit' });
        const json = res.ok ? await res.json() : null;
        if (Array.isArray(json?.polozky)) { KATALOG = postav(json.polozky); return true; }
      } catch { /* PHP neběží nebo vrátilo text: zkusí se další zdroj */ }
    }
    return false;
  };
  const najdi = (druh, id) => KATALOG[druh].find((p) => p.id === id) || null;
  // 1 290 Kč s pevnými mezerami; bez ceny „cena bude doplněna“
  const cenaText = (p) => (p.cena ? `${String(p.cena).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0Kč` : CENA_CHYBI);
  const cenaRadek = (p) => (p.skladem ? cenaText(p) : 'Vyprodáno');
  const jmena = (druh) => {
    const n = KATALOG[druh].map((p) => esc(p.nazev));
    return n.length ? n.slice(0, 3).join(', ') + (n.length > 3 ? ' a další' : '') : 'Brzy v nabídce';
  };

  const body = dlg.querySelector('.bd-body');
  const title = dlg.querySelector('#es-title');
  const back = dlg.querySelector('.es-back');
  const foot = dlg.querySelector('.bd-foot');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const odstavce = (t) => t.split(/\n{2,}/).map((o) => `<p>${esc(o).replace(/\n/g, '<br>')}</p>`).join('');
  const SIPKA = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const voucherImg = (id, alt = '', extra = '') => `<img src="${IMG}vouchery/${id}.webp" width="1200" height="566" alt="${esc(alt)}"${extra}>`;
  // fotka produktu nebo parfému; bez fotky lahvička (nic se nesmí tvářit jako skutečná fotka)
  const produktImg = (p, alt = '', trida = '') => (p.foto
    ? `<img src="${IMG}eshop/${p.foto}" width="800" height="1000" alt="${esc(alt)}"${trida ? ` class="${trida}"` : ''}>`
    : `<span class="es-nofoto ${trida}">${FLASKA}</span>`);

  const dlazdice = (href, obr, trida, nazev, radek, zlaty, odkaz = '') => `<li><a class="bd-barber${odkaz}" href="${href}"><span class="bd-barber-pic ${trida}">${obr}</span><span class="bd-barber-name">${nazev}<small>${radek}</small><small class="bd-barber-ig">${zlaty}</small></span>${SIPKA}</a></li>`;
  const kategorie = (druh, nadpis, radek) => ({
    nadpis,
    zpet: '#eshop',
    html: `${KATALOG[druh].length
    ? `<ul class="bd-barbers">${KATALOG[druh].map((p) => dlazdice(`#eshop/${druh}/${p.id}`, produktImg(p), 'es-pic', esc(p.nazev), radek, cenaRadek(p), p.skladem ? '' : ' is-vyprodano')).join('')}</ul>
        <p class="es-note">Zatím jen osobní odběr v salonu. Zasílání zatím domlouváme.</p>`
    : '<p class="es-note">Nabídku právě připravujeme. Brzy tu bude.</p>'}`
  });

  const VIEWS = {
    chyba: () => ({
      nadpis: 'E-shop se <em>nenačetl</em>.',
      html: '<p class="es-note">Zkus to prosím za chvíli, nebo zavolej +420&nbsp;732&nbsp;165&nbsp;547.</p>'
    }),
    home: () => ({
      nadpis: 'Co si <em>odneseš</em>?',
      html: `<ul class="bd-barbers es-cats">
          ${dlazdice('#eshop/vouchery', voucherImg('blck-kngdm-zone-folie'), 'es-pic es-pic--ticket', 'Vouchery', jmena('vouchery'), 'V salonu nebo e-mailem')}
          ${dlazdice('#eshop/produkty', `<img src="${IMG}eshop/trojice.webp" width="421" height="421" alt="">`, 'es-pic', 'Produkty', jmena('produkty'), 'Osobní odběr v salonu')}
          ${dlazdice('#eshop/parfemy', FLASKA, 'es-pic es-pic--parfem', 'Parfémy', jmena('parfemy'), 'Osobní odběr v salonu')}
        </ul>
        <a class="bd-any" href="tel:+420732165547">Máš dotaz? Zavolej +420&nbsp;732&nbsp;165&nbsp;547</a>`
    }),
    vouchery: () => ({
      nadpis: 'Vyber <em>voucher</em>.',
      zpet: '#eshop',
      html: KATALOG.vouchery.length
        ? `<ul class="bd-barbers es-tickets">${KATALOG.vouchery.map((v) => `
          <li><a class="bd-barber es-ticket${v.skladem ? '' : ' is-vyprodano'}" href="#eshop/vouchery/${v.id}">${voucherImg(v.id)}<span class="es-ticket-row"><span class="bd-barber-name">${esc(v.nazev)}<small class="bd-barber-ig">${cenaRadek(v)}</small></span>${SIPKA}</span></a></li>`).join('')}
        </ul>
        <p class="es-note">Voucher si vyzvedneš v salonu, nebo ti ho pošleme e-mailem.</p>`
        : '<p class="es-note">Vouchery právě připravujeme. Brzy tu budou.</p>'
    }),
    produkty: () => kategorie('produkty', 'Péče <em>domů</em>.', 'Detail a video'),
    parfemy: () => kategorie('parfemy', 'Vůně <em>království</em>.', 'Detail'),
    voucher: (v) => ({
      nadpis: v.nazev === 'BLCK KNGDM ZONE' ? esc(v.nazev) : `<em>${esc(v.nazev)}</em>`, // kurzívní Z v Playfair vypadá jako jiný znak
      zpet: '#eshop/vouchery',
      html: `<div class="es-scratch" data-folie="${IMG}vouchery/${v.id}-folie.webp">
          ${voucherImg(v.id, `Voucher: ${v.nazev}. Obsahuje: ${v.sluzby.join(', ')}.`)}
          <canvas aria-hidden="true"></canvas>
        </div>
        <div class="es-scratch-bar">
          <p role="status">Setři zlato prstem nebo myší.</p>
          <button type="button" class="es-reveal">Odhalit hned</button>
        </div>
        <section class="es-sec">
          <h3>Co voucher zahrnuje</h3>
          <p>${esc(v.popis)}</p>
          <ul class="es-list">${v.sluzby.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="es-meta">${esc(v.meta ?? '')}</p>
        </section>
        <dl class="es-facts">
          <div><dt>Cena</dt><dd class="es-price">${cenaText(v)}</dd></div>
          ${v.skladem ? '' : '<div><dt>Dostupnost</dt><dd>Vyprodáno</dd></div>'}
          <div><dt>Převzetí</dt><dd>V salonu nebo e-mailem</dd></div>
          <div><dt>Platba</dt><dd>Předem převodem<small>Číslo účtu doplníme.</small></dd></div>
          <div><dt>Platnost a podmínky</dt><dd><span class="es-todo">doplní Marcus</span></dd></div>
        </dl>`,
      akce: { href: `#eshop/vouchery/${v.id}/objednat`, text: 'Objednat', nazev: v.nazev, cena: cenaText(v), vyprodano: !v.skladem }
    }),
    produkt: (druh, p) => ({
      nadpis: esc(p.nazev),
      zpet: `#eshop/${druh}`,
      html: `<div class="es-product${druh === 'produkty' || p.video ? '' : ' es-product--solo'}">
          <figure class="es-photo">${produktImg(p, p.alt || p.nazev)}</figure>${druh === 'produkty' || p.video ? `
          <figure class="es-video">
            <div class="es-video-frame">${p.video
    ? `<video controls playsinline preload="none"${p.foto ? ` poster="${IMG}eshop/${p.foto}"` : ''} src="${esc(p.video)}"></video>`
    : `${p.foto ? produktImg(p) : ''}<span class="es-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span><span class="es-video-badge">Video bude doplněno</span>`}
            </div>
            <figcaption>Video k produktu ${esc(p.nazev)}</figcaption>
          </figure>` : ''}
        </div>
        <section class="es-sec">
          <h3>${druh === 'parfemy' ? 'O parfému' : 'O produktu'}</h3>
          ${p.popis ? `<div class="es-popis">${odstavce(p.popis)}</div>` : `<p><span class="es-todo">Popis${druh === 'produkty' ? ', složení a velikost balení' : ''} doplní Marcus.</span></p>`}
        </section>
        <dl class="es-facts">
          <div><dt>Cena</dt><dd class="es-price">${cenaText(p)}</dd></div>
          ${p.skladem ? '' : '<div><dt>Dostupnost</dt><dd>Vyprodáno</dd></div>'}
          <div><dt>Převzetí</dt><dd>Osobní odběr v salonu<small>Zasílání zatím domlouváme.</small></dd></div>
          <div><dt>Platba</dt><dd>Předem převodem<small>Číslo účtu doplníme.</small></dd></div>
        </dl>`,
      akce: { href: `#eshop/${druh}/${p.id}/objednat`, text: 'Objednat', nazev: p.nazev, cena: cenaText(p), vyprodano: !p.skladem }
    }),
    objednat: (druh, polozka) => ({
      nadpis: 'Tvoje <em>objednávka</em>.',
      zpet: `#eshop/${druh}/${polozka.id}`,
      html: `<p class="es-mock"><b>Ukázka</b> Objednávka se nikam neodesílá.</p>
        <div class="es-item">${druh === 'vouchery' ? voucherImg(polozka.id) : produktImg(polozka, '', 'es-item-product')}<p><strong>${druh === 'vouchery' ? 'Voucher: ' : ''}${esc(polozka.nazev)}</strong><span>${cenaText(polozka)}</span></p></div>
        <form class="es-form" id="es-form" method="dialog">
          <fieldset>
            <legend>${druh === 'vouchery' ? 'Jak voucher převezmeš?' : 'Převzetí'}</legend>
            <div class="bd-services${PREVZETI[druh].length === 1 ? ' es-single' : ''}">${PREVZETI[druh].map(([hodnota, popis], i) => `
              <label class="bd-service"><input type="radio" name="prevzeti" value="${hodnota}"${i ? '' : ' checked'}><span class="bd-service-name">${hodnota}<small>${popis}</small></span></label>`).join('')}
            </div>
            <p class="es-note es-where">${druh !== 'vouchery' ? 'Zasílání zatím domlouváme.<br>' : ''}<span class="es-salon">${SALON}</span></p>
          </fieldset>
          <fieldset class="es-pay">
            <legend>Platba</legend>
            <p class="es-note es-where">Platba předem převodem, číslo účtu doplníme.</p>
          </fieldset>
          <div class="bd-fields">
            <label class="bd-field bd-wide"><span>Jméno</span><input name="jmeno" autocomplete="name" required></label>
            <label class="bd-field"><span>Telefon</span><input name="telefon" type="tel" inputmode="tel" autocomplete="tel" placeholder="+420" required></label>
            <label class="bd-field"><span>E-mail</span><input name="email" type="email" autocomplete="email" inputmode="email" required></label>
            <label class="bd-field bd-wide es-textarea"><span>Poznámka (nepovinné)</span><textarea name="poznamka" rows="2"></textarea></label>
          </div>
        </form>`,
      akce: { formular: 'es-form', text: 'Odeslat (ukázka)', nazev: polozka.nazev, cena: cenaText(polozka) }
    })
  };

  /* ---------- stírací voucher ---------- */
  function stiraciKarta(box) {
    const canvas = box.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const stav = box.nextElementSibling.querySelector('[role="status"]');
    const tlacitko = box.nextElementSibling.querySelector('.es-reveal');
    const SLOUPCE = 24, RADKY = 12;
    // zlaté pole na obrázku voucheru (podíl šířky a výšky), stejné jako PANEL v tools/vouchery.html
    const POLE = [190 / 2100, 506 / 990, 1520 / 2100, 300 / 990];
    const setreno = new Set();
    let posledni = null;
    const folie = new Image();
    const odhal = () => {
      box.classList.add('is-open');
      posledni = null;
      stav.textContent = 'Voucher je odhalený.';
      tlacitko.textContent = 'Zakrýt znovu';
    };
    const zakryj = () => {
      if (!folie.naturalWidth) return;
      canvas.width = folie.naturalWidth; canvas.height = folie.naturalHeight;
      ctx.drawImage(folie, 0, 0);
      setreno.clear();
      box.classList.add('is-ready');
      box.classList.remove('is-open');
      stav.textContent = 'Setři zlato prstem nebo myší.';
      tlacitko.textContent = 'Odhalit hned';
    };
    folie.addEventListener('load', zakryj);
    folie.src = box.dataset.folie;
    tlacitko.addEventListener('click', () => (box.classList.contains('is-open') ? zakryj() : odhal()));

    const bod = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * canvas.width, (e.clientY - r.top) / r.height * canvas.height]; };
    const setri = ([x1, y1], [x2, y2]) => {
      const r = canvas.width * .05;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round'; ctx.lineWidth = r * 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 + .1, y2); ctx.stroke();
      for (let i = 0; i < 10; i++) { // roztřepený okraj
        const t = Math.random(), a = Math.random() * 6.283;
        ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * t + Math.cos(a) * r, y1 + (y2 - y1) * t + Math.sin(a) * r, r * (.08 + Math.random() * .22), 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // kolik je setřeno, počítá mřížka: nečte pixely, takže funguje i po otevření ze souboru
      const kroku = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (r / 2)));
      const px = POLE[0] * canvas.width, py = POLE[1] * canvas.height, sw = POLE[2] * canvas.width / SLOUPCE, sh = POLE[3] * canvas.height / RADKY;
      for (let k = 0; k <= kroku; k++) {
        const x = x1 + (x2 - x1) * k / kroku, y = y1 + (y2 - y1) * k / kroku;
        for (let s = 0; s < SLOUPCE; s++) for (let q = 0; q < RADKY; q++) if (Math.hypot(px + (s + .5) * sw - x, py + (q + .5) * sh - y) < r) setreno.add(s * RADKY + q);
      }
      if (setreno.size > SLOUPCE * RADKY * .55) odhal();
    };
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* syntetická událost */ } posledni = bod(e); setri(posledni, posledni); });
    canvas.addEventListener('pointermove', (e) => { if (!posledni) return; const p = bod(e); const od = posledni; posledni = p; setri(od, p); });
    ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { posledni = null; }));
  }

  /* ---------- zobrazení podle adresy ---------- */
  const jeEshop = () => /^#eshop(\/|$)/.test(location.hash);
  const cesta = () => {
    const m = location.hash.match(/^#eshop(?:\/(vouchery|produkty|parfemy)(?:\/([\w-]+)(\/objednat)?)?)?$/);
    if (!m) return null;
    const [, druh, id, objednat] = m;
    if (!druh) return VIEWS.home();
    const polozka = id ? najdi(druh, id) : null;   // skrytá nebo neznámá položka = přehled kategorie
    if (!polozka) return VIEWS[druh]();
    if (objednat && polozka.skladem) return VIEWS.objednat(druh, polozka);   // vyprodané se objednat nedá
    return druh === 'vouchery' ? VIEWS.voucher(polozka) : VIEWS.produkt(druh, polozka);
  };

  const vykresli = (view) => {
    title.innerHTML = view.nadpis;
    back.hidden = !view.zpet;
    if (view.zpet) back.href = view.zpet;
    body.innerHTML = view.html;
    body.scrollTop = 0;
    const a = view.akce;
    foot.hidden = !a;
    if (a) {
      foot.innerHTML = `<div class="bd-summary"><strong>${esc(a.nazev)}</strong><span>${a.vyprodano ? 'Vyprodáno' : a.cena}</span></div>${a.vyprodano
        ? `<button type="button" class="button button--yellow bd-submit" disabled>Vyprodáno</button>`
        : a.formular
          ? `<button type="submit" form="${a.formular}" class="button button--yellow bd-submit">${a.text}${SIPKA}</button>`
          : `<a class="button button--yellow bd-submit" href="${a.href}">${a.text}${SIPKA}</a>`}`;
    }
    const karta = body.querySelector('.es-scratch');
    if (karta) stiraciKarta(karta);
    const form = body.querySelector('.es-form');
    if (form) {
      form.addEventListener('submit', (e) => { e.preventDefault(); hotovo(form, a.nazev, a.cena); });
      form.addEventListener('change', () => { form.querySelector('.es-salon').hidden = form.elements.prevzeti.value === 'E-mailem'; });
    }
  };

  // maketa potvrzení: data zůstanou jen v tomhle okně, nic se neodesílá ani neukládá
  const hotovo = (form, nazev, cena) => {
    const jmeno = form.elements.jmeno.value.trim();
    const prevzeti = form.elements.prevzeti.value;
    title.innerHTML = 'Takhle to <em>bude</em>.';
    back.hidden = true;
    foot.hidden = true;
    body.innerHTML = `<div class="bd-done"><img src="${IMG}emblem-gold.png" width="331" height="362" alt="">
      <h3>Díky, <em>${esc(jmeno) || 'králi'}</em>.</h3>
      <p class="bd-done-recap">${esc(nazev)} · ${prevzeti} · ${cena}</p>
      <p class="bd-done-text">Tohle je jen ukázka návrhu: nic se neodeslalo a objednávka nikde není uložená.</p>
      <a class="button button--outline" href="#eshop">Zpět do e-shopu</a></div>`;
    body.scrollTop = 0;
    title.focus({ preventScroll: true });
  };

  let otviral = null;
  let nacteno = null;   // katalog se načítá při otevření okna a po zavření zahodí: příště je čerstvý
  const sync = async () => {
    if (!jeEshop()) { if (dlg.open) dlg.close(); return; }
    nacteno ??= nactiKatalog();
    const ok = await nacteno;
    if (!jeEshop()) return;   // za tu chvíli se okno zavřelo
    const view = ok ? cesta() : VIEWS.chyba();
    if (!view) { if (dlg.open) dlg.close(); return; }
    vykresli(view);
    if (!dlg.open) {
      otviral = document.activeElement;
      dlg.showModal();
      document.documentElement.classList.add('dialog-open');
    }
    title.focus({ preventScroll: true });
  };
  window.addEventListener('hashchange', sync);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  dlg.addEventListener('close', () => {
    nacteno = null;
    document.documentElement.classList.remove('dialog-open');
    if (location.hash.startsWith('#eshop')) history.replaceState(null, '', location.pathname + location.search);
    otviral?.focus?.({ preventScroll: true });
  });
  sync();
})();
