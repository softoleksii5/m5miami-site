/* Примерка отделки на своей стене (09.12.2026, «да, с ценами» Алекса).
   Фото → касание стены → отделка и размер → контакт, пока рисуется → картинка и ориентир цены.
   Сервер: crm.m5miami.com/api/public/visuals (рисует служба на Mac). Заявка — обычным m5lead со страницы.
   ЦЕНЫ — из каталога M5 OS (crm/app/src/content/sales-scripts.ts, PRICE_TIERS): меняешь там — меняй и здесь. */
(function () {
  var API = window.M5_VISUALS || 'https://crm.m5miami.com/api/public/visuals';
  var FINISHES = [
    { k: 'marmorino', n: 'Marmorino', r: [29, 35] },
    { k: 'venetian', n: 'Venetian', r: [29, 35] },
    { k: 'concrete', n: 'Concrete', r: [24, 29] },
    { k: 'velvet', n: 'Velvet', r: [24, 29] },
    { k: 'marble', n: 'Marble', r: [41, null] }
  ];
  var SIZES = [
    { k: 'small', n: 'Small', a: 60, t: '~60 sq ft' },
    { k: 'medium', n: 'Medium', a: 108, t: '~110 sq ft' },
    { k: 'large', n: 'Large', a: 200, t: '~200 sq ft' }
  ];
  var MIN_PROJECT = 10000;
  var WA = 'https://wa.me/17864074441?text=';

  var section = document.getElementById('your-wall');
  if (!section) return;

  var range = section.querySelector('input[type=range]');
  if (range) range.addEventListener('input', function () { range.parentNode.style.setProperty('--cut', range.value + '%'); });

  var st = { photo: null, url: '', mark: null, finish: 'marmorino', size: 'medium', job: null, lead: null, sid: null, run: 0 };
  var box, $;

  function track(name, extra) { if (window.m5track) window.m5track(name, Object.assign({ page: 'lp-venetian' }, extra || {})); }
  function finish() { return FINISHES.filter(function (f) { return f.k === st.finish; })[0]; }
  function size() { return SIZES.filter(function (s) { return s.k === st.size; })[0]; }
  function round50(n) { return Math.round(n / 50) * 50; }
  function money(n) { return '$' + n.toLocaleString('en-US'); }
  function estimate() {
    var r = finish().r, a = size().a;
    return { low: round50(r[0] * a), high: r[1] ? round50(r[1] * a) : null };
  }
  function priceText() {
    var e = estimate();
    return e.high ? money(e.low) + ' – ' + e.high.toLocaleString('en-US') : 'from ' + money(e.low);
  }
  function summary() { return finish().n + ' · ' + size().n.toLowerCase() + ' wall (' + size().t + ') · estimate ' + priceText(); }

  /* ---------- окно ---------- */
  function build() {
    box = document.createElement('div');
    box.className = 'wpm';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'See it on your wall');
    box.setAttribute('data-lenis-prevent', '');
    box.innerHTML =
      '<div class="wpm-card"><button type="button" class="wpm-x" aria-label="Close">✕</button>' +
      '<div data-step="pick"><h3>Tap your wall</h3>' +
        '<div class="wpm-shot"><img data-photo alt="Your photo"><span class="wpm-mark" hidden></span></div>' +
        '<div class="wpm-lbl">Finish</div><div class="wpm-sw" role="radiogroup" aria-label="Finish">' +
          FINISHES.map(function (f) { return '<button type="button" role="radio" data-finish="' + f.k + '"><img src="/media/wall/' + f.k + '.webp" alt="">' + f.n + '</button>'; }).join('') +
        '</div><div class="wpm-lbl">Wall size</div><div class="wpm-seg" role="radiogroup" aria-label="Wall size">' +
          SIZES.map(function (s) { return '<button type="button" role="radio" data-size="' + s.k + '">' + s.n + '<small>' + s.t + '</small></button>'; }).join('') +
        '</div><button type="button" class="pill pill-dark" data-go>Show my wall</button></div>' +
      '<div data-step="contact"><div class="wpm-wait"><div class="wpm-spin" data-spin></div><h3 data-ch></h3><p data-cp></p></div>' +
        '<form class="wpm-form" novalidate><b>Where can we reach you?</b><span data-note></span>' +
          '<input name="name" autocomplete="name" placeholder="Your name" aria-label="Your name">' +
          '<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="Phone / WhatsApp" aria-label="Phone or WhatsApp">' +
          '<input name="zip" inputmode="numeric" autocomplete="postal-code" placeholder="ZIP code" aria-label="ZIP code" maxlength="10">' +
          '<input name="_honey" class="wpm-hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<p class="wpm-err" role="alert" hidden></p>' +
          '<button type="submit" class="pill pill-gold" data-send></button>' +
          '<small>By submitting you agree to receive texts from M5 Studio Miami about your request. Msg &amp; data rates may apply. Reply STOP to opt out.</small>' +
        '</form></div>' +
      '<div data-step="wait"><div class="wpm-wait"><div class="wpm-spin"></div><h3>Painting your wall…</h3><p>Usually under a minute</p></div></div>' +
      '<div data-step="result"><div class="wpm-res"><img data-after alt="Your wall with the new finish, digital preview"><span>With plaster</span><figure><img data-before alt="Your wall now"><span>Now</span></figure></div>' +
        '<div class="wpm-price"><span data-what></span><b data-price></b><span>Estimate. Exact price after a free site visit.</span></div>' +
        '<div class="wpm-min" data-min>Our projects start at <strong>$10,000</strong>. Add a second wall or the ceiling.</div>' +
        '<button type="button" class="pill pill-gold wpm-visit" data-visit>Book a free site visit</button>' +
        '<div class="wpm-two"><button type="button" class="pill wpm-line" data-again>Try another finish</button><a class="pill wpm-line" data-wa target="_blank" rel="noopener">WhatsApp</a></div>' +
        '<small class="wpm-small">Preliminary visualization, room styled digitally.</small></div>' +
      '<div data-step="msg"><div class="wpm-msg"><h3 data-mh></h3><p data-mp></p><a class="pill pill-gold" data-wa target="_blank" rel="noopener">Send your photo on WhatsApp</a></div></div>' +
      '</div>';
    document.body.appendChild(box);
    $ = function (s) { return box.querySelector(s); };

    $('.wpm-x').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) close(); });
    $('[data-photo]').addEventListener('click', function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      st.mark = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      showMark();
    });
    box.addEventListener('click', function (e) {
      var f = e.target.closest('[data-finish]'), s = e.target.closest('[data-size]');
      if (f) { st.finish = f.getAttribute('data-finish'); choices(); }
      if (s) { st.size = s.getAttribute('data-size'); choices(); }
      if (e.target.closest('[data-wa]')) track('whatsapp_click', { from: 'wall_preview' });
    });
    $('[data-go]').addEventListener('click', draw);
    $('.wpm-form').addEventListener('submit', sendContact);
    $('[data-again]').addEventListener('click', function () { st.run++; step('pick'); });
    $('[data-visit]').addEventListener('click', bookVisit);
  }

  function step(name) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-step]'), function (n) { n.hidden = n.getAttribute('data-step') !== name; });
    box.scrollTop = 0;
  }
  function choices() {
    Array.prototype.forEach.call(box.querySelectorAll('[data-finish]'), function (b) { b.setAttribute('aria-checked', b.getAttribute('data-finish') === st.finish); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-size]'), function (b) { b.setAttribute('aria-checked', b.getAttribute('data-size') === st.size); });
  }
  function showMark() {
    var m = $('.wpm-mark');
    m.hidden = !st.mark;
    if (st.mark) { m.style.left = st.mark.x * 100 + '%'; m.style.top = st.mark.y * 100 + '%'; }
  }
  function open() { box.hidden = false; document.documentElement.style.overflow = 'hidden'; }
  function close() { box.hidden = true; document.documentElement.style.overflow = ''; st.run++; }
  function message(title, text) {
    $('[data-mh]').textContent = title;
    $('[data-mp]').textContent = text;
    step('msg');
  }
  function whatsapp() {
    var href = WA + encodeURIComponent('Hi M5, I tried the wall preview: ' + summary() + '. Here is my wall.');
    Array.prototype.forEach.call(box.querySelectorAll('[data-wa]'), function (a) { a.href = href; });
  }

  /* ---------- фото: ужать в браузере (заодно пропадает геометка); с mark — копия с кружком на стене ---------- */
  function load(src) {
    return new Promise(function (ok, fail) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = fail; i.src = src; });
  }
  function jpeg(img, max, mark) {
    var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    var c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0, c.width, c.height);
    if (mark) {
      var r = Math.max(c.width, c.height) * 0.035;
      g.beginPath();
      g.arc(mark.x * c.width, mark.y * c.height, r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,0,200,0.55)';
      g.fill();
      g.lineWidth = r * 0.3;
      g.strokeStyle = '#ff00c8';
      g.stroke();
    }
    return new Promise(function (ok, fail) { c.toBlob(function (b) { b ? ok(b) : fail(); }, 'image/jpeg', 0.85); });
  }

  function pick(file) {
    if (!file) return;
    if (!box) build();
    var raw = URL.createObjectURL(file);
    load(raw).then(function (img) { return jpeg(img, 1600); }).then(function (blob) {
      st.photo = blob;
      st.url = URL.createObjectURL(blob);
      st.mark = null;
      $('[data-photo]').src = st.url;
      showMark(); choices(); whatsapp(); step('pick'); open();
      track('wall_preview_photo');
    }).catch(function () {
      whatsapp(); open();
      message('We could not open this photo', 'Please choose a JPG or PNG photo, or send it to us on WhatsApp.');
    }).then(function () { URL.revokeObjectURL(raw); });
  }

  /* ---------- задание рисовальщику ---------- */
  function draw() {
    var btn = $('[data-go]'), run = ++st.run;
    btn.disabled = true;
    btn.textContent = 'Sending your photo…';
    st.job = null;
    whatsapp();
    load(st.url).then(function (img) {
      return st.mark ? jpeg(img, 1280, st.mark) : null;
    }).then(function (marked) {
      var fd = new FormData();
      fd.append('photo', st.photo, 'photo.webp');
      if (marked) fd.append('mark', marked, 'mark.webp');
      fd.append('finish', st.finish);
      fd.append('size', st.size);
      return fetch(API, { method: 'POST', body: fd }).then(function (r) { return r.json(); });
    }).catch(function () { return { ok: false, error: 'network' }; }).then(function (r) {
      btn.disabled = false;
      btn.textContent = 'Show my wall';
      if (run !== st.run) return;
      if (r.ok) { st.job = { id: r.id, token: r.token }; track('wall_preview_start', { finish: st.finish }); }
      else track('wall_preview_unavailable', { reason: r.error });
      if (st.lead) {
        if (st.job) reveal(run);
        else message(r.error === 'visitor_limit' ? 'That was your last preview for today' : 'Our preview studio is busy', 'We have your number. Send us the photo on WhatsApp and we will show you any finish on your wall.');
        return;
      }
      contact(!!st.job);
    });
  }

  function contact(drawing) {
    $('[data-spin]').hidden = !drawing;
    $('[data-ch]').textContent = drawing ? 'Painting your wall…' : 'Our preview studio is busy';
    $('[data-cp]').textContent = drawing ? 'Usually under a minute' : 'We can still show you this finish.';
    $('[data-note]').textContent = drawing ? 'Your picture opens right after.' : 'Leave your number and we will get back to you.';
    $('[data-send]').textContent = drawing ? 'Show my wall' : 'Contact me';
    step('contact');
  }

  function sendContact(e) {
    e.preventDefault();
    var f = e.target, err = $('.wpm-err'), btn = $('[data-send]'), label = btn.textContent, run = st.run;
    var name = f.elements.name.value.trim(), phone = f.elements.phone.value.trim(), zip = f.elements.zip.value.trim();
    if (f.elements._honey.value) return;
    err.hidden = true;
    if (!name || phone.replace(/\D/g, '').length < 10) {
      err.textContent = 'Please add your name and a phone number with area code.';
      err.hidden = false;
      return;
    }
    st.sid = st.sid || window.m5uuid();
    var est = estimate(), sid = st.sid;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    window.m5lead({
      submission_id: sid, intent: 'service', name: name, phone: phone, service: 'Venetian plaster', lang: 'en', form_source: 'wall-preview',
      area_sqft: size().a, quiz_low: est.low, quiz_high: est.high,
      details: 'Wall preview on the site: ' + summary() + (zip ? ' · ZIP ' + zip : '')
    }).then(function (r) {
      btn.disabled = false;
      btn.textContent = label;
      if (!r.ok) {
        err.textContent = 'Could not send. Please try again or message us on WhatsApp.';
        err.hidden = false;
        track('lead_submit_failed', { status: r.status });
        return;
      }
      st.lead = { id: r.lead_id, sid: sid, name: name, phone: phone };
      track('lead_submit', { form: 'wall-preview' });
      if (r.created) track('lead_submit_confirmed', { lead_id: r.lead_id });
      if (run !== st.run) return;
      if (st.job) reveal(run);
      else message('Thank you, ' + name.split(' ')[0] + '!', 'We will get back to you about your wall. You can also send us the photo right now.');
    });
  }

  /* ---------- открыть картинку: привязать к заявке и дождаться ---------- */
  function reveal(run) {
    var job = st.job, started = Date.now(), unlocked = false;
    step('wait');
    function fail() { message('We could not finish this one', 'Send us the photo on WhatsApp and we will show you the finish ourselves.'); }
    function again() {
      if (run !== st.run) return;
      if (Date.now() - started > 4 * 60000) return fail();
      setTimeout(tick, 3000);
    }
    function tick() {
      if (run !== st.run) return;
      var first = unlocked ? Promise.resolve() : fetch(API + '/' + job.id, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ t: job.token, lead_id: st.lead.id, submission_id: st.lead.sid })
      }).then(function (r) { unlocked = r.ok; });
      first.then(function () { return fetch(API + '/' + job.id + '?t=' + job.token); })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (run !== st.run) return;
          if (r.status === 'failed') return fail();
          if (r.status === 'done' && r.unlocked) return show(run, job);
          again();
        }).catch(again);
    }
    tick();
  }

  function show(run, job) {
    var src = API + '/' + job.id + '/image?t=' + job.token;
    load(src).then(function () {
      if (run !== st.run) return;
      var e = estimate();
      $('[data-after]').src = src;
      $('[data-before]').src = st.url;
      $('[data-what]').textContent = finish().n + ' · about ' + size().t.replace('~', '');
      $('[data-price]').textContent = priceText();
      $('[data-min]').hidden = !e.high || e.high >= MIN_PROJECT;
      var v = $('[data-visit]');
      v.disabled = false;
      v.textContent = 'Book a free site visit';
      whatsapp(); step('result');
      track('wall_preview_shown', { finish: st.finish });
    }).catch(function () { message('We could not load the picture', 'Send us the photo on WhatsApp and we will show you the finish ourselves.'); });
  }

  function bookVisit() {
    var v = $('[data-visit]');
    v.disabled = true;
    v.textContent = 'Sending…';
    window.m5lead({
      intent: 'consultation', name: st.lead.name, phone: st.lead.phone, service: 'Venetian plaster', lang: 'en', form_source: 'wall-preview',
      details: 'Asks for a free site visit after the wall preview: ' + summary()
    }).then(function (r) {
      if (!r.ok) { v.disabled = false; v.textContent = 'Could not send. Tap to retry'; return; }
      v.textContent = 'Done. We will message you to set a time';
      track('wall_preview_visit');
    });
  }

  Array.prototype.forEach.call(section.querySelectorAll('.wp-file'), function (input) {
    input.addEventListener('change', function () { pick(input.files && input.files[0]); input.value = ''; });
  });
})();
