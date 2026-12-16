/* ═══════════════════════════════════════════════════════════════
   COSMO8 User App — shared behaviour
   Bottom-sheet detents: opens at half screen, drag the handle to
   resize live (follows the finger), then snaps to the nearest detent
   — half or full — on release; drag down past a threshold to dismiss.
   Works with each page's open/close logic (which toggles .is-open).
   ═══════════════════════════════════════════════════════════════ */
(function () {
  function attachSheet(sheet) {
    var handle = sheet.querySelector('.sheet-handle');
    if (!handle || sheet.hasAttribute('data-sheet-fixed')) return;
    var device = sheet.closest('.device');

    var dragging = false, startY = 0, startH = 0, curH = 0, deviceH = 0, raf = null;

    function paint() {
      raf = null;
      sheet.style.height = curH + 'px';
    }

    function closeSheet() {
      sheet.style.height = '';
      sheet.classList.remove('is-full', 'is-open');
      document.querySelectorAll('.sheet-backdrop.is-open').forEach(function (b) {
        b.classList.remove('is-open');
      });
    }

    handle.addEventListener('pointerdown', function (e) {
      dragging = true;
      startY = e.clientY;
      deviceH = device ? device.getBoundingClientRect().height : window.innerHeight;
      startH = sheet.getBoundingClientRect().height;
      curH = startH;
      sheet.style.transition = 'none';        /* follow the finger with no lag */
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });

    handle.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var delta = startY - e.clientY;          /* dragging up = grow */
      curH = startH + delta;
      var maxH = deviceH * 0.94, minH = deviceH * 0.28;
      /* soft rubber-band past the limits */
      if (curH > maxH) curH = maxH + (curH - maxH) * 0.18;
      if (curH < minH) curH = minH + (curH - minH) * 0.5;
      if (!raf) raf = requestAnimationFrame(paint);
    });

    function end() {
      if (!dragging) return;
      dragging = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      sheet.style.transition = '';             /* restore stylesheet easing for the snap */

      var dismiss = deviceH * 0.34;            /* below this → close */
      var toFull  = deviceH * 0.70;            /* above this → full detent */
      if (curH < dismiss) {
        closeSheet();
      } else if (curH >= toFull) {
        sheet.style.height = '';
        sheet.classList.add('is-full');        /* snaps to 94% */
      } else {
        sheet.style.height = '';
        sheet.classList.remove('is-full');     /* snaps to 50% */
      }
    }

    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }
  document.querySelectorAll('.sheet').forEach(attachSheet);
  /* Exposed so dynamically-injected sheets (e.g. the article reader) get the
     same drag-to-resize / drag-to-dismiss behaviour. */
  window.appSheet = { attachDrag: attachSheet };
})();

/* ───────────────────────────────────────────────────────────────
   Directional page transitions (symmetric, no artificial delay):
   • Forward (tap a row) → destination enters from the RIGHT
     (authored .slide-in-right on the target screen).
   • Back (‹ links carry `?back`, or use smart browser history) → the
     destination enters from the LEFT.
   Navigation is a plain link load either way, so back is as instant as
   forward — no slide-out gap that exposes the background.
   ─────────────────────────────────────────────────────────────── */
(function () {
  var screen = document.querySelector('.screen');
  var directionKey = 'cosmo8-page-transition';
  /* v1.8.2 — đánh dấu "quay lại" để trang sau trượt từ trái sang (cả khi trình duyệt dùng View Transitions). */
  window.appPageTransition = {
    markBack: function () {
      try { sessionStorage.setItem(directionKey, 'back'); }
      catch (error) {}
    }
  };
  if (!screen) return;

  var isDirectionalPage = screen.classList.contains('slide-in-right') || screen.classList.contains('slide-in-left');

  function storedDirection() {
    try { return sessionStorage.getItem(directionKey) || ''; }
    catch (error) { return ''; }
  }

  function clearStoredDirection() {
    try { sessionStorage.removeItem(directionKey); }
    catch (error) {}
  }

  function applyDirection(restart) {
    if (!isDirectionalPage) return;
    var isBack = /[?&]back(=|&|$)/.test(location.search) || storedDirection() === 'back' || document.documentElement.getAttribute('data-nav') === 'back';
    var targetClass = isBack ? 'slide-in-left' : 'slide-in-right';
    screen.classList.remove('slide-in-right', 'slide-in-left');
    if (restart) void screen.offsetWidth;
    screen.classList.add(targetClass);
    clearStoredDirection();
  }

  applyDirection(false);
  window.addEventListener('pageshow', function (event) {
    if (event.persisted || storedDirection()) applyDirection(true);
    window.scrollTo(0, 0);
  });
  try { window.history.scrollRestoration = 'manual'; }
  catch (error) {}

})();

/* ───────────────────────────────────────────────────────────────
   Smart back — anchors marked [data-back] return to the screen the
   user actually came from (history) instead of the hardcoded href.
   The href stays as the fallback for direct entry / deep links, so
   every back link keeps working when there is no in-app referrer.

     <a href="./fallback.html?back" data-back …>‹</a>
   ─────────────────────────────────────────────────────────────── */
(function () {
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[data-back]');
    if (!link) return;
    var cameFromApp = false;
    try {
      var ref = document.referrer ? new URL(document.referrer) : null;
      cameFromApp = !!ref &&
        ref.origin === location.origin &&
        (ref.pathname + ref.search + ref.hash) !== (location.pathname + location.search + location.hash);
    } catch (err) {}
    if (cameFromApp && window.history.length > 1) {
      e.preventDefault();
      if (window.appPageTransition) window.appPageTransition.markBack();
      window.history.back();
    }
  });
})();

/* ───────────────────────────────────────────────────────────────
   Canonical bottom navigation.
   Static prototype pages historically carried slightly different SVGs for
   the same five destinations. Normalize them here so every screen renders
   the same icon geometry and exposes the current destination consistently.
   ─────────────────────────────────────────────────────────────── */
