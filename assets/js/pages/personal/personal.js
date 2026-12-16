  (function () {
    var backdrop = document.getElementById('logoutBackdrop');
    var sheet = document.getElementById('logoutSheet');
    var openBtn = document.getElementById('logoutBtn');

    function open() {
      sheet.classList.add('is-open');
      backdrop.classList.add('is-open');
    }
    function close() {
      sheet.classList.remove('is-open');
      backdrop.classList.remove('is-open');
    }

    openBtn.addEventListener('click', open);
    backdrop.addEventListener('click', close);
    document.getElementById('logoutCancel').addEventListener('click', close);
    document.getElementById('logoutConfirm').addEventListener('click', function () {
      /* Prototype: no real session — show loading, then return to login. */
      close();
      window.appLoading.show('Logging out…');
      window.appToast.flash('You have been logged out', 'success');
      setTimeout(function () { window.location.href = '../auth/login.html'; }, 900);
    });
  })();

  /* Reflect the saved profile name (written by Edit profile → cosmo8-profile). */
  (function () {
    try {
      var p = JSON.parse(window.localStorage.getItem('cosmo8-profile'));
      if (!p || !p.name) return;
      var name = p.name.trim();
      if (!name) return;
      var greet = document.querySelector('.greeting-name');
      if (greet) greet.textContent = 'Xin chào, ' + name.split(/\s+/)[0];
      var avatar = document.querySelector('.avatar');
      if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
    } catch (e) {}
  })();

  /* Language switch (VI / EN) — saved in localStorage, applied on every screen. */
  (function () {
    var seg = document.getElementById('langSeg');
    if (!seg || !window.appLang) return;
    var items = Array.prototype.slice.call(seg.querySelectorAll('[data-lang-value]'));
    function paint(code) {
      items.forEach(function (b) {
        var on = b.dataset.langValue === code;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    paint(window.appLang.get());
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        var code = b.dataset.langValue;
        if (code === window.appLang.get()) return;
        paint(code);
        window.appLoading.show(code === 'vi' ? 'Đang chuyển ngôn ngữ…' : 'Switching language…');
        window.appLang.set(code);
        setTimeout(function () { window.location.reload(); }, 700);
      });
    });
  })();

/* v2.1.0 — Figma "Tôi": lời chào, thanh tiến độ lên hạng dưới thẻ, giá trị ngôn ngữ & cửa hàng yêu thích bên phải hàng. */
(function () {
  var g = document.querySelector('.greeting-name');
  if (g && !/^Xin chào/.test(g.textContent)) g.textContent = 'Xin chào, ' + g.textContent.trim().split(/\s+/)[0];
  var lv = document.getElementById('langVal');
  if (lv && window.appLang) lv.textContent = window.appLang.get() === 'en' ? 'English' : 'Tiếng Việt';
  function prog() {
    var L = window.COSMO8_LOYALTY, box = document.getElementById('meProg'); if (!L || !box) return;
    var st = L.getState(), t = L.tier(), life = st.lifetime || 0, nx = t.next;
    var pct = nx ? Math.min(100, Math.round((life - t.min) / (nx.min - t.min) * 100)) : 100;
    var f = function (n) { return Number(n || 0).toLocaleString('vi-VN'); }; /* v2.4.1 — số có dấu chấm nghìn (1.000) theo Figma */
    box.innerHTML = '<div class="c8-me-prog-top"><strong>' + (nx ? 'Còn ' + f(Math.max(0, nx.min - life)) + ' điểm để lên ' + nx.name : 'Bạn đang ở hạng cao nhất') + '</strong><span>' + f(life) + (nx ? ' / ' + f(nx.min) : '') + '</span></div><div class="c8-me-bar"><i style="width:' + pct + '%"></i></div><div class="c8-me-prog-ends"><span>' + t.name + ' · ' + f(t.min) + '</span>' + (nx ? '<span>' + nx.name + ' · ' + f(nx.min) + '</span>' : '') + '</div>';
  }
  if (document.readyState === 'complete') prog(); else window.addEventListener('load', function () { setTimeout(prog, 0); });
  try {
    var fav = JSON.parse(localStorage.getItem('cosmo8-fav-store') || 'null'), stores = window.COSMO8_STORES || [];
    var row = document.querySelector('a.acct-row[href="../stores/stores.html"]');
    var st0 = fav && stores.find ? stores.find(function (x) { return x.id === fav || x.id === fav.id; }) : null;
    if (row && st0) { var v = document.createElement('span'); v.className = 'acct-row-value'; v.textContent = String(st0.short || st0.name || '').replace(/^COSMO8\s*/, ''); row.insertBefore(v, row.querySelector('.acct-row-chevron')); }
  } catch (e) {}
})();
