/* Caremel: remembers which ad or link brought a visitor, so a payment or test sign-up can be credited to its campaign.
   Reads the utm tags of the address (utm_source, utm_medium, utm_campaign, utm_content) and keeps them in this browser
   for 60 days; a newer tagged visit replaces an older one. Without tags, the site the visitor came from is kept instead.
   Nothing is sent anywhere by this file: the thank-you page and the test sign-up send it with their own request.
   It also keeps a friend's referral code from a ?ref= link, for the checkout. */
(function () {
  'use strict';
  var KEY = 'caremel.src', KEEP = 60 * 864e5;
  var clean = function (s, n) { return String(s || '').toLowerCase().replace(/[^a-z0-9_.\-]/g, '').slice(0, n || 60); };
  function read() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && Date.now() - o.t < KEEP ? o : null; } catch (e) { return null; }
  }
  var old = read(), q = new URLSearchParams(location.search), now = null, ref = '';
  /* A friend's referral link (?ref=REF-XXXXXX): kept for 60 days and filled in at checkout. */
  (function () {
    var r = String(q.get('ref') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^REF/, '');
    if (r.length === 6) try { localStorage.setItem('caremel.ref', JSON.stringify({ code: 'REF-' + r, t: Date.now() })); } catch (e) {}
  })();
  try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
  if (/(^|\.)(caremel\.in|razorpay\.com|netlify\.app|google\.com|googleusercontent\.com)$/.test(ref) && !/^google\.[a-z.]+$/.test(ref)) ref = '';
  if (q.get('utm_source') || q.get('utm_campaign')) {
    now = { s: clean(q.get('utm_source')), m: clean(q.get('utm_medium')), c: clean(q.get('utm_campaign')), a: clean(q.get('utm_content')) };
  } else if (ref && !old) {
    now = { s: '', m: '', c: '', a: '' };
  }
  if (now) {
    now.ref = clean(ref, 80);
    now.land = location.pathname.slice(0, 80);
    now.fc = old ? (old.fc || old.c || '') : now.c;
    now.f = old && old.f ? old.f : Date.now();
    now.t = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) {}
  }
  window.CAREMEL_SRC = function () {
    var o = read();
    return o ? { s: o.s, m: o.m, c: o.c, a: o.a, fc: o.fc, ref: o.ref, land: o.land, t: o.f } : null;
  };
})();