(function () {
  var nav = document.querySelector('.tab-bar');
  if (!nav) return;

  /* v1.7 — Thanh điều hướng theo Figma app/TabBar (Erewhon): nền đen, tab đang mở nằm trong
     bong bóng đen nổi trên "khuyết" của thanh; chạm tab khác → khuyết + bong bóng trượt tới (ease-out 350ms).
     Vuốt kiểu iOS: kéo ngón tay dọc thanh, bong bóng chạy theo ngón tay; thả ra thì dừng ở tab gần nhất và mở tab đó.
     Icon: bộ Lucide nét 1.5 (house, shopping-bag, qr-code, ticket-percent, user) như trong Figma. */
  var icons = {
    Home: '<path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path class="d" d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/>',
    Products: '<path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/><path class="d" d="M3.103 6.034h17.794"/><path class="d" d="M16 10a4 4 0 0 1-8 0"/>',
    QR: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path class="o" d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
    Promotion: '<path d="M2 9a3 3 0 1 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 1 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path class="d" d="M9 9h.01M15 9l-6 6M15 15h.01"/>',
    Personal: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    Cafe: '<path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path class="d" d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/><path class="o" d="m12 8 1-6h2"/>'
  };
  var labels = { Home: 'Trang chủ', Products: 'Sản phẩm', QR: 'QR', Promotion: 'Ưu đãi', Personal: 'Tôi', Cafe: 'Đặt nước' };
  /* v1.8.9 — Thứ tự: Trang chủ · Sản phẩm · QR (giữa) · Đặt nước · Ưu đãi (v1.8.6: Trang chủ · QR · Đặt nước · Sản phẩm · Ưu đãi). "Tôi" rời thanh điều hướng (vào bằng avatar trên header Trang chủ);
     ô "Tôi" có sẵn trong HTML từng trang được đổi thành "Đặt nước". */
  (function () {
    var by = {};
    Array.prototype.forEach.call(nav.querySelectorAll('.tab-item'), function (l) { by[l.getAttribute('aria-label')] = l; });
    var p = by.Personal;
    if (p) {
      p.setAttribute('aria-label', 'Cafe'); p.setAttribute('href', '../cafe/order-cafe.html'); p.classList.remove('active');
      var sp = p.querySelector('span'); if (sp) sp.textContent = 'Đặt nước';
      if (!p.querySelector('svg')) p.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24"></svg>');
      by.Cafe = p;
    }
    /* v2.0.0 — "Tôi" quay lại thanh điều hướng, thế chỗ "Ưu đãi" (Ưu đãi vào bằng lối tắt Trang chủ). */
    var pr = by.Promotion;
    if (pr) {
      pr.setAttribute('aria-label', 'Personal'); pr.setAttribute('href', '../personal/personal.html'); pr.classList.remove('active');
      var sp2 = pr.querySelector('span'); if (sp2) sp2.textContent = 'Tôi';
      if (!pr.querySelector('svg')) pr.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24"></svg>');
      by.Personal = pr;
    }
    ['Home', 'Products', 'QR', 'Cafe', 'Personal'].forEach(function (k) { if (by[k]) nav.appendChild(by[k]); });
    /* v2.1.0 — Figma: các trang thuộc "Tôi" (tài khoản, đơn hàng, hạng thành viên) sáng ô TÔI khi chưa có ô nào được chọn. */
    if (!nav.querySelector('.tab-item.active')) {
      var pth = location.pathname, want = /\/(personal|orders|loyalty)\//.test(pth) ? 'Personal' : /\/cafe\//.test(pth) ? 'Cafe' : null;
      if (want && by[want]) by[want].classList.add('active');
    }
  })();
  var vi = (function () { try { return (localStorage.getItem('cosmo8-lang') || 'vi') === 'vi'; } catch (e) { return true; } })();
  var items = Array.prototype.slice.call(nav.querySelectorAll('.tab-item'));
  items.forEach(function (link) {
    var label = link.getAttribute('aria-label');
    var svg = link.querySelector('svg');
    var old = link.querySelector('.tab-qr-bubble'); if (old && svg) { link.insertBefore(svg, old); old.remove(); }
    link.classList.remove('tab-qr');
    if (svg && icons[label]) {
      svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      svg.removeAttribute('fill'); svg.removeAttribute('stroke'); svg.removeAttribute('stroke-width');
      svg.innerHTML = icons[label];
    }
    var span = link.querySelector('span');
    if (span && vi && labels[label]) span.textContent = labels[label];
    if (label === 'Cafe' && !vi && span) span.textContent = 'Drinks';
    if (link.classList.contains('active')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  nav.classList.add('tb-erewhon');
  var NS = 'http://www.w3.org/2000/svg';
  var bg = document.createElementNS(NS, 'svg'); bg.setAttribute('class', 'tb-bg'); bg.setAttribute('aria-hidden', 'true');
  /* v2.1.0 — màu chủ đạo: thanh điều hướng dùng cùng gradient với đầu trang (stop lấy theo màu đang chọn). */
  var TB_STOPS = { dawn: [['0', '#E8743A'], ['.7143', '#F2B35B']], aurora: [['0', '#B9A6D8'], ['.3571', '#85CED1'], ['.7143', '#8FA9E6']], sunset: [['0', '#F0915A'], ['.3571', '#E9A99A'], ['.7143', '#B9A6D8']],
    tropic: [['0', '#85CED1'], ['.3571', '#A8DCC0'], ['.7143', '#C9E6A0']], lavender: [['0', '#C7B5E3'], ['.3571', '#AFB3EA'], ['.7143', '#8FA9E6']], night: [['0', '#2E4A9A'], ['.3571', '#24527A'], ['.7143', '#1F5A4E']] };
  var defs = document.createElementNS(NS, 'defs'), grad = document.createElementNS(NS, 'linearGradient');
  grad.setAttribute('id', 'c8TbGrad'); grad.setAttribute('gradientUnits', 'userSpaceOnUse'); defs.appendChild(grad); bg.appendChild(defs);
  function paintGrad() {
    var acc = document.documentElement.getAttribute('data-accent'), st = TB_STOPS[acc] || [['0', '#111'], ['1', '#111']];
    grad.innerHTML = st.map(function (x) { return '<stop offset="' + x[0] + '" stop-color="' + x[1] + '"/>'; }).join('');
  }
  paintGrad();
  try { new MutationObserver(paintGrad).observe(document.documentElement, { attributes: true, attributeFilter: ['data-accent'] }); } catch (e) {}
  var bgPath = document.createElementNS(NS, 'path'); bg.appendChild(bgPath);
  var bubble = document.createElement('span'); bubble.className = 'tb-bubble'; bubble.setAttribute('aria-hidden', 'true');
  bubble.innerHTML = '<svg viewBox="0 0 24 24"></svg>';
  nav.insertBefore(bg, nav.firstChild); nav.appendChild(bubble);
  /* v2.1.0 — Figma app/TabBar: vạch home indicator nằm trong thanh (134×5, cách đáy 8). */
  var hi = document.createElement('span'); hi.className = 'tb-home'; hi.setAttribute('aria-hidden', 'true'); nav.appendChild(hi);
  var bubbleSvg = bubble.firstChild;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var activeIdx = Math.max(0, items.findIndex(function (l) { return l.classList.contains('active'); })), rootIdx = -1;
  /* v1.8.1 — Màn con (đơn hàng, cửa hàng, yêu thích, cài đặt…) giữ nguyên tab người dùng đang đứng, không tự nhảy sang tab khác.
     5 màn gốc ghi lại tab của mình; màn con dùng tab gốc gần nhất (nếu chưa có thì theo khai báo trong trang). */
  (function () {
    var roots = [/\/home\/home(\.html)?$/, /\/products\/products(\.html)?$/, /\/qr\/member-card(\.html)?$/, /\/cafe\/order-cafe(\.html)?$/, /\/personal\/personal(\.html)?$/];
    var path = location.pathname; rootIdx = -1;
    roots.forEach(function (r, i) { if (r.test(path)) rootIdx = i; });
    try {
      if (rootIdx >= 0) { activeIdx = rootIdx; sessionStorage.setItem('cosmo8-tab-root', String(rootIdx)); }
      else { var r = parseInt(sessionStorage.getItem('cosmo8-tab-root'), 10); if (!isNaN(r) && items[r]) activeIdx = r; }
    } catch (e) {}
    items.forEach(function (l, i) { l.classList.toggle('active', i === activeIdx); if (i === activeIdx) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
  })();
  /* v1.9.2 — Bỏ bong bóng trượt theo tab. Bong bóng tròn + khuyết đứng yên ở QR (giữa) trên mọi màn;
     tab đang chọn sáng màu trắng, chữ đậm, có vạch chỉ báo nhỏ phía trên icon. */
  var R = 38, cur = 0;
  var qrIdx = items.findIndex(function (l) { return l.getAttribute('aria-label') === 'QR'; });
  if (qrIdx < 0) qrIdx = Math.floor(items.length / 2);
  (function () { var src = items[qrIdx] && items[qrIdx].querySelector('svg'); bubbleSvg.innerHTML = src ? src.innerHTML : ''; })();
  items.forEach(function (l, i) { l.classList.toggle('tb-under', i === qrIdx); l.classList.toggle('tb-active', i === activeIdx); });
  nav.classList.toggle('tb-qr-active', activeIdx === qrIdx);

  function centers() { var nr = nav.getBoundingClientRect(); return items.map(function (l) { var r = l.getBoundingClientRect(); return r.left - nr.left + r.width / 2; }); }
  /* Thanh có khuyết tròn ôm lấy bong bóng QR tại vị trí x. */
  function draw(x) {
    var W = nav.clientWidth, H = nav.clientHeight;
    x = Math.max(R + 14, Math.min(W - R - 14, x)); cur = x;
    bg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); bg.setAttribute('width', W); bg.setAttribute('height', H);
    /* gradient 135.64° (như CSS) trải trên toàn khung thanh */
    var ang = 135.64 * Math.PI / 180, dx2 = Math.sin(ang), dy2 = -Math.cos(ang), half = (Math.abs(W * dx2) + Math.abs(H * dy2)) / 2;
    grad.setAttribute('x1', W / 2 - dx2 * half); grad.setAttribute('y1', H / 2 - dy2 * half); grad.setAttribute('x2', W / 2 + dx2 * half); grad.setAttribute('y2', H / 2 + dy2 * half);
    /* v2.4.0 — Figma app/TabBar (Nghỉ): thanh đặc phẳng, chỗ nút QR có một "gò" nhô lên mềm (đỉnh cao 26px, rộng 116px) ôm nút tròn 56. */
    var B = 26, Wb = 58;
    bgPath.setAttribute('d', 'M0,0 H' + (x - Wb) + ' C' + (x - Wb + 20) + ',0 ' + (x - 40) + ',' + (-B) + ' ' + x + ',' + (-B) + ' C' + (x + 40) + ',' + (-B) + ' ' + (x + Wb - 20) + ',0 ' + (x + Wb) + ',0 H' + W + ' V' + H + ' H0 Z');
    bubble.style.transform = 'translateX(' + (x - 28) + 'px)';
  }
  function place() { var c = centers()[qrIdx]; if (c) draw(c); }
  place(); nav.classList.add('tb-ready');
  if (document.readyState !== 'complete') window.addEventListener('load', place);
  window.addEventListener('resize', place);
  try { sessionStorage.removeItem('cosmo8-tab-from'); } catch (e) {}

  nav.addEventListener('click', function (e) {
    var link = e.target.closest('.tab-item'); if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    var i = items.indexOf(link);
    if (i === activeIdx && rootIdx === i) return;
    items.forEach(function (l, j) { l.classList.toggle('tb-active', j === i); });
    nav.classList.toggle('tb-qr-active', i === qrIdx);
    if (document.documentElement.classList.contains('c8-vt')) {
      try { sessionStorage.setItem('cosmo8-tab-nav', '1'); } catch (err) {}
      document.documentElement.classList.add('c8-tabnav');
    }
    window.location.href = link.href;
  });
})();

/* ───────────────────────────────────────────────────────────────
   Loading overlay — one shared instance injected into every .device
   so any slow action shows consistent feedback. Use it from a page:

     window.appLoading.show('Logging out…');   // dim + spinner
     window.appLoading.hide();

   Or declaratively on a link — the overlay appears, then navigation
   runs after a short delay (mimics a request the prototype has no
   backend for). Tune per element with data-loading-delay (ms):

     <a href="…" data-loading="Switching to English…">…</a>
   ─────────────────────────────────────────────────────────────── */
(function () {
  var device = document.querySelector('.device');
  if (!device) return;

  var overlay = document.createElement('div');
  overlay.className = 'app-loading';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML =
    '<div class="app-loading-card">' +
      '<div class="app-loading-spinner" aria-hidden="true"></div>' +
      '<div class="app-loading-label"></div>' +
    '</div>';
  device.appendChild(overlay);

  var label = overlay.querySelector('.app-loading-label');

  window.appLoading = {
    show: function (message) {
      label.textContent = message || '';
      overlay.setAttribute('aria-hidden', 'false');
      overlay.classList.add('is-open');
    },
    hide: function () {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
    }
  };

  /* Declarative hook: [data-loading] on a real link shows the overlay,
     then follows the link after data-loading-delay ms (default 700). */
  Array.prototype.slice.call(document.querySelectorAll('a[data-loading]'))
    .forEach(function (el) {
      el.addEventListener('click', function (e) {
        var href = el.getAttribute('href');
        if (!href || href === '#') return;
        e.preventDefault();
        var delay = parseInt(el.getAttribute('data-loading-delay'), 10);
        if (isNaN(delay)) delay = 700;
        window.appLoading.show(el.getAttribute('data-loading'));
        setTimeout(function () { window.location.href = href; }, delay);
      });
    });
})();

/* ───────────────────────────────────────────────────────────────
   Theme + language — applied on every page load from localStorage so
   a choice made in Settings persists across screens.

     window.appTheme.set('light' | 'dark' | 'system');
     window.appTheme.get();
     window.appLang.set('vi' | 'en');
     window.appLang.get();

   Theme flips instantly (token remap in CSS). Language persists the
   choice, sets <html lang> + data-lang, and applies the EN→VI locale to
   both static and dynamically-rendered interface copy.
   ─────────────────────────────────────────────────────────────── */
(function () {
  var root = document.documentElement;
  var THEME_KEY = 'cosmo8-theme';
  var LANG_KEY = 'cosmo8-lang';

  /* Exact-match strings translated when data-lang="vi". */
  var VI = {
    'Home': 'Trang chủ',
    'Products': 'Sản phẩm',
    'Order': 'Đặt món',
    'QR': 'QR',
    'Promotion': 'Ưu đãi',
    'Personal': 'Cá nhân',
    'Notifications': 'Thông báo',
    'Articles': 'Bài viết',
    'Explore': 'Khám phá',
    'View all': 'Xem tất cả',
    'Order cafe': 'Gọi cafe',
    'Store': 'Cửa hàng',
    'Stores': 'Cửa hàng',
    'Favorites': 'Yêu thích',
    'Favorite list': 'Danh sách yêu thích',
    'Orders': 'Đơn hàng',
    'Order history': 'Lịch sử đơn hàng',
    'Order rating': 'Đánh giá đơn hàng',
    'In progress': 'Đang xử lý',
    'Completed': 'Hoàn thành',
    'Cancelled': 'Đã huỷ',
    'Membership': 'Thành viên',
    'tier points': 'điểm tính hạng',
    'Gold Level': 'Hạng Vàng',
    'Silver Level': 'Hạng Bạc',
    'Diamond Level': 'Hạng Kim cương',
    'points': 'điểm',
    'Your glow journey starts here ✦': 'Hành trình rạng rỡ của bạn bắt đầu từ đây ✦',
    'Silver': 'Bạc',
    'Gold': 'Vàng',
    'Diamond': 'Kim cương',
    'Points': 'Điểm',
    'Point history': 'Lịch sử điểm',
    'My vouchers': 'Voucher của tôi',
    'Account info': 'Thông tin tài khoản',
    'Edit profile': 'Chỉnh sửa hồ sơ',
    'Change password': 'Đổi mật khẩu',
    'Order updates': 'Cập nhật đơn hàng',
    'Promotions & vouchers': 'Ưu đãi & voucher',
    'System notifications': 'Thông báo hệ thống',
    'Security alerts are always sent.': 'Cảnh báo an ninh luôn được gửi.',
    "You won't get order updates": 'Bạn sẽ không nhận cập nhật đơn',
    'Order updates on': 'Đã bật cập nhật đơn hàng',
    'Order updates off': 'Đã tắt cập nhật đơn hàng',
    'Promotion notifications on': 'Đã bật thông báo ưu đãi',
    'Promotion notifications off': 'Đã tắt thông báo ưu đãi',
    'System notifications on': 'Đã bật thông báo hệ thống',
    'System notifications off': 'Đã tắt thông báo hệ thống',
    'Settings': 'Cài đặt',
    'Theme': 'Giao diện',
    'Language': 'Ngôn ngữ',
    'Light': 'Sáng',
    'Dark': 'Tối',
    'System': 'Hệ thống',
    'Auto': 'Tự động',
    'About us': 'Về chúng tôi',
    'Terms & policy': 'Điều khoản & chính sách',
    'Help & contact': 'Trợ giúp & liên hệ',
    'FAQs': 'Câu hỏi thường gặp',
    'Send feedback': 'Gửi góp ý',
    'Logout': 'Đăng xuất',
    'Save': 'Lưu',
    'Cancel': 'Huỷ',
    'Confirm': 'Xác nhận',
    'Apply': 'Áp dụng',
    'Search': 'Tìm kiếm',
    'Offers': 'Ưu đãi',
    'Events': 'Sự kiện',
    'News': 'Tin tức',
    'Redeem': 'Đổi điểm',
    'Today': 'Hôm nay',
    'Earlier': 'Trước đó'
    ,'Login with fingerprint / Face ID': 'Đăng nhập bằng vân tay / Face ID'
    ,'Login with fingerprint or Face ID': 'Đăng nhập bằng vân tay hoặc Face ID'
    ,'Face ID login enabled': 'Đã bật đăng nhập bằng Face ID'
    ,'Face ID login turned off': 'Đã tắt đăng nhập bằng Face ID'
    ,'Verified': 'Đã xác minh'
    ,'Not verified': 'Chưa xác minh'
    ,'Full name': 'Họ và tên'
    ,'Phone number': 'Số điện thoại'
    ,'Email': 'Email'
    ,'Gender': 'Giới tính'
    ,'Date of birth': 'Ngày sinh'
    ,'Province / City': 'Tỉnh / Thành phố'
    ,'Save changes': 'Lưu thay đổi'
    ,'Change avatar': 'Đổi ảnh đại diện'
    ,'Female': 'Nữ'
    ,'Male': 'Nam'
    ,'Other': 'Khác'
    ,'Prefer not to say': 'Không muốn trả lời'
    ,'Select Province / City': 'Chọn Tỉnh / Thành phố'
    ,'Search province / city': 'Tìm tỉnh / thành phố'
    ,'Notifications': 'Thông báo'
    ,'Mark all as read': 'Đánh dấu tất cả đã đọc'
    ,'You’re all caught up': 'Bạn đã xem hết thông báo'
    ,"You're all caught up": 'Bạn đã xem hết thông báo'
    ,'New updates will show up here.': 'Thông báo mới sẽ xuất hiện tại đây.'
    ,'Order cafe': 'Đặt món cafe'
    ,'Choose store': 'Chọn cửa hàng'
    ,'Change store': 'Đổi cửa hàng'
    ,'Select a pickup store': 'Chọn cửa hàng nhận món'
    ,'Search stores': 'Tìm cửa hàng'
    ,'Search by name': 'Tìm theo tên'
    ,'Search by name or district': 'Tìm theo tên hoặc quận'
    ,'Pickup at counter': 'Nhận tại quầy'
    ,'Pickup code': 'Mã nhận món'
    ,'Show this code at the cafe counter.': 'Đưa mã này tại quầy cafe.'
    ,'All': 'Tất cả'
    ,'Coffee': 'Cà phê'
    ,'Tea': 'Trà'
    ,'Pastry': 'Bánh ngọt'
    ,'Customize': 'Tuỳ chỉnh'
    ,'Size': 'Kích cỡ'
    ,'Temperature': 'Nhiệt độ'
    ,'Sweetness': 'Độ ngọt'
    ,'Ice': 'Đá'
    ,'Regular': 'Vừa'
    ,'Large': 'Lớn'
    ,'Hot': 'Nóng'
    ,'Iced': 'Lạnh'
    ,'No sugar': 'Không đường'
    ,'Less sweet': 'Ít ngọt'
    ,'Regular sweet': 'Ngọt vừa'
    ,'No ice': 'Không đá'
    ,'Less ice': 'Ít đá'
    ,'Regular ice': 'Đá vừa'
    ,'Quantity': 'Số lượng'
    ,'Add to order': 'Thêm vào đơn'
    ,'Review order': 'Xem lại đơn'
    ,'Your order': 'Đơn của bạn'
    ,'Order note': 'Ghi chú đơn hàng'
    ,'Add a note for the barista': 'Thêm ghi chú cho nhân viên pha chế'
    ,'Place order': 'Đặt món'
    ,'Order placed': 'Đã gửi đơn'
    ,'Order status': 'Trạng thái đơn'
    ,'Placed': 'Đã đặt'
    ,'Received': 'Đã nhận đơn'
    ,'Preparing': 'Đang chuẩn bị'
    ,'Making': 'Thực hiện món'
    ,'Ready for pickup': 'Sẵn sàng'
    ,'Done': 'Hoàn thành'
    ,'Track order': 'Theo dõi đơn'
    ,'View code': 'Xem mã'
    ,'Reorder': 'Đặt lại'
    ,'Rate order': 'Đánh giá đơn'
    ,'Items': 'Món'
    ,'Total': 'Tổng cộng'
    ,'Back to home': 'Về trang chủ'
    ,'View order history': 'Xem lịch sử đơn'
    ,'Product detail': 'Chi tiết sản phẩm'
    ,'Description': 'Mô tả'
    ,'Ingredients': 'Thành phần'
    ,'Store availability': 'Tình trạng hàng'
    ,'Availability': 'Tình trạng hàng'
    ,'In stock': 'Còn hàng'
    ,'Temporarily unavailable': 'Tạm thời hết hàng'
    ,'Available': 'Có hàng'
    ,'Unavailable': 'Hết hàng'
    ,'View COSMO8 stores': 'Xem cửa hàng COSMO8'
    /* PR15a — dòng tổng kết cấp sản phẩm là một NHÃN hai giá trị, ⛔ không kèm con số. */
    ,'Available': 'Còn hàng'
    ,'Unavailable': 'Hết hàng'
    ,'No stores yet': 'Chưa có cửa hàng nào'
    ,'Choose a store': 'Chọn cửa hàng'
    ,'Visit in person': 'Mua trực tiếp'
    ,'Search brands': 'Tìm thương hiệu'
    ,'Stock is counted per store.': 'Tồn kho tính theo từng cửa hàng.'
    ,'Stock is counted per store — check the list below before you travel.': 'Tồn kho tính theo từng cửa hàng — xem danh sách dưới trước khi đi.'
    ,'Stock is counted per store — see which ones have it before you travel.': 'Tồn kho tính theo từng cửa hàng — xem nơi nào có trước khi đi.'
    ,'Checking stores…': 'Đang kiểm cửa hàng…'
    /* Bỏ 'Only a few left' — PM chốt 2026-08-12: app khách chỉ có còn/hết, không nhãn sắp hết
       (BR user-app 08-products PR30). Giữ dòng này rỗng để không ai thêm lại bằng cách dịch tiếp. */
    ,'This product is currently unavailable across all COSMO8 stores.': 'Sản phẩm hiện tạm hết hàng tại tất cả cửa hàng COSMO8.'
    ,'Search cosmetics': 'Tìm mỹ phẩm'
    ,'Filters': 'Bộ lọc'
    ,'Location': 'Địa điểm'
    ,'Brand': 'Thương hiệu'
    ,'Show results': 'Xem kết quả'
    ,'Clear all': 'Xoá tất cả'
    ,'My vouchers': 'Voucher của tôi'
    ,'Active': 'Đang dùng'
    ,'Used': 'Đã dùng'
    ,'Use now': 'Sử dụng ngay'
    ,'Redeem now': 'Đổi ngay'
    ,'Available points': 'Điểm hiện có'
    ,'Store transfer': 'Chuyển hàng giữa cửa hàng'
    ,'Store transfer support': 'Hỗ trợ chuyển hàng giữa cửa hàng'
    ,'Fee and availability confirmed by staff': 'Nhân viên xác nhận phí và tình trạng hàng'
    ,'Article': 'Bài viết'
    ,'Go back': 'Quay lại'
    ,'Close': 'Đóng'
    ,'Close filters': 'Đóng bộ lọc'
    ,'Choose a cafe': 'Chọn cửa hàng cafe'
    ,'Choose store': 'Chọn cửa hàng'
    ,'Select where you want to place your order': 'Chọn cửa hàng bạn muốn đặt món'
    ,'Search by store or district': 'Tìm theo cửa hàng hoặc quận'
    ,'Search cafes': 'Tìm cửa hàng cafe'
    ,'Available cafes': 'Các cửa hàng cafe'
    ,'No cafes found': 'Không tìm thấy cửa hàng cafe'
    ,'Try another store name.': 'Hãy thử tên cửa hàng khác.'
    ,'Try another store name or district.': 'Hãy thử tên cửa hàng hoặc quận khác.'
    ,'Choose an open cafe to continue.': 'Chọn cửa hàng đang mở để tiếp tục.'
    ,'View menu': 'Xem thực đơn'
    ,'Open': 'Đang mở'
    ,'Closed': 'Đã đóng'
    ,'Changing cafe will clear your current order.': 'Đổi cửa hàng sẽ xoá đơn hiện tại.'
    ,'Cafe menu': 'Thực đơn cafe'
    ,'Pickup at the selected cafe counter': 'Nhận món tại quầy cafe đã chọn'
    ,'Change': 'Đổi'
    ,'Filter menu by category': 'Lọc thực đơn theo danh mục'
    ,'No items available': 'Hiện không có món'
    ,'Please choose another cafe.': 'Vui lòng chọn cửa hàng cafe khác.'
    ,'Customize item': 'Tuỳ chỉnh món'
    ,'Required': 'Bắt buộc'
    ,'Milk': 'Sữa'
    ,'Fresh milk': 'Sữa tươi'
    ,'Oat milk': 'Sữa yến mạch'
    ,'Almond milk': 'Sữa hạnh nhân'
    ,'Add-ons': 'Món thêm'
    ,'Extra espresso shot': 'Thêm shot espresso'
    ,'Whipped cream': 'Kem tươi'
    ,'Preparation': 'Cách chuẩn bị'
    ,'Warm it up': 'Hâm nóng'
    ,'As is': 'Giữ nguyên'
    ,'Included': 'Đã bao gồm'
    ,'Note for the cafe': 'Ghi chú cho cửa hàng'
    ,'Example: no straw': 'Ví dụ: không lấy ống hút'
    ,'Check your items before placing the order': 'Kiểm tra món trước khi gửi đơn'
    ,'Selected cafe': 'Cửa hàng đã chọn'
    ,'Your order is empty': 'Đơn của bạn đang trống'
    ,'Add a drink or pastry from the cafe menu.': 'Thêm đồ uống hoặc bánh từ thực đơn cafe.'
    ,'Browse menu': 'Xem thực đơn'
    ,'Estimated total': 'Tổng dự kiến'
    ,'Your order will be sent directly to this cafe. Pickup at the counter when it is ready.': 'Đơn sẽ được gửi trực tiếp tới cửa hàng này. Nhận món tại quầy khi sẵn sàng.'
    ,'Items are prepared by the selected cafe.': 'Cửa hàng đã chọn sẽ chuẩn bị món.'
    ,'Remove': 'Xoá'
    ,'Standard preparation': 'Chuẩn bị tiêu chuẩn'
    ,'Order summary': 'Tóm tắt đơn hàng'
    ,'Order progress': 'Tiến độ đơn hàng'
    ,'Cafe order': 'Đơn cafe'
    ,'Your order has been placed.': 'Đơn của bạn đã được gửi.'
    ,'Estimated time': 'Thời gian dự kiến'
    ,'Order total': 'Tổng đơn'
    ,'Order sent to the cafe': 'Đơn đã được gửi tới cửa hàng'
    ,'Cafe has accepted your order': 'Cửa hàng đã nhận đơn'
    ,'Your items are being prepared': 'Món đang được chuẩn bị'
    ,'Please collect at the cafe counter': 'Vui lòng nhận món tại quầy cafe'
    ,'Collected': 'Hoàn thành'
    ,'Order completed': 'Đơn đã hoàn tất'
    ,'Ready now': 'Sẵn sàng ngay'
    ,'This order was cancelled.': 'Đơn này đã bị huỷ.'
    ,'Please contact the cafe if you need help': 'Liên hệ cửa hàng cafe nếu bạn cần hỗ trợ'
  };

  /* Bản Việt hoá: từ điển bổ sung + mẫu regex nạp từ assets/js/i18n-vi.js. */
  var EXTRA = window.COSMO8_VI || {};
  Object.keys(EXTRA).forEach(function (k) { VI[k] = EXTRA[k]; });
  var PATTERNS = window.COSMO8_VI_PATTERNS || [];

  function translateText(text) {
    if (VI[text]) return VI[text];
    var match;
    for (var pi = 0; pi < PATTERNS.length; pi++) {
      var pm = PATTERNS[pi][0].exec(text);
      if (pm) return PATTERNS[pi][1].apply(null, pm.concat([translateText]));
    }
    if ((match = /^From (.+)$/.exec(text))) return 'Từ ' + match[1];
    if ((match = /^Add to order · (.+)$/.exec(text))) return 'Thêm vào đơn · ' + match[1];
    if ((match = /^Pickup at (.+) · (.+)$/.exec(text))) return 'Nhận tại ' + match[1] + ' · ' + match[2];
    if ((match = /^Pickup in (.+)$/.exec(text))) return 'Nhận sau ' + match[1];
    if ((match = /^Note: (.+)$/.exec(text))) return 'Ghi chú: ' + match[1];
    if ((match = /^(.+) added to your order$/.exec(text))) return 'Đã thêm ' + match[1] + ' vào đơn';
    /* Độ phủ cửa hàng `N/M` — BR-08 FN6b. Chuỗi mang số nên không tra được bằng
       khớp tuyệt đối, phải bắt bằng pattern. */
    if ((match = /^Available at (\d+) of (\d+) stores$/.exec(text))) return 'Còn ở ' + match[1] + '/' + match[2] + ' cửa hàng';
    /* PR15/PR29b — độ phủ theo TỪNG PHIÊN BẢN, và màn cửa hàng thuộc một phiên bản. */
    if ((match = /^Unavailable at all (\d+) stores$/.exec(text))) return 'Hết hàng ở cả ' + match[1] + ' cửa hàng';
    if ((match = /^Counted for (.+) at each store — check the list before you travel\.$/.exec(text))) return 'Tính cho ' + match[1] + ' ở từng cửa hàng — xem danh sách trước khi đi.';
    if ((match = /^This size is currently unavailable across all (\d+) COSMO8 stores\.$/.exec(text))) return 'Dung tích này hiện hết hàng ở cả ' + match[1] + ' cửa hàng COSMO8.';
    if ((match = /^This product is currently unavailable across all (\d+) COSMO8 stores\.$/.exec(text))) return 'Sản phẩm hiện hết hàng ở cả ' + match[1] + ' cửa hàng COSMO8.';
    /* Home greeting — the name comes from the saved profile, so match the shape. */
    if ((match = /^Hi, (.+)$/.exec(text))) return 'Chào ' + match[1];
    /* Membership card — the number moves with the slider, so match the shape. */
    if ((match = /^([\d,]+) more points to (Silver|Gold|Diamond)$/.exec(text))) {
      return 'Còn ' + match[1] + ' điểm nữa để lên ' + translateText(match[2]);
    }
    return text;
  }

  /* ── Bản tiếng Anh (VI → EN) ──
     Nguồn app viết tiếng Anh; phần tiếng Việt được viết thẳng trong code/HTML nên khi chọn EN
     phải dịch ngược. Từ điển EN = đảo ngược từ điển VI ở trên + i18n-en.js (COSMO8_EN). */
  var HAS_VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđĐ]/i;
  var EN = {};
  Object.keys(VI).forEach(function (k) {
    var v = VI[k];
    if (HAS_VI.test(k) || !HAS_VI.test(v)) return;
    if (!(v in EN) || k.length < EN[v].length) EN[v] = k;
  });
  var EN_EXTRA = window.COSMO8_EN || {};
  Object.keys(EN_EXTRA).forEach(function (k) { EN[k] = EN_EXTRA[k]; });
  var EN_PATTERNS = window.COSMO8_EN_PATTERNS || [];

  /* English number style: 10.000đ → 10,000đ (only next to a currency / points unit). */
  var MONEY_RE = /(\d{1,3}(?:\.\d{3})+)(?=\s*(?:₫|đ|VND|điểm|points?\b))/g;
  function enNum(s) { return s.replace(MONEY_RE, function (x) { return x.replace(/\./g, ','); }); }
  function translateTextEnCore(text) {
    if (!HAS_VI.test(text)) return text;
    if (EN.hasOwnProperty(text)) return EN[text];
    for (var pi = 0; pi < EN_PATTERNS.length; pi++) {
      var pm = EN_PATTERNS[pi][0].exec(text);
      if (pm) return EN_PATTERNS[pi][1].apply(null, pm.concat([translateTextEn]));
    }
    return text;
  }
  function translateTextEn(text) { return enNum(translateTextEnCore(text)); }

  function translateNodeText(node, fn) {
    var raw = node.nodeValue;
    var t = raw.replace(/\s+/g, ' ').trim();
    if (!t || !/[A-Za-z₫đ]/.test(t)) return;
    var translated = fn(t);
    if (translated !== t) {
      var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
      node.nodeValue = lead + translated + trail;
    }
  }

  function translatePage(scope, fn) {
    fn = fn || (window.appLang.get() === 'en' ? translateTextEn : translateText);
    var container = scope && scope.querySelectorAll ? scope : document;
    var rootEl = container.nodeType === 9 ? container.body : container;
    if (!rootEl) return;
    /* Duyệt từng text node (kể cả trong phần tử có nội dung lẫn thẻ con). */
    var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent) continue;
      var tag = parent.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') continue;
      if (parent.closest && parent.closest('[data-no-i18n]')) continue;
      translateNodeText(node, fn);
    }
    ['placeholder', 'aria-label', 'title', 'alt'].forEach(function (attr) {
      Array.prototype.slice.call(rootEl.querySelectorAll('[' + attr + ']')).forEach(function (el) {
        var v = el.getAttribute(attr);
        var translated = fn(v.trim());
        if (translated !== v.trim()) el.setAttribute(attr, translated);
      });
    });
    var dt = fn(document.title);
    if (dt !== document.title) document.title = dt;
  }

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) {}
  }

  function applyTheme(mode) {
    if (mode === 'light' || mode === 'dark') {
      root.setAttribute('data-theme', mode);
    } else {
      root.removeAttribute('data-theme');   /* system → CSS media query decides */
    }
    /* v1.8.7 — đổi Tối → Sáng có lúc mất chữ tới khi chọn lại màu: gắn lại màu chủ đạo và ép trình duyệt tính lại style ngay. */
    var acc = read('cosmo8-accent');
    root.removeAttribute('data-accent');
    void root.offsetWidth;
    if (acc && acc !== 'rose') root.setAttribute('data-accent', acc);
    root.classList.add('c8-restyle'); void document.body.offsetHeight; root.classList.remove('c8-restyle');
  }
  /* Trang khôi phục từ bộ nhớ đệm (Back) có thể còn chế độ/màu cũ → áp lại theo lựa chọn đã lưu. */
  window.addEventListener('pageshow', function (e) { if (e.persisted) applyTheme(read(THEME_KEY) || 'system'); });

  window.appTheme = {
    get: function () { return read(THEME_KEY) || 'system'; },
    set: function (mode) { write(THEME_KEY, mode); applyTheme(mode); }
  };

  window.appLang = {
    get: function () { return read(LANG_KEY) || 'vi'; },
    set: function (code) {
      write(LANG_KEY, code);
      root.setAttribute('data-lang', code);
      root.setAttribute('lang', code);
    }
  };

  /* Màu giao diện (5 theme). Lưu localStorage, áp ngay. */
  var ACCENT_KEY = 'cosmo8-accent';
  /* v1.8.6 — Màu chủ đạo trên nền thiết kế đen/trắng: mặc định Đen (mã 'rose' giữ tương thích, không gắn data-accent). */
  /* v2.1.0 — Figma "Màu chủ đạo" (chốt 08.12): Đen (mặc định) + 7 màu. Màu cũ tự chuyển sang màu mới gần nhất. */
  var ACCENT_NAMES = { rose: 'Đen', dawn: 'Bình minh', aurora: 'Cực quang', sunset: 'Hoàng hôn', tropic: 'Biển nhiệt đới', lavender: 'Oải hương', night: 'Đêm cực quang', pink: 'Hồng' };
  (function migrateAccent() {
    var old = read(ACCENT_KEY), map = { ocean: 'night', mint: 'tropic', peach: 'pink' };
    if (old && map[old]) { write(ACCENT_KEY, map[old]); root.setAttribute('data-accent', map[old]); }
    else if (old && !ACCENT_NAMES[old]) { write(ACCENT_KEY, 'rose'); root.removeAttribute('data-accent'); }
  })();
  /* v2.1.0 — status bar + đầu trang dùng chung MỘT dải gradient (như Figma): đo chiều cao khối đầu trang rồi chia nền cho hai phần. */
  function syncHeaderGradient() {
    var dev = document.querySelector('.device'), sb = dev && dev.querySelector('.status-bar');
    var hd = dev && dev.querySelector('.home-hero, .screen > .top-bar, .promotion-sticky-header, .products-sticky-header, .screen > .screen-title');
    if (!dev || !sb) return;
    var total = sb.offsetHeight + (hd ? hd.offsetHeight : 0);
    dev.style.setProperty('--c8-hdr-total', total + 'px'); dev.style.setProperty('--c8-sb-h', sb.offsetHeight + 'px');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncHeaderGradient); else syncHeaderGradient();
  window.addEventListener('load', syncHeaderGradient); window.addEventListener('resize', syncHeaderGradient);
  window.appAccent = {
    get: function () { return read(ACCENT_KEY) || 'rose'; },
    set: function (code) { write(ACCENT_KEY, code); if (code === 'rose') root.removeAttribute('data-accent'); else root.setAttribute('data-accent', code); },
    names: ACCENT_NAMES
  };
  if (window.appAccent.get() !== 'rose') root.setAttribute('data-accent', window.appAccent.get());
  (function paintSwatches() {
    var sw = Array.prototype.slice.call(document.querySelectorAll('[data-accent-value]'));
    if (!sw.length) return;
    function paint() {
      var cur = window.appAccent.get();
      sw.forEach(function (b) { var on = b.dataset.accentValue === cur; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
      var nm = document.getElementById('accentName'); if (nm) nm.textContent = 'Đang dùng: ' + ACCENT_NAMES[cur] + (cur === 'rose' ? ' (mặc định)' : '') + '. Đổi màu thì đầu trang, thanh điều hướng, nút và thanh tiến trình đổi theo.';
    }
    sw.forEach(function (b) { b.addEventListener('click', function () { window.appAccent.set(b.dataset.accentValue); paint(); if (window.appToast) window.appToast.success('Đã đổi màu: ' + ACCENT_NAMES[b.dataset.accentValue]); }); });
    paint();
  })();

  window.appI18n = {
    t: function (text) { return window.appLang.get() === 'vi' ? translateText(text) : translateTextEn(text); },
    translate: translatePage
  };

  applyTheme(window.appTheme.get());
  root.setAttribute('data-lang', window.appLang.get());
  root.setAttribute('lang', window.appLang.get());
  /* Dịch ngay khi tải + theo dõi nội dung render động. VI: EN→VI. EN: VI→EN. */
  translatePage(document);
  (function () {
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        translatePage(document);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
  })();
})();

/* ───────────────────────────────────────────────────────────────
   Toast — one shared instance injected into every .device for action
   results. Use from any page:

     window.appToast.success('Password updated');
     window.appToast.error('Current password is incorrect');
     window.appToast.info('Copied to clipboard');

   For a result that shows AFTER navigating to another screen, use flash:
   it stores the message and the next page that loads pops it.

     window.appToast.flash('Profile saved', 'success');
   ─────────────────────────────────────────────────────────────── */
(function () {
  var device = document.querySelector('.device');
  if (!device) return;

  var ICONS = {
    success: '<polyline points="20 6 9 17 4 12"/>',
    warning: '<line x1="12" y1="8" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    error:   '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    info:    '<line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
  };
  var FLASH_KEY = 'cosmo8-flash';

  var toast = document.createElement('div');
  toast.className = 'app-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.innerHTML =
    '<span class="app-toast-icon" aria-hidden="true"><svg viewBox="0 0 24 24"></svg></span>' +
    '<span class="app-toast-msg"></span>';
  device.appendChild(toast);

  var iconSvg = toast.querySelector('.app-toast-icon svg');
  var msgEl = toast.querySelector('.app-toast-msg');
  var timer = null;

  function show(message, type) {
    if (type !== 'success' && type !== 'warning' && type !== 'error') type = 'info';
    msgEl.textContent = message || '';
    iconSvg.innerHTML = ICONS[type];
    toast.classList.remove('is-success', 'is-warning', 'is-error', 'is-info');
    toast.classList.add('is-' + type, 'is-show');
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('is-show'); }, 2600);
  }

  window.appToast = {
    show: show,
    success: function (m) { show(m, 'success'); },
    warning: function (m) { show(m, 'warning'); },
    error: function (m) { show(m, 'error'); },
    info: function (m) { show(m, 'info'); },
    flash: function (m, type) {
      try { window.sessionStorage.setItem(FLASH_KEY, JSON.stringify({ m: m, type: type || 'info' })); } catch (e) {}
    }
  };

  /* Pop a flash queued by the previous screen. */
  try {
    var raw = window.sessionStorage.getItem(FLASH_KEY);
    if (raw) {
      window.sessionStorage.removeItem(FLASH_KEY);
      var f = JSON.parse(raw);
      setTimeout(function () { show(f.m, f.type); }, 260);
    }
  } catch (e) {}
})();

