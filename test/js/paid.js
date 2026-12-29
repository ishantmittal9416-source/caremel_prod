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

  /* "N students from your school have taken Caremel": shown only from 10 students up (the server decides), never with names. */
  var cntCss = document.createElement('style');
  cntCss.textContent = '.pd-count{background:#ECFDF5;color:#065F46;border:1px solid #A7F3D0;border-radius:12px;padding:10px 12px;font-weight:600;font-size:14px;margin:6px 0 10px}.pd-count:empty{display:none}';
  document.head.appendChild(cntCss);
  function countInto(box, params) {
    if (!box) return;
    box.textContent = '';
    API.call('schoolCount', params).then(function (r) {
      if (r && r.count) box.textContent = r.count.toLocaleString('en-IN') + ' students from ' + (params.label || 'your school') + ' have already taken Caremel.';
    }).catch(function () {});
  }

  if (/[?&]school=/i.test(location.search)) {      /* school link: unchanged; drop an empty school list left by a paid visit */
    try { var c = JSON.parse(localStorage.getItem(SCH_KEY) || 'null'); if (c && !(c.list && c.list.length)) localStorage.removeItem(SCH_KEY); } catch (e) {}
    var st = document.createElement('style'); st.textContent = '#schChange{display:none!important}';   /* a school link stays with its own school */
    document.head.appendChild(st);
    var sCode = new URLSearchParams(location.search).get('school') || '';
    (function watchCount() {
      var app = document.getElementById('app');
      if (!app) return document.addEventListener('DOMContentLoaded', watchCount);
      var add = function () {
        var f = document.querySelector('#af[data-form="signup"]');
        if (!f || f.dataset.cnt) return;
        f.dataset.cnt = '1';
        var box = document.createElement('div'); box.className = 'span2 pd-count'; f.insertBefore(box, f.firstChild);
        countInto(box, { schoolCode: sCode });
      };
      new MutationObserver(add).observe(app, { childList: true, subtree: true }); add();
    })();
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
    '.pd-hint button{font:inherit;color:#4F46E5;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}' +
    '.pd-buy{margin-top:10px}.pd-buybtn{display:block;width:100%;margin:8px 0 6px;border:2px solid #0F172A;border-radius:999px;background:#2DD4BF;color:#0F172A;font:inherit;font-weight:800;font-size:16px;min-height:50px;cursor:pointer;box-shadow:3px 3px 0 #0F172A}' +
    '.pd-buybtn:hover{background:#5EEAD4}.pd-buysub{display:block;margin:0 0 8px}.pd-lnk{font:inherit;color:#4F46E5;font-weight:700;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}' +
    '.pd-paid{background:#ECFDF5;border:1.5px solid #A7F3D0;color:#065F46;border-radius:12px;padding:10px 12px;font-size:14px;margin-top:10px}';
  document.head.appendChild(css);

  /* ---------- the access code ---------- */
  var timer = 0;
  function codeBlock() {
    var d = document.createElement('div');
    d.className = 'span2 pd-code';
    d.innerHTML = '<label>Access code <small>· in the email we sent after your payment</small>' +
      '<input name="accessCode" id="pdCode" required maxlength="12" autocomplete="off" spellcheck="false" placeholder="CML-XXXXXX" value="' + esc(mem.code) + '"></label>' +
      '<div class="pd-msg" id="pdMsg" aria-live="polite"></div>' +
      '<div class="pd-note pd-buy" id="pdBuyBox"><b>No code yet?</b> <button type="button" class="pd-buybtn" id="pdBuy">Pay ₹499 and start now →</button>' +
      '<span class="pd-buysub">One tap: UPI, card or netbanking. Your code fills in here. <a href="https://caremel.in/#get" target="_blank" rel="noopener">What do I get?</a> · <button type="button" class="pd-lnk" id="pdRef">Friend’s referral code?</button></span>' +
      'Taking the test through your school? Use the link your school gave you.</div>';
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

  /* ---------- the school: 1. where is it?  2. find it by name (Caremel's school library: 6.98 lakh schools, Grades 6-12) ----------
     Made for children: one box for the place (with one-tap buttons for nearby cities), one box for the school's name.
     A few letters are enough: "green valley", initials like "dps" or "kv", the area, or the PIN code. */
  var LIB = null, libP = null, cache = {};
  var low = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
  function loadLib() {
    if (!libP) libP = fetch('schools/index.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { LIB = j; return j; });
    return libP;
  }
  function loadDistrict(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return fetch('schools/d/' + id + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (l) {
      return (cache[id] = l.map(function (s) {
        var nl = low(s[0]), q = low(s[0] + ' ' + s[1] + ' ' + s[2]);
        return { n: s[0], t: s[1], pin: s[2], nl: nl, q: q, w: q.split(' '), ini: nl.split(' ').map(function (x) { return x.charAt(0); }).join('') };
      }));
    });
  }
  /* Names children use for places the school list spells differently. */
  var ALIAS = { gurgaon: ['Haryana', 'Gurugram'], noida: ['Uttar Pradesh', 'Gautam Buddha Nagar'], 'greater noida': ['Uttar Pradesh', 'Gautam Buddha Nagar'],
    mewat: ['Haryana', 'Nuh'], 'new delhi': ['Delhi', ''], ncr: ['Delhi', ''], bombay: ['Maharashtra', 'Mumbai'], bangalore: ['Karnataka', 'Bengaluru Urban'],
    calcutta: ['West Bengal', 'Kolkata'], allahabad: ['Uttar Pradesh', 'Prayagraj'], mohali: ['Punjab', 'S.A.S Nagar'] };
  var QUICK = [['Gurugram', 'Haryana', 'Gurugram'], ['Delhi', 'Delhi', ''], ['Faridabad', 'Haryana', 'Faridabad'], ['Noida', 'Uttar Pradesh', 'Gautam Buddha Nagar'],
    ['Ghaziabad', 'Uttar Pradesh', 'Ghaziabad'], ['Sonipat', 'Haryana', 'Sonipat'], ['Panipat', 'Haryana', 'Panipat'], ['Karnal', 'Haryana', 'Karnal'],
    ['Rohtak', 'Haryana', 'Rohtak'], ['Hisar', 'Haryana', 'Hisar']];
  function districtsOf(st) { return ((LIB && LIB.states[st]) || []); }
  function placeFor(st, dt, label) {          /* dt '' = the whole state */
    var rows = districtsOf(st).filter(function (r) { return !dt || r[0] === dt; });
    if (!rows.length) return null;
    return { st: st, dt: dt, label: label || (dt ? dt : 'All of ' + st), ids: rows.map(function (r) { return r[1]; }), n: rows.reduce(function (a, r) { return a + r[2]; }, 0) };
  }
  function findPlaces(q) {
    q = low(q); if (!q || !LIB) return [];
    var words = q.split(' '), out = [], seen = {};
    var add = function (p, rank) { if (p && !seen[p.st + '|' + p.dt]) { seen[p.st + '|' + p.dt] = 1; out.push([rank, p]); } };
    Object.keys(ALIAS).forEach(function (k) { if (k.indexOf(q) === 0) { var a = ALIAS[k]; add(placeFor(a[0], a[1], a[1] || ('All of ' + a[0])), 0); } });
    Object.keys(LIB.states).forEach(function (st) {
      var sl = low(st);
      if (words.every(function (w) { return sl.split(' ').some(function (x) { return x.indexOf(w) === 0; }); })) add(placeFor(st, ''), sl.indexOf(q) === 0 ? 2 : 4);
      districtsOf(st).forEach(function (r) {
        var dl = low(r[0]), both = dl + ' ' + sl;
        if (words.every(function (w) { return both.split(' ').some(function (x) { return x.indexOf(w) === 0; }); })) add(placeFor(st, r[0]), dl.indexOf(q) === 0 ? 1 : 3);
      });
    });
    return out.sort(function (a, b) { return a[0] - b[0] || a[1].label.localeCompare(b[1].label); }).slice(0, 12).map(function (x) { return x[1]; });
  }
  function findSchools(list, q) {
    var ql = low(q), words = ql.split(' ').filter(Boolean), out = [];
    if (!words.length) return { hits: [], total: 0 };
    list.forEach(function (s) {
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (s.w.some(function (x) { return x.indexOf(w) === 0; })) score += 3;
        else if (w.length >= 2 && /^[a-z]+$/.test(w) && s.ini.indexOf(w) >= 0) score += 3;     /* initials: dps, kv, dav */
        else if (w.length >= 3 && s.q.indexOf(w) >= 0) score += 1;
        else return;
      }
      if (s.nl.indexOf(ql) === 0) score += 4;
      out.push([score, s]);
    });
    out.sort(function (a, b) { return b[0] - a[0] || a[1].n.localeCompare(b[1].n); });
    return { hits: out.slice(0, 40).map(function (x) { return x[1]; }), total: out.length };
  }
  var fcss = document.createElement('style');
  fcss.textContent =
    '.pf [hidden]{display:none!important}.pf{margin:2px 0 6px}.pf-q{display:block;font-weight:800;font-size:15px;margin:6px 0 6px;color:#0F172A}' +
    '.pf input{display:block;width:100%;box-sizing:border-box;font-size:17px;padding:13px 14px;border:1.5px solid #CBD5E1;border-radius:14px;background:#fff}' +
    '.pf input:focus{outline:3px solid #C7D2FE;border-color:#4F46E5}' +
    '.pf-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 2px}' +
    '.pf-chip{border:1.5px solid #C7D2FE;background:#EEF2FF;color:#3730A3;border-radius:999px;padding:9px 15px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;min-height:40px}' +
    '.pf-chip:hover,.pf-chip:focus{background:#E0E7FF;outline:none}' +
    '.pf-list{list-style:none;margin:8px 0 0;padding:0;max-height:330px;overflow:auto;border:1px solid #E2E8F0;border-radius:14px;background:#fff}.pf-list:empty{display:none}' +
    '.pf-opt{display:block;width:100%;text-align:left;background:#fff;border:0;border-bottom:1px solid #F1F5F9;padding:12px 14px;font:inherit;cursor:pointer;color:#0F172A;min-height:52px}' +
    '.pf-opt:hover,.pf-opt:focus{background:#EEF2FF;outline:none}.pf-opt b{display:block;font-size:15px;line-height:1.3}.pf-opt span{display:block;font-size:13px;color:#64748B;margin-top:2px}' +
    '.pf-note{padding:12px 14px;color:#64748B;font-size:14px;line-height:1.5}' +
    '.pf-done{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;background:#F0FDF4;border:1.5px solid #86EFAC;border-radius:14px;padding:12px 14px;margin:6px 0 10px;font-size:15px;color:#14532D}' +
    '.pf-done b{color:#0F172A}.pf-done small{display:block;color:#475569;font-size:13px}.pf-done .grow{flex:1;min-width:180px}' +
    '.pf button.pf-link{font:inherit;font-size:14px;color:#4F46E5;background:none;border:0;padding:4px 0;cursor:pointer;text-decoration:underline;font-weight:700}' +
    '.pf-tip{font-size:13px;color:#64748B;margin:6px 0 0;line-height:1.5}.pf-more{font-size:14px;margin:10px 0 0;color:#64748B;display:flex;flex-wrap:wrap;gap:4px 14px}' +
    '.pf-err{color:#B91C1C;font-weight:700;font-size:14px;margin:8px 0 0}.pf-err:empty{display:none}';
  document.head.appendChild(fcss);
  function schoolBlock(holder) {
    var old = holder.querySelector('input[name="school"]');
    if (old && old.value && !mem.school) mem.school = old.value;
    holder.innerHTML = '<div class="pf pd-sch">' +
      '<div id="pfStep1"><label class="pf-q" for="pfPlace">1. Where is your school?</label>' +
        '<input id="pfPlace" autocomplete="off" spellcheck="false" placeholder="Type your city or district, e.g. Gurugram">' +
        '<div class="pf-chips" id="pfChips"></div><ul class="pf-list" id="pfPlaceL" role="listbox" aria-label="Places"></ul></div>' +
      '<div class="pf-done" id="pfPlaceDone" hidden><span class="grow">📍 <b id="pfPlaceName"></b></span><button type="button" class="pf-link" id="pfPlaceChange">Change</button></div>' +
      '<div id="pfStep2" hidden><label class="pf-q" for="pfFind">2. Find your school</label>' +
        '<input id="pfFind" autocomplete="off" spellcheck="false" placeholder="Type a few letters of your school\u2019s name">' +
        '<p class="pf-tip">A few letters are enough: <b>green valley</b>, <b>dps</b>, <b>kv</b>, your area or your PIN code.</p>' +
        '<ul class="pf-list" id="pfSchL" role="listbox" aria-label="Schools"></ul>' +
        '<p class="pf-more"><button type="button" class="pf-link" id="pfWide" hidden></button><button type="button" class="pf-link" id="pfOwnBtn">My school isn\u2019t in the list</button></p></div>' +
      '<div class="pf-done" id="pfSchDone" hidden><span class="grow">✓ <b id="pfSchName"></b><small id="pfSchSub"></small></span><button type="button" class="pf-link" id="pfSchChange">Change</button></div>' +
      '<div id="pfOwn" hidden><label class="pf-q" for="pfOwnIn">Type your school\u2019s full name</label>' +
        '<input id="pfOwnIn" maxlength="120" autocomplete="off" placeholder="e.g. Green Valley Public School, Sector 45">' +
        '<p class="pf-more"><button type="button" class="pf-link" id="pfDK">I\u2019m not sure of my school\u2019s name</button><button type="button" class="pf-link" id="pfBack">Back to the list</button></p></div>' +
      '<input type="hidden" name="school" id="pdSch">' +
      '<p class="pf-err" id="pfErr" role="alert"></p><div class="pd-count"></div></div>';
    var $ = function (id) { return holder.querySelector('#' + id); };
    var schoolIn = $('pdSch'), list = [], timer = 0;
    function setSchool(v, sub) {
      schoolIn.value = mem.school = v || '';
      $('pfErr').textContent = '';
      if (v && sub !== null) { $('pfSchName').textContent = v.split(',')[0]; $('pfSchSub').textContent = sub || v.split(',').slice(1).join(',').trim(); }
    }
    function show(step) {      /* 'place' | 'find' | 'picked' | 'own' */
      $('pfStep1').hidden = step !== 'place'; $('pfPlaceDone').hidden = step === 'place';
      $('pfStep2').hidden = step !== 'find'; $('pfSchDone').hidden = step !== 'picked'; $('pfOwn').hidden = step !== 'own';
    }
    function opt(html, i) { return '<li><button type="button" class="pf-opt" data-i="' + i + '">' + html + '</button></li>'; }
    /* step 1: the place */
    function drawPlaces() {
      var q = $('pfPlace').value, ps = findPlaces(q), L = $('pfPlaceL');
      L.innerHTML = !low(q) ? '' : ps.length ? ps.map(function (p, i) { return opt('<b>' + esc(p.label) + '</b><span>' + esc(p.dt ? p.st : 'every district') + ' · ' + p.n.toLocaleString('en-IN') + ' schools</span>', i); }).join('')
        : '<li class="pf-note">No place matches “' + esc(q) + '”. Try your district\u2019s name, or tap a city below the box.</li>';
      Array.prototype.forEach.call(L.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { pickPlace(ps[+b.dataset.i]); }; });
    }
    function pickPlace(p, keepSchool) {
      if (!p) return;
      mem.place = p; $('pfPlaceName').textContent = p.label + (p.dt ? ', ' + p.st : '');
      if (!keepSchool) setSchool('');
      show(keepSchool && mem.school ? 'picked' : 'find');
      $('pfFind').value = ''; $('pfSchL').innerHTML = '<li class="pf-note">Loading the schools of ' + esc(p.label) + '…</li>';
      $('pfWide').hidden = !p.dt; $('pfWide').textContent = 'Not here? Search all of ' + p.st;
      Promise.all(p.ids.map(loadDistrict)).then(function (ls) {
        if (mem.place !== p) return;
        list = [].concat.apply([], ls);
        $('pfSchL').innerHTML = '<li class="pf-note">' + list.length.toLocaleString('en-IN') + ' schools in ' + esc(p.label) + '. Start typing your school\u2019s name above.</li>';
        if (!keepSchool) $('pfFind').focus();
      }).catch(function () { $('pfSchL').innerHTML = '<li class="pf-note">The school list didn\u2019t load. Check the internet, or tap “My school isn\u2019t in the list”.</li>'; });
    }
    /* step 2: the school */
    function drawSchools() {
      var q = $('pfFind').value, L = $('pfSchL');
      if (!list.length) return;
      if (!low(q)) { L.innerHTML = '<li class="pf-note">' + list.length.toLocaleString('en-IN') + ' schools in ' + esc(mem.place.label) + '. Start typing your school\u2019s name above.</li>'; return; }
      var r = findSchools(list, q);
      L.innerHTML = r.hits.length ? r.hits.map(function (s, i) { return opt('<b>' + esc(s.n) + '</b><span>' + esc([s.t, s.pin].filter(Boolean).join(' · ')) + '</span>', i); }).join('') +
        (r.total > r.hits.length ? '<li class="pf-note">Showing ' + r.hits.length + ' of ' + r.total.toLocaleString('en-IN') + '. Type a little more to narrow it down.</li>' : '')
        : '<li class="pf-note">No school matches “' + esc(q) + '”. Try fewer letters' + (mem.place.dt ? ', search all of ' + esc(mem.place.st) : '') + ', or tap “My school isn\u2019t in the list”.</li>';
      Array.prototype.forEach.call(L.querySelectorAll('[data-i]'), function (b) { b.onclick = function () { pickSchool(r.hits[+b.dataset.i]); }; });
    }
    function pickSchool(s) {
      var nl = s.n.toLowerCase(), dt = mem.place.dt || '';
      var v = [s.n].concat([s.t, dt].filter(function (x, i, a) { return x && a.indexOf(x) === i && nl.indexOf(x.toLowerCase()) < 0; })).join(', ').slice(0, 120);
      setSchool(v, [s.t, s.pin].filter(Boolean).join(' · '));
      show('picked');
      countInto(holder.querySelector('.pd-count'), { school: v, label: s.n });
    }
    $('pfPlace').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(drawPlaces, 120); });
    $('pfPlace').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('pfPlaceL').querySelector('[data-i]'); if (b) b.click(); } });
    $('pfFind').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(drawSchools, 120); });
    $('pfFind').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('pfSchL').querySelector('[data-i]'); if (b) b.click(); } });
    $('pfPlaceChange').onclick = function () { mem.place = null; setSchool(''); list = []; $('pfPlace').value = ''; $('pfPlaceL').innerHTML = ''; show('place'); $('pfPlace').focus(); };
    $('pfSchChange').onclick = function () { setSchool(''); show('find'); $('pfFind').focus(); drawSchools(); };
    $('pfWide').onclick = function () { pickPlace(placeFor(mem.place.st, '')); };
    $('pfOwnBtn').onclick = function () { setSchool(''); show('own'); $('pfOwnIn').value = ''; $('pfOwnIn').focus(); };
    $('pfBack').onclick = function () { setSchool(''); show('find'); $('pfFind').focus(); };
    $('pfOwnIn').addEventListener('input', function () { var v = this.value.trim(); setSchool(v ? v + (mem.place && mem.place.dt && v.toLowerCase().indexOf(mem.place.dt.toLowerCase()) < 0 ? ', ' + mem.place.dt : '') : '', null); });
    $('pfDK').onclick = function () { var v = 'Not sure' + (mem.place ? ' (' + mem.place.label + (mem.place.dt ? ', ' + mem.place.st : '') + ')' : ''); $('pfOwnIn').value = v; setSchool(v, null); };
    loadLib().then(function () {
      $('pfChips').innerHTML = QUICK.map(function (c, i) { return placeFor(c[1], c[2]) ? '<button type="button" class="pf-chip" data-q="' + i + '">' + esc(c[0]) + '</button>' : ''; }).join('');
      Array.prototype.forEach.call($('pfChips').querySelectorAll('[data-q]'), function (b) { var c = QUICK[+b.dataset.q]; b.onclick = function () { pickPlace(placeFor(c[1], c[2], !c[2] || c[0] === c[2] ? c[0] : c[0] + ' (' + c[2] + ')')); }; });
      if (mem.place) pickPlace(placeFor(mem.place.st, mem.place.dt, mem.place.label), true);
      if (mem.school) { schoolIn.value = mem.school; $('pfSchName').textContent = mem.school.split(',')[0]; $('pfSchSub').textContent = mem.school.split(',').slice(1).join(',').trim(); show('picked'); }
      else if (!mem.place) show('place');
    }).catch(function () { show('own'); $('pfBack').hidden = true; $('pfPlaceDone').hidden = true; });
    show(mem.school ? 'picked' : 'place');
    if (mem.school) { schoolIn.value = mem.school; $('pfSchName').textContent = mem.school.split(',')[0]; }
  }
  /* The school must be chosen (or typed) before the account is made. */
  document.addEventListener('submit', function (e) {
    var f = e.target, s = f && f.querySelector && f.querySelector('#pdSch');
    if (!s || f.id !== 'af' || s.value.trim()) return;
    e.preventDefault(); e.stopPropagation();
    var err = f.querySelector('#pfErr'); if (err) err.textContent = 'Please choose your school (step 1 and 2), or tap “My school isn\u2019t in the list”.';
    var box = f.querySelector('#pfPlace:not([hidden])') || f.querySelector('#pfFind') || f.querySelector('#pfOwnIn');
    if (f.querySelector('.pf')) f.querySelector('.pf').scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (box && box.offsetParent) box.focus();
  }, true);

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
    orig.call(API, 'plans', {}).then(function (r) { var a = document.getElementById('pdBuy'); if (a && r && r.plans) a.textContent = 'Pay ₹' + r.plans.test.price.toLocaleString('en-IN') + ' and start now →'; }).catch(function () {});
    /* pay right here: Razorpay opens at once, and the new code fills in without leaving the page */
    function paidHere(v) {
      var inp = document.getElementById('pdCode'); if (!v || !v.code || !inp) return false;
      inp.value = v.code; mem.check = null; check(true);
      var box = document.getElementById('pdBuyBox');
      if (box) { box.className = 'pd-paid'; box.innerHTML = '✓ <b>Payment received.</b> Your access code <b>' + esc(v.code) + '</b> is filled in' + (v.emailedTo ? ' and emailed to ' + esc(v.emailedTo) : '') + '. Take a screenshot to keep it, then fill in the rest below.'; }
      try { inp.closest('.pd-code').scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      return true;
    }
    document.getElementById('pdBuy').onclick = function () {
      if (window.CaremelCheckout) window.CaremelCheckout.buy({ plan: 'test', onDone: paidHere }); else location.href = 'https://caremel.in/?buy=test';
    };
    document.getElementById('pdRef').onclick = function () {
      if (window.CaremelCheckout) window.CaremelCheckout.askRef({ plan: 'test', onDone: paidHere }); else location.href = 'https://caremel.in/#plans';
    };
  }
  function start() {
    var app = document.getElementById('app'); if (!app) return;
    new MutationObserver(enhance).observe(app, { childList: true, subtree: true });
    enhance();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
