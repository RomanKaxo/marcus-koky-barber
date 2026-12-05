/* E-shop (NÁVRH): vouchery a produkty v okně ve stejném vzoru jako výběr holiče. Nic nikam neodesílá.
   Adresy: #eshop · #eshop/vouchery[/polozka[/objednat]] · #eshop/produkty[/polozka[/objednat]] · #eshop/parfemy */
(() => {
  'use strict';
  const dlg = document.getElementById('eshop-dialog');
  if (!dlg || typeof dlg.showModal !== 'function') return;

  const CENA = 'cena bude doplněna';
  const SALON = 'Ponávka Tower, Bratislavská 201/14, Brno';
  const IMG = 'assets/img/';
  // Služby voucherů opsané z ceníku v index.html. Produkty zatím bez popisu: doplní Marcus.
  const KATALOG = {
    vouchery: {
      'klasicky-strih': { nazev: 'Klasický střih', pod: 'Voucher na klasický střih', sluzby: ['Konzultace', 'Mytí vlasů', 'Precizní střih podle přání', 'Závěrečný styling'], meta: '60 min · služba od 12 let' },
      kompletka: { nazev: 'Kompletka', pod: 'Klasický střih a vousy Hot Towel', sluzby: ['Mytí vlasů', 'Klasický střih', 'Kompletní úprava vousů s horkým ručníkem'], meta: '75 min' },
      'blck-kngdm-zone': { nazev: 'BLCK KNGDM ZONE', pod: 'Exkluzivní zážitek v našem království', sluzby: ['Kompletní péče o vlasy a vousy', 'Mytí vlasů', 'Pleťový peeling', 'Vyživující maska', 'Maximální relaxace'], meta: 'Prémiový servis pro ty, kteří si chtějí dopřát víc než jen střih.' }
    },
    produkty: {
      'matte-clay': { nazev: 'Matte clay', foto: 'clay', alt: 'Matte clay: černá dóza se zlatou etiketou', video: '' },
      'beard-oil': { nazev: 'Beard oil', foto: 'oil', alt: 'Beard oil: tmavá lahvička s kapátkem', video: '' },
      'bylinny-sampon-s-uhlim': { nazev: 'Bylinný šampon s uhlím', foto: 'sampon', alt: 'Bylinný šampon s uhlím: černá lahev se zlatými linkami', video: '' }
    },
    // Parfémy: Marcus 5. 12. chce samostatnou rubriku; konkrétní parfémy a ceny doplní on.
    parfemy: {}
  };
  const PREVZETI = {
    vouchery: [['V salonu', 'Vyzvednu osobně'], ['E-mailem', 'Pošlete mi ho']],
    produkty: [['Osobní odběr', 'Vyzvednu v salonu']]
  };

  const body = dlg.querySelector('.bd-body');
  const title = dlg.querySelector('#es-title');
  const back = dlg.querySelector('.es-back');
  const foot = dlg.querySelector('.bd-foot');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SIPKA = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const voucherImg = (id, alt = '', extra = '') => `<img src="${IMG}vouchery/${id}.webp" width="1200" height="566" alt="${esc(alt)}"${extra}>`;
  const produktImg = (p, alt = '', extra = '') => `<img src="${IMG}eshop/${p.foto}.webp" width="800" height="1000" alt="${esc(alt)}"${extra}>`;

  const dlazdice = (href, obr, trida, nazev, radek, zlaty) => `<li><a class="bd-barber" href="${href}"><span class="bd-barber-pic ${trida}">${obr}</span><span class="bd-barber-name">${nazev}<small>${radek}</small><small class="bd-barber-ig">${zlaty}</small></span>${SIPKA}</a></li>`;

  const VIEWS = {
    home: () => ({
      nadpis: 'Co si <em>odneseš</em>?',
      html: `<ul class="bd-barbers es-cats">
          ${dlazdice('#eshop/vouchery', voucherImg('blck-kngdm-zone-folie'), 'es-pic es-pic--ticket', 'Vouchery', 'Klasický střih, Kompletka, BLCK KNGDM ZONE', 'V salonu nebo e-mailem')}
          ${dlazdice('#eshop/produkty', `<img src="${IMG}eshop/trojice.webp" width="421" height="421" alt="">`, 'es-pic', 'Produkty', 'Matte clay, Beard oil, Bylinný šampon s uhlím', 'Osobní odběr v salonu')}
          ${dlazdice('#eshop/parfemy', `<svg viewBox="0 0 64 64" style="width:62%;height:auto;margin:auto;color:#d4af37" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="22" y="8" width="20" height="8" rx="2"/><path d="M28 16v6M36 16v6"/><rect x="14" y="22" width="36" height="34" rx="6"/><path d="M22 34h20"/></svg>`, 'es-pic es-pic--parfem', 'Parfémy', 'Nabídku doplní Marcus', 'Osobní odběr v salonu')}
        </ul>
        <a class="bd-any" href="tel:+420732165547">Máš dotaz? Zavolej +420&nbsp;732&nbsp;165&nbsp;547</a>`
    }),
    vouchery: () => ({
      nadpis: 'Vyber <em>voucher</em>.',
      zpet: '#eshop',
      html: `<ul class="bd-barbers es-tickets">${Object.entries(KATALOG.vouchery).map(([id, v]) => `
          <li><a class="bd-barber es-ticket" href="#eshop/vouchery/${id}">${voucherImg(id)}<span class="es-ticket-row"><span class="bd-barber-name">${v.nazev}<small class="bd-barber-ig">${CENA}</small></span>${SIPKA}</span></a></li>`).join('')}
        </ul>
        <p class="es-note">Voucher si vyzvedneš v salonu, nebo ti ho pošleme e-mailem.</p>`
    }),
    produkty: () => ({
      nadpis: 'Péče <em>domů</em>.',
      zpet: '#eshop',
      html: `<ul class="bd-barbers">${Object.entries(KATALOG.produkty).map(([id, p]) => dlazdice(`#eshop/produkty/${id}`, produktImg(p), 'es-pic', p.nazev, 'Detail a video', CENA)).join('')}</ul>
        <p class="es-note">Zatím jen osobní odběr v salonu. Zasílání zatím domlouváme.</p>`
    }),
    parfemy: () => ({
      nadpis: 'Vůně <em>království</em>.',
      zpet: '#eshop',
      html: `<p class="es-note"><span class="es-todo">Parfémy, fotky a ceny doplní Marcus. Rubrika je připravená, stačí přidat položky.</span></p>
        <p class="es-note">Zatím jen osobní odběr v salonu.</p>`
    }),
    voucher: (id, v) => ({
      nadpis: v.nazev === 'BLCK KNGDM ZONE' ? v.nazev : `<em>${v.nazev}</em>`, // kurzívní Z v Playfair vypadá jako jiný znak
      zpet: '#eshop/vouchery',
      html: `<div class="es-scratch" data-folie="${IMG}vouchery/${id}-folie.webp">
          ${voucherImg(id, `Voucher: ${v.nazev}. Obsahuje: ${v.sluzby.join(', ')}.`)}
          <canvas aria-hidden="true"></canvas>
        </div>
        <div class="es-scratch-bar">
          <p role="status">Setři zlato prstem nebo myší.</p>
          <button type="button" class="es-reveal">Odhalit hned</button>
        </div>
        <section class="es-sec">
          <h3>Co voucher zahrnuje</h3>
          <p>${v.pod}</p>
          <ul class="es-list">${v.sluzby.map((s) => `<li>${s}</li>`).join('')}</ul>
          <p class="es-meta">${v.meta}</p>
        </section>
        <dl class="es-facts">
          <div><dt>Cena</dt><dd class="es-price">${CENA}</dd></div>
          <div><dt>Převzetí</dt><dd>V salonu nebo e-mailem</dd></div>
          <div><dt>Platba</dt><dd>Předem převodem<small>Číslo účtu doplníme.</small></dd></div>
          <div><dt>Platnost a podmínky</dt><dd><span class="es-todo">doplní Marcus</span></dd></div>
        </dl>`,
      akce: { href: `#eshop/vouchery/${id}/objednat`, text: 'Objednat', nazev: v.nazev }
    }),
    produkt: (id, p) => ({
      nadpis: p.nazev,
      zpet: '#eshop/produkty',
      html: `<div class="es-product">
          <figure class="es-photo">${produktImg(p, p.alt)}</figure>
          <figure class="es-video">
            <div class="es-video-frame">${p.video
    ? `<video controls playsinline preload="none" poster="${IMG}eshop/${p.foto}.webp" src="${p.video}"></video>`
    : `${produktImg(p)}<span class="es-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span><span class="es-video-badge">Video bude doplněno</span>`}
            </div>
            <figcaption>Video k produktu ${p.nazev}</figcaption>
          </figure>
        </div>
        <section class="es-sec">
          <h3>O produktu</h3>
          <p><span class="es-todo">Popis, složení a velikost balení doplní Marcus.</span></p>
        </section>
        <dl class="es-facts">
          <div><dt>Cena</dt><dd class="es-price">${CENA}</dd></div>
          <div><dt>Převzetí</dt><dd>Osobní odběr v salonu<small>Zasílání zatím domlouváme.</small></dd></div>
          <div><dt>Platba</dt><dd>Předem převodem<small>Číslo účtu doplníme.</small></dd></div>
        </dl>`,
      akce: { href: `#eshop/produkty/${id}/objednat`, text: 'Objednat', nazev: p.nazev }
    }),
    objednat: (id, polozka, druh) => ({
      nadpis: 'Tvoje <em>objednávka</em>.',
      zpet: `#eshop/${druh}/${id}`,
      html: `<p class="es-mock"><b>Ukázka</b> Objednávka se nikam neodesílá.</p>
        <div class="es-item">${druh === 'vouchery' ? voucherImg(id) : produktImg(polozka, '', ' class="es-item-product"')}<p><strong>${druh === 'vouchery' ? 'Voucher: ' : ''}${polozka.nazev}</strong><span>${CENA}</span></p></div>
        <form class="es-form" id="es-form" method="dialog">
          <fieldset>
            <legend>${druh === 'vouchery' ? 'Jak voucher převezmeš?' : 'Převzetí'}</legend>
            <div class="bd-services${PREVZETI[druh].length === 1 ? ' es-single' : ''}">${PREVZETI[druh].map(([hodnota, popis], i) => `
              <label class="bd-service"><input type="radio" name="prevzeti" value="${hodnota}"${i ? '' : ' checked'}><span class="bd-service-name">${hodnota}<small>${popis}</small></span></label>`).join('')}
            </div>
            <p class="es-note es-where">${druh === 'produkty' ? 'Zasílání zatím domlouváme.<br>' : ''}<span class="es-salon">${SALON}</span></p>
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
      akce: { formular: 'es-form', text: 'Odeslat (ukázka)', nazev: polozka.nazev }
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
  const cesta = () => {
    const m = location.hash.match(/^#eshop(?:\/(vouchery|produkty|parfemy)(?:\/([\w-]+)(\/objednat)?)?)?$/);
    if (!m) return null;
    const [, druh, id, objednat] = m;
    if (!druh) return VIEWS.home();
    if (!id || druh === 'parfemy') return VIEWS[druh]();
    const polozka = Object.hasOwn(KATALOG[druh], id) ? KATALOG[druh][id] : null;
    if (!polozka) return VIEWS[druh]();
    if (objednat) return VIEWS.objednat(id, polozka, druh);
    return druh === 'vouchery' ? VIEWS.voucher(id, polozka) : VIEWS.produkt(id, polozka);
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
      foot.innerHTML = `<div class="bd-summary"><strong>${a.nazev}</strong><span>${CENA}</span></div>${a.formular
        ? `<button type="submit" form="${a.formular}" class="button button--yellow bd-submit">${a.text}${SIPKA}</button>`
        : `<a class="button button--yellow bd-submit" href="${a.href}">${a.text}${SIPKA}</a>`}`;
    }
    const karta = body.querySelector('.es-scratch');
    if (karta) stiraciKarta(karta);
    const form = body.querySelector('.es-form');
    if (form) {
      form.addEventListener('submit', (e) => { e.preventDefault(); hotovo(form, a.nazev); });
      form.addEventListener('change', () => { form.querySelector('.es-salon').hidden = form.elements.prevzeti.value === 'E-mailem'; });
    }
  };

  // maketa potvrzení: data zůstanou jen v tomhle okně, nic se neodesílá ani neukládá
  const hotovo = (form, nazev) => {
    const jmeno = form.elements.jmeno.value.trim();
    const prevzeti = form.elements.prevzeti.value;
    title.innerHTML = 'Takhle to <em>bude</em>.';
    back.hidden = true;
    foot.hidden = true;
    body.innerHTML = `<div class="bd-done"><img src="${IMG}emblem-gold.png" width="331" height="362" alt="">
      <h3>Díky, <em>${esc(jmeno) || 'králi'}</em>.</h3>
      <p class="bd-done-recap">${nazev} · ${prevzeti} · ${CENA}</p>
      <p class="bd-done-text">Tohle je jen ukázka návrhu: nic se neodeslalo a objednávka nikde není uložená.</p>
      <a class="button button--outline" href="#eshop">Zpět do e-shopu</a></div>`;
    body.scrollTop = 0;
    title.focus({ preventScroll: true });
  };

  let otviral = null;
  const sync = () => {
    const view = cesta();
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
    document.documentElement.classList.remove('dialog-open');
    if (location.hash.startsWith('#eshop')) history.replaceState(null, '', location.pathname + location.search);
    otviral?.focus?.({ preventScroll: true });
  });
  sync();
})();
