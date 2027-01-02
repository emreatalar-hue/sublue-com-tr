(function () {
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Scroll reveal
  var rv = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(function (el) { el.classList.add('pre'); io.observe(el); });
    // hızlı kaydırmada (ya da sayfa sonuna atlayınca) gözden kaçan bloklar: ekranın üstünde kalmışsa hemen göster
    var sweep = function () { rv.forEach(function (el) { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight) { el.classList.add('in'); io.unobserve(el); } }); };
    var st; addEventListener('scroll', function () { clearTimeout(st); st = setTimeout(sweep, 120); }, { passive: true });
  }

  // --- Model bulucu
  var finder = document.querySelector('.finder');
  if (finder && window.FINDER) {
    var ans = {};
    var pick = function () {
      var y = ans.yer, k = ans.kim, o = ans.oncelik;
      if (y === 'temizlik') return ['bn-pro', 'bluenexus'];
      if (y === 'cekim') return o === 'hafif' ? ['navbow', 'h1-plus'] : ['navbow-plus', 'navbow', 'h1-plus'];
      if (k === 'cocuk') return ['hagul'];
      if (y === 'tekne') return o === 'hafif' ? ['navbow', 'vapor'] : ['vapor-pro', 'vapor'];
      if (y === 'dalis') {
        if (k === 'aile') return ['mixpro', 'navbow'];
        return o === 'hiz' ? ['vapor', 'navbow-plus'] : o === 'hafif' ? ['navbow', 'mixpro'] : ['navbow-plus', 'vapor'];
      }
      if (k === 'aile') return o === 'hafif' ? ['sublue-mix', 'whiteshark-mixpro'] : ['whiteshark-mixpro', 'sublue-mix'];
      return ['mixpro', 'navbow'];
    };
    var show = function (n) {
      finder.querySelectorAll('.f-step').forEach(function (s) { s.hidden = +s.dataset.step !== n; });
      var h = n && finder.querySelector('.f-step[data-step="' + n + '"] h3');
      if (h && finder.contains(document.activeElement)) { h.tabIndex = -1; h.focus(); }
    };
    var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
    var result = function () {
      show(0);
      var res = finder.querySelector('.f-res');
      var list = pick().map(function (s) {
        var p = window.FINDER[s]; if (!p) return '';
        return '<a class="f-card" href="' + p.u + '"><b>' + esc(p.n) + '</b><span>' + esc(p.t) + '</span><em class="' + (p.s ? 'in' : 'out') + '">' + (p.s ? 'Stokta' : 'Stokta yok · talep edin') + '</em></a>';
      }).join('');
      var names = pick().map(function (s) { return (window.FINDER[s] || {}).n; }).join(', ');
      var msg = encodeURIComponent('Merhaba Sublue Türkiye! ' + names + ' hakkında bilgi alabilir miyim? (Model bulucu bunları önerdi.)');
      res.innerHTML = '<h3>Size önerimiz</h3><div class="f-cards">' + list + '</div><div class="btns"><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/' + window.WA + '?text=' + msg + '">Önerileri WhatsApp\'tan Sor</a><button type="button" class="btn btn-ghost f-reset">Yeniden Başla</button></div>';
      res.hidden = false;
      var rh = res.querySelector('h3'); rh.tabIndex = -1; rh.focus();
      res.querySelector('.f-reset').addEventListener('click', function () { ans = {}; res.hidden = true; show(1); finder.querySelectorAll('.f-opts button').forEach(function (b) { b.classList.remove('sel'); }); });
    };
    finder.querySelectorAll('.f-opts button').forEach(function (b) {
      b.addEventListener('click', function () {
        ans[b.dataset.k] = b.dataset.v;
        b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x === b); });
        var step = +b.closest('.f-step').dataset.step;
        if (b.dataset.v === 'temizlik' || step === 3) { setTimeout(result, 180); } else { setTimeout(function () { show(step + 1); }, 180); }
      });
    });
  }

  // --- Karşılaştırma: seç ve sırala
  var tbl = document.getElementById('cmp');
  if (tbl) {
    document.querySelectorAll('.cmp-pick input').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var row = tbl.querySelector('tr[data-m="' + cb.dataset.m + '"]');
        if (row) row.hidden = !cb.checked;
        var bar = document.querySelector('.bar[data-m="' + cb.dataset.m + '"]');
        if (bar) bar.hidden = !cb.checked;
        cb.parentNode.classList.toggle('off', !cb.checked);
      });
    });
    var num = function (t) { var m = t.replace(',', '.').match(/[\d.]+/); var v = m ? parseFloat(m[0]) : -1; if (/km\/s/.test(t)) v = v / 3.6; return v; };
    tbl.querySelectorAll('th[data-sort]').forEach(function (th, i) {
      var dir = 1;
      th.addEventListener('click', function () {
        var idx = Array.prototype.indexOf.call(th.parentNode.children, th);
        var body = tbl.tBodies[0];
        var rows = Array.prototype.slice.call(body.rows);
        rows.sort(function (a, b) {
          var x = a.cells[idx].textContent, y = b.cells[idx].textContent;
          return th.dataset.sort === 'num' ? (num(y) - num(x)) * dir : x.localeCompare(y, 'tr') * dir;
        });
        dir = -dir;
        rows.forEach(function (r) { body.appendChild(r); });
        tbl.querySelectorAll('th').forEach(function (h) { h.classList.remove('sorted'); });
        th.classList.add('sorted');
      });
    });
  }

  // --- Karşılaştırma grafiği
  var mets = document.querySelectorAll('.mets button');
  if (mets.length) {
    var apply = function (btn) {
      var k = btn.dataset.k, mx = parseFloat(btn.dataset.max);
      mets.forEach(function (b) { b.classList.toggle('sel', b === btn); });
      document.querySelectorAll('.bar').forEach(function (bar) {
        var v = parseFloat(bar.dataset[k]) || 0;
        bar.querySelector('i').style.width = (v ? Math.max(4, v / mx * 100) : 0) + '%';
        bar.querySelector('.bv').textContent = v ? String(v).replace('.', ',') : '—';
      });
    };
    mets.forEach(function (b) { b.addEventListener('click', function () { apply(b); }); });
    apply(mets[0]);
  }

  // --- Galeri büyütme
  var main = document.getElementById('main-img');
  if (main) {
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('.thumbs img'));
    var srcs = thumbs.length ? thumbs.map(function (t) { return t.dataset.zoom || t.dataset.full || t.src; }) : [main.dataset.zoom || main.src];
    var cur = 0;
    // klavye ile kullanılabilir: Enter/Boşluk = tıklama
    var asBtn = function (el, label, fn) { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', label); el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } }); };
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { if (!window.__galAuto) window.__galTouched = true; cur = i; main.src = t.dataset.full || t.src; main.removeAttribute('srcset'); thumbs.forEach(function (x) { x.removeAttribute('aria-current'); }); t.setAttribute('aria-current', 'true'); });
      asBtn(t, t.alt, function () { t.click(); });
    });
    // renk seçimi galeride o rengin fotoğrafını açar (data-gi = küçük önizleme sırası)
    var baseAlt = main.alt;
    // kaydir: kullanıcı fotoğrafların hemen altındaki renk/paket düğmesine bastı (otomatik seçimde kaydırma yok)
    window.__galGo = function (i, renk, kaydir) {
      var t = thumbs[i]; if (!t) return;
      window.__galAuto = true; t.click(); window.__galAuto = false;
      if (renk) main.alt = baseAlt + ' – ' + renk;
      var bar = t.parentNode; if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = t.offsetLeft - bar.clientWidth / 2 + t.clientWidth / 2;
      if (!renk) return;
      // fotoğrafın ne kadarı görünüyor (yapışkan başlığın altında kalan kısım görünmez sayılır)
      var r = main.getBoundingClientRect(), hdr = document.querySelector('.hdr');
      var hb = hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0;
      var gor = Math.min(r.bottom, innerHeight) - Math.max(r.top, hb);
      if (gor >= r.height * 0.6) return;
      var n = document.querySelector('.gal-toast');
      if (kaydir) {   // telefonda fotoğraf yukarıda kaldıysa sayfa yumuşakça fotoğrafa kayar
        if (n) n.hidden = true;
        window.scrollTo({ top: Math.max(0, scrollY + r.top - hb - 8), behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      // kaydırılmayan durumda (ör. sayfanın altındaki satın alma kutusu) kısa bir bildirim: dokununca galeriye çıkar
      if (r.bottom < hb + 20 || r.top > innerHeight) {
        if (!n) { n = document.createElement('button'); n.type = 'button'; n.className = 'gal-toast'; document.body.appendChild(n);
          n.addEventListener('click', function () { main.scrollIntoView({ behavior: 'smooth', block: 'center' }); n.hidden = true; }); }
        n.textContent = 'Fotoğraf: ' + renk + ' ↑'; n.hidden = false; clearTimeout(n.__t); n.__t = setTimeout(function () { n.hidden = true; }, 3500);
      }
    };
    var lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Görsel büyütme');
    lb.innerHTML = '<button class="lb-x" aria-label="Kapat">×</button><button class="lb-p" aria-label="Önceki">‹</button><img alt=""><button class="lb-n" aria-label="Sonraki">›</button>';
    document.body.appendChild(lb);
    var im = lb.querySelector('img');
    var set = function (i) { cur = (i + srcs.length) % srcs.length; im.src = srcs[cur]; im.alt = main.alt + ' – görsel ' + (cur + 1) + '/' + srcs.length; };
    var last = null;
    var open = function () { last = document.activeElement; set(cur); lb.hidden = false; lb.querySelector('.lb-x').focus(); };
    var close = function () { lb.hidden = true; if (last && last.focus) last.focus(); };
    main.addEventListener('click', open);
    asBtn(main, 'Görseli büyüt: ' + main.alt, open);
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-p').addEventListener('click', function () { set(cur - 1); });
    lb.querySelector('.lb-n').addEventListener('click', function () { set(cur + 1); });
    lb.addEventListener('click', function (ev) { if (ev.target === lb) close(); });
    document.addEventListener('keydown', function (ev) {
      if (lb.hidden) return;
      if (ev.key === 'Escape') close();
      if (ev.key === 'Tab') { var f = [].filter.call(lb.querySelectorAll('button'), function (x) { return !x.hidden; }); var i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      if (ev.key === 'ArrowLeft') set(cur - 1);
      if (ev.key === 'ArrowRight') set(cur + 1);
    });
    if (srcs.length < 2) { lb.querySelector('.lb-p').hidden = true; lb.querySelector('.lb-n').hidden = true; }
  }

  // --- YouTube: tıklayınca sayfada oynat
  document.querySelectorAll('.vid[data-yt]').forEach(function (a) {
    var id = a.dataset.yt; if (!id) return;
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var th = a.querySelector('.vid-th');
      th.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
      a.classList.add('playing');
    });
  });

  // --- Menü (tek yerden aç/kapa: aria durumu hep doğru kalır; Escape, dışarı dokunma ve odak çıkışı kapatır)
  var bg = document.querySelector('.burger'), navEl = document.querySelector('.hdr .nav');
  var setMenu = function (o) {
    document.body.classList.toggle('menu-open', o); if (bg) bg.setAttribute('aria-expanded', o);
    if (o && navEl) { var hb = document.querySelector('.hdr'); navEl.style.maxHeight = Math.max(200, innerHeight - (hb ? hb.getBoundingClientRect().bottom : 64)) + 'px'; }
  };
  if (bg) { if (navEl) { navEl.id = navEl.id || 'ana-menu'; bg.setAttribute('aria-controls', navEl.id); } bg.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); }); }
  var setDD = function (dd, o) { dd.classList.toggle('open', o); dd.classList.toggle('x', !o); if (!o) dd.classList.remove('hov'); dd.querySelector('.dd-btn').setAttribute('aria-expanded', o); };
  var ddShown = function (dd) { var m = dd.querySelector('.mega'); return !!m && getComputedStyle(m).display !== 'none'; };
  document.querySelectorAll('.dd').forEach(function (dd) {
    var b = dd.querySelector('.dd-btn');
    // fare ile açıkken tıklamak menüyü sabitler; ikinci tıklama kapatır (dokunmatikte her dokunuş aç/kapa)
    b.addEventListener('click', function (ev) { ev.stopPropagation(); setDD(dd, !dd.classList.contains('open')); });
    dd.addEventListener('focusout', function (e) { if (e.relatedTarget && !dd.contains(e.relatedTarget)) setDD(dd, false); });
  });
  // Masaüstünde fare menüden çıkınca hemen kapanmasın (çapraz/aşağı hareket için kısa tolerans)
  if (window.matchMedia && window.matchMedia('(hover: hover) and (min-width: 1025px)').matches) {
    document.querySelectorAll('.dd').forEach(function (dd) {
      var t;
      dd.addEventListener('mouseenter', function () { clearTimeout(t); dd.classList.remove('x'); dd.classList.add('hov'); dd.querySelector('.dd-btn').setAttribute('aria-expanded', 'true'); });
      dd.addEventListener('mouseleave', function () { clearTimeout(t); t = setTimeout(function () { setDD(dd, false); dd.classList.remove('x'); }, 300); });
    });
  }
  document.addEventListener('pointerdown', function (ev) {
    document.querySelectorAll('.dd.open').forEach(function (d) { if (!d.contains(ev.target)) setDD(d, false); });
    if (document.body.classList.contains('menu-open') && navEl && !navEl.contains(ev.target) && bg && !bg.contains(ev.target)) setMenu(false);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    document.querySelectorAll('.dd').forEach(function (d) { if (ddShown(d)) { var had = d.contains(document.activeElement); setDD(d, false); if (had) d.querySelector('.dd-btn').focus(); } });
    if (document.body.classList.contains('menu-open')) { setMenu(false); if (bg) bg.focus(); }
  });
  // mobil menü: odak menüden çıkınca kapanır
  if (navEl) navEl.addEventListener('focusout', function (e) { if (document.body.classList.contains('menu-open') && e.relatedTarget && !navEl.contains(e.relatedTarget) && e.relatedTarget !== bg) setMenu(false); });
  document.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); document.querySelectorAll('.dd').forEach(function (d) { setDD(d, false); }); }); });

  // --- E-posta (bot koruması)
  document.querySelectorAll('a.em').forEach(function (a) {
    var addr = a.dataset.u.split('').reverse().join('') + '@' + a.dataset.d.split('').reverse().join('');
    a.href = 'mai' + 'lto:' + addr; a.textContent = addr;
  });

  // --- Yukarı çık
  var tt = document.querySelector('.totop');
  if (tt) {
    window.addEventListener('scroll', function () { tt.classList.toggle('show', window.scrollY > 700); }, { passive: true });
    tt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  }

  // --- Site içi arama
  var sr = document.querySelector('.srch'), sb2 = document.querySelector('.srch-btn');
  if (sr && sb2 && window.SEARCH) {
    var inp = sr.querySelector('input'), res = sr.querySelector('.srch-res'), pre = window.SITE_PRE || '';
    var norm = function (t) { return (t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var esc2 = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
    var render = function () {
      var q = norm(inp.value.trim());
      var list = window.SEARCH.filter(function (x) { return !q || norm(x.n + ' ' + x.c + ' ' + x.t).indexOf(q) >= 0; }).slice(0, 10);
      if (live) live.textContent = list.length + ' sonuç';
      res.innerHTML = list.length ? list.map(function (x, i) { return '<a href="' + pre + x.u + '"' + (i === 0 ? ' class="act"' : '') + '><b>' + esc2(x.n) + (x.c !== 'Sayfa' && x.c !== 'Rehber' ? '<em class="' + (x.s ? 'in' : 'out') + '">' + (x.s ? 'Stokta' : 'Stokta yok') + '</em>' : '') + '</b><small>' + esc2(x.c) + ' · ' + esc2(x.t) + '</small></a>'; }).join('') : '<p class="hint" style="padding:12px">Sonuç bulunamadı. WhatsApp\'tan sorabilirsiniz.</p>';
    };
    sr.setAttribute('role', 'dialog'); sr.setAttribute('aria-modal', 'true'); sr.setAttribute('aria-label', 'Site içi arama');
    var live = document.createElement('p'); live.className = 'sr-only'; live.setAttribute('role', 'status'); sr.querySelector('.srch-box').appendChild(live);
    var openS = function () { sr.hidden = false; inp.value = ''; render(); setTimeout(function () { inp.focus(); }, 30); };
    var closeS = function () { sr.hidden = true; sb2.focus(); };
    sr.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); closeS(); return; }
      if (ev.key === 'Tab') { var f = [].slice.call(sr.querySelectorAll('input,button,a[href]')); var i = f.indexOf(document.activeElement); if (!f.length) return; ev.preventDefault(); f[(i + (ev.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    });
    sb2.addEventListener('click', openS);
    sr.querySelector('.srch-x').addEventListener('click', closeS);
    sr.addEventListener('click', function (ev) { if (ev.target === sr) closeS(); });
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var a = res.querySelector('a'); if (a) location.href = a.href; } });
    document.addEventListener('keydown', function (ev) { if (ev.key === '/' && sr.hidden && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/input|textarea|select/i.test(ev.target.tagName) && !ev.target.isContentEditable) { ev.preventDefault(); openS(); } });
  }

  // --- Ürün tanıtımı (telefonda kısaltılmış, globals.css → .pint-t): metin sığıyorsa "Devamını oku" gizlenir
  var pint = document.querySelector('.phead .pint'), pmore = document.querySelector('.phead .pint-more');
  if (pint && pmore) { var pfit = function () { if (!document.getElementById('pint-t').checked) pmore.classList.toggle('fit', pint.scrollHeight <= pint.clientHeight + 4); }; pfit(); window.addEventListener('resize', pfit); }

  // --- Ürün sekmeleri
  var tb = document.querySelector('.tabbar');
  if (tb) {
    var panes = document.querySelectorAll('.pane');
    var keys = [].map.call(panes, function (p) { return p.dataset.t; });
    panes.forEach(function (p) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'tab-' + p.dataset.t); });
    var showT = function (k) {
      if (keys.indexOf(k) < 0) k = 'ozellik';
      tb.querySelectorAll('button').forEach(function (b) { var on = b.dataset.t === k; b.id = 'tab-' + b.dataset.t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.setAttribute('aria-controls', 't-' + b.dataset.t); b.tabIndex = on ? 0 : -1; });
      panes.forEach(function (p) { p.classList.toggle('on', p.dataset.t === k); });
    };
    // dar ekranda sekme çubuğu yatay kayar: seçilen sekme görünür alana getirilir, kenar gölgesi kalan sekmeleri gösterir
    var tbFit = function (b) { if (tb.scrollWidth <= tb.clientWidth || !b) return; var l = b.offsetLeft - tb.offsetLeft, r = l + b.offsetWidth; if (l < tb.scrollLeft + 24) tb.scrollLeft = Math.max(0, l - 24); else if (r > tb.scrollLeft + tb.clientWidth - 24) tb.scrollLeft = r - tb.clientWidth + 24; };
    var tbEdge = function () { var m = tb.scrollWidth - tb.clientWidth; tb.classList.toggle('tb-l', m > 2 && tb.scrollLeft > 2); tb.classList.toggle('tb-r', m > 2 && tb.scrollLeft < m - 2); };
    tb.addEventListener('scroll', tbEdge, { passive: true }); window.addEventListener('resize', tbEdge);
    tb.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { showT(b.dataset.t); tbFit(b); }); });
    tb.addEventListener('keydown', function (e) {
      var bs = [].slice.call(tb.querySelectorAll('button')), i = bs.indexOf(document.activeElement); if (i < 0) return;
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : null; if (j === null) return;
      e.preventDefault(); j = (j + bs.length) % bs.length; bs[j].focus(); showT(bs[j].dataset.t); tbFit(bs[j]);
    });
    showT((location.hash.match(/^#t-(\w+)/) || [])[1] || 'ozellik'); tbFit(tb.querySelector('button.on')); tbEdge();
  }

  // --- Video listesi
  var plm = document.querySelector('.pl-main');
  document.querySelectorAll('.pl-i').forEach(function (it) {
    it.addEventListener('click', function (ev) {
      if (!it.dataset.yt || !plm) return;
      ev.preventDefault();
      document.querySelectorAll('.pl-i').forEach(function (x) { x.classList.toggle('on', x === it); });
      plm.querySelector('.vid-th').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + it.dataset.yt + '?autoplay=1&rel=0" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
      plm.classList.add('playing');
      plm.querySelector('.pl-cap b').textContent = it.querySelector('.pl-t b').textContent;
      plm.querySelector('.pl-cap span').textContent = it.querySelector('.pl-t small').textContent;
      plm.dataset.yt = '';
    });
  });
  if (plm) plm.addEventListener('click', function (ev) {
    if (!plm.dataset.yt) { if (plm.classList.contains('playing')) ev.preventDefault(); return; }
    ev.preventDefault();
    plm.querySelector('.vid-th').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + plm.dataset.yt + '?autoplay=1&rel=0" title="YouTube video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    plm.classList.add('playing'); plm.dataset.yt = '';
  });

  // --- Hız modu
  var md = document.querySelector('.modes');
  if (md) {
    var mxv = parseFloat(md.dataset.max);
    var setM = function (b) {
      md.querySelectorAll('.m-btns button').forEach(function (x) { x.classList.toggle('sel', x === b); });
      var v = parseFloat(b.dataset.v);
      md.querySelector('.gauge i').style.width = (v / mxv * 100) + '%';
      var f = function (n, d) { return n.toFixed(d).replace('.', ','); };
      md.querySelector('.m-ms').textContent = f(v, 1);
      md.querySelector('.m-kmh').textContent = f(v * 3.6, 1);
      md.querySelector('.m-min').textContent = Math.round(v * 60);
    };
    md.querySelectorAll('.m-btns button').forEach(function (b) { b.addEventListener('click', function () { setM(b); }); });
    setM(md.querySelector('.m-btns button.sel') || md.querySelector('.m-btns button'));
  }

  // --- Son bakılanlar
  try {
    var key = 'sublue_rv', rvList = JSON.parse(localStorage.getItem(key) || '[]');
    var rvCur = window.CUR;
    var wrap = document.querySelector('.rv-wrap');
    var shown = rvList.filter(function (x) { return x && /^[a-z0-9-]+\/$/.test(x.u || '') && (!rvCur || x.slug !== rvCur.slug); }).slice(0, 4); // yalnızca geçerli ürün adresleri
    if (wrap && shown.length) {
      var p2 = window.SITE_PRE || '';
      wrap.querySelector('.rv').innerHTML = shown.map(function (x) { var d = document.createElement('div'); d.textContent = x.n; var t = document.createElement('div'); t.textContent = x.t; return '<a href="' + p2 + x.u + '"><b>' + d.innerHTML + '</b><span>' + t.innerHTML + '</span></a>'; }).join('');
      wrap.hidden = false;
    }
    if (rvCur) { rvList = [rvCur].concat(rvList.filter(function (x) { return x.slug !== rvCur.slug; })).slice(0, 8); localStorage.setItem(key, JSON.stringify(rvList)); }
  } catch (e) {}

  // --- Çerez onayı ve harici içerik
  var CK = 'sublue_consent', consent = null;
  try { consent = localStorage.getItem(CK); } catch (e) {}
  var ckEl = document.querySelector('.ck');
  var loadExternal = function () {
    document.querySelectorAll('iframe.consent-frame[data-src]').forEach(function (f) { f.src = f.dataset.src; f.removeAttribute('data-src'); });
    document.querySelectorAll('.map').forEach(function (m) { m.classList.remove('blocked'); });
    if (document.querySelector('.instagram-media') && !document.getElementById('ig-embed')) {
      var sc = document.createElement('script'); sc.id = 'ig-embed'; sc.async = true; sc.src = 'https://www.instagram.com/embed.js'; document.body.appendChild(sc);
    }
  };
  var setConsent = function (v) {
    // onay geri alınırsa: analitik reddedilir, _ga çerezleri silinir, yüklenmiş harici içerik için sayfa yenilenir
    if (consent === 'all' && v !== 'all') {
      try { gtag('consent', 'update', { analytics_storage: 'denied' }); } catch (e) {}
      document.cookie.split(';').forEach(function (c) { var k = c.split('=')[0].trim(); if (/^_ga/.test(k)) { ['', '; domain=.' + location.hostname.replace(/^www\./, ''), '; domain=' + location.hostname].forEach(function (d) { document.cookie = k + '=; Max-Age=0; path=/' + d; }); } });
      try { localStorage.setItem(CK, v); } catch (e) {}
      location.reload(); return;
    }
    consent = v; try { localStorage.setItem(CK, v); } catch (e) {} if (ckEl) ckEl.hidden = true; if (v === 'all') loadExternal(); else document.querySelectorAll('.map').forEach(function (m) { m.classList.add('blocked'); }); };
  if (ckEl) {
    ckEl.querySelector('.ck-all').addEventListener('click', function () { setConsent('all'); });
    ckEl.querySelector('.ck-nec').addEventListener('click', function () { setConsent('necessary'); });
    if (!consent) ckEl.hidden = false;
    // şeridin yüksekliği: sayfa altı boşluğu ve yüzen düğmeler buna göre kayar (globals.css → --ckh)
    var ckH = function () { if (!ckEl.hidden) document.documentElement.style.setProperty('--ckh', ckEl.offsetHeight + 'px'); };
    ckH(); window.addEventListener('resize', ckH);
  }
  document.querySelectorAll('.ck-open').forEach(function (b) { b.addEventListener('click', function () { if (ckEl) { ckEl.hidden = false; document.documentElement.style.setProperty('--ckh', ckEl.offsetHeight + 'px'); var f = ckEl.querySelector(consent === 'all' ? '.ck-nec' : '.ck-all'); if (f) f.focus(); } }); });
  if (consent === 'all') loadExternal(); else if (consent === 'necessary') document.querySelectorAll('.map').forEach(function (m) { m.classList.add('blocked'); });

  // --- SSS arama ve kategori
  var fqs = document.querySelector('.fq-s');
  if (fqs) {
    var cat = '*';
    var nrm = function (t) { return (t || '').toLocaleLowerCase('tr'); };
    var apply2 = function () {
      var q = nrm(fqs.value.trim()), any = false;
      document.querySelectorAll('.fq-g').forEach(function (g) {
        var gv = false;
        g.querySelectorAll('.faq').forEach(function (d) {
          var ok = (cat === '*' || g.dataset.c === cat) && (!q || nrm(d.textContent).indexOf(q) >= 0);
          d.hidden = !ok; if (ok) gv = true;
          if (q && ok) d.open = true;
        });
        g.hidden = !gv; if (gv) any = true;
      });
      document.querySelector('.fq-none').hidden = any;
    };
    fqs.addEventListener('input', apply2);
    document.querySelectorAll('.fq-c').forEach(function (c) { c.addEventListener('click', function () { cat = c.dataset.c; document.querySelectorAll('.fq-c').forEach(function (x) { x.classList.toggle('on', x === c); }); apply2(); }); });
  }

  // --- Instagram'da paylaş
  var toast = function (t) { var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); };
  document.querySelectorAll('.ig-share').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.dataset.url, title = b.dataset.title;
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      var done = function () { toast('Bağlantı kopyalandı. Instagram\'da hikâyenize veya mesajınıza yapıştırabilirsiniz.'); window.open('https://www.instagram.com/', '_blank', 'noopener'); };
      try { navigator.clipboard.writeText(url).then(done, done); } catch (e) { done(); }
    });
  });

  // --- Bağlantı kopyala
  document.querySelectorAll('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var done = function () { b.textContent = 'Kopyalandı ✓'; setTimeout(function () { b.textContent = 'Bağlantıyı kopyala'; }, 1800); };
      try { navigator.clipboard.writeText(b.dataset.url).then(done, function () { b.textContent = b.dataset.url; }); }
      catch (e) { b.textContent = b.dataset.url; }
    });
  });

  // --- Yapışkan satın al çubuğu
  var sb = document.querySelector('.sticky-buy'), buy = document.querySelector('.buy');
  if (sb && buy && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { var on = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; sb.classList.toggle('show', on); document.body.classList.toggle('sb-on', on); if (on) document.documentElement.style.setProperty('--sbh', sb.offsetHeight + 'px'); }).observe(buy);
  }
})();

