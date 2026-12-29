/* Caremel site: scroll reveals, counters, the mini life game, skills, the Grade 6-12 journey, the growth slider and the school heatmap. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- reveal on scroll + counters ---------- */
  function count(el) {
    var to = +el.dataset.to, t0 = null;
    if (still) { el.textContent = to; return; }
    var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target; io.unobserve(el);
      el.classList.add('in');
      if (el.classList.contains('count')) count(el);
      Array.prototype.forEach.call(el.querySelectorAll ? el.querySelectorAll('.count') : [], count);
    });
  }, { threshold: 0.15 }) : null;
  Array.prototype.forEach.call(document.querySelectorAll('.reveal, .count, #heat'), function (el) {
    var standalone = el.classList.contains('reveal') || el.id === 'heat' || !el.parentElement.closest('.reveal');
    if (!standalone) return;
    if (io) io.observe(el);
    else { el.classList.add('in'); Array.prototype.forEach.call(el.classList.contains('count') ? [el] : el.querySelectorAll('.count'), function (c) { c.textContent = c.dataset.to; }); }
  });

  /* ---------- confetti ---------- */
  function burst(x, y) {
    if (still) return;
    var cols = ['#2DD4BF', '#4F46E5', '#0F172A', '#A5B4FC'];
    for (var i = 0; i < 26; i++) {
      var b = document.createElement('i'); b.className = 'burst';
      var a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 160;
      b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.background = cols[i % 4];
      b.style.setProperty('--x', Math.cos(a) * r + 'px'); b.style.setProperty('--y', Math.sin(a) * r + 120 + 'px');
      document.body.appendChild(b); setTimeout(function (n) { n.remove(); }, 1200, b);
    }
  }

  /* ---------- the life quiz: 3 moments → how did it feel → the offer ---------- */
  var ICON = {
    money: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="46" fill="#2DD4BF"/><circle cx="60" cy="60" r="35" fill="none" stroke="#0F172A" stroke-width="4" stroke-dasharray="6 6"/><text x="60" y="77" text-anchor="middle" font-family="Inter Tight,sans-serif" font-weight="800" font-size="46" fill="#0F172A">₹</text></svg>',
    think: '<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="26" y="8" width="68" height="104" rx="14" fill="#0F172A"/><rect x="33" y="22" width="54" height="74" rx="6" fill="#EEF2FF"/><rect x="38" y="30" width="40" height="16" rx="8" fill="#4F46E5"/><text x="58" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Inter,sans-serif">90%+</text><rect x="44" y="54" width="38" height="14" rx="7" fill="#2DD4BF"/><circle cx="60" cy="104" r="3" fill="#475569"/></svg>',
    rights: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M18 34a14 14 0 0 1 14-14h40a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14H44l-16 14V66a14 14 0 0 1-10-14z" fill="#0F172A"/><path d="M50 58h44a12 12 0 0 1 12 12v14a12 12 0 0 1-12 12v10L82 96H50a12 12 0 0 1-12-12V70a12 12 0 0 1 12-12z" fill="#2DD4BF"/><text x="44" y="48" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="Inter,sans-serif">haha</text></svg>'
  };
  var GAME = [
    { k: 'Money', ic: 'money', q: 'Same ₹11,000 phone. Deal A: pay now, get ₹500 cashback. Deal B: “No-Cost EMI”, ₹1,000 × 12 months + ₹199 processing fee. How much more does B really cost?',
      o: ['₹0. It’s no-cost.', '₹1,000', '₹1,199', '₹1,699'], a: 3, why: 'A costs ₹10,500. B costs ₹12,199. That’s ₹1,699 more.' },
    { k: 'Thinking', ic: 'think', q: 'A coaching ad: “9 out of 10 of our students scored 90%+!” What should you ask first?',
      o: ['Which coaching centre is it?', 'Is 90% even a good score?', 'How many students joined, and how many were left out of the count?', 'What did the 10th student score?'], a: 2, why: '“9 out of 10” means nothing until you know who wasn’t counted.' },
    { k: 'Rights & ethics', ic: 'rights', q: 'A classmate is being mocked in the class group chat. Everyone is replying with laughing faces.',
      o: ['Laugh along so you’re not next.', 'Leave the group quietly.', 'Reply with a joke about the bully.', 'Message the classmate privately, and tell a teacher or parent if it carries on.'], a: 3, why: 'Back the person, then bring in an adult. Staying silent isn’t neutral.' }
  ];
  var FEEL = [
    ['easy', 'Easy, honestly', 'Easy? The full test has much harder ones. Let’s find your ceiling.'],
    ['tricky', 'Trickier than I thought', 'Tricky is good. That’s exactly where growing starts.'],
    ['think', 'Made me think', 'That’s the whole idea. Now imagine that across all five skills.']
  ];
  var ALL = ['Money', 'Thinking', 'Rights & ethics', 'Teamwork', 'Self-control'];
  var game = $('game'), gi = 0, score = [], feel = null;
  var WA = function (txt) { return 'https://wa.me/917027613441?text=' + encodeURIComponent(txt); };
  var dots = function (n) { return '<div class="g-dots" aria-label="Step ' + (n + 1) + ' of 5">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < n ? 'done' : i === n ? 'now' : '') + '"></i>'; }).join('') + '</div>'; };

  function drawGame() {
    if (!game) return;
    if (gi < GAME.length) return drawQuestion();
    if (!feel) return drawFeel();
    drawOffer();
  }
  function drawQuestion() {
    var g = GAME[gi];
    game.innerHTML = '<div class="g-top">' + dots(gi) + '<span class="g-skill">' + esc(g.k) + '</span></div>' +
      '<div class="g-scene">' + ICON[g.ic] + '<p class="g-q">' + esc(g.q) + '</p></div>' +
      '<div class="g-opts">' + g.o.map(function (o, i) { return '<button type="button" class="g-opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div><div id="g-after"></div>';
    Array.prototype.forEach.call(game.querySelectorAll('.g-opt'), function (b) {
      b.onclick = function () {
        var i = +b.dataset.i, ok = i === g.a; score[gi] = ok;
        Array.prototype.forEach.call(game.querySelectorAll('.g-opt'), function (x, j) { x.disabled = true; if (j === g.a) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        if (ok) { var r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }
        $('g-after').innerHTML = '<p class="g-why"><b>' + (ok ? 'Yes!' : 'Close.') + '</b> ' + esc(g.why) + '</p><button type="button" class="pill dark g-next" id="g-next">' + (gi < GAME.length - 1 ? 'Next moment →' : 'One last thing →') + '</button>';
        $('g-next').onclick = function () { gi++; drawGame(); };
        $('g-next').focus();
      };
    });
  }
  function drawFeel() {
    var got = score.filter(Boolean).length;
    game.innerHTML = '<div class="g-top">' + dots(3) + '<span class="g-skill">You</span></div>' +
      '<div class="g-feel"><p class="scribble">' + got + ' out of 3!</p><h3>How did those feel?</h3>' +
      '<div class="feel-row">' + FEEL.map(function (f) { return '<button type="button" class="feel" data-f="' + f[0] + '"><span class="feel-face face-' + f[0] + '" aria-hidden="true"></span>' + esc(f[1]) + '</button>'; }).join('') + '</div></div>';
    Array.prototype.forEach.call(game.querySelectorAll('.feel'), function (b) {
      b.onclick = function () { feel = b.dataset.f; drawGame(); game.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); };
    });
  }
  var TEST_URL = '/test/';
  var REF = function () { return window.CaremelCheckout ? window.CaremelCheckout.ref() : ''; };
  function drawOffer() {
    var got = score.filter(Boolean).length, f = FEEL.filter(function (x) { return x[0] === feel; })[0];
    var rows = ALL.map(function (k) {
      var idx = GAME.map(function (g) { return g.k; }).indexOf(k);
      if (idx < 0) return '<div class="lr locked"><span>' + esc(k) + '</span><em><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Locked</em></div>';
      return '<div class="lr"><span>' + esc(k) + '</span><em class="' + (score[idx] ? 'ok' : 'no') + '">' + (score[idx] ? 'Nailed it' : 'Room to grow') + '</em></div>';
    }).join('');
    game.innerHTML = '<div class="g-top">' + dots(4) + '<span class="g-skill">Your next step</span></div>' +
      '<div class="offer">' +
        '<div class="offer-l"><p class="scribble">' + esc(f[2]) + '</p><h3>3 moments showed a little.<br>The full test shows <span class="hl">the whole you.</span></h3>' +
          '<div class="lockcard"><p class="lc-k">Your life card so far · ' + got + '/3</p>' + rows + '</div></div>' +
        '<div class="offer-r">' +
          '<ul class="incl">' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>All 5 skills, tested in depth</li>' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>Your own Caremel report card</li>' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>Your strongest skill, and what to work on next</li>' +
            '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>At home, at your pace, in English or Hindi</li>' +
          '</ul>' +
          '<div class="plan-pick" role="group" aria-label="Choose a plan">' +
            '<button type="button" class="plan-opt" data-plan="test" aria-pressed="true"><b class="pp-test">₹499</b><span>Test + report card</span></button>' +
            '<button type="button" class="plan-opt" data-plan="plus" aria-pressed="false"><b class="pp-plus">₹1,499</b><span>+ a 45-minute counselling call</span></button>' +
          '</div>' +
          '<button type="button" class="unlock" id="unlock"><span class="unlock-shine" aria-hidden="true"></span>Unlock my full test <span aria-hidden="true">→</span></button>' +
          '<p class="pay-msg" id="pay-msg" role="status"></p>' +
          (REF() ? '<p class="ref-note">Friend’s code <b>' + esc(REF()) + '</b> applied at checkout: you save ₹100.</p>' : '') +
          '<p class="after">Pay, and the test opens straight away. Your access code is emailed to you too.</p>' +
          '<p class="secure"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Secure checkout by Razorpay · UPI, cards, netbanking</p>' +
          '<p class="offer-links"><a href="' + WA('Hi! I tried the Caremel life quiz (' + got + '/3). I have a question before I buy the full test.') + '" target="_blank" rel="noopener">Ask us something first</a> · <a href="' + WA('Hi! I tried the Caremel life quiz. I’d like the Caremel test for students at our school.') + '" target="_blank" rel="noopener">I’m buying for a school</a> · <button type="button" class="linkbtn" id="again">Play again</button></p>' +
          '<p class="offer-links">Already paid? <a href="' + TEST_URL + '">Start with your code →</a></p>' +
          '<p class="offer-links">Took Caremel before? <a href="/next/">Retake it, or book a counselling call →</a></p>' +
        '</div>' +
      '</div>';
    $('again').onclick = function () { gi = 0; score = []; feel = null; drawGame(); };
    var pick = 'test';
    Array.prototype.forEach.call(game.querySelectorAll('.plan-opt'), function (b) {
      b.onclick = function () { pick = b.dataset.plan; Array.prototype.forEach.call(game.querySelectorAll('.plan-opt'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); };
    });
    if (window.CaremelCheckout) window.CaremelCheckout.plans().then(function (r) {
      var t = game.querySelector('.pp-test'), p = game.querySelector('.pp-plus');
      if (t) t.textContent = '₹' + r.plans.test.price.toLocaleString('en-IN'); if (p) p.textContent = '₹' + r.plans.plus.price.toLocaleString('en-IN');
    });
    $('unlock').onclick = function () {
      if (window.CaremelCheckout) { window.CaremelCheckout.buy({ plan: pick }); return; }
      $('pay-msg').innerHTML = 'The secure checkout didn’t open here. <a href="' + WA('Hi! I’d like to buy the Caremel test for myself. The checkout didn’t open for me.') + '" target="_blank" rel="noopener">Message us and we’ll send you a payment link</a>.';
    };
    if (got >= 2) { var r = game.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 120); }
  }
  drawGame();

  /* ---------- every 'Take the test' / 'Buy' button opens Razorpay in one tap; [data-ref] asks for a friend's code first ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-buy]'), function (b) {
    b.addEventListener('click', function (e) { if (!window.CaremelCheckout) return; e.preventDefault(); window.CaremelCheckout.buy({ plan: b.getAttribute('data-buy') }); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-ref]'), function (b) {
    b.addEventListener('click', function (e) { if (!window.CaremelCheckout) return; e.preventDefault(); window.CaremelCheckout.askRef({ plan: b.getAttribute('data-ref') || 'test' }); });
  });
  if (window.CaremelCheckout) window.CaremelCheckout.plans().then(function (r) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-price]'), function (el) { var p = r.plans[el.getAttribute('data-price')]; if (p) el.textContent = '₹' + p.price.toLocaleString('en-IN'); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ref-off]'), function (el) { el.textContent = '₹' + (r.refDiscount || 100); });
  });
  /* Links you can share: caremel.in/?buy=test, ?buy=plus, ?buy=retake, ?buy=counsel (add &ref=REF-XXXXXX for a friend's code). */
  (function () {
    var buy = new URLSearchParams(location.search).get('buy');
    if (buy === 'retake' || buy === 'counsel') location.replace('/next/?buy=' + buy);
    else if ((buy === 'test' || buy === 'plus') && window.CaremelCheckout) setTimeout(function () { window.CaremelCheckout.buy({ plan: buy }); }, 150);
  })();

  /* ---------- floating 'Take the test' button ---------- */
  var fc = $('float-cta'), hero = document.querySelector('.hero'), playSec = $('play'), talk = $('talk');
  if (fc && hero) {
    var onScroll = function () {
      var y = window.scrollY, hb = hero.offsetTop + hero.offsetHeight;
      var nearPlay = playSec && Math.abs(playSec.getBoundingClientRect().top) < window.innerHeight * 0.6;
      var nearTalk = talk && talk.getBoundingClientRect().top < window.innerHeight;
      fc.hidden = !(y > hb - 100 && !nearPlay && !nearTalk);
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- skills flip ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.skill'), function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
  });

  /* ---------- the journey, Grade 6 to 12 ---------- */
  var CUR = window.CAREMEL_CURRICULUM, road = $('road'), stop = $('stop');
  var G = {
    6: ['Know yourself', 'Name the feeling before it drives.', '<circle cx="60" cy="60" r="50" fill="#2DD4BF"/><path d="M60 92s-30-17-30-40a15 15 0 0 1 30-7 15 15 0 0 1 30 7c0 23-30 40-30 40z" fill="#0F172A"/>'],
    7: ['Get along', 'Listen first. Disagree without a fight.', '<circle cx="60" cy="60" r="50" fill="#4F46E5"/><circle cx="44" cy="50" r="12" fill="#fff"/><circle cx="76" cy="50" r="12" fill="#2DD4BF"/><path d="M24 92c3-14 11-20 20-20s17 6 20 20M56 92c3-14 11-20 20-20s17 6 20 20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'],
    8: ['Decide well', 'The pause between impulse and action.', '<circle cx="60" cy="60" r="50" fill="#2DD4BF"/><path d="M60 26v68M60 46l-26 16M60 46l26 16" stroke="#0F172A" stroke-width="7" stroke-linecap="round"/><circle cx="34" cy="64" r="9" fill="#4F46E5"/><circle cx="86" cy="64" r="9" fill="#fff"/>'],
    9: ['Make a difference', 'Spot a problem. Design the fix.', '<circle cx="60" cy="60" r="50" fill="#4F46E5"/><path d="M60 24a24 24 0 0 1 14 44v10H46V68a24 24 0 0 1 14-44z" fill="#2DD4BF"/><path d="M48 88h24M52 96h16" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'],
    10: ['Handle pressure', 'A board year, handled with a plan.', '<circle cx="60" cy="60" r="50" fill="#2DD4BF"/><circle cx="60" cy="62" r="28" fill="#fff" stroke="#0F172A" stroke-width="6"/><path d="M60 46v16l10 8" stroke="#4F46E5" stroke-width="6" stroke-linecap="round"/><path d="M50 26h20" stroke="#0F172A" stroke-width="6" stroke-linecap="round"/>'],
    11: ['Build & lead', 'Pitch it. Price it. Lead the team.', '<circle cx="60" cy="60" r="50" fill="#4F46E5"/><path d="M30 86l18-22 14 12 26-32" fill="none" stroke="#2DD4BF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M74 44h14v14" fill="none" stroke="#2DD4BF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'],
    12: ['Launch', 'Money, choices and a life plan, defended out loud.', '<circle cx="60" cy="60" r="50" fill="#2DD4BF"/><path d="M60 20c14 10 20 24 20 40l-9 11H49l-9-11c0-16 6-30 20-40z" fill="#fff" stroke="#0F172A" stroke-width="5"/><circle cx="60" cy="48" r="7" fill="#4F46E5"/><path d="M50 74l-8 16 14-6M70 74l8 16-14-6" fill="#4F46E5"/>']
  };
  if (CUR && road) {
    var grades = Object.keys(CUR).map(Number), cur = 6;
    road.innerHTML = '<span class="road-fill" id="road-fill"></span>' + grades.map(function (g) { return '<button type="button" role="tab" class="g-btn" data-g="' + g + '" aria-selected="false" aria-label="Grade ' + g + '">' + g + '</button>'; }).join('');
    road.addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (b) showGrade(+b.dataset.g); });
    var showGrade = function (g) {
      cur = g;
      Array.prototype.forEach.call(road.querySelectorAll('.g-btn'), function (b) { var n = +b.dataset.g; b.setAttribute('aria-selected', n === g ? 'true' : 'false'); b.classList.toggle('past', n < g); });
      $('road-fill').style.width = (92 * (g - 6) / 6) + '%';
      var flat = []; CUR[g].forEach(function (u) { u.s.forEach(function (s) { flat.push(s); }); });
      var pick = [0, 11, flat.length - 1].map(function (i) { return { n: i + 1, s: flat[i] }; });
      var t = G[g];
      stop.innerHTML = '<div><svg class="stop-ico" viewBox="0 0 120 120" aria-hidden="true">' + t[2] + '</svg><p class="stop-t">Grade ' + g + ': ' + esc(t[0]) + '</p><p class="stop-s">' + esc(t[1]) + '</p></div>' +
        '<div class="stop-cards">' + pick.map(function (p) { return '<div class="sc"><span class="sc-k">SESSION ' + p.n + ' OF 24</span><h3>' + esc(p.s[0]) + '</h3><p>' + esc(p.s[2].split(/;\s*/)[0]) + '.</p></div>'; }).join('') +
        '<button type="button" class="all-btn" id="all-btn" aria-expanded="false">See all 24 sessions</button><div class="all-list" id="all-list" hidden>' + flat.map(function (s) { return '<span>' + esc(s[0]) + '</span>'; }).join('') + '</div></div>';
      $('all-btn').onclick = function () { var l = $('all-list'), open = l.hidden; l.hidden = !open; this.setAttribute('aria-expanded', open ? 'true' : 'false'); this.textContent = open ? 'Show fewer' : 'See all 24 sessions'; };
    };
    showGrade(6);
  }

  /* ---------- watch a child grow (illustration) ---------- */
  var SK = [['Money', [20, 30, 42, 55, 64, 76, 88]], ['Thinking', [30, 38, 50, 58, 70, 80, 90]], ['Rights & ethics', [25, 35, 40, 52, 62, 74, 84]], ['Teamwork', [35, 42, 55, 60, 72, 82, 92]], ['Self-control', [15, 25, 35, 48, 60, 70, 80]]];
  var NOTE = { 6: 'just starting', 7: 'finding their voice', 8: 'thinking before acting', 9: 'making things happen', 10: 'steady under pressure', 11: 'leading others', 12: 'ready for the world' };
  var band = function (v) { return v < 25 ? 'Emerging' : v < 45 ? 'Developing' : v < 65 ? 'Capable' : v < 85 ? 'Strong' : 'Outstanding'; };
  var yr = $('year');
  if (yr) {
    $('bars').innerHTML = SK.map(function (s, i) { return '<div class="bar"><div class="bar-t"><span>' + esc(s[0]) + '</span><em id="bn' + i + '"></em></div><div class="bar-r"><div class="bar-f" id="bf' + i + '"></div></div></div>'; }).join('');
    var setYear = function () {
      var g = +yr.value, k = g - 6;
      yr.style.setProperty('--p', (k / 6 * 100) + '%');
      $('cl-g').textContent = 'Grade ' + g;
      $('grow-note').textContent = 'Grade ' + g + ': ' + NOTE[g];
      SK.forEach(function (s, i) { $('bf' + i).style.width = s[1][k] + '%'; $('bn' + i).textContent = band(s[1][k]); });
    };
    yr.addEventListener('input', setYear); setYear();
  }

  /* ---------- school heatmap (illustration) ---------- */
  var heat = $('heat');
  if (heat) {
    var H = [['8A', 3, 4, 3, 3, 2], ['8B', 2, 3, 4, 3, 3], ['8C', 1, 3, 3, 2, 3], ['8D', 3, 2, 3, 5, 2]];
    heat.innerHTML = '<span></span>' + ['Money', 'Thinking', 'Rights', 'Teamwork', 'Self-control'].map(function (h) { return '<span class="hh">' + h + '</span>'; }).join('') +
      H.map(function (r) { return '<span class="hr">' + r[0] + '</span>' + r.slice(1).map(function (v, j) { return '<i class="l' + v + (r[0] === '8C' && j === 0 ? ' flag' : '') + '" style="transition-delay:' + (Math.random() * 0.5).toFixed(2) + 's"></i>'; }).join(''); }).join('');
    heat.insertAdjacentHTML('afterend', '<p class="heat-n">8C needs money skills → next term leans there.</p>');
    if (!io) heat.classList.add('in');
  }
})();