/* ───────────────────────────────────────────────────────────────
   Blog / Explore reader — one bottom-sheet injected per device, shared
   by the home "Articles" strip and the full Explore list.
   Any element with [data-article="<id>"] opens the sheet with that
   article's content. The sheet opens at the half detent and can be
   dragged up to full / down to dismiss via the shared handle logic.
   ─────────────────────────────────────────────────────────────── */
(function () {
  /* v1.1.0: ảnh minh họa cho các ô bài viết (Trang chủ, Khám phá). */
  Array.prototype.forEach.call(document.querySelectorAll('.explore-item'), function (item) {
    var id = item.getAttribute('data-article') || ((/[?&]a=(a\d+)/.exec(item.getAttribute('href') || '') || [])[1]);
    var a = id && (window.COSMO8_ARTICLES || {})[id]; var box = item.querySelector('.explore-img');
    if (!a || !a.img || !box) return;
    box.textContent = ''; box.classList.add('has-img');
    box.style.backgroundImage = 'url(' + (/^https?:/.test(a.img) ? a.img : '../../assets/img/' + a.img) + ')';
    var catName = a.cat === 'Offer' ? 'Ưu đãi' : a.cat === 'Event' ? 'Sự kiện' : a.cat === 'News' ? 'Tin tức' : (a.cat || '');
    /* v2.1.0 — Figma home/ArticleCard: danh mục nằm dưới ảnh, trên tiêu đề (Trang chủ); màn Khám phá giữ nhãn trên ảnh. */
    var txt = item.querySelector('.explore-text');
    var tt = item.querySelector('.explore-title'), dd = item.querySelector('.explore-date');
    if (tt && !tt.textContent.trim()) tt.textContent = a.title; if (dd && !dd.textContent.trim()) dd.textContent = a.date;
    if (catName && item.closest('.home-erewhon') && txt) txt.insertAdjacentHTML('afterbegin', '<div class="explore-cat">' + catName + '</div>');
    else if (catName) box.insertAdjacentHTML('beforeend', '<span class="explore-cat">' + catName + '</span>');
  });

})();
/* v1.1.0 — avatar minh họa cho từng chi nhánh (assets/img/stores/<id>.svg). */
(function () {
  var MAP = [['nguyễn huệ', 'nguyen-hue'], ['nguyen hue', 'nguyen-hue'], ['thảo điền', 'thao-dien'], ['landmark', 'landmark'], ['crescent', 'crescent'],
    ['vincom', 'vincom-dong-khoi'], ['saigon centre', 'saigon-centre'], ['estella', 'estella'], ['aeon', 'aeon-tan-phu'], ['vạn hạnh', 'van-hanh'], ['gò vấp', 'go-vap']];
  function idFor(nameOrId) {
    var k = String(nameOrId || '').toLowerCase();
    for (var i = 0; i < MAP.length; i++) if (k === MAP[i][1] || k.indexOf(MAP[i][0]) !== -1) return MAP[i][1];
    return '';
  }
  function url(nameOrId) { var id = idFor(nameOrId); return id ? '../../assets/img/stores/' + id + '.svg' : ''; }
  window.cosmoStoreAvatar = url;
  window.cosmoStoreAvatarHtml = function (nameOrId, cls) {
    var u = url(nameOrId);
    return u ? '<img class="store-avatar-img ' + (cls || '') + '" src="' + u + '" alt="" loading="lazy">' : '';
  };
  function paint() {
    Array.prototype.forEach.call(document.querySelectorAll('.fav-card'), function (card) {
      var icon = card.querySelector('.fav-store-icon'), vis = card.querySelector('.fav-card-visual'), name = card.querySelector('.fav-card-name');
      if (!icon || !vis || !name || vis.classList.contains('has-avatar')) return;
      var u = url(name.textContent); if (!u) return;
      vis.classList.add('has-avatar'); vis.style.backgroundImage = 'url(' + u + ')'; icon.hidden = true;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-store-id] .cafe-store-icon:not(.has-avatar)'), function (ic) {
      var h = window.cosmoStoreAvatarHtml(ic.closest('[data-store-id]').getAttribute('data-store-id'));
      if (h) { ic.innerHTML = h; ic.classList.add('has-avatar'); }
    });
    var mark = document.querySelector('.store-detail-mark'), nm = document.getElementById('storeDetailName');
    if (mark && nm) { var u2 = url(nm.textContent); if (u2) { mark.classList.add('has-avatar'); mark.innerHTML = '<img src="' + u2 + '" alt="">'; } }
  }
  paint();
  window.cosmoPaintStoreAvatars = paint;
})();

