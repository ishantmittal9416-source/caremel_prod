/* Caremel checkout: every plan through one Razorpay checkout.
   CaremelCheckout.open({ plan: 'test' | 'plus' | 'retake' | 'counsel' }) opens a short form, asks the Caremel server for an order
   (the server sets the price, checks referral codes and retake eligibility), opens Razorpay, then confirms the payment with the server.
   Preview sites (*.netlify.app) use Razorpay test mode; caremel.in takes real payments. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbxJUl5TGZ6QSDULjrqenCE9k-9KI3pouMwfEq-8PMjMlL_DN1QdBENnZOBk9L_LMeZrkw/exec';
  var TEST = /(^|\.)netlify\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  var WA = function (t) { return 'https://wa.me/917027613441?text=' + encodeURIComponent(t); };
  var DEF = { plans: { test: { price: 499 }, plus: { price: 1499 }, retake: { price: 299 }, counsel: { price: 1000 } }, refDiscount: 100, refReward: 100 };
  var INFO = {
    test: { t: 'Caremel Test + report card', s: 'All five skills, the report card, the strongest skill and what to work on next.' },
    plus: { t: 'Test + report card + counselling call', s: 'Everything in the test, plus a 45-minute call to go through the report and agree a 4-week plan.' },
    retake: { t: 'Retake the Caremel Test', s: 'A fresh test on the same login. The new report card shows how each skill has moved.' },
    counsel: { t: 'Counselling call', s: 'A 45-minute call to go through the report card and agree a 4-week plan for the weakest skill.' }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var inr = function (n) { return '₹' + Number(n).toLocaleString('en-IN'); };
  function call(action, p) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action }, p || {})) })
      .then(function (r) { return r.json(); });
  }
  var plansP = null;
  function plans() {
    if (!plansP) plansP = call('plans').then(function (r) { return r && r.ok ? r : DEF; }).catch(function () { return DEF; });
    return plansP;
  }
  function storedRef() {
    try { var o = JSON.parse(localStorage.getItem('caremel.ref') || 'null'); return o && Date.now() - o.t < 60 * 864e5 ? o.code : ''; } catch (e) { return ''; }
  }
  function src() { return (window.CAREMEL_SRC && window.CAREMEL_SRC()) || undefined; }
  var rzpP = null;
  function loadRzp() {
    if (window.Razorpay) return Promise.resolve();
    if (!rzpP) rzpP = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.async = true;
      s.onload = ok; s.onerror = function () { rzpP = null; no(new Error('checkout')); }; document.head.appendChild(s);
    });
    return rzpP;
  }

  /* ---------- styles ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.ck-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:28px 14px}' +
    '.ck{width:min(520px,100%);background:#fff;color:#0F172A;border-radius:24px;padding:26px 24px 22px;box-shadow:0 30px 80px -20px rgba(15,23,42,.45);position:relative;font-size:15px;line-height:1.45}' +
    '.ck h3{margin:0 34px 4px 0;font-size:22px;letter-spacing:-.02em;line-height:1.15}.ck .ck-s{margin:0 0 16px;color:#475569;font-size:14px}' +
    '.ck-x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:0;background:#F1F5F9;font-size:20px;cursor:pointer;color:#0F172A}' +
    '.ck-plans{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 16px}' +
    '.ck-plan{border:2px solid #E2E8F0;border-radius:16px;padding:12px;text-align:left;background:#fff;cursor:pointer;font:inherit;color:inherit}' +
    '.ck-plan b{display:block;font-size:22px;letter-spacing:-.02em}.ck-plan span{display:block;font-size:13px;color:#475569;margin-top:2px}' +
    '.ck-plan[aria-pressed=true]{border-color:#4F46E5;background:#EEF2FF;box-shadow:0 0 0 3px #C7D2FE}' +
    '.ck label{display:block;font-weight:600;font-size:13.5px;margin:0 0 12px}.ck label small{font-weight:500;color:#64748B}' +
    '.ck input,.ck select{display:block;width:100%;margin-top:5px;padding:12px 13px;border-radius:12px;border:1.5px solid #CBD5E1;font:inherit;font-size:16px;background:#fff;color:#0F172A}' +
    '.ck input:focus,.ck select:focus{outline:3px solid #C7D2FE;border-color:#4F46E5}' +
    '.ck-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:480px){.ck-row{grid-template-columns:1fr}.ck{padding:22px 16px 18px}.ck-plan b{font-size:19px}}' +
    '.ck-ref input{text-transform:uppercase;letter-spacing:1px}.ck-note{font-size:13px;margin:-6px 0 12px;min-height:1em}.ck-note.ok{color:#047857}.ck-note.bad{color:#B91C1C}' +
    '.ck-sum{background:#F8FAFC;border-radius:14px;padding:12px 14px;margin:4px 0 14px;font-size:14px}.ck-sum div{display:flex;justify-content:space-between;gap:10px;padding:2px 0}' +
    '.ck-sum .tot{font-weight:800;font-size:17px;border-top:1px solid #E2E8F0;margin-top:6px;padding-top:8px}.ck-sum .off{color:#047857}' +
    '.ck-pay{width:100%;border:2px solid #0F172A;border-radius:999px;background:#2DD4BF;color:#0F172A;font:inherit;font-weight:800;font-size:18px;min-height:56px;cursor:pointer;box-shadow:4px 4px 0 #0F172A}' +
    '.ck-pay:disabled{opacity:.55;cursor:default;box-shadow:none}.ck-msg{margin:12px 0 0;font-size:14px;min-height:1em;color:#334155}.ck-msg.bad{color:#B91C1C}.ck-msg a{color:#4F46E5;font-weight:700}' +
    '.ck-fine{margin:12px 0 0;font-size:12.5px;color:#64748B;text-align:center}.ck-test{background:#FEF3C7;color:#92400E;border-radius:10px;padding:8px 10px;font-size:13px;margin:0 0 14px}';
  document.head.appendChild(css);

  /* ---------- the form ---------- */
  function open(opt) {
    opt = opt || {};
    var plan = INFO[opt.plan] ? opt.plan : 'test', existing = plan === 'retake' || plan === 'counsel';
    var bg = document.createElement('div'); bg.className = 'ck-bg';
    var gradeOpts = '<option value="">Choose</option>' + [6, 7, 8, 9, 10, 11, 12].map(function (g) { return '<option value="' + g + '">Grade ' + g + '</option>'; }).join('');
    bg.innerHTML = '<div class="ck" role="dialog" aria-modal="true" aria-labelledby="ckT">' +
      '<button type="button" class="ck-x" aria-label="Close">×</button>' +
      '<h3 id="ckT"></h3><p class="ck-s" id="ckS"></p>' +
      (TEST ? '<p class="ck-test">Preview site: Razorpay test mode. Use a Razorpay test card or UPI ID; no real money moves.</p>' : '') +
      (existing ? '' : '<div class="ck-plans" role="group" aria-label="Choose a plan"><button type="button" class="ck-plan" data-p="test"><b id="ckPt">₹499</b><span>Test + report card</span></button>' +
        '<button type="button" class="ck-plan" data-p="plus"><b id="ckPp">₹1,499</b><span>+ a 45-minute counselling call</span></button></div>') +
      '<form id="ckF" novalidate>' +
      (existing ? '<label>Student’s Caremel login email <small>· the email used to sign up for the test</small><input name="studentEmail" type="email" required autocomplete="email"></label><p class="ck-note" id="ckEl"></p>' : '') +
      '<label>Parent’s name<input name="name" required maxlength="80" autocomplete="name"></label>' +
      '<div class="ck-row"><label>Email <small>· the code and receipt come here</small><input name="email" type="email" required autocomplete="email"></label>' +
      '<label>Mobile <small>· for WhatsApp</small><input name="phone" type="tel" inputmode="tel" required maxlength="14" autocomplete="tel" placeholder="10-digit number"></label></div>' +
      (plan === 'counsel' ? '' : '<label>' + (plan === 'retake' ? 'Grade for the retake <small>· the same or a higher grade</small>' : 'Student’s grade') + '<select name="grade" required>' + gradeOpts + '</select></label>') +
      (existing ? '' : '<label class="ck-ref">Friend’s referral code <small>· optional, saves ₹100</small><input name="ref" maxlength="12" autocomplete="off" spellcheck="false" placeholder="REF-XXXXXX"></label><p class="ck-note" id="ckRn"></p>') +
      '<div class="ck-sum" id="ckSum"></div>' +
      '<button class="ck-pay" id="ckPay" type="submit">Pay securely</button>' +
      '<p class="ck-msg" id="ckMsg" role="status" aria-live="polite"></p>' +
      '<p class="ck-fine">Secure checkout by Razorpay · UPI, cards, netbanking · Questions? <a href="' + WA('Hi! I have a question about the Caremel test before I pay.') + '" target="_blank" rel="noopener">WhatsApp us</a></p>' +
      '</form></div>';
    document.body.appendChild(bg);
    var $ = function (id) { return bg.querySelector('#' + id); }, f = $('ckF'), P = DEF, ref = { code: '', off: 0, ok: false }, elig = null, busy = false;
    var prevFocus = document.activeElement, prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function close() { if (busy) return; bg.remove(); document.body.style.overflow = prevOverflow; document.removeEventListener('keydown', onKey); try { prevFocus && prevFocus.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    bg.addEventListener('mousedown', function (e) { if (e.target === bg) close(); });
    bg.querySelector('.ck-x').onclick = close;
    function msg(h, bad) { var m = $('ckMsg'); m.className = 'ck-msg' + (bad ? ' bad' : ''); m.innerHTML = h || ''; }
    function price() { return (P.plans[plan] || DEF.plans[plan]).price; }
    function draw() {
      $('ckT').textContent = INFO[plan].t; $('ckS').textContent = INFO[plan].s;
      Array.prototype.forEach.call(bg.querySelectorAll('.ck-plan'), function (b) { b.setAttribute('aria-pressed', b.dataset.p === plan ? 'true' : 'false'); });
      if ($('ckPt')) { $('ckPt').textContent = inr(P.plans.test.price); $('ckPp').textContent = inr(P.plans.plus.price); }
      var off = ref.ok ? ref.off : 0, tot = price() - off;
      $('ckSum').innerHTML = '<div><span>' + esc(INFO[plan].t) + '</span><span>' + inr(price()) + '</span></div>' +
        (off ? '<div class="off"><span>Friend’s code ' + esc(ref.code) + '</span><span>−' + inr(off) + '</span></div>' : '') +
        '<div class="tot"><span>To pay</span><span>' + inr(tot) + '</span></div>';
      $('ckPay').textContent = 'Pay ' + inr(tot) + ' securely →';
      $('ckPay').disabled = busy || (existing && elig && !(plan === 'retake' ? elig.canRetake : elig.canCounsel));
    }
    Array.prototype.forEach.call(bg.querySelectorAll('.ck-plan'), function (b) { b.onclick = function () { plan = b.dataset.p; draw(); }; });
    plans().then(function (r) { P = r; draw(); });
    draw();

    /* referral code: prefilled from a ?ref= link, checked with the server */
    var refIn = f.elements.ref, refTimer = 0;
    function checkRef() {
      var raw = refIn.value.trim(), n = $('ckRn');
      if (!raw) { ref = { code: '', off: 0, ok: false }; n.className = 'ck-note'; n.textContent = ''; draw(); return Promise.resolve(); }
      n.className = 'ck-note'; n.textContent = 'Checking the code…';
      return call('refCheck', { code: raw, email: f.elements.email.value, phone: f.elements.phone.value }).then(function (r) {
        if (r.valid) { ref = { code: r.code, off: r.discount, ok: true }; refIn.value = r.code; n.className = 'ck-note ok'; n.textContent = '✓ Code applied: you save ' + inr(r.discount) + '.'; }
        else { ref = { code: '', off: 0, ok: false }; n.className = 'ck-note bad'; n.textContent = r.message || 'That code didn’t work.'; }
        draw();
      }).catch(function () { n.className = 'ck-note'; n.textContent = 'We couldn’t check the code just now. It is checked again when you pay.'; ref = { code: raw, off: P.refDiscount || 100, ok: true }; draw(); });
    }
    if (refIn) {
      refIn.value = opt.ref || storedRef();
      refIn.addEventListener('input', function () { clearTimeout(refTimer); refTimer = setTimeout(checkRef, 600); });
      refIn.addEventListener('blur', checkRef);
      if (refIn.value) checkRef();
    }

    /* retake and counselling: the student must already have a Caremel account */
    var stIn = f.elements.studentEmail;
    function checkElig() {
      var em = stIn.value.trim(), n = $('ckEl');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { elig = null; n.className = 'ck-note'; n.textContent = ''; draw(); return Promise.resolve(); }
      n.className = 'ck-note'; n.textContent = 'Looking up the test…';
      return call('eligibility', { email: em }).then(function (r) {
        elig = r; var yes = plan === 'retake' ? r.canRetake : r.canCounsel;
        n.className = 'ck-note ' + (yes ? 'ok' : 'bad');
        n.textContent = yes ? '✓ Found the test' + (r.grade ? ' (Grade ' + r.grade + ')' : '') + '.' : (plan === 'retake' ? r.retakeWhy : r.counselWhy);
        if (yes && plan === 'retake' && r.grade && f.elements.grade && !f.elements.grade.value) {
          f.elements.grade.value = String(r.grade);
          Array.prototype.forEach.call(f.elements.grade.options, function (o) { if (o.value && +o.value < +r.grade) o.disabled = true; });
        }
        draw();
      }).catch(function () { elig = null; n.className = 'ck-note'; n.textContent = ''; draw(); });
    }
    if (stIn) { stIn.addEventListener('blur', checkElig); stIn.addEventListener('change', checkElig); if (opt.studentEmail) { stIn.value = opt.studentEmail; checkElig(); } }
    setTimeout(function () { var first = f.querySelector('input'); if (first) first.focus(); }, 30);

    /* pay */
    f.onsubmit = function (e) {
      e.preventDefault(); if (busy) return;
      var el = f.elements, need = Array.prototype.filter.call(f.querySelectorAll('[required]'), function (x) { return !String(x.value).trim(); });
      if (need.length) { need[0].focus(); msg('Please fill in ' + (need[0].closest('label').firstChild.textContent || 'every field').trim().toLowerCase() + '.', true); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.email.value.trim())) { el.email.focus(); msg('Please check the email address.', true); return; }
      if (!/^(\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/.test(el.phone.value.trim())) { el.phone.focus(); msg('Please enter a 10-digit Indian mobile number.', true); return; }
      busy = true; draw(); msg('Starting a secure checkout…');
      var body = { plan: plan, name: el.name.value.trim(), email: el.email.value.trim(), phone: el.phone.value.trim(), grade: el.grade ? el.grade.value : '',
        studentEmail: stIn ? stIn.value.trim() : '', ref: refIn && ref.ok ? ref.code : '', test: TEST, src: src() };
      Promise.all([call('order', body), loadRzp()]).then(function (res) {
        var o = res[0];
        if (!o || !o.ok) throw { user: (o && o.error) || 'We couldn’t start the payment.' };
        msg('Complete the payment in the Razorpay window.');
        var rz = new window.Razorpay({
          key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.orderId, name: 'Caremel', description: o.title,
          prefill: o.prefill, notes: { plan: o.plan }, theme: { color: '#4F46E5' },
          handler: function (r) {
            msg('Payment received. Confirming…');
            var tries = 0;
            (function confirm() {
              tries++;
              call('verify', { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature, src: src() }).then(function (v) {
                if (!v.ok) throw { user: v.error };
                try { localStorage.removeItem('caremel.ref'); } catch (e) {}
                location.href = String(v.next || '/paid/').replace(/^https:\/\/caremel\.in/, location.origin);
              }).catch(function (err) {
                if (!(err && err.user) && tries < 4) return setTimeout(confirm, 2500);
                busy = false; draw();
                msg((err && err.user ? esc(err.user) + ' ' : 'We couldn’t confirm the payment from here. ') + 'Your payment is safe: <a href="/paid/?razorpay_payment_id=' + encodeURIComponent(r.razorpay_payment_id) + '">open your confirmation page</a> or <a href="' + WA('Hi! I paid for Caremel (payment ' + r.razorpay_payment_id + ') and need help.') + '" target="_blank" rel="noopener">WhatsApp us</a>.', true);
              });
            })();
          },
          modal: { ondismiss: function () { if (busy && !/Confirming/.test($('ckMsg').textContent)) { busy = false; draw(); msg('Payment not completed. You can try again.'); } } }
        });
        rz.on('payment.failed', function (r) { msg('The payment didn’t go through' + (r && r.error && r.error.description ? ': ' + esc(r.error.description) : '') + '. You can try again or use another method.', true); });
        rz.open();
      }).catch(function (err) {
        busy = false; draw();
        msg(err && err.user ? esc(err.user) : 'The secure checkout didn’t open. Check your connection and try again, or <a href="' + WA('Hi! I’d like to buy the Caremel ' + INFO[plan].t + '. The checkout didn’t open for me.') + '" target="_blank" rel="noopener">message us for a payment link</a>.', true);
      });
    };
  }

  window.CaremelCheckout = { open: open, plans: plans, ref: storedRef, test: TEST };
})();