/* ===== v7: varyantlar, canlı fiyat, stok bildirimi, açık/kapalı, analitik ===== */
(function () {
  var C = window.SCFG || {};
  var track = function (name, params) {
    try { if (window.gtag) gtag('event', name, params || {}); } catch (e) {}
  };
  window.sTrack = track;

  /* --- analitik (yalnızca GA kimliği tanımlıysa ve çerez onayı 'all' ise) --- */
  var gaLoaded = false;
  window.loadGA = function () {
    if (!C.ga || gaLoaded) return; gaLoaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + C.ga; document.head.appendChild(s);
    gtag('js', new Date()); gtag('config', C.ga);
  };
  try { if (localStorage.getItem('sublue_consent') === 'all') window.loadGA(); } catch (e) {}
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.ck-all'); if (b) setTimeout(window.loadGA, 50);
    var a = ev.target.closest && ev.target.closest('a,button'); if (!a) return;
    var name = a.dataset.ev;
    if (!name) {
      var h = a.getAttribute('href') || '';
      if (h.indexOf('wa.me') > -1 || h.indexOf('whatsapp') > -1) name = 'whatsapp_click';
      else if (h.indexOf('sualtiscooter.com') > -1) name = 'buy_click';
      else if (h.indexOf('tel:') === 0) name = 'phone_click';
      else if (h.indexOf('instagram.com') > -1) name = 'instagram_click';
      else if (a.dataset.yt) name = 'video_play';
    }
    if (name) track(name, { label: (a.textContent || '').trim().slice(0, 60), page: location.pathname, url: a.href || '' });
  }, true);

  /* --- şu an açık mıyız? (Europe/Istanbul, hafta içi 10-17) --- */
  var openEl = document.querySelectorAll('[data-open]');
  if (openEl.length) {
    var now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    var d = now.getDay(), m = now.getHours() * 60 + now.getMinutes();
    var open = d >= 1 && d <= 5 && m >= 600 && m < 1020;
    var txt;
    if (open) { var left = 1020 - m; txt = 'Şu an açığız' + (left <= 60 ? ' · ' + left + ' dk içinde kapanıyoruz' : ''); }
    else {
      var nd = (d === 5 && m >= 1020) || d === 6 ? 'Pazartesi' : d === 0 ? 'Pazartesi' : (m < 600 ? 'bugün' : 'yarın');
      txt = 'Şu an kapalıyız · ' + nd + ' 10.00\'da görüşmek üzere';
    }
    openEl.forEach(function (el) { el.textContent = txt; el.classList.add(open ? 'is-open' : 'is-closed'); el.hidden = false; });
  }

  /* --- renk / paket seçimi --- */
  document.querySelectorAll('.vbox').forEach(function (box) {
    box.addEventListener('click', function (ev) {
      var c = ev.target.closest('.vc'); if (!c) return;
      // kullanıcı seçimi her zaman o rengin fotoğrafını açar; otomatik (canlı fiyat) seçimi yalnızca renk değiştiyse ve kullanıcı galeriye dokunmadıysa
      var auto = window.__silentSel || window.__syncSel;
      if (c.dataset.gi && window.__galGo && (!auto || (c !== box.__last && !window.__galTouched && !window.__syncSel))) window.__galGo(+c.dataset.gi, c.dataset.n, !auto && !!box.closest('.pd'));
      box.__last = c;
      if (!window.__syncSel) {   // sayfadaki diğer renk kutusunu (alttaki satın alma bölümü) aynı renge eşitle
        window.__syncSel = true;
        document.querySelectorAll('.vbox').forEach(function (o) { if (o === box) return; var m = o.querySelector('.vc[data-n="' + (c.dataset.n || '').replace(/"/g, '\\"') + '"]'); if (m && !m.classList.contains('on')) m.click(); });
        window.__syncSel = false;
      }
      box.querySelectorAll('.vc').forEach(function (x) { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      var ins = c.dataset.s === '1', prod = box.dataset.prod, n = c.dataset.n;
      box.querySelector('.vname').textContent = n;
      var pv = box.querySelector('.pv'); pv.textContent = c.dataset.p || '—'; pv.dataset.pmu = c.dataset.pmu;
      var num = function (t) { return parseFloat((t || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0; };
      var q = parseInt(c.dataset.q, 10), qEl = box.querySelector('.vqty');
      if (qEl) { var low = ins && q > 0 && q <= 3; qEl.hidden = !low; if (low) qEl.textContent = q === 1 ? '⚡ Bu renkte son 1 adet!' : '⚡ Bu renkte son ' + q + ' adet'; }
      var st = box.querySelector('.vstock'); st.className = 'stock vstock ' + (ins ? 'in' : 'out'); st.textContent = ins ? '● Stokta' : '● Bu renk şu an stokta yok';
      box.querySelector('.voos').hidden = ins;
      var b = box.querySelector('.vbuy'); b.href = c.dataset.u; b.textContent = ins ? 'Satın Al' : "sualtiscooter.com'da Gör";
      var w = box.querySelector('.vwa'), msg = 'Merhaba Sublue Türkiye! ' + (prod.slice(-n.length) === n ? prod : prod + ' (' + n + ')') + ' hakkında bilgi alabilir miyim?' + (ins ? '' : ' Talepte bulunmak istiyorum.');
      w.href = w.href.split('?')[0] + '?text=' + encodeURIComponent(msg); w.textContent = ins ? "WhatsApp'tan Sor" : "WhatsApp'tan Talep Et";
      var nf = box.querySelector('.vnotify'); nf.hidden = ins; var rk = nf.querySelector('[name=renk]'); if (rk) rk.value = n;
      var sb = document.querySelector('.sbuy'); if (sb && ins) { sb.href = c.dataset.u; var sp = document.querySelector('.spv'); if (sp) sp.textContent = c.dataset.p; }
      if (!window.__silentSel && !window.__syncSel) track('select_color', { product: prod, color: n, in_stock: ins }); // canlı fiyat güncellemesindeki otomatik tıklama sayılmaz
    });
  });

  document.querySelectorAll('.vbox').forEach(function (box) {   // sayfa açılışında seçili rengin fotoğrafı
    var on = box.querySelector('.vc.on'); box.__last = on;
    if (on && on.dataset.gi && +on.dataset.gi > 0 && window.__galGo && !window.__galTouched) window.__galGo(+on.dataset.gi);
  });
  document.querySelectorAll('.cchips').forEach(function (g) {   // fiyatı olmayan ürünlerde renk düğmeleri
    g.addEventListener('click', function (ev) {
      var c = ev.target.closest('.cchip'); if (!c) return;
      g.querySelectorAll('.cchip').forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); x.classList.toggle('on', x === c); });
      if (c.dataset.gi && window.__galGo) window.__galGo(+c.dataset.gi, c.textContent, true);
    });
  });

  /* --- canlı fiyat & stok (sunucudaki /api/fiyat; yoksa sessizce sabit fiyat kalır) --- */
  var needs = document.querySelector('[data-pmu],[data-acc-pmu]');
  if (needs && C.api && location.protocol.indexOf('http') === 0) {
    fetch(C.api + 'fiyat', { cache: 'default' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.items) return;
      var fmt = function (x) { return Number(x).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; };
      document.querySelectorAll('.vc[data-pmu]').forEach(function (c) {
        var it = j.items[c.dataset.pmu]; if (!it) return;
        if (it.price) c.dataset.p = fmt(it.price);
        c.dataset.lp = ''; // üstü çizili eski fiyat gösterilmez (bkz. lib/site.js SHOW_LIST_PRICE)
        c.dataset.q = (it.qty === null || it.qty === undefined) ? '' : String(it.qty);
        if (it.url && it.url.indexOf('https://www.sualtiscooter.com/') === 0) c.dataset.u = it.url;
        if (typeof it.stock === 'boolean') { c.dataset.s = it.stock ? '1' : '0'; c.classList.toggle('vx', !it.stock); c.title = c.dataset.n + (it.stock ? '' : ' — stokta yok'); }
      });
      window.__silentSel = true;
      document.querySelectorAll('.vbox').forEach(function (box) { var on = box.querySelector('.vc.on'); if (on) on.click(); });
      document.querySelectorAll('[data-acc-pmu]').forEach(function (el) { var it = j.items[el.dataset.accPmu]; if (it && it.price) el.textContent = fmt(it.price); });
      document.querySelectorAll('.vbox').forEach(function (box) {   // tüm renkler tükendiyse ilk stoklu renge geç / sticky bar
        var on = box.querySelector('.vc.on'); if (on && on.dataset.s !== '1') { var alt = box.querySelector('.vc[data-s="1"]'); if (alt) alt.click(); }
      });
      window.__silentSel = false;
      if (j.updated) document.querySelectorAll('.pdate').forEach(function (el) { el.textContent = j.updated; });
    }).catch(function () {});
  }

  /* --- stoğa girince haber ver --- */
  document.querySelectorAll('form.notify').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = f.querySelector('.nf-msg'), ad = f.ad.value.trim(), tel = f.tel.value.replace(/[^\d+]/g, '');
      if (ad.length < 2) { msg.textContent = 'Lütfen adınızı yazın.'; f.ad.focus(); return; }
      if (!/^(\+?90)?0?5\d{9}$/.test(tel)) { msg.textContent = 'Lütfen geçerli bir cep telefonu yazın (05xx xxx xx xx).'; f.tel.focus(); return; }
      if (!f.kvkk.checked) { msg.textContent = 'Lütfen aydınlatma metnini okuduğunuzu işaretleyin.'; f.kvkk.focus(); return; }
      var btn = f.querySelector('button'); btn.disabled = true; msg.textContent = 'Gönderiliyor…';
      var urun = f.urun.value + (f.renk.value ? ' (' + f.renk.value + ')' : '');
      var waFallback = function (hata) {
        var t = 'Merhaba Sublue Türkiye! ' + urun + ' hakkında bilgi alabilir miyim? Stoğa girdiğinde haber almak istiyorum. Ad: ' + ad + ' · Tel: ' + tel;
        var waNo = ((document.querySelector('a[href*="wa.me/"]') || {}).href || '').replace(/^.*wa\.me\/(\d+).*$/, '$1') || '905321714864';
        msg.textContent = hata ? hata + ' ' : '';
        msg.insertAdjacentHTML('beforeend', 'Talebinizi WhatsApp üzerinden iletmek için <a href="https://wa.me/' + waNo + '?text=' + encodeURIComponent(t) + '" target="_blank" rel="noopener">buraya dokunun</a>.');
        btn.disabled = false;
      };
      if (location.protocol.indexOf('http') !== 0) { waFallback(); return; }
      fetch(f.action, { method: 'POST', body: new FormData(f) }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok) { msg.textContent = 'Teşekkürler ' + ad.split(' ')[0] + '! ' + urun + ' stoğa girdiğinde sizi arayacağız.'; f.classList.add('done'); track('notify_submit', { product: urun }); }
        else waFallback((j && j.error) || 'Bir sorun oluştu.');
      }).catch(function () { waFallback('Talebiniz şu an iletilemedi.'); });
    });
  });
})();