/* Article content is loaded from assets/js/data/articles.js on screens that need it. */
(function () {
  var device = document.querySelector('.device');
  if (!device) return;
  if (!document.querySelector('[data-article]')) return;   /* no reader needed on this page */

  var ARTICLES = window.COSMO8_ARTICLES || {};

  /* Build the sheet once and reuse it. */
  var backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';

  var sheet = document.createElement('div');
  sheet.className = 'sheet article-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'articleSheetTitle');
  sheet.setAttribute('aria-hidden', 'true');
  sheet.innerHTML =
    '<div class="sheet-handle"></div>' +
    '<button class="sheet-close article-sheet-close" type="button" aria-label="Close">' +
      '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
    '</button>' +
    '<div class="sheet-body article-sheet-body">' +
      '<div class="article-hero"><span class="article-hero-emoji"></span></div>' +
      '<div class="article-meta">' +
        '<span class="article-cat"></span>' +
        '<span class="article-date"></span>' +
      '</div>' +
      '<h2 class="article-title" id="articleSheetTitle"></h2>' +
      '<div class="article-body"></div>' +
    '</div>';

  device.appendChild(backdrop);
  device.appendChild(sheet);

  if (window.appSheet && window.appSheet.attachDrag) window.appSheet.attachDrag(sheet);

  var hero = sheet.querySelector('.article-hero');
  var heroEmoji = sheet.querySelector('.article-hero-emoji');
  var elCat = sheet.querySelector('.article-cat');
  var elDate = sheet.querySelector('.article-date');
  var elTitle = sheet.querySelector('.article-title');
  var elBody = sheet.querySelector('.article-body');
  var closeBtn = sheet.querySelector('.article-sheet-close');
  var TINTS = ['tint-rose', 'tint-lav', 'tint-champ', 'tint-ice'];

  function openArticle(id) {
    var a = ARTICLES[id];
    if (!a) return;
    TINTS.forEach(function (t) { hero.classList.remove(t); });
    hero.classList.add(a.tint);
    heroEmoji.textContent = a.img ? '' : a.emoji;
    hero.classList.toggle('has-img', !!a.img);
    hero.style.backgroundImage = a.img ? 'url(../../assets/img/' + a.img + ')' : '';
    elCat.textContent = a.cat;
    elDate.textContent = a.date;
    elTitle.textContent = a.title;
    elBody.innerHTML = a.body.map(function (p) { return '<p>' + p + '</p>'; }).join('');

    sheet.querySelector('.sheet-body').scrollTop = 0;
    sheet.classList.remove('is-full');
    sheet.style.height = '';
    sheet.classList.add('is-open');
    sheet.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('is-open');
  }

  function closeArticle() {
    sheet.style.height = '';
    sheet.classList.remove('is-full', 'is-open');
    sheet.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('is-open');
  }

  /* Delegate so items rendered anywhere (home strip, blog grid) all work. */
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-article]');
    if (!trigger) return;
    e.preventDefault();
    openArticle(trigger.getAttribute('data-article'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      var trigger = e.target.closest('[data-article]');
      if (!trigger) return;
      e.preventDefault();
      openArticle(trigger.getAttribute('data-article'));
    } else if (e.key === 'Escape') {
      closeArticle();
    }
  });

  backdrop.addEventListener('click', closeArticle);
  closeBtn.addEventListener('click', closeArticle);
})();


