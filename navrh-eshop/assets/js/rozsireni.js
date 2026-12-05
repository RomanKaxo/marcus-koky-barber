/* Rozšíření webu: rezervační okno s formulářem, vyskočení na mobilu, počítání cen, pás s ikonami. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Anglická verze (/en/): texty podle <html lang>, API leží o složku výš.
  const EN = document.documentElement.lang === 'en';
  const t = (cs, en) => (EN ? en : cs);
  const CUR = t('Kč', 'CZK');
  const ENDPOINT = `${EN ? '../' : ''}api/rezervace.php`;
  const NL_ENDPOINT = `${EN ? '../' : ''}api/newsletter.php`;
  // Na náhledu (GitHub Pages, lokální soubor) není PHP: formulář jen předvede úspěch, nic neodešle.
  const DEMO = /github\.io$/.test(location.hostname) || location.protocol === 'file:';
  // Sleva z newsletteru: procento určuje server (config sleva_procent) při ověření odkazu.
  // Tahle hodnota je jen pro ukázku na GitHub Pages, kde PHP neběží.
  const DEMO_DISCOUNT = 5;
  const NL_TOKEN = new URLSearchParams(location.search).get('nl') || '';

  /* ---------- rezervační okno ---------- */
  // Názvy „experience“ podle Marcuse (2. 12.): [název, cena, popis]. Ceny musí sedět s ceníkem v index.html.
  const SERVICES = [
    { tab: 'První návštěva', items: [['Klasický střih', 499, 'první návštěva'], ['Střih + vousy HOT TOWEL', 799, 'první návštěva']] },
    { tab: 'THE CUT EXPERIENCE', items: [['Klasický střih', 640, 'od 12 let'], ['Střih strojkem', 490, ''], ['Střih dlouhých vlasů', 750, '']] },
    { tab: 'THE BEARD EXPERIENCE', items: [['Vousy strojkem', 420, ''], ['Vousy Hot Towel', 560, ''], ['Barvení vousů', 220, '']] },
    { tab: 'THE COMBO EXPERIENCE', items: [['Klasický střih & Vousy Hot Towel', 1120, ''], ['Střih strojkem & Vousy strojkem', 950, ''], ['Střih strojkem & Vousy Hot Towel', 1020, ''], ['Klasický střih & Vousy strojkem', 1020, '']] },
    { tab: 'SPECIAL EXPERIENCE', items: [['Dětský střih', 390, ''], ['BLCK KNGDM ZONE', 1390, 'prémiový relaxační zážitek']] },
    { tab: '14denní restart', items: [['Klasický střih', 499, 'návrat do 14 dnů'], ['Střih + vousy HOT TOWEL', 849, 'návrat do 14 dnů']] },
    { tab: 'Junior ceník', items: [['Klasický střih', 520, ''], ['Střih strojkem', 430, ''], ['Vousy strojkem', 350, ''], ['Vousy Hot Towel', 420, ''], ['Klasický střih & Vousy Hot Towel', 890, ''], ['Střih strojkem & Vousy strojkem', 750, ''], ['Střih strojkem & Vousy Hot Towel', 800, ''], ['Klasický střih & Vousy strojkem', 820, '']] },
  ];
  // Anglické popisky pro okno na /en/. Hodnota odeslaná Marcusovi zůstává česky (value), anglicky je jen to, co klient vidí.
  const EN_TEXT = {
    'První návštěva': 'FIRST VISIT', '14denní restart': '14-DAY RESTART', 'Junior ceník': 'JUNIOR PRICE LIST',
    'Klasický střih': 'Classic cut', 'od 12 let': 'from 12 years', 'Střih strojkem': 'Clipper cut', 'Střih dlouhých vlasů': 'Long hair cut', 'Vousy strojkem': 'Beard clipper trim', 'Vousy Hot Towel': 'Beard Hot Towel', 'Barvení vousů': 'Beard colour', 'Klasický střih & Vousy Hot Towel': 'Classic cut & Beard Hot Towel', 'Střih strojkem & Vousy strojkem': 'Clipper cut & Beard clipper trim', 'Střih strojkem & Vousy Hot Towel': 'Clipper cut & Beard Hot Towel', 'Klasický střih & Vousy strojkem': 'Classic cut & Beard clipper trim', 'Dětský střih': 'Kids cut', 'Střih + vousy HOT TOWEL': 'Cut + HOT TOWEL beard',
    'první návštěva': 'first visit', 'návrat do 14 dnů': 'return within 14 days',
    'klasický střih, od 12 let': 'classic cut, from 12 years', 'klasický střih': 'classic cut', 'střih strojkem': 'clipper cut',
    'střih dlouhých vlasů': 'long hair cut', 'úprava vousů strojkem': 'clipper beard trim', 'úprava vousů HOT TOWEL': 'HOT TOWEL beard trim',
    'barvení vousů': 'beard colouring', 'klasický střih + vousy HOT TOWEL': 'classic cut + HOT TOWEL beard',
    'střih strojkem + vousy strojkem': 'clipper cut + clipper beard trim', 'střih strojkem + vousy HOT TOWEL': 'clipper cut + HOT TOWEL beard',
    'klasický střih + vousy strojkem': 'classic cut + clipper beard trim', 'dětský střih': "kids' cut",
    'prémiový relaxační zážitek': 'premium relaxation experience',
  };
  const tr = (text) => (EN && EN_TEXT[text]) || text;
  // otevírací doba: Po 14–20, Út–Pá 9–20, víkend dle domluvy
  const OPEN = { 1: [14, 20], 2: [9, 20], 3: [9, 20], 4: [9, 20], 5: [9, 20] };

  const dialog = document.getElementById('booking-dialog');
  if (dialog && typeof dialog.showModal === 'function') {
    const form = dialog.querySelector('#bd-form');
    const done = dialog.querySelector('.bd-done');
    const errorBox = dialog.querySelector('.bd-error');
    const submit = dialog.querySelector('.bd-submit');
    const daysBox = dialog.querySelector('#bd-days');
    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const fmtWd = new Intl.DateTimeFormat(t('cs-CZ', 'en-GB'), { weekday: 'short' });
    const fmtLong = new Intl.DateTimeFormat(t('cs-CZ', 'en-GB'), EN ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'long', day: 'numeric', month: 'numeric' });
    const fmtMon = new Intl.DateTimeFormat('en-GB', { month: 'short' });
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let opener = null;

    // 1 — služby (jeden výběr se skupinami)
    const serviceSelect = dialog.querySelector('#bd-service');
    serviceSelect.insertAdjacentHTML('beforeend', SERVICES.map((g) => `<optgroup label="${esc(tr(g.tab))}" data-tab="${esc(g.tab)}">${g.items.map(([name, price, sub]) => {
      // popis u „experience“ názvů jde i do hodnoty, ať holič v rezervaci vidí, o jakou službu jde
      const exp = g.tab.endsWith('EXPERIENCE') || g.tab === 'Junior ceník';
      const value = `${g.tab.endsWith('EXPERIENCE') ? '' : g.tab + ': '}${name}${sub && exp ? ` (${sub})` : ''} · ${price} Kč`;
      return `<option value="${esc(value)}" data-name="${esc(tr(name))}" data-price="${price}">${esc(tr(name))}${sub && exp ? ` – ${esc(tr(sub))}` : ''} · ${price} ${CUR}</option>`;
    }).join('')}</optgroup>`).join(''));
    let selected = null; // {value, name, price}
    const syncService = () => {
      const o = serviceSelect.selectedOptions[0];
      selected = o && o.value ? { value: o.value, name: o.dataset.name, price: o.dataset.price } : null;
    };

    // 2 — dny a časy
    const renderDays = () => {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const now = new Date();
      const out = [];
      for (let i = 0; i < 14; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i);
        const r = OPEN[d.getDay()];
        const closedToday = i === 0 && (!r || now.getHours() >= r[1] - 1);
        const disabled = !r || closedToday;
        const label = i === 0 ? t('Dnes', 'Today') : i === 1 ? t('Zítra', 'Tomorrow') : fmtWd.format(d).replace('.', '');
        out.push(`<label class="bd-day${disabled ? ' is-off' : ''}"><input type="radio" name="den" value="${iso(d)}" ${disabled ? 'disabled' : ''}>
          <span>${label}</span><b>${d.getDate()}${EN ? '' : '.'}</b><small>${EN ? fmtMon.format(d) : `${d.getMonth() + 1}.`}</small></label>`);
      }
      daysBox.innerHTML = out.join('');
    };
    const timeSelect = dialog.querySelector('#bd-time');
    const renderTimes = () => {
      const val = form.querySelector('input[name="den"]:checked')?.value;
      const prev = timeSelect.value;
      if (!val) { timeSelect.innerHTML = `<option value="">${t('Nejdřív vyber den', 'Choose a day first')}</option>`; timeSelect.disabled = true; return; }
      const [y, m, d] = val.split('-').map(Number);
      const r = OPEN[new Date(y, m - 1, d).getDay()];
      const now = new Date();
      const opts = [`<option value="">${t('Vyber čas…', 'Choose a time…')}</option>`];
      for (let t = r[0] * 60; t < r[1] * 60; t += 30) {
        const label = `${Math.floor(t / 60)}:${pad(t % 60)}`;
        if (new Date(y, m - 1, d, Math.floor(t / 60), t % 60) - now < 60 * 60 * 1000) continue; // nejdřív za hodinu
        opts.push(`<option ${label === prev ? 'selected' : ''}>${label}</option>`);
      }
      timeSelect.innerHTML = opts.join('');
      timeSelect.disabled = false;
    };

    // souhrn dole
    const sumService = dialog.querySelector('#bd-sum-service');
    const sumWhen = dialog.querySelector('#bd-sum-when');
    const sumPrice = dialog.querySelector('#bd-sum-price');
    const summary = () => {
      const den = form.querySelector('input[name="den"]:checked')?.value;
      const cas = timeSelect.value;
      sumService.textContent = selected ? selected.name : t('Vyber službu', 'Choose a service');
      const disc = discount && selected && discountApplies(selected.value);
      sumPrice.innerHTML = !selected ? '' : disc
        ? `<s>${esc(selected.price)} ${CUR}</s> ${discountPrice(Number(selected.price))} ${CUR}`
        : `${esc(selected.price)} ${CUR}`;
      if (discountNote) discountNote.hidden = !(discount && selected && !disc);
      if (den) { const [y, m, d] = den.split('-').map(Number); sumWhen.textContent = `${fmtLong.format(new Date(y, m - 1, d))}${cas ? ` ${t('v', 'at')} ${cas}` : t(', vyber čas', ', choose a time')}`; }
      else sumWhen.textContent = t('a den', 'and a day');
    };

    // sleva z newsletteru (?nl=<podepsaný token kampaně>), ověřuje ji server
    let discount = null; // {token, pct}
    const discountApplies = (value) => !/^(První návštěva|14denní restart):/.test(value);
    const discountPrice = (price) => Math.round((price * (100 - discount.pct)) / 100);
    const badge = dialog.querySelector('#bd-discount');
    const discountNote = dialog.querySelector('#bd-discount-note');
    const setDiscount = (d) => {
      discount = d;
      form.elements.nl.value = d ? d.token : '';
      badge.hidden = !d;
      if (d) badge.querySelector('b').textContent = t(`Sleva ${d.pct} % z newsletteru`, `${d.pct}% newsletter discount`);
      dialog.classList.toggle('has-discount', !!d);
      summary();
    };

    // 0 — výběr holiče: Elos má vlastní rezervační systém, ostatní jdou do formuláře
    const pick = dialog.querySelector('#bd-pick');
    const who = dialog.querySelector('#bd-who');
    const showForm = (holic) => {
      form.elements.holic.value = holic;
      who.querySelector('b').textContent = holic;
      who.hidden = false;
      pick.hidden = true; form.hidden = false; done.hidden = true;
      dialog.setAttribute('aria-labelledby', 'bd-title');
    };
    const showPick = () => {
      pick.hidden = false; form.hidden = true; done.hidden = true;
      dialog.setAttribute('aria-labelledby', 'bd-pick-title');
      pick.querySelector('.bd-barber')?.focus({ preventScroll: true });
    };
    pick.addEventListener('click', (e) => {
      const b = e.target.closest('[data-holic]');
      if (b) { showForm(b.dataset.holic); dialog.querySelector('#bd-service').focus({ preventScroll: true }); return; }
      if (e.target.closest('[data-elos], [data-system]')) dialog.close();
    });
    who.querySelector('button').addEventListener('click', showPick);

    // položka s konkrétním holičem jde rovnou do jeho rezervačního systému (Marcus 30. 11.)
    const SYSTEM = { Marcus: 'https://local.termino.eu/embed/marcus-koky-barber', Michal: 'https://local.termino.eu/embed/marcus-koky-barber', Elos: 'https://eloshair.reservio.com/services' };
    const open = (trigger, service) => {
      if (dialog.open) return;
      const direct = SYSTEM[trigger?.dataset?.barber];
      if (direct) { window.open(direct, '_blank', 'noopener'); return; }
      opener = trigger || null;
      renderDays(); renderTimes();
      const price = trigger?.dataset?.price;
      if (price) {
        // položka z ceníku: vyber stejnou službu (podle ceny a skupiny) v rezervačním okně
        const tab = trigger.dataset.tab;
        const group = (o) => o.parentElement?.dataset.tab || '';
        const opts = [...serviceSelect.options].filter((x) => x.dataset.price === price);
        const SPECIAL = ['První návštěva', '14denní restart', 'Junior ceník'];
        const special = SPECIAL.includes(tab);
        const o = opts.find((x) => special ? group(x) === tab : !SPECIAL.includes(group(x))) || opts[0];
        if (o) serviceSelect.value = o.value;
      } else if (service) {
        const o = [...serviceSelect.options].find((x) => x.value.startsWith('První návštěva: Klasický střih'));
        if (o) serviceSelect.value = o.value;
      }
      syncService();
      summary();
      dialog.showModal();
      if (trigger?.dataset?.barber) showForm(trigger.dataset.barber); else showPick();
      document.documentElement.classList.add('dialog-open');
      try { sessionStorage.setItem('mkb-popup', '1'); } catch { /* bez úložiště */ }
    };
    dialog.addEventListener('close', () => { document.documentElement.classList.remove('dialog-open'); opener?.focus?.(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
    // položky ceníku (role=button) jdou otevřít i klávesou Enter / mezerníkem
    document.addEventListener('keydown', (e) => {
      const li = e.target.closest?.('li[data-booking]');
      if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(li, null); }
    });
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-booking]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      open(link, link.dataset.service);
    });
    let seen = false;
    try { seen = sessionStorage.getItem('mkb-popup') === '1'; } catch { /* bez úložiště */ }
    // odkaz z newsletteru (…/#rezervace, …/?nl=TOKEN#rezervace) otevře okno rovnou
    const bookingHash = () => location.hash === '#rezervace' || location.hash === '#rezervovat';
    window.addEventListener('hashchange', () => { if (bookingHash()) open(null); });
    if (NL_TOKEN) {
      (async () => {
        if (DEMO) setDiscount({ token: NL_TOKEN, pct: DEMO_DISCOUNT });
        else {
          try {
            const res = await fetch(`${NL_ENDPOINT}?a=sleva&nl=${encodeURIComponent(NL_TOKEN)}`, { headers: { Accept: 'application/json' } });
            const json = await res.json().catch(() => ({}));
            if (res.ok && json.ok) setDiscount({ token: NL_TOKEN, pct: Number(json.procento) });
          } catch { /* bez slevy */ }
        }
        open(null);
      })();
    } else if (bookingHash()) open(null);
    else if (!seen && !location.hash) welcome();

    // uvítací okno: jednou za návštěvu (sessionStorage), tlačítko Rezervovat z něj otevře rezervační okno
    function welcome() {
      const wl = document.getElementById('welcome');
      if (!wl) return;
      wl.addEventListener('click', (e) => {
        if (e.target === wl || e.target.closest('[data-close]') || e.target.closest('[data-booking]')) wl.close();
      });
      wl.addEventListener('close', () => document.documentElement.classList.remove('dialog-open'));
      window.setTimeout(() => {
        if (document.querySelector('dialog[open]') || document.documentElement.classList.contains('menu-open')) return;
        wl.showModal();
        document.documentElement.classList.add('dialog-open');
        try { sessionStorage.setItem('mkb-popup', '1'); } catch { /* bez úložiště */ }
      }, 900);
    }

    // validace
    const rules = {
      jmeno: (v) => v.trim().length >= 2,
      telefon: (v) => v.replace(/\D/g, '').length >= 9,
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    };
    const checkField = (name, show) => {
      const input = form.elements[name];
      const ok = rules[name](input.value);
      const field = input.closest('.bd-field');
      if (show || field.classList.contains('is-invalid')) {
        field.classList.toggle('is-invalid', !ok);
        field.querySelector('small').hidden = ok;
        input.setAttribute('aria-invalid', String(!ok));
      }
      return ok;
    };
    const flag = (key, ok) => { dialog.querySelector(`.bd-error-msg[data-for="${key}"]`).hidden = ok; return ok; };
    form.addEventListener('input', (e) => { if (rules[e.target.name]) checkField(e.target.name, false); });
    form.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'sluzba') { syncService(); flag('sluzba', !!selected); }
      if (t.name === 'den') renderTimes();
      if (t.name === 'cas') flag('den', true);
      summary();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.hidden = true;
      const okService = flag('sluzba', !!selected);
      const okDay = flag('den', !!form.querySelector('input[name="den"]:checked') && !!timeSelect.value);
      const okFields = Object.keys(rules).map((n) => checkField(n, true)).every(Boolean);
      if (!(okService && okDay && okFields )) {
        const first = !okService ? dialog.querySelector('#bd-s1') : !okDay ? dialog.querySelector('#bd-s2') : form.querySelector('[aria-invalid="true"]');
        first.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'center' });
        if (first.focus && first.tagName !== 'H3') first.focus({ preventScroll: true });
        return;
      }
      const data = new FormData(form);
      data.set('sluzba', selected.value);
      // Marcus má vědět, že klient přišel z anglické verze (odpovídat anglicky)
      if (EN) data.set('poznamka', `[Klient z anglické verze webu] ${data.get('poznamka') || ''}`.trim());
      submit.disabled = true; submit.classList.add('is-loading');
      try {
        let json = null;
        if (DEMO) await new Promise((r) => setTimeout(r, 700));
        else {
          const res = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          json = await res.json().catch(() => ({}));
          if (!res.ok || !json.ok) throw new Error(EN ? 'Sending failed.' : json.error || 'Odeslání se nepovedlo.');
          if (data.get('novinky')) subscribe(data.get('email'), 'rezervace').catch(() => { /* rezervace je hlavní, odběr jen navíc */ });
        }
        dialog.querySelector('.bd-done-name').textContent = form.elements.jmeno.value.trim().split(/\s+/)[0] || t('králi', 'king');
        dialog.querySelector(".bd-done-recap").textContent = `${data.get("holic") && data.get("holic") !== "Je mi to jedno" ? data.get("holic") + " · " : ""}${sumService.textContent} · ${sumWhen.textContent}`;
        const discLine = discount && selected && discountApplies(selected.value)
          ? t(` Sleva ${discount.pct} % z newsletteru: ${discountPrice(Number(selected.price))} Kč místo ${selected.price} Kč.`, ` ${discount.pct}% newsletter discount: ${discountPrice(Number(selected.price))} CZK instead of ${selected.price} CZK.`) : '';
        dialog.querySelector('.bd-done-recap').textContent += discLine && (DEMO || json?.sleva) ? ` ·${discLine}` : '';
        if (DEMO) dialog.querySelector('.bd-done-text').textContent = t('Ukázka: na tomhle náhledu se rezervace neodesílá. Na ostrém webu dorazí Marcusovi e-mailem a tobě potvrzení.', 'Preview: on this demo the booking is not sent. On the live site Marcus receives it by e-mail and you get a confirmation.');
        else if (discount && json?.sleva === false && selected && discountApplies(selected.value)) dialog.querySelector('.bd-done-text').textContent = t('Rezervace dorazila, ale slevový odkaz už neplatí, takže sleva se neuplatní. Termín ti potvrdím telefonem nebo e-mailem.', "Your booking has arrived, but the discount link is no longer valid, so the discount won't apply. I'll confirm your appointment by phone or e-mail.");
        else if (data.get('novinky')) dialog.querySelector('.bd-done-text').textContent = t('Rezervace dorazila. Ozvu se a termín potvrdím. K novinkám se přihlásíš odkazem, který ti právě přišel e-mailem.', "Your booking has arrived. I'll get back to you and confirm the appointment. To join the news, use the link we've just sent you by e-mail.");
        form.hidden = true; done.hidden = false;
        form.reset(); selected = null; renderTimes();
        if (discount) form.elements.nl.value = discount.token;   // reset smaže skryté pole, sleva platí dál
        done.querySelector('button').focus();
      } catch (err) {
        errorBox.textContent = `${err.message} ${t('Zavolej prosím na', 'Please call')} +420 732 165 547.`;
        errorBox.hidden = false;
      } finally {
        submit.disabled = false; submit.classList.remove('is-loading');
      }
    });
  }

  /* ---------- newsletter: přihlášení k odběru (double opt-in) ---------- */
  async function subscribe(email, source) {
    const body = new FormData();
    body.set('a', 'prihlasit'); body.set('email', email); body.set('souhlas', '1'); body.set('zdroj', source);
    const res = await fetch(NL_ENDPOINT, { method: 'POST', body, headers: { Accept: 'application/json' } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) throw new Error(EN ? 'Subscription failed. Please try again later.' : json.error || 'Přihlášení se nepovedlo.');
  }
  // stejné chování pro okno #novinky i panel vedle mapy v kontaktu
  document.querySelectorAll('.nl-form').forEach((nlForm) => {
    const msg = nlForm.querySelector('.nl-msg');
    const btn = nlForm.querySelector('.nl-submit');
    const email = nlForm.elements.email;
    if (DEMO) { const demo = nlForm.closest('.nl-dialog, .nl-panel, .nl-band')?.querySelector('.nl-demo'); if (demo) demo.hidden = false; }
    const say = (text, ok) => { msg.textContent = text; msg.className = `nl-msg ${ok ? 'is-ok' : 'is-err'}`; };
    email.addEventListener('input', () => email.removeAttribute('aria-invalid'));
    nlForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        email.setAttribute('aria-invalid', 'true'); email.focus(); say(t('Zadej platný e-mail.', 'Enter a valid e-mail.'), false); return;
      }
      if (!nlForm.elements.souhlas.checked) { nlForm.elements.souhlas.focus(); say(t('Zaškrtni prosím souhlas se zasíláním.', 'Please tick the consent to receiving e-mails.'), false); return; }
      if (nlForm.elements.web.value) return;
      btn.disabled = true; btn.classList.add('is-loading'); msg.textContent = '';
      try {
        if (DEMO) await new Promise((r) => setTimeout(r, 600));
        else await subscribe(email.value.trim(), 'web');
        say(DEMO ? t('Ukázka: na tomhle náhledu se nic neodesílá. Na ostrém webu ti teď přijde e-mail s odkazem k potvrzení.', "Preview: nothing is sent from this demo. On the live site you'd now get an e-mail with a confirmation link.")
          : t('Skoro hotovo. Poslali jsme ti e-mail, odběr potvrď kliknutím na odkaz.', "Almost done. We've sent you an e-mail – confirm your subscription by clicking the link."), true);
        nlForm.reset();
      } catch (err) {
        say(err.message, false);
      } finally {
        btn.disabled = false; btn.classList.remove('is-loading');
      }
    });
  });

  /* ---------- ceny: počítání od nuly ---------- */
  const prices = document.querySelectorAll('.price, .offer-price');
  const animateNumber = (el) => {
    const node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    const target = Number(el.dataset.target);
    if (!target) return;
    const duration = 1100 + Math.min(target, 1200) * 0.4;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      node.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window && !reduced.matches) {
    const seenPrices = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateNumber(entry.target);
      seenPrices.unobserve(entry.target);
    }), { threshold: 0.6 });
    prices.forEach((p) => {
      const node = p.firstChild;
      if (!node || node.nodeType !== 3 || !parseInt(node.textContent, 10)) return;
      p.dataset.target = parseInt(node.textContent, 10);
      node.textContent = '0';
      seenPrices.observe(p);
    });
  }

  /* ---------- úvod: video z interiéru ----------
     Soubory assets/video/hero.webm + hero.mp4 se načtou, až je rámeček vidět, a přehrávají se jen ve viditelné
     části stránky. Při omezení pohybu (prefers-reduced-motion) se nenačte nic a zůstane poster; video jde pustit
     tlačítkem. Když soubor chybí nebo ho prohlížeč neumí, zůstane poster s pomalým přiblížením. */
  const media = document.querySelector('.hero-media[data-video]');
  const video = media?.querySelector('video');
  if (video) {
    const toggle = media.querySelector('.hero-video-toggle');
    const sources = [...video.querySelectorAll('source[data-src]')];
    let loaded = false;
    let visible = false;
    let wanted = !reduced.matches;
    const label = () => {
      toggle.classList.toggle('is-paused', !wanted);
      toggle.setAttribute('aria-label', wanted ? t('Pozastavit video', 'Pause video') : t('Přehrát video', 'Play video'));
    };
    const fail = () => { media.classList.remove('is-playing'); video.remove(); toggle.remove(); };
    const sync = () => {
      if (!video.isConnected) return;
      if (!(wanted && visible)) { video.pause(); return; }
      if (!loaded) {
        loaded = true;
        sources.forEach((source) => { source.src = source.dataset.src; });
        sources[sources.length - 1]?.addEventListener('error', fail);
        video.load();
      }
      video.muted = true;
      video.play().catch((err) => { if (err.name === 'NotAllowedError') { wanted = false; label(); } });
    };
    video.addEventListener('playing', () => media.classList.add('is-playing'));
    toggle.addEventListener('click', () => { wanted = !wanted; label(); sync(); });
    reduced.addEventListener('change', (e) => { if (e.matches) { wanted = false; label(); sync(); } });
    label();
    toggle.hidden = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; sync(); }, { threshold: 0.25 }).observe(media);
    } else { visible = true; sync(); }
  }

  /* ---------- fotka holiče: stačí vyplnit data-photo="cesta" (v sekci Holiči i ve výběru v rezervaci) ---------- */
  document.querySelectorAll('[data-photo]').forEach((slot) => {
    const src = slot.dataset.photo;
    if (!src) return;
    const img = new Image();
    img.className = 'plate-img';
    img.alt = slot.dataset.photoAlt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => { img.remove(); slot.classList.remove('has-photo'); });
    img.src = src;
    slot.prepend(img);
    slot.classList.add('has-photo');
  });

  /* ---------- pás s ikonami: zdvojení obsahu pro plynulou smyčku ---------- */
  document.querySelectorAll('.marquee-track').forEach((track) => {
    track.innerHTML += track.innerHTML;
  });
})();