/* ===== rehber: okuma ilerlemesi, içindekiler vurgusu, filtre ===== */
(function () {
  var bar = document.querySelector('.rprog span'), art = document.querySelector('.gbody');
  if (bar && art) {
    var hs = [].slice.call(art.querySelectorAll('h2[id]')), links = {};
    document.querySelectorAll('.gtoc a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var on = function () {
      var r = art.getBoundingClientRect(), tot = r.height - innerHeight * 0.6;
      bar.style.width = Math.max(0, Math.min(100, (-r.top / tot) * 100)) + '%';
      var cur = null; hs.forEach(function (h) { if (h.getBoundingClientRect().top < 140) cur = h.id; });
      for (var k in links) links[k].classList.toggle('on', k === cur);
    };
    addEventListener('scroll', on, { passive: true }); on();
    var done = false; addEventListener('scroll', function () { if (!done && bar.style.width === '100%') { done = true; window.sTrack && sTrack('guide_complete', { page: location.pathname }); } }, { passive: true });
  }
  var gs = document.querySelector('.gsearch'), grid = document.querySelector('.gall');
  if (gs && grid) {
    var cat = '', norm = function (s) { return s.toLocaleLowerCase('tr'); };
    var apply = function () {
      var q = norm(gs.value.trim()), n = 0;
      grid.querySelectorAll('.gcard').forEach(function (c) {
        var ok = (!cat || c.dataset.gc === cat) && (!q || norm(c.textContent).indexOf(q) > -1);
        c.hidden = !ok; if (ok) n++;
      });
      document.querySelector('.gnone').hidden = n > 0;
    };
    gs.addEventListener('input', apply);
    document.querySelectorAll('.gch').forEach(function (b) { b.addEventListener('click', function () {
      document.querySelectorAll('.gch').forEach(function (x) { x.classList.toggle('on', x === b); }); cat = b.dataset.c; apply(); }); });
  }
})();