/* ───────────────────────────────────────────────────────────────
   Hiệu ứng: gợn sóng khi nhấn + nảy số (window.appFx.bump(el)).
   ─────────────────────────────────────────────────────────────── */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = '.btn, .chip, .pm-option, .co-row-btn, .co-pay-selected, .quick-item, .cafe-item-main, .segmented-item';
  document.addEventListener('pointerdown', function (e) {
    if (reduce) return;
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.disabled) return;
    var cs = window.getComputedStyle(el);
    if (cs.position === 'static') el.style.position = 'relative';
    /* Không đổi overflow của chính phần tử (overflow:hidden làm phần tử flex co lại → mất nội dung). */
    var wrap = document.createElement('span');
    wrap.className = 'fx-ripple-wrap';
    el.appendChild(wrap);
    var r = el.getBoundingClientRect();
    var size = Math.max(r.width, r.height);
    var dot = document.createElement('span');
    dot.className = 'fx-ripple';
    dot.style.width = dot.style.height = size + 'px';
    dot.style.left = (e.clientX - r.left - size / 2) + 'px';
    dot.style.top = (e.clientY - r.top - size / 2) + 'px';
    wrap.appendChild(dot);
    window.setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 600);
  }, { passive: true });
  window.appFx = {
    bump: function (el) {
      if (!el || reduce) return;
      el.classList.remove('fx-bump'); void el.offsetWidth; el.classList.add('fx-bump');
    }
  };
})();

