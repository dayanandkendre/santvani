/* utsav-cards.js
 * होमपेजवरील "सध्याचे सण-उत्सव" विभाग पंचांग CSV वरून आपोआप भरतो.
 * - panchang.csv: columns date, marathi_date, tithi, nakshatra, vishesh, vishesh_link, mukhya, smaran
 * - utsav-cards.csv (ऐच्छिक): link, image, title, blurb  (कार्डची इमेज/शीर्षक/ओळ बदलण्यासाठी)
 * फक्त ज्या ओळीत vishesh_link आहे आणि ते पान प्रत्यक्ष अस्तित्वात आहे तेच कार्ड दिसते.
 * काही बिघडले तर विभागातील मूळ (स्थिर) कार्ड तसेच राहतात.
 */
(function () {
  'use strict';
  var root = document.getElementById('current-festivals');
  if (!root) return;
  var grid = root.querySelector('[data-utsav-grid]');
  var strip = root.querySelector('[data-saint-strip]');
  var stripList = root.querySelector('[data-saint-list]');
  if (!grid) return;

  var SRC = root.getAttribute('data-panchang') || '/data/panchang.csv';
  var META = root.getAttribute('data-cards') || '/data/utsav-cards.csv';
  var WINDOW_DAYS = parseInt(root.getAttribute('data-window') || '21', 10);
  var MIN_CARDS = parseInt(root.getAttribute('data-min') || '4', 10);
  var MAX_CARDS = parseInt(root.getAttribute('data-max') || '6', 10);
  var SAINT_DAYS = parseInt(root.getAttribute('data-saint-window') || '30', 10);
  var SAINT_MAX = parseInt(root.getAttribute('data-saint-max') || '8', 10);
  var IMG_EKADASHI = '/images/cat-ekadashi.webp';
  var IMG_DEFAULT = '/images/cat-utsav-wari.webp';

  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var rows = [], row = [], f = '', q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f.length || row.length) { row.push(f); rows.push(row); }
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim(); });
    return rows.slice(1).filter(function (r) { return r.length > 1 || (r[0] || '').trim(); }).map(function (r) {
      var o = {}; head.forEach(function (h, k) { o[h] = (r[k] || '').trim(); }); return o;
    });
  }

  function todayIST() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) {
      var d = new Date(Date.now() + 5.5 * 3600 * 1000); return d.toISOString().slice(0, 10);
    }
  }
  function dayNum(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000; }
  function dev(n) { return String(n).replace(/\d/g, function (d) { return '०१२३४५६७८९'[d]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function dateLabel(iso) {
    try {
      return new Date(iso + 'T12:00:00+05:30').toLocaleDateString('mr-IN', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'Asia/Kolkata' });
    } catch (e) { return iso; }
  }
  function when(diff) { return diff === 0 ? 'आज' : diff === 1 ? 'उद्या' : dev(diff) + ' दिवसांनी'; }
  function isSaint(r) {
    return r.vishesh_link.indexOf('/pages/saints/') === 0 || /पुण्यतिथी|पुण्यदिन|संजीवन समाधी/.test(r.vishesh);
  }
  function defaultImage(link) { return /ekadashi/.test(link) ? IMG_EKADASHI : IMG_DEFAULT; }

  var existsCache = {};
  try { existsCache = JSON.parse(sessionStorage.getItem('utsavExists') || '{}'); } catch (e) {}
  function pageExists(link) {
    if (link in existsCache) return Promise.resolve(existsCache[link]);
    return fetch(link, { method: 'HEAD' }).then(function (r) {
      existsCache[link] = r.ok;
      try { sessionStorage.setItem('utsavExists', JSON.stringify(existsCache)); } catch (e) {}
      return r.ok;
    }).catch(function () { return true; });
  }

  function get(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.text(); });
  }

  Promise.all([get(SRC), get(META).catch(function () { return ''; })]).then(function (res) {
    var rows = parseCSV(res[0]);
    var meta = {};
    parseCSV(res[1] || '').forEach(function (m) { if (m.link) meta[m.link] = m; });
    var today = todayIST(), t0 = dayNum(today);

    var upcoming = rows.filter(function (r) { return r.vishesh_link && r.date >= today; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });

    // संत जयंती / पुण्यतिथी
    var saints = [], seenS = {};
    upcoming.forEach(function (r) {
      if (!isSaint(r) || seenS[r.vishesh_link + r.date]) return;
      if (dayNum(r.date) - t0 > SAINT_DAYS) return;
      seenS[r.vishesh_link + r.date] = 1; saints.push(r);
    });

    // सण कार्ड (एका लिंकसाठी एकच कार्ड)
    var cand = [], seenF = {};
    upcoming.forEach(function (r) {
      if (isSaint(r) || seenF[r.vishesh_link]) return;
      seenF[r.vishesh_link] = 1; cand.push(r);
    });

    var picked = [];
    function pick(i) {
      if (i >= cand.length || picked.length >= MAX_CARDS) return Promise.resolve();
      var r = cand[i], diff = dayNum(r.date) - t0;
      if (diff > WINDOW_DAYS && picked.length >= MIN_CARDS) return Promise.resolve();
      return pageExists(r.vishesh_link).then(function (ok) {
        if (ok) picked.push(r);
        return pick(i + 1);
      });
    }

    function renderCards() {
      if (!picked.length) return;
      grid.innerHTML = picked.map(function (r) {
        var m = meta[r.vishesh_link] || {};
        var diff = dayNum(r.date) - t0;
        var img = m.image || defaultImage(r.vishesh_link);
        var title = m.title || r.mukhya || r.vishesh;
        var blurb = m.blurb || r.marathi_date;
        var hot = diff <= 1;
        return '<div class="cat-card">' +
          '<div class="cat-img-wrapper" style="position:relative;">' +
          '<img src="' + esc(img) + '" width="1600" height="900" decoding="async" alt="' + esc(title) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + defaultImage(r.vishesh_link) + '\'">' +
          '<div class="cat-overlay"></div>' +
          '<span style="position:absolute;top:10px;left:10px;z-index:3;background:' + (hot ? '#e63946' : '#ffb703') + ';color:' + (hot ? '#fff' : '#1a0a05') + ';font-size:.8rem;font-weight:600;padding:4px 10px;border-radius:999px;">' + when(diff) + '</span>' +
          '</div>' +
          '<div class="cat-info"><h3>' + esc(title) + '</h3>' +
          '<p style="margin-bottom:4px;"><strong>' + esc(dateLabel(r.date)) + '</strong></p>' +
          '<p>' + esc(blurb) + '</p>' +
          '<a href="' + esc(r.vishesh_link) + '" class="cat-link-btn">प्रवेश करा <i class="fa-solid fa-arrow-right"></i></a></div></div>';
      }).join('');
    }

    function renderSaints() {
      if (!strip || !stripList || !saints.length) return Promise.resolve();
      var shown = [], idx = 0;
      function next() {
        if (idx >= saints.length || shown.length >= SAINT_MAX) return Promise.resolve();
        var r = saints[idx++];
        return pageExists(r.vishesh_link).then(function (ok) { if (ok) shown.push(r); return next(); });
      }
      return next().then(function () {
        if (!shown.length) return;
        stripList.innerHTML = shown.map(function (r) {
          var diff = dayNum(r.date) - t0;
          var d = new Date(r.date + 'T12:00:00+05:30');
          var short = d.toLocaleDateString('mr-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
          return '<a href="' + esc(r.vishesh_link) + '" style="display:inline-flex;gap:8px;align-items:center;background:#1a1a1a;border:1px solid #333;border-radius:999px;padding:8px 14px;color:#fff;text-decoration:none;font-size:.92rem;">' +
            '<span style="color:#ffb703;font-weight:600;">' + esc(short) + '</span>' +
            '<span>' + esc(r.mukhya || r.vishesh) + '</span>' +
            '<span style="color:#999;font-size:.8rem;">' + esc(when(diff)) + '</span></a>';
        }).join('');
        strip.style.display = '';
      });
    }

    return pick(0).then(renderCards).then(renderSaints);
  }).catch(function () { /* स्थिर कार्ड तसेच राहतात */ });
})();