// Úvod: rozbalení celého příběhu BLCK KNGDM
(() => {
  const btn = document.querySelector('.story-toggle');
  const box = document.getElementById('pribeh');
  if (!btn || !box) return;
  const set = (open) => { box.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); const en = document.documentElement.lang === 'en'; btn.firstChild.textContent = open ? (en ? 'Hide the story' : 'Skrýt příběh') : (en ? 'The full story' : 'Celý příběh'); };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  const fromHash = () => { if (location.hash === '#pribeh') { set(true); btn.scrollIntoView({ block: 'center' }); } };
  window.addEventListener('hashchange', fromHash); fromHash();
})();

// Holiči na mobilu: tečky podle karty, na kterou je swipnuto
(() => {
  const list = document.getElementById('team-list');
  const dots = document.querySelectorAll('.team-dots span');
  if (!list || !dots.length) return;
  const sync = () => {
    const cards = [...list.children];
    const x = list.scrollLeft;
    let i = 0, best = Infinity;
    cards.forEach((c, n) => { const d = Math.abs(c.offsetLeft - list.offsetLeft - x - parseFloat(getComputedStyle(list).paddingLeft)); if (d < best) { best = d; i = n; } });
    dots.forEach((d, n) => d.classList.toggle('is-on', n === i));
  };
  list.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
})();