/* Khung .device không bao giờ được cuộn (chỉ .screen bên trong cuộn). Focus vào phần tử trong sheet
   có thể làm trình duyệt cuộn khung overflow:hidden → sheet đóng bị lộ. Luôn kéo về 0. */
(function () {
  var device = document.querySelector('.device');
  if (!device) return;
  device.addEventListener('scroll', function () { if (device.scrollTop !== 0) device.scrollTop = 0; if (device.scrollLeft !== 0) device.scrollLeft = 0; });
})();

/* ───────────────────────────────────────────────────────────────
   THÔNG BÁO (window.COSMO8_NOTIFY)
   Một nơi duy nhất lưu thông báo trong app: điểm thưởng, lên hạng,
   trạng thái đơn, ưu đãi. Mỗi thông báo mới sẽ:
     1) vào mục Thông báo (có chấm / số chưa đọc),
     2) hiện biểu ngữ tạm thời ở đầu màn hình (tự ẩn sau ~4,5 giây; mời đánh giá đơn: 5 giây).
   Số chưa đọc hiển thị trên mọi phần tử có [data-notif-badge]; từ 100 trở lên
   hiển thị "99+".
   ─────────────────────────────────────────────────────────────── */
(function () {
  if (window.COSMO8_NOTIFY) return;
  var KEY = 'cosmo8-notifs-v1';
  var QKEY = 'cosmo8-notif-banner-q';
  var MAX_ITEMS = 200;
  var BANNER_MS = 4500;

  var ICONS = {
    promo:  '<path d="M4 7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.1a2.4 2.4 0 0 0 0 4.8v2.1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.1a2.4 2.4 0 0 0 0-4.8z"/><line x1="12" y1="6" x2="12" y2="18"/>',
    points: '<polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.5 5.8 21 7 14 2 9.3 9 8.5"/>',
    order:  '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    tier:   '<circle cx="12" cy="8" r="6"/><path d="M15.5 13.5 17 22l-5-3-5 3 1.5-8.5"/>',
    stock:  '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    info:   '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
  };
  var TONES = { promo: 'rose', points: 'champ', order: 'ice', tier: 'lav', stock: 'lav', info: 'ice' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString('vi-VN'); }
  function ago(ms) { return new Date(Date.now() - ms).toISOString(); }
  var H = 3600e3, D = 24 * H;

  /* Dữ liệu mẫu ban đầu (chỉ nạp một lần cho mỗi thiết bị). */
  function seed() {
    return [
      { id: 'kbeauty-week', type: 'promo', title: 'Tuần lễ K-beauty đã bắt đầu 🎉', text: 'Giảm 15% mọi loại serum trong tuần này, tại cửa hàng và trên app.', href: '../content/article.html?a=a2', createdAt: ago(2 * H), read: false },
      { id: 'points-120', type: 'points', title: 'Bạn vừa nhận 120 điểm', text: 'Cảm ơn bạn đã mua hàng tại COSMO8 Nguyễn Huệ.', href: '../loyalty/points.html', createdAt: ago(4 * H), read: false },
      { id: 'order-rt2607-1180', type: 'order', title: 'Đơn #RT2607-1180 đã sẵn sàng', text: 'Đơn của bạn đã sẵn sàng để nhận tại cửa hàng.', href: '../orders/order-history.html?order=RT2607-1180', createdAt: ago(5 * H), read: true },
      { id: 'torriden-restock', type: 'stock', title: 'Sản phẩm yêu thích đã có hàng lại', text: 'Torriden Dive-In Serum trong danh sách yêu thích của bạn đã có hàng trở lại.', href: '../products/product-detail.html?product=torriden-dive-in-low-molecular-serum', createdAt: ago(1 * D + 3 * H), read: true },
      { id: 'skincare-workshop', type: 'info', title: 'Workshop chăm da cuối tuần này', text: 'Số chỗ đang gần đầy cho buổi chia sẻ cùng chuyên gia về chăm da mùa hanh khô.', href: '../content/article.html?a=a1', createdAt: ago(2 * D), read: true }
    ];
  }

  function load() {
    var raw = null;
    try { raw = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) {}
    if (!raw || !Array.isArray(raw.items)) raw = { seeded: false, items: [] };
    if (!raw.seeded) { raw.items = seed(); raw.seeded = true; save(raw); }
    return raw;
  }
  function save(data) { try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  function queue() { try { var q = JSON.parse(window.sessionStorage.getItem(QKEY) || '[]'); return Array.isArray(q) ? q : []; } catch (e) { return []; } }
  function saveQueue(q) { try { window.sessionStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) {} }

  var listeners = [];
  function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) {} }); paintBadges(); }

  function list() { return load().items.slice().sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); }); }
  function unreadCount() { return load().items.filter(function (i) { return !i.read; }).length; }
  function badgeText(n) { return n > 99 ? '99+' : String(n); }

  function onNotificationsScreen() { return /notifications(\.html)?$/.test(window.location.pathname); }

  function push(n, opts) {
    if (!n || !n.id || !n.title) return null;
    var data = load();
    if (data.items.some(function (i) { return i.id === n.id; })) return null;
    var item = {
      id: n.id, type: ICONS[n.type] ? n.type : 'info', title: n.title, text: n.text || '', href: n.href || '',
      createdAt: n.createdAt || new Date().toISOString(), read: false
    };
    /* v2.2.0: thời gian nổi biểu ngữ riêng cho từng thông báo (VD: mời đánh giá đơn = 5 giây). */
    if (opts && opts.bannerMs) item.bannerMs = opts.bannerMs;
    data.items.unshift(item);
    if (data.items.length > MAX_ITEMS) data.items.length = MAX_ITEMS;
    save(data);
    if (!opts || opts.banner !== false) { var q = queue(); q.push(item.id); saveQueue(q); }
    emit();
    flush();
    return item;
  }

  function markRead(id) {
    var data = load(), changed = false;
    data.items.forEach(function (i) { if (i.id === id && !i.read) { i.read = true; changed = true; } });
    if (changed) { save(data); emit(); }
  }
  function markAllRead() {
    var data = load(), changed = false;
    data.items.forEach(function (i) { if (!i.read) { i.read = true; changed = true; } });
    if (changed) { save(data); emit(); }
  }

  /* Thời gian tương đối: Vừa xong / 5 phút trước / 3 giờ trước / Hôm qua, 19:40 / 2 ngày trước / 25/11. */
  function when(iso) {
    var t = Date.parse(iso), diff = Date.now() - t;
    if (isNaN(t)) return '';
    var d = new Date(t), p = function (x) { return String(x).padStart(2, '0'); };
    if (diff < 60e3) return 'Vừa xong';
    if (diff < H) return Math.floor(diff / 60e3) + ' phút trước';
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (t >= today.getTime()) return Math.floor(diff / H) + ' giờ trước';
    var yesterday = today.getTime() - D;
    if (t >= yesterday) return 'Hôm qua, ' + p(d.getHours()) + ':' + p(d.getMinutes());
    var days = Math.floor((today.getTime() - new Date(d).setHours(0, 0, 0, 0)) / D);
    if (days < 7) return days + ' ngày trước';
    return p(d.getDate()) + '/' + p(d.getMonth() + 1);
  }
  function isToday(iso) { var t = new Date(); t.setHours(0, 0, 0, 0); return Date.parse(iso) >= t.getTime(); }

  /* ── Huy hiệu số chưa đọc ── */
  function paintBadges() {
    var n = unreadCount(), txt = badgeText(n);
    Array.prototype.forEach.call(document.querySelectorAll('[data-notif-badge]'), function (el) {
      el.textContent = txt;
      el.hidden = n === 0;
      el.classList.toggle('is-wide', txt.length > 1);
      var parent = el.parentNode;
      if (parent && parent.getAttribute && parent.hasAttribute('data-notif-bell')) {
        parent.setAttribute('aria-label', n ? 'Thông báo, ' + txt + ' chưa đọc' : 'Thông báo');
      }
    });
  }

  /* ── Biểu ngữ tạm thời ── */
  var banner = null, bannerTimer = null, bannerBusy = false;
  function ensureBanner() {
    if (banner) return banner;
    var device = document.querySelector('.device');
    if (!device) return null;
    banner = document.createElement('div');
    banner.className = 'app-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    device.appendChild(banner);
    return banner;
  }
  function dropFromQueue(id) { saveQueue(queue().filter(function (x) { return x !== id; })); }
  function hideBanner(id, done) {
    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
    if (!banner) return;
    banner.classList.remove('is-show');
    if (id) dropFromQueue(id);
    setTimeout(function () { bannerBusy = false; if (done) done(); }, 320);
  }
  function showBanner(item) {
    var el = ensureBanner();
    if (!el) { dropFromQueue(item.id); return; }
    bannerBusy = true;
    var tone = TONES[item.type] || 'ice';
    el.innerHTML =
      '<button type="button" class="app-banner-main">' +
        '<span class="app-banner-icon ' + tone + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + (ICONS[item.type] || ICONS.info) + '</svg></span>' +
        '<span class="app-banner-body"><span class="app-banner-title">' + esc(item.title) + '</span><span class="app-banner-text">' + esc(item.text) + '</span></span>' +
      '</button>' +
      '<button type="button" class="app-banner-close" aria-label="Đóng"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>';
    el.querySelector('.app-banner-main').onclick = function () {
      markRead(item.id);
      hideBanner(item.id);
      if (item.href) window.location.href = item.href;
    };
    el.querySelector('.app-banner-close').onclick = function () { hideBanner(item.id, flush); };
    void el.offsetWidth;
    el.classList.add('is-show');
    bannerTimer = setTimeout(function () { hideBanner(item.id, flush); }, item.bannerMs || BANNER_MS);
  }
  function flush() {
    if (bannerBusy) return;
    if (onNotificationsScreen()) { saveQueue([]); return; }
    var q = queue();
    if (!q.length) return;
    var items = load().items;
    while (q.length) {
      var id = q[0];
      var item = items.filter(function (i) { return i.id === id; })[0];
      if (item && !item.read) { showBanner(item); return; }
      q.shift(); saveQueue(q);
    }
  }

  /* ── Sự kiện: trạng thái đơn ── */
  var CAFE = {
    placed:    ['Đặt đơn thành công', function (o, w) { return 'Đơn #' + o.id + ' đã gửi tới quầy' + w + '. Cửa hàng sẽ xác nhận trong ít phút.'; }],
    making:    ['Cửa hàng đang thực hiện món', function (o) { return 'Đơn #' + o.id + ' đã được xác nhận và đang được thực hiện.'; }],
    ready:     ['Đơn đã sẵn sàng', function (o, w) { return 'Mời bạn nhận đơn #' + o.id + ' tại quầy' + w + '.'; }],
    done:      ['Đơn đã hoàn thành', function (o) { return 'Đơn #' + o.id + ' đã hoàn tất. Cảm ơn bạn!'; }],
    cancelled: ['Đơn đã bị huỷ', function (o) { return 'Đơn #' + o.id + (o.cancelReason ? ': ' + o.cancelReason : '') + '.'; }]
  };
  var SHOP = {
    placed:    ['Đặt hàng thành công', function (o) { return 'Đơn #' + o.id + ' đã được ghi nhận, đang chờ cửa hàng xác nhận.'; }],
    confirmed: ['Cửa hàng đã xác nhận đơn', function (o) { return 'Đơn #' + o.id + ' đang chờ đơn vị vận chuyển lấy hàng.'; }],
    shipping:  ['Đơn đang được giao', function (o) { return 'Đơn #' + o.id + ' đã giao cho đơn vị vận chuyển' + (o.shipping && o.shipping.tracking ? ' · Mã vận đơn ' + o.shipping.tracking : '') + '.'; }],
    delivered: ['Đơn đã giao tới bạn', function (o) { return 'Đơn #' + o.id + ' đã được giao. Kiểm tra hàng rồi bấm "Đã nhận được hàng"; nếu chưa nhận được, báo ngay trong đơn.'; }],
    preparing: ['Cửa hàng đang chuẩn bị đơn', function (o) { return 'Đơn #' + o.id + ' đang được chuẩn bị.'; }],
    ready:     ['Đơn đã sẵn sàng', function (o, w) { return 'Mời bạn nhận đơn #' + o.id + (w ? ' tại' + w : ' tại cửa hàng') + '.'; }],
    done:      ['Đã nhận hàng', function (o) { return o.receivedBy === 'auto' ? 'Đơn #' + o.id + ' tự chuyển "Đã nhận hàng" sau 72 giờ. Bạn có 72 giờ để gửi yêu cầu đổi/trả nếu cần.' : 'Đơn #' + o.id + ' đã nhận hàng. Bạn có 72 giờ để gửi yêu cầu đổi/trả nếu cần.'; }],
    cancelled: ['Đơn đã bị huỷ', function (o) { return 'Đơn #' + o.id + (o.cancelReason ? ': ' + o.cancelReason : '') + '.'; }]
  };
  /* channel: 'cafe' | 'shop'. prev = trạng thái trước đó (null nếu là đơn mới). */
  function orderStatus(order, channel, prev, where) {
    if (!order || !order.id || order.status === prev) return;
    var map = channel === 'cafe' ? CAFE : SHOP;
    var row = map[order.status];
    if (!row) return;
    var w = where ? ' ' + where : '';
    var received = order.status === 'done';
    push({
      id: 'order-' + order.id + '-' + order.status,
      type: 'order',
      title: row[0],
      text: row[1](order, w),
      href: channel === 'cafe'
        ? (order.orderChannel === 'SILENCE_QR' ? '../silence/silence-order-status.html?order=' + encodeURIComponent(order.id) : '../cafe/cafe-order-status.html?order=' + encodeURIComponent(order.id) + '&from=history')
        : '../shop/shop-order.html?order=' + encodeURIComponent(order.id)
    }, received ? { banner: false } : null);
    /* v2.2.0 — Ngay khi nhận đơn: biểu ngữ mời đánh giá (nổi 5 giây), chạm để mở màn đánh giá. Chỉ đánh giá được trong 72 giờ. */
    if (received) {
      push({
        id: 'rate-' + order.id,
        type: 'order',
        title: 'Đánh giá đơn #' + order.id,
        text: (channel === 'cafe' ? 'Đơn đã hoàn thành. ' : 'Bạn đã nhận hàng. ') + 'Chạm để đánh giá — bạn có 72 giờ kể từ khi nhận đơn.',
        href: '../orders/order-rating.html?order=' + encodeURIComponent(order.id) + '&from=history&mode=completed'
      }, { bannerMs: 5000 });
    }
  }

  /* ── Sự kiện: điểm thưởng và lên hạng ── */
  function points(pts, balance, ref, meta, before, after) {
    var refund = /refund/.test(String(ref || ''));
    push({
      id: 'points-' + (ref || Date.now()),
      type: 'points',
      title: refund ? 'Bạn được hoàn ' + fmt(pts) + ' điểm' : 'Bạn vừa nhận ' + fmt(pts) + ' điểm',
      text: refund
        ? 'Điểm đã dùng cho đơn bị huỷ đã được hoàn về tài khoản. Số dư hiện tại: ' + fmt(balance) + ' điểm.'
        : 'Cảm ơn bạn đã mua hàng' + (meta && meta.title ? ' · ' + meta.title : '') + '. Số dư hiện tại: ' + fmt(balance) + ' điểm.',
      href: '../loyalty/points.html'
    });
    if (!refund && before && after && before.key !== after.key && after.min > before.min) {
      var pct = Math.round((after.multiplier - 1) * 100);
      push({
        id: 'tier-' + after.key,
        type: 'tier',
        title: 'Chúc mừng! Bạn đã lên hạng ' + after.name,
        /* v2.4.1 — SRS BR-LOY-13: báo quyền lợi của hạng mới (không còn thưởng % điểm theo hạng) */
        text: (function () { var tt = window.COSMO8_LOYALTY && window.COSMO8_LOYALTY.tiers ? window.COSMO8_LOYALTY.tiers().filter(function (x) { return x.key === after.key; })[0] : null; return 'Chào mừng bạn đến với hạng ' + after.name + '.' + (tt && tt.benefits && tt.benefits.length ? ' Quyền lợi mới: ' + tt.benefits.join(', ').toLowerCase() + '.' : ''); })(),
        href: '../loyalty/membership-benefits.html'
      });
    }
  }

  window.COSMO8_NOTIFY = {
    push: push, list: list, unreadCount: unreadCount, badgeText: badgeText, markRead: markRead, markAllRead: markAllRead,
    when: when, isToday: isToday, icon: function (t) { return ICONS[t] || ICONS.info; }, tone: function (t) { return TONES[t] || 'ice'; },
    orderStatus: orderStatus, points: points,
    subscribe: function (fn) { listeners.push(fn); }
  };

  window.addEventListener('storage', function (e) { if (e.key === KEY) emit(); });
  function boot() { paintBadges(); setTimeout(flush, 350); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* ───────────────────────────────────────────────────────────────
   v1.8.2 — Tải trước trang (prefetch) để chuyển trang gần như tức thì.
   Chrome/Edge/Android: Speculation Rules, tải trước khi người dùng chạm / rê chuột vào link.
   Trình duyệt khác: chạm hoặc rê vào link → fetch trước vào bộ nhớ đệm.
   Không tải trước link có [data-loading] (màn chờ giả lập) hoặc mở tab mới.
   ─────────────────────────────────────────────────────────────── */
(function () {
  var SKIP = '[data-loading],[target=_blank],[download],[data-no-prefetch]';
  try {
    if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var rules = document.createElement('script');
      rules.type = 'speculationrules';
      rules.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { selector_matches: SKIP } }] }, eagerness: 'moderate' }] });
      document.head.appendChild(rules);
      return;
    }
  } catch (e) {}
  var done = {};
  function warm(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.matches(SKIP)) return;
    var url; try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    var key = url.pathname + url.search;
    if (done[key] || !window.fetch) return;
    done[key] = 1;
    fetch(url.href, { credentials: 'same-origin' }).catch(function () {});
  }
  document.addEventListener('touchstart', warm, { passive: true });
  document.addEventListener('mouseover', warm, { passive: true });
})();

