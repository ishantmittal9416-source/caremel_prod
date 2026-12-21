/* Caremel paid test: sign-up for students who bought the test themselves.
   - A link with ?school=<code> works exactly as before (the school's own sign-up).
   - Any other visit needs the access code emailed after payment (?code=CML-XXXXXX fills it in).
     The school is picked from the national school directory (UDISE), or typed. */
(function () {
  'use strict';
  var API = window.CAREMEL_API, SCH_KEY = 'caremel.schools.v1';
  if (!API) return;
  /* Credit each sign-up to the ad campaign that brought the visitor (remembered by /js/src.js). */
  (function () {
    var base = API.call;
    API.call = function (action, p, ms) {
      if (action === 'signup' && window.CAREMEL_SRC) { var s = window.CAREMEL_SRC(); if (s) p = Object.assign({}, p, { src: s }); }
      return base.call(API, action, p, ms);
    };
  })();
  /* A parent's phone number is required for every student (school link or paid). */
  function phoneRule() {
    var f = document.getElementById('af'), p = f && f.elements.parentPhone;
    if (!p || p.dataset.req) return;
    p.dataset.req = '1'; p.required = true; p.inputMode = 'tel'; p.placeholder = '10-digit mobile number';
    p.setAttribute('pattern', '\\s*(\\+?91[\\s-]?|0)?[6-9]\\d{4}[\\s-]?\\d{5}\\s*'); p.title = 'A 10-digit Indian mobile number';
    var l = p.closest('label'), t = l && l.firstChild;
    if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/\s*\(([^)]*)\)\s*$/, ' ') + ' *';
  }
  (function watchPhone() {
    var app = document.getElementById('app');
    if (!app) return document.addEventListener('DOMContentLoaded', watchPhone);
    new MutationObserver(phoneRule).observe(app, { childList: true, subtree: true }); phoneRule();
  })();

  if (/[?&]school=/i.test(location.search)) {      /* school link: unchanged; drop an empty school list left by a paid visit */
    try { var c = JSON.parse(localStorage.getItem(SCH_KEY) || 'null'); if (c && !(c.list && c.list.length)) localStorage.removeItem(SCH_KEY); } catch (e) {}
    var st = document.createElement('style'); st.textContent = '#schChange{display:none!important}';   /* a school link stays with its own school */
    document.head.appendChild(st);
    return;
  }
  try { localStorage.removeItem(SCH_KEY); } catch (e) {}
  var orig = API.call;
  API.call = function (action, p, ms) {
    if (action === 'schools') return Promise.resolve({ ok: true, schools: [] });   /* no school list: the code replaces it */
    return orig.call(API, action, p, ms);
  };

  var norm = function (s) { var x = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^CML/, ''); return x ? 'CML-' + x : ''; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fromUrl = norm(new URLSearchParams(location.search).get('code'));
  try { if (fromUrl) sessionStorage.setItem('caremel.code', fromUrl); } catch (e) {}
  var mem = { code: fromUrl || (function () { try { return sessionStorage.getItem('caremel.code') || ''; } catch (e) { return ''; } })(), st: '', dt: '', check: null };

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.pd-code{background:#EEF2FF;border:1.5px solid #C7D2FE;border-radius:16px;padding:14px 16px 12px}' +
    '.pd-code label{font-weight:700}.pd-code small{font-weight:500;color:#64748B}' +
    '.pd-code input{font-family:"JetBrains Mono",ui-monospace,monospace;letter-spacing:2px;text-transform:uppercase;font-size:18px}' +
    '.pd-msg{min-height:1.3em;font-size:14px;margin-top:6px;font-weight:600}.pd-msg.ok{color:#047857}.pd-msg.bad{color:#B91C1C}' +
    '.pd-note{font-size:13px;color:#475569;margin-top:6px;line-height:1.55}.pd-note a{color:#4F46E5;font-weight:700}' +
    '.pd-sch>label,.pd-row>label{display:block;margin-bottom:10px}.pd-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.pd-row{grid-template-columns:1fr}}.pd-sch select{width:100%}.pd-sch input,.pd-code input{width:100%;box-sizing:border-box}.pd-combo{position:relative;display:block}' +
    '.pd-list{position:absolute;left:0;right:0;top:100%;z-index:60;background:#fff;border:1px solid #CBD5E1;border-radius:12px;margin:4px 0 0;padding:4px;list-style:none;max-height:290px;overflow:auto;box-shadow:0 14px 34px rgba(15,23,42,.16);text-align:left}' +
    '.pd-list li{padding:8px 10px;border-radius:8px;cursor:pointer;font-size:14px;line-height:1.35;font-weight:500;color:#0F172A}' +
    '.pd-list li[aria-selected=true],.pd-list li:hover{background:#EEF2FF}.pd-list .sub{display:block;color:#64748B;font-size:12px;font-weight:400}' +
    '.pd-list li.note{color:#64748B;cursor:default;background:none}.pd-hint{font-size:13px;color:#64748B;margin:-4px 0 4px}' +
    '.pd-hint button{font:inherit;color:#4F46E5;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}';
  document.head.appendChild(css);

  /* ---------- the access code ---------- */
  var timer = 0;
  function codeBlock() {
    var d = document.createElement('div');
    d.className = 'span2 pd-code';
    d.innerHTML = '<label>Access code <small>· in the email we sent after your payment</small>' +
      '<input name="accessCode" id="pdCode" required maxlength="12" autocomplete="off" spellcheck="false" placeholder="CML-XXXXXX" value="' + esc(mem.code) + '"></label>' +
      '<div class="pd-msg" id="pdMsg" aria-live="polite"></div>' +
      '<div class="pd-note">No code yet? <a href="https://caremel.in/#play">Get the Caremel test for ₹700 →</a><br>Taking the test through your school? Use the link your school gave you.</div>';
    return d;
  }
  function showCheck(r) {
    var m = document.getElementById('pdMsg'); if (!m) return;
    if (!r) { m.className = 'pd-msg'; m.textContent = ''; return; }
    if (r.checking) { m.className = 'pd-msg'; m.textContent = 'Checking your code…'; return; }
    if (r.valid) { m.className = 'pd-msg ok'; m.textContent = '✓ Code accepted' + (r.name ? '. Welcome, ' + r.name.split(' ')[0] + '!' : '. Welcome!'); return; }
    m.className = 'pd-msg bad';
    m.innerHTML = r.reason === 'used' ? 'This code has already been used. If you made the account, choose <b>Log in</b> above.'
      : r.net ? 'We couldn’t check the code just now. You can still continue.'
      : 'We couldn’t find this code. Check the email from Caremel, or <a href="https://wa.me/917027613441?text=' + encodeURIComponent('Hi! My Caremel access code isn’t working.') + '" target="_blank" rel="noopener">WhatsApp us</a>.';
  }
  function check(force) {
    var inp = document.getElementById('pdCode'); if (!inp) return;
    var c = norm(inp.value); mem.code = c;
    try { sessionStorage.setItem('caremel.code', c); } catch (e) {}
    if (!/^CML-[A-Z0-9]{6}$/.test(c)) { mem.check = null; showCheck(force && c ? { valid: false } : null); return; }
    if (mem.check && mem.check.code === c && !mem.check.checking) return showCheck(mem.check);
    mem.check = { code: c, checking: true }; showCheck(mem.check);
    orig.call(API, 'checkCode', { code: c }).then(function (r) {
      mem.check = { code: c, valid: !!r.valid, reason: r.reason, name: r.name || '', grade: r.grade || '' };
      if (norm((document.getElementById('pdCode') || {}).value) !== c) return;
      showCheck(mem.check);
      if (r.valid) prefill(r);
    }).catch(function () { mem.check = { code: c, net: true }; showCheck(mem.check); });
  }
  function prefill(r) {
    var f = document.querySelector('#af[data-form="signup"]'); if (!f) return;
    if (r.name && f.elements.name && !f.elements.name.value) f.elements.name.value = r.name;
    var g = f.elements.grade;
    if (r.grade && g && !g.value && g.querySelector('option[value="' + r.grade + '"]:not([disabled])')) { g.value = String(r.grade); g.dispatchEvent(new Event('change', { bubbles: true })); }
  }

  /* ---------- the school: state, then district, then the school (Caremel's own school library) ---------- */
  var LIB = null, libP = null, cache = {}, schools = [], cur = { st: mem.st || '', dt: mem.dt || '' };
  var low = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  function loadLib() {
    if (!libP) libP = fetch('schools/index.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { LIB = j; return j; });
    return libP;
  }
  function districtFile(st, dt) { var row = ((LIB && LIB.states[st]) || []).filter(function (x) { return x[0] === dt; })[0]; return row ? row[1] : ''; }
  function loadDistrict(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return fetch('schools/d/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (l) {
      var list = l.map(function (s) { return { n: s[0], t: s[1], pin: s[2], q: low(s[0] + ' ' + s[1] + ' ' + s[2]) }; });
      return (cache[id] = list);
    });
  }
  var schIn = null;
  function combo(input, list, items, render, pick) {
    var sel = -1, cur = [];
    function draw() {
      cur = items(); sel = -1;
      if (cur === null) { list.hidden = true; return; }
      list.innerHTML = cur.html || cur.map(function (it, i) { return '<li role="option" data-i="' + i + '" aria-selected="false">' + render(it) + '</li>'; }).join('') + (cur.more || '');
      list.hidden = false;
    }
    input.addEventListener('input', draw);
    input.addEventListener('focus', draw);
    input.addEventListener('blur', function () { setTimeout(function () { list.hidden = true; }, 160); });
    input.addEventListener('keydown', function (e) {
      if (list.hidden || !cur.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + cur.length) % cur.length; }
      else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); pick(cur[sel]); list.hidden = true; return; }
      else if (e.key === 'Escape') { list.hidden = true; return; } else return;
      Array.prototype.forEach.call(list.querySelectorAll('[data-i]'), function (li, k) { li.setAttribute('aria-selected', k === sel ? 'true' : 'false'); if (k === sel) li.scrollIntoView({ block: 'nearest' }); });
    });
    list.addEventListener('mousedown', function (e) { var li = e.target.closest('[data-i]'); if (li) { e.preventDefault(); pick(cur[+li.dataset.i]); list.hidden = true; } });
  }
  function schoolBlock(holder) {
    var old = holder.querySelector('input[name="school"]'), val = old ? old.value : '';
    holder.innerHTML = '<div class="pd-sch">' +
      '<div class="pd-row"><label>State<select id="pdSt" required><option value="">Loading…</option></select></label>' +
      '<label>District<select id="pdDt" required disabled><option value="">Choose your state first</option></select></label></div>' +
      '<label>Your school<span class="pd-combo"><input name="school" id="pdSch" required maxlength="120" autocomplete="off" placeholder="Choose your district first" value="' + esc(val) + '"><ul class="pd-list" id="pdSchL" role="listbox" hidden></ul></span></label>' +
      '<div class="pd-hint">Not in the list? Type its full name. <button type="button" id="pdDK">I’m not sure of my school’s name</button></div></div>';
    var stS = holder.querySelector('#pdSt'), dtS = holder.querySelector('#pdDt'), schL = holder.querySelector('#pdSchL');
    var sIn = schIn = holder.querySelector('#pdSch');
    function fillDistricts() {
      var rows = (LIB.states[cur.st] || []);
      dtS.innerHTML = '<option value="">' + (cur.st ? 'Choose your district' : 'Choose your state first') + '</option>' +
        rows.map(function (r) { return '<option' + (r[0] === cur.dt ? ' selected' : '') + '>' + esc(r[0]) + '</option>'; }).join('');
      dtS.disabled = !cur.st;
    }
    function pickDistrict() {
      schools = [];
      var id = districtFile(cur.st, cur.dt);
      if (!id) { sIn.placeholder = cur.st ? 'Choose your district' : 'Choose your state first'; return; }
      sIn.placeholder = 'Loading schools in ' + cur.dt + '…';
      loadDistrict(id).then(function (l) {
        if (districtFile(cur.st, cur.dt) !== id) return;
        schools = l; sIn.placeholder = 'Search ' + l.length.toLocaleString('en-IN') + ' schools in ' + cur.dt;
        if (document.activeElement === dtS || !sIn.value) sIn.focus();
      }).catch(function () { sIn.placeholder = 'The list didn’t load. Type your school’s full name.'; });
    }
    loadLib().then(function () {
      stS.innerHTML = '<option value="">Choose your state</option>' + Object.keys(LIB.states).map(function (s) { return '<option' + (s === cur.st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');
      fillDistricts(); if (cur.dt) pickDistrict();
    }).catch(function () {
      stS.innerHTML = '<option value="">List unavailable</option>'; stS.required = false; dtS.required = false;
      sIn.placeholder = 'Type your school’s full name';
    });
    stS.onchange = function () { mem.st = cur.st = stS.value; mem.dt = cur.dt = ''; fillDistricts(); pickDistrict(); };
    dtS.onchange = function () { mem.dt = cur.dt = dtS.value; pickDistrict(); };
    combo(sIn, schL, function () {
      if (!schools.length) return null;
      var words = low(sIn.value).split(' ').filter(Boolean), out = [], total = 0;
      schools.forEach(function (s) { if (words.every(function (w) { return s.q.indexOf(w) >= 0; })) { total++; if (out.length < 60) out.push(s); } });
      if (!out.length) { out.html = '<li class="note">No match. Try fewer letters, or just type the full name.</li>'; return out; }
      if (total > out.length) out.more = '<li class="note">Showing ' + out.length + ' of ' + total.toLocaleString('en-IN') + '. Keep typing to narrow it down.</li>';
      return out;
    }, function (s) {
      return '<b>' + esc(s.n) + '</b><span class="sub">' + esc([s.t, cur.dt].filter(Boolean).join(', ')) + (s.pin ? ' · ' + s.pin : '') + '</span>';
    }, function (s) {
      var nl = s.n.toLowerCase();
      sIn.value = [s.n].concat([s.t, cur.dt].filter(function (x, i, a) { return x && a.indexOf(x) === i && nl.indexOf(x.toLowerCase()) < 0; })).join(', ').slice(0, 120);
    });
    holder.querySelector('#pdDK').onclick = function () { sIn.value = 'Not sure' + (cur.dt ? ' (' + cur.dt + ', ' + cur.st + ')' : ''); };
  }

  /* ---------- fit the sign-up form each time it is drawn ---------- */
  function enhance() {
    var f = document.querySelector('#af[data-form="signup"]');
    if (!f || f.dataset.paid) return;
    var holder = f.querySelector('#schoolField');
    if (!holder || !holder.querySelector('input[name="school"]')) return;      /* still loading: wait for the next draw */
    f.dataset.paid = '1';
    f.insertBefore(codeBlock(), f.firstChild);
    var ci = f.querySelector('#pdCode');
    ci.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(check, 450); });
    ci.addEventListener('blur', function () { check(true); });
    schoolBlock(holder);
    var sec = f.elements.section;
    if (sec) { sec.insertAdjacentHTML('beforeend', '<option value="-">-</option>'); sec.value = '-'; var l = sec.closest('label'); if (l) l.style.display = 'none'; }
    var roll = f.elements.rollNo; if (roll) { var l2 = roll.closest('label'); if (l2) l2.style.display = 'none'; }
    if (mem.code) check(false);
  }
  function start() {
    var app = document.getElementById('app'); if (!app) return;
    new MutationObserver(enhance).observe(app, { childList: true, subtree: true });
    enhance();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
