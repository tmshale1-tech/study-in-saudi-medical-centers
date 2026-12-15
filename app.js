/* Guide site: language, routing, countries and centers. Countries and medical texts come from data/guide-data.js (window.QA); site text from i18n.js (window.L). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var QA = window.QA, A = QA.A, root = document.documentElement;
  var lang = QA.lang(), S, T, C = {}, filt = 'all', city = 0, pend = null, cur = null;
  var fmt = function (s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); };
  var norm = QA.norm, cname = function (c) { return QA.cname(c, lang); };
  var count = function (c) { return (C[c.en] || []).reduce(function (s, x) { return s + x[1].length; }, 0); };
  var units = function (n) {
    var u = S.unit_c, w = u;
    if (typeof u === 'object') { var r = 'other'; try { r = new Intl.PluralRules(lang).select(n); } catch (e) {} w = u[r] || u.other; }
    return fmt(S.cnt || '{n} {u}', { n: n, u: w });
  };
  var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var flag = function (iso) { return /^[A-Z]{2}$/.test(iso) ? '<img class="fl" src="images/flags/' + iso.toLowerCase() + '.webp" alt="" width="24" height="18" loading="lazy">' : ''; };
  var linkify = function (s) { return E(s).replace(/(wafid\.com[\w\/\-]*)/g, '<a dir="ltr" href="https://$1" target="_blank" rel="noopener">$1</a>').replace(/(absher\.sa)/g, '<a dir="ltr" href="https://www.absher.sa/" target="_blank" rel="noopener">$1</a>').replace(/(customercare@mofa\.gov\.sa)/g, '<a href="mailto:$1">$1</a>').replace(/(920011114)/g, '<a href="tel:$1">$1</a>'); };
  var get = function (k) { return k.split('.').reduce(function (o, p) { return o && o[p]; }, S); };

  // ---------- CSV ----------
  function parseCSV(t) {
    var rows = [], row = [], f = '', q = false;
    t = t.replace(/^﻿/, '');
    for (var i = 0; i < t.length; i++) {
      var ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function loadCenters() {
    return fetch('data/centers.csv').then(function (r) { return r.text(); }).then(function (t) {
      var rows = parseCSV(t).slice(1), by = {};
      rows.forEach(function (r) {
        if (!r[0] || !r[2]) return;
        var m = by[r[0]] = by[r[0]] || {}; (m[r[1]] = m[r[1]] || []).push([r[2], r[3], r[4], r[5], r[6]]);
      });
      Object.keys(by).forEach(function (k) {
        C[k] = Object.keys(by[k]).map(function (c) { return [c, by[k][c]]; }).sort(function (a, b) { return b[1].length - a[1].length; });
      });
    }).catch(function () {});
  }

  // ---------- language ----------
  var sel = $('#lang');
  Object.keys(QA.LN).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = QA.LN[k]; sel.appendChild(o); });
  function setLang(l, fromQA) {
    if (!L[l]) l = 'ar';
    lang = l; S = L[l]; T = QA.I[l] || QA.I.en; sel.value = l;
    if (!fromQA) QA.setLang(l);
    root.lang = l; root.dir = QA.RTL.indexOf(l) > -1 ? 'rtl' : 'ltr';
    document.title = S.title; sel.setAttribute('aria-label', S.lang);
    renderStatic(); route(true);
  }
  sel.addEventListener('change', function () { setLang(sel.value); });
  document.addEventListener('qa-lang', function (e) { if (e.detail !== lang) setLang(e.detail, true); });

  function renderStatic() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.innerHTML = linkify(get(el.getAttribute('data-t'))); });
    Array.prototype.forEach.call(document.querySelectorAll('#nav a'), function (a, i) { a.textContent = S.nav[i]; });
    $('#bigt').title = S.big; $('#bigt').setAttribute('aria-label', S.big);
    $('#who').innerHTML = S.who.map(function (w) { return '<span>' + E(w) + '</span>'; }).join('');
    $('#q').placeholder = S.q_ph; $('#fq').placeholder = S.filt_ph;
    Array.prototype.forEach.call(document.querySelectorAll('.stats span'), function (s, i) { s.textContent = S.st[i]; });
    $('#path').innerHTML = S.path.map(function (p, i) { return '<div class="step"><i>' + (i + 1) + '</i><div><b>' + E(p[0]) + '</b><span>' + E(p[1]) + '</span></div></div>'; }).join('');
    var ic = ['<path d="M12 5v14M5 12h14"/><rect x="3" y="3" width="18" height="18" rx="4"/>', '<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4"/>', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h4"/>'];
    var hr = ['#medical', '#absher', '#gulf'], ar = root.dir === 'rtl' ? '←' : '→';
    $('#cards').innerHTML = S.cards.map(function (c, i) { return '<a href="' + hr[i] + '"><div class="ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + ic[i] + '</svg></div><h3>' + E(c[0]) + '</h3><p>' + E(c[1]) + '</p><em>' + E(c[2]) + ' ' + ar + '</em></a>'; }).join('');
    $('#scope').innerHTML = '<b>' + E(S.scope[0]) + '</b> ' + E(S.scope[1]);
    $('#warn').innerHTML = '<b>' + E(S.warn[0]) + '</b> ' + linkify(S.warn[1]);
    var lt = S.lead_t.split(/[،,]\s*/); $('#lead_t').innerHTML = E(lt[0]) + (lt[1] ? '، <span>' + E(lt.slice(1).join(', ')) + '</span>' : '');
    if (lang !== 'ar') $('#lead_t').innerHTML = $('#lead_t').innerHTML.replace('، ', ', ');
    ['k', 'cp'].forEach(function (p) {
      $('#' + p + '0').textContent = S[p][0]; $('#' + p + '1').textContent = S[p][1]; $('#' + p + '2').textContent = S[p][2];
      var tr = $('#' + p + '3'); tr.style.display = S[p][3] ? '' : 'none'; tr.innerHTML = S[p][3] ? '<small>' + E(S.lead_tr) + '</small>' + E(S[p][3]) : '';
    });
    $('#absteps').innerHTML = S.ab_steps.map(function (s) { return '<div><div><b>' + E(s[0]) + '</b><p>' + linkify(s[1]) + '</p></div></div>'; }).join('');
    $('#abact').innerHTML = S.ab_act.map(function (s) { return '<div><b>' + E(s[0]) + '</b>' + E(s[1]) + '</div>'; }).join('');
    $('#abpre').innerHTML = '<h3>' + E(S.ab_pre_t) + '</h3>' + S.ab_pre.map(function (s) { return '<p><b>' + E(s[0]) + '</b> ' + E(s[1]) + '</p>'; }).join('');
    $('#abhelp').innerHTML = '<h3>' + E(S.ab_help_t) + '</h3>' + S.ab_help.map(function (s) { return '<p>' + E(s) + '</p>'; }).join('');
    $('#abnote').textContent = S.ab_note;
    $('#gfc').innerHTML = S.gf_c.map(function (s, i) { return '<li>' + (i === 2 ? E(s).replace(/(Absher|أبشر|ابشر|আবশের)/, '<a href="#absher">$1</a>') : E(s)) + '</li>'; }).join('');
    $('#gulfl').innerHTML = A.filter(function (c) { return c.r === 'gulf'; }).map(function (c) { return '<a class="btn" href="#c-' + c.iso + '">' + flag(c.iso) + E(cname(c)) + '</a>'; }).join('');
    faq();
    $('#src').innerHTML = SRC.map(function (s) { return '<li><a href="' + E(s[0]) + '" target="_blank" rel="noopener">' + E(lang === 'ar' ? s[1] : s[2]) + '</a></li>'; }).join('');
    try { $('#upd').textContent = new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date(2026, 11, 7)); } catch (e) { $('#upd').textContent = '2026-12-07'; }
    Array.prototype.forEach.call(document.querySelectorAll('.arr'), function (x) { x.textContent = root.dir === 'rtl' ? '←' : '→'; });
    chips(); list(); stats();
  }
  function stats() {
    var n = 0, k = 0; A.forEach(function (c) { var x = count(c); n += x; if (x) k++; });
    if (n) { $('#st0').textContent = n.toLocaleString('en'); $('#st2').textContent = k; }
    $('#st1').textContent = A.length;
  }
  function faq() {
    var ul = function (a) { return '<ul>' + a.map(function (x) { return '<li>' + linkify(x) + '</li>'; }).join('') + '</ul>'; };
    var items = [
      [S.fq_route_t, '<p>' + E(S.fq_route[0]) + '</p>' + ul(S.fq_route.slice(1))],
      [S.fq_pre_t, ul(S.fq_pre)],
      [T.c_validity, '<p>' + linkify(T.f_validity) + '</p>'],
      [T.c_rejected, ul(T.f_rejected.concat(S.fq_rej_x))],
      [T.c_apostille, ul(T.f_apostille.concat([S.fq_ap_x])) + '<p><a href="https://www.hcch.net/en/instruments/conventions/authorities1/?cid=41" target="_blank" rel="noopener">' + E(S.fq_ap_l) + '</a></p>'],
      [T.c_arrival, ul(T.f_arrival)],
      [T.c_verify, '<p>' + linkify(T.f_verify) + '</p>']
    ];
    $('#faql').innerHTML = items.map(function (x) { return '<details><summary>' + E(x[0]) + '</summary><div>' + x[1] + '</div></details>'; }).join('');
  }

  // ---------- countries list ----------
  function chips() {
    var cnt = { all: A.length }; A.forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; });
    $('#chips').innerHTML = ['all', 'wafid', 'embassy', 'tasheer', 'gulf', 'special'].map(function (k) { return '<button data-k="' + k + '" class="' + (k === filt ? 'on' : '') + '">' + E(k === 'all' ? S.all : S.routes[k]) + ' (' + (cnt[k] || 0) + ')</button>'; }).join('');
  }
  $('#chips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; filt = b.getAttribute('data-k'); chips(); list(); });
  $('#fq').addEventListener('input', list);
  function hay(c) { return norm([c.ar, c.en, c.al || '', cname(c)].join(' ')); }
  function list() {
    var q = norm($('#fq').value.trim()), coll;
    try { coll = new Intl.Collator(lang); } catch (e) { coll = { compare: function (a, b) { return a < b ? -1 : 1; } }; }
    var out = A.filter(function (c) { return (filt === 'all' || c.r === filt) && (!q || hay(c).indexOf(q) > -1); })
      .sort(function (a, b) { return coll.compare(cname(a), cname(b)); })
      .map(function (c) { var n = count(c); return '<a href="#c-' + c.iso + '"><span>' + flag(c.iso) + E(cname(c)) + '<small>' + E(lang === 'en' ? '' : c.en) + (n ? (lang === 'en' ? '' : ' · ') + E(units(n)) : '') + '</small></span><span class="tag ' + c.r + '">' + E(S.routes[c.r]) + '</span></a>'; });
    $('#clist').innerHTML = out.join('') || '<p class="empty">' + E(S.none) + '</p>';
  }

  // ---------- country page ----------
  function coverName(en) { var c = A.filter(function (x) { return x.en === en; })[0]; return c ? cname(c) : en; }
  function renderC() {
    var c = cur;
    if (!c) { $('#cbody').innerHTML = '<p class="crumb"><a href="#medical">' + E(S.nav[1]) + '</a></p>'; return; }
    var ol = function (a) { return '<ol>' + a.map(function (x) { return '<li>' + linkify(x) + '</li>'; }).join('') + '</ol>'; };
    var r = '';
    if (c.r === 'wafid') r = '<p>' + E(T.r_wafid) + '</p>' + ol(T.s_wafid) + '<div class="links"><a class="btn main" href="https://wafid.com/book-appointment/" target="_blank" rel="noopener">' + E(T.l_book) + '</a><a class="btn" href="https://wafid.com/en/medical-center/search/" target="_blank" rel="noopener">' + E(S.c_off) + '</a></div>';
    else if (c.r === 'embassy') r = '<p>' + E(T.r_embassy) + '</p>' + ol(T.s_embassy) + (c.s ? '<div class="note i">' + linkify(T.spec[c.s]) + '</div>' : '');
    else { r = '<p>' + E(T['r_' + c.r]) + '</p>' + (c.s ? '<div class="note i">' + linkify(T.spec[c.s] || '') + '</div>' : ol(T.s_embassy)); }
    var notes = [];
    c.n.forEach(function (n) {
      if (n[0] === 'N') notes.push(E(fmt(T.out21, { n: n[1] })));
      else if (n[0] === 'R') notes.push(E(T.resid));
      else if (n[0] === 'X' || n[0] === 'M' || n[0] === 'P') notes.push(linkify(T['m_' + n[0]]));
      else notes.push(E(fmt(T['m_' + n[0]], { c: coverName(n[1]) })));
    });
    c.v.forEach(function (v) { notes.push('<b>' + E(T[v === 'polio' ? 'v_polio' : 'v_yf']) + '</b>'); });
    notes.push(E(T[c.a === 'th' ? 'a_th' : c.a ? 'a_yes' : 'a_no']));
    var links = c.l.map(function (l) { return '<a class="btn" href="' + E(l[1]) + '" target="_blank" rel="noopener">' + E(T['l_' + l[0]]) + '</a>'; }).join('');
    var n = count(c), back = root.dir === 'rtl' ? '←' : '→';
    $('#cbody').innerHTML = '<div class="crumb"><a href="#home">' + E(S.nav[0]) + '</a> ' + back + ' <a href="#medical">' + E(S.nav[1]) + '</a> ' + back + ' ' + E(cname(c)) + '</div>' +
      '<div class="chead"><h2>' + flag(c.iso) + E(cname(c)) + (lang !== 'en' ? ' <small>' + E(c.en) + '</small>' : '') + '</h2><span class="tag ' + c.r + '" style="font-size:15px;padding:6px 14px">' + E(S.c_route) + ': ' + E(S.routes[c.r]) + '</span></div>' +
      '<div class="two"><div class="box"><h3>' + E(S.c_need) + '</h3>' + r + '</div><div class="box facts"><h3>' + E(S.c_info) + '</h3>' + notes.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '<div class="links">' + links + '</div></div></div>' +
      '<h3 style="margin-top:30px">' + E(fmt(S.c_list, { c: cname(c) })) + (n ? ' <span class="tag">' + E(units(n)) + '</span>' : '') + '</h3>' +
      (n ? '<div class="cities" id="cities"></div><input class="fin" id="cq" type="search" placeholder="' + E(S.c_search_ph) + '" aria-label="search"><div class="cc" id="cc"></div>' : '<p class="empty" style="margin-bottom:40px">' + E(S.c_none) + '</p>');
    if (n) { cityBar(); centers(); $('#cq').addEventListener('input', centers); }
  }
  function cityBar() { $('#cities').innerHTML = C[cur.en].map(function (x, i) { return '<button data-i="' + i + '" class="' + (i === city ? 'on' : '') + '">' + E(x[0]) + ' (' + x[1].length + ')</button>'; }).join(''); }
  document.addEventListener('click', function (e) { var b = e.target.closest('#cities button'); if (!b) return; city = +b.getAttribute('data-i'); $('#cq').value = ''; cityBar(); centers(); });
  function centers() {
    var q = norm($('#cq').value.trim()), all = C[cur.en];
    var rows = q ? all.reduce(function (a, x) { return a.concat(x[1].map(function (r) { return r.concat([x[0]]); })); }, []).filter(function (r) { return norm(r.join(' ')).indexOf(q) > -1; })
      : all[city][1].map(function (r) { return r.concat([all[city][0]]); });
    $('#cc').innerHTML = rows.map(function (r) {
      var m = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([r[0], r[1], r[5], cur.en].filter(Boolean).join(', '));
      var tel = (r[2] || '').replace(/[^\d+]/g, '');
      return '<div class="ctr"><b>' + E(r[0]) + '</b><div class="ad">' + E(r[1]) + (q ? ' · ' + E(r[5]) : '') + '</div>' + (r[2] ? '<div class="tel">' + E(r[2]) + '</div>' : '') +
        '<div class="acts">' + (tel ? '<a class="btn main" href="tel:' + E(tel) + '">' + E(S.b_call) + '</a>' : '') + '<a class="btn" href="' + E(m) + '" target="_blank" rel="noopener">' + E(S.b_map) + '</a>' +
        (r[3] ? '<a class="btn" href="mailto:' + E(r[3]) + '" title="' + E(r[3]) + '">' + E(S.b_mail) + '</a>' : '') + (r[4] ? '<a class="btn" href="' + E(r[4]) + '" target="_blank" rel="noopener">' + E(S.b_web) + '</a>' : '') + '</div></div>';
    }).join('') || '<p class="empty">' + E(S.none) + '</p>';
  }

  // ---------- search ----------
  function sug() {
    var q = norm($('#q').value.trim()), box = $('#sug');
    if (q.length < 2) { box.style.display = 'none'; return; }
    var out = A.filter(function (c) { return hay(c).indexOf(q) > -1; }).slice(0, 5).map(function (c) { return '<a href="#c-' + c.iso + '"><span>' + flag(c.iso) + E(cname(c)) + '</span><small>' + E(S.routes[c.r]) + '</small></a>'; });
    var ci = [], ct = [];
    A.forEach(function (c) { (C[c.en] || []).forEach(function (x, i) {
      if (ci.length < 4 && norm(x[0]).indexOf(q) > -1) ci.push('<a href="#c-' + c.iso + '" data-city="' + i + '"><span dir="ltr">' + E(x[0]) + '</span><small>' + E(fmt(S.city_in, { c: cname(c) })) + ' · ' + E(units(x[1].length)) + '</small></a>');
      if (q.length > 2) x[1].forEach(function (r) { if (ct.length < 5 && norm(r[0]).indexOf(q) > -1) ct.push('<a href="#c-' + c.iso + '" data-city="' + i + '"><span dir="ltr">' + E(r[0]) + '</span><small>' + E(x[0]) + ' · ' + E(cname(c)) + '</small></a>'); });
    }); });
    box.innerHTML = out.concat(ci, ct).join('') || '<a>' + E(S.none) + '</a>'; box.style.display = 'block';
  }
  $('#q').addEventListener('input', sug);
  $('#q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = $('#sug a[href]'); if (a) a.click(); } });
  $('#sug').addEventListener('click', function (e) { var a = e.target.closest('a[data-city]'); if (a) pend = +a.getAttribute('data-city'); $('#sug').style.display = 'none'; $('#q').value = ''; });
  document.addEventListener('click', function (e) { if (!e.target.closest('.sbox')) $('#sug').style.display = 'none'; });

  // ---------- routing ----------
  var views = ['home', 'medical', 'absher', 'gulf', 'faq'];
  function route(keep) {
    var h = location.hash.slice(1) || 'home', v = /^c-[A-Z]{2}$/.test(h) ? 'country' : (views.indexOf(h) > -1 ? h : 'home');
    Array.prototype.forEach.call(document.querySelectorAll('section.v'), function (s) { s.classList.toggle('on', s.id === 'v-' + v); });
    Array.prototype.forEach.call(document.querySelectorAll('#nav a'), function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + (v === 'country' ? 'medical' : v)); });
    if (v === 'country') {
      var iso = h.slice(2), same = cur && cur.iso === iso;
      cur = A.filter(function (c) { return c.iso === iso; })[0];
      if (pend != null) { city = pend; pend = null; } else if (!(keep && same)) city = 0;
      renderC();
      if (cur) try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'country/' + iso + '/' + lang, title: cname(cur), event: true }); } catch (e) {}
    }
    if (keep !== true) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { route(false); });

  // ---------- accessibility ----------
  [['bigt', 'big'], ['hic', 'hc']].forEach(function (p) {
    var b = $('#' + p[0]);
    var set = function (v) { root.classList.toggle(p[1], v); b.setAttribute('aria-pressed', v); store('a11y-' + p[1], v ? '1' : '0'); };
    set(store('a11y-' + p[1]) === '1'); b.addEventListener('click', function () { set(!root.classList.contains(p[1])); });
  });

  setLang(store('qa_lang') || 'ar');
  loadCenters().then(function () { stats(); list(); if (cur) renderC(); });
})();