/* ───────────────────────────────────────────────────────────────
   v1.8.6 — Lối tắt đặt nước [data-cafe-intent="asap|scheduled"] (Trang chủ: Đặt ngay / Hẹn lấy).
   Ghi ý định trước khi mở thực đơn; màn xác nhận đơn tự mở bộ chọn giờ khi "scheduled" (vẫn đổi lại được).
   ─────────────────────────────────────────────────────────────── */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cafe-intent]'); if (!a) return;
    var intent = a.getAttribute('data-cafe-intent');
    try {
      localStorage.setItem('cosmo8-cafe-intent', intent);
      var co = JSON.parse(localStorage.getItem('cosmo8-cafe-checkout-v1') || '{}');
      if (intent === 'asap' || !co.pickup || co.pickup.mode !== 'scheduled') co.pickup = { mode: 'asap' };
      localStorage.setItem('cosmo8-cafe-checkout-v1', JSON.stringify(co));
    } catch (err) {}
  }, true);
})();

/* ───────────────────────────────────────────────────────────────
   v1.9.0 — Đặt món tại quán: bubble "Gọi nhân viên" nổi toàn app.
   Sau khi quét QR bàn tầng 2, bubble sống tới scannedAt + 3 phút trên MỌI màn. Trang thường không nạp sẵn
   module tại quán → chỉ nạp khi tài khoản đang có bubble còn hạn.
   ─────────────────────────────────────────────────────────────── */