// Newsletter ve vyskakovacím okně: odkaz #novinky ho otevře; sám se ukáže jednou za 14 dní,
// až návštěvník projde dvě třetiny stránky (nikdy přes jiné okno, nikdy hned po uvítacím okně).
(() => {
  const nl = document.getElementById('novinky');
  if (!nl || typeof nl.showModal !== 'function') return;
  const KEY = 'mkb-nl-popup';
  const otherOpen = () => [...document.querySelectorAll('dialog[open]')].some((d) => d !== nl) || document.documentElement.classList.contains('menu-open');
  const show = () => {
    if (nl.open || otherOpen()) return false;
    nl.showModal();
    document.documentElement.classList.add('dialog-open');
    try { localStorage.setItem(KEY, String(Date.now())); } catch { /* bez úložiště */ }
    return true;
  };
  nl.addEventListener('click', (e) => { if (e.target === nl || e.target.closest('[data-close]')) nl.close(); });
  nl.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
    if (location.hash === '#novinky') history.replaceState(null, '', location.pathname + location.search);
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#novinky"]');
    if (a) { e.preventDefault(); show(); }
  });
  if (location.hash === '#novinky') { window.setTimeout(show, 400); return; }
  let last = 0;
  try { last = Number(localStorage.getItem(KEY)) || 0; } catch { /* bez úložiště */ }
  if (Date.now() - last < 14 * 864e5) return;
  const start = Date.now();
  const onScroll = () => {
    const depth = (scrollY + innerHeight) / document.documentElement.scrollHeight;
    if (depth < 0.66 || Date.now() - start < 20000) return;
    if (show()) removeEventListener('scroll', onScroll);
  };
  addEventListener('scroll', onScroll, { passive: true });
})();

// Ceník: přepínač Master / Junior Barber
(() => {
  const tabs = [...document.querySelectorAll('.price-tabs [role="tab"]')];
  if (!tabs.length) return;
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) { panel.hidden = !on; if (on) panel.classList.add('is-visible'); }
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault(); select(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
    });
  });
})();