(function () {
  if (window.silenceUi) return;
  try {
    var s = JSON.parse(localStorage.getItem('cosmo8-silence-v1') || 'null');
    var acc = localStorage.getItem('cosmo8-silence-account') || 'C8-1024';
    var ses = s && s.sessions && s.sessions[acc];
    if (!ses || !ses.callBubbleExpiresAt || ses.callBubbleExpiresAt <= Date.now() + (s.clockOffset || 0)) return;
  } catch (e) { return; }
  var me = document.querySelector('script[src*="user-app.js"]');
  var base = me ? me.getAttribute('src').replace(/user-app\.js.*$/, '') : '../../assets/js/';
  ['data/silence.js', 'pages/silence/silence-state.js', 'pages/silence/silence-ui.js'].forEach(function (f) {
    var el = document.createElement('script'); el.src = base + f + '?v=2.5.0'; el.async = false; /* v2.4.2 — mã phiên bản chống cache */ document.body.appendChild(el);
  });
})();

/* ───────────────────────────────────────────────────────────────
   v1.9.5 — Đặt món tại quán: ghi nhận "có hoạt động trong app" (chạm, cuộn, gõ, mở trang) để giữ phiên.
   Không thao tác 30 phút → phiên đóng (silence-state.js flowActive). Chỉ ghi khi tab đang có phiên; tối đa 1 lần / 15 giây.
   ─────────────────────────────────────────────────────────────── */
(function () {
  var last = 0;
  function mark() {
    try {
      if (!sessionStorage.getItem('cosmo8-silence-flow')) return;
      var s = JSON.parse(localStorage.getItem('cosmo8-silence-v1') || 'null');
      var t = Date.now() + ((s && s.clockOffset) || 0);
      if (t - last < 15000) return;
      /* Phiên đã quá hạn thì không "hồi sinh" bằng thao tác mới. */
      var prev = parseInt(localStorage.getItem('cosmo8-silence-activity'), 10) || 0;
      if (prev && t - prev >= 30 * 60 * 1000) return;
      last = t; localStorage.setItem('cosmo8-silence-activity', String(t));
    } catch (e) {}
  }
  mark();
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, mark, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) mark(); });
})();

/* v2.4.0 — promo/CouponCard (Figma 53:34319): thẻ voucher dạng vé — cuống trái 96 (đen = dùng được, #E6E4E1 = khoá/đã dùng) ghi giá trị ExtraBold 26 + đơn vị,
   thân #F3F2F0 (tiêu đề SemiBold 14 · mô tả 12/16 #444 · dòng meta SemiBold 10 IN HOA + nút Secondary S), 2 khuyết tròn 14 ở mép cuống. Dùng chung: Ưu đãi, Đổi điểm, Ví, sheet voucher. */
window.c8Coupon = function (o) {
  function e(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  return '<div class="c8-cp' + (o.muted ? ' is-muted' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.attr ? ' ' + o.attr : '') + '>' +
    '<span class="c8-cp-stub"><b>' + e(o.value) + '</b><small>' + e(o.unit || 'Giảm') + '</small></span>' +
    '<span class="c8-cp-body">' + (o.badge ? '<em class="c8-cp-badge">' + e(o.badge) + '</em>' : '') + '<strong>' + e(o.title) + '</strong>' + (o.desc ? '<span class="c8-cp-desc">' + e(o.desc) + '</span>' : '') +
    '<span class="c8-cp-meta"><span>' + e(o.meta || '') + '</span>' + (o.action ? '<button type="button" class="c8-cp-act"' + (o.actionAttr ? ' ' + o.actionAttr : '') + (o.actionDisabled ? ' disabled' : '') + '>' + e(o.action) + '</button>' : '') + '</span></span>' +
    '<i class="c8-cp-notch is-top"></i><i class="c8-cp-notch is-bot"></i></div>';
};
window.c8CouponValue = function (v) {
  if (v && v.percent) return v.percent + '%';
  var a = (v && (v.amount || v.value)) || 0; a = +a;
  return a >= 1000 ? (a % 1000 === 0 ? a / 1000 + 'K' : (a / 1000).toFixed(1).replace('.', ',') + 'K') : String(a);
};
