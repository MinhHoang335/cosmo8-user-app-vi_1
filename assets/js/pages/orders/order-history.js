  (function () {
    /* v1.2 — Lịch sử đơn hàng: dựng từ COSMO8_ORDERS (đơn mẫu + đơn cafe + đơn mỹ phẩm đặt trong app).
       3 tab trạng thái × bộ lọc Cafe / Mỹ phẩm. Đơn mua tại chỗ không có tiến trình thực hiện. */
    var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-order-mode]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('.order-panel'));
    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-order-filter]'));
    var params = new URLSearchParams(window.location.search);
    var activeMode = ['active', 'completed', 'returns'].indexOf(params.get('mode')) !== -1 ? params.get('mode') : params.get('mode') === 'cancelled' ? 'completed' : 'active';
    var activeFilter = ['cafe', 'retail'].indexOf(params.get('type')) !== -1 ? params.get('type') : 'all';
    function escapeHtml(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
    }
    function fmt(v) { return Number(v || 0).toLocaleString('vi-VN') + 'đ'; }
    var RATINGS_KEY = 'cosmo8-order-ratings';
    var ratings = (function () { try { return JSON.parse(localStorage.getItem(RATINGS_KEY)) || {}; } catch (e) { return {}; } })();

    var LIST = window.COSMO8_ORDERS ? window.COSMO8_ORDERS.all() : [];
    var ORDERS = {};
    LIST.forEach(function (o) { ORDERS[o.id] = o; });

    /* Nhãn trạng thái theo từng hình thức. */
    function steps(o) {
      if (o.channel === 'cafe') return [['placed', 'Đã đặt'], ['preparing', 'Thực hiện món'], ['ready', 'Sẵn sàng'], ['completed', 'Hoàn thành']];
      if (o.mode === 'pickup') return [['placed', 'Đã đặt'], ['preparing', 'Đang chuẩn bị'], ['ready', 'Sẵn sàng'], ['completed', 'Hoàn thành']];
      return [['placed', 'Đã đặt'], ['preparing', 'Chờ lấy hàng'], ['shipping', 'Đang giao'], ['delivered', 'Đã giao'], ['completed', 'Đã nhận hàng']];
    }
    function statusInfo(o) {
      if (o.status === 'purchased') return { label: o.channel === 'cafe' ? 'Đã mua tại quầy' : 'Đã mua tại cửa hàng', badge: 'badge-neutral' };
      if (o.status === 'cancelled') return { label: 'Đã huỷ', badge: 'badge-danger' };
      if (o.status === 'awaiting') return { label: 'Chờ thanh toán', badge: 'badge-danger' };
      var st = steps(o).filter(function (x) { return x[0] === o.status; })[0];
      var label = st ? st[1] : 'Đã đặt';
      return { label: label, badge: o.status === 'completed' ? 'badge-neutral' : o.status === 'ready' ? 'badge-success' : 'badge-warning' };
    }
    /* v2.4.4 — Figma: đơn đã huỷ nằm chung tab Hoàn tất (nhãn Đã huỷ); tab thứ 3 là Đổi/trả. */
    function tabOf(o) { return (o.status === 'cancelled' || o.status === 'completed' || o.status === 'purchased') ? 'completed' : 'active'; }
    function modeIcon(o) {
      return '<span class="order-mode-chip mode-' + o.mode + '">' + escapeHtml(o.modeLabel) + '</span>';
    }
    function actionHtml(o) {
      /* v1.9.0: đơn Đặt món tại quán chỉ đặt lại được sau khi quét QR tại cửa hàng → mở xem đơn. */
      if (o.mode === 'onsite' && o.href && (o.status === 'cancelled' || o.status === 'ready')) return '<a class="btn btn-sm btn-secondary order-action" href="' + o.href + '">Xem đơn tại quán</a>';
      if (o.status === 'cancelled') return '<button class="btn btn-sm btn-secondary order-action" type="button" data-order-reorder>Đặt lại</button>';
      if (o.status === 'awaiting' && o.payHref) return '<a class="btn btn-sm btn-primary order-action" href="' + o.payHref + '">Thanh toán tiếp</a>';
      if (o.status === 'completed' || o.status === 'purchased') {
        /* v1.6.1: đơn mỹ phẩm còn hạn đổi/trả có nút Đổi/trả; đã có hồ sơ thì xem ở chi tiết đơn. */
        var rt = o.canReturn ? '<a class="btn btn-sm btn-secondary order-action" href="' + o.returnHref + '">Đổi/trả</a>'
          : o.hasReturns && o.href ? '<a class="btn btn-sm btn-secondary order-action" href="' + o.href + '">Xem đổi/trả</a>' : '';
        return rt ? '<div class="order-actions">' + rt + rateHtml(o) + '</div>' : rateHtml(o);
      }
      return trackHtml(o);
    }
    function rateHtml(o) {
      var r = ratings[o.id];
      if (r && r.stars) return '<span class="order-rated"><span class="order-rated-stars"><span class="order-rated-on">' + '★'.repeat(r.stars) + '</span><span class="order-rated-off">' + '★'.repeat(5 - r.stars) + '</span></span> Đã đánh giá</span>';
      /* v2.2.0: chỉ đánh giá trong 72 giờ kể từ khi nhận đơn; quá hạn → nhãn "Hết hạn đánh giá". */
      if (o.rate && !o.rate.open) return '<span class="order-rate-expired">Hết hạn đánh giá</span>';
      return '<a class="btn btn-sm btn-secondary order-action" href="./order-rating.html?order=' + encodeURIComponent(o.id) + '&from=history&mode=completed"' + (o.rate && o.rate.leftText ? ' title="' + escapeHtml(o.rate.leftText) + '"' : '') + '>Đánh giá</a>';
    }
    function trackHtml(o) {
      if (o.status === 'ready' && o.mode !== 'delivery') return '<button class="btn btn-sm btn-secondary order-action" type="button" data-order-code>' + (o.channel === 'cafe' ? 'Xem mã nhận món' : 'Xem mã nhận hàng') + '</button>';
      if (o.href && o.status === 'delivered') return '<a class="btn btn-sm btn-primary order-action" href="' + o.href + '">Xác nhận nhận hàng</a>';
      if (o.href) return '<a class="btn btn-sm btn-secondary order-action" href="' + o.href + '">' + (o.mode === 'delivery' ? 'Chi tiết' : 'Theo dõi') + '</a>';
      return '<button class="btn btn-sm btn-secondary order-action" type="button" data-order-track>' + (o.mode === 'delivery' ? 'Chi tiết' : 'Theo dõi') + '</button>';
    }
    function cardHtml(o) {
      var st = statusInfo(o);
      /* v2.1.0 — Figma "Lịch sử đơn hàng": icon Lucide theo kênh, dòng "Tên × SL", chân thẻ "N món · tổng". */
      var lines = o.items.slice(0, 2).map(function (it) { return '<div class="order-line"><span>' + escapeHtml(it[0]) + ' × ' + it[1] + '</span></div>'; }).join('');
      if (o.items.length > 2) lines += '<div class="order-line-more">+' + (o.items.length - 2) + ' ' + o.unit + ' khác</div>';
      return '<article class="order-card' + (o.inStore ? ' is-instore' : '') + '" data-order="' + escapeHtml(o.id) + '" data-channel="' + o.channel + '">' +
        '<div class="order-card-head"><span class="order-icon ' + (o.channel === 'cafe' ? 'cafe' : 'retail') + '">' + (o.channel === 'cafe' ? '<svg viewBox="0 0 24 24"><path d="M10 2v2M14 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1M6 2v2"/></svg>' : o.mode === 'delivery' ? '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/></svg>') + '</span>' +
        '<div class="order-headings"><div class="order-code">#' + escapeHtml(o.id) + '</div><div class="order-sub">' + escapeHtml(o.sub) + '</div></div>' +
        '<span class="badge ' + st.badge + '">' + escapeHtml(st.label) + '</span></div>' +
        '<div class="order-card-mode">' + modeIcon(o) + (o.returnBadge ? '<span class="order-rt-badge is-' + o.returnBadge.tone + '">' + escapeHtml(o.returnBadge.label) + '</span>' : '') + '</div>' +
        '<div class="order-card-items">' + lines + '</div>' +
        '<div class="order-card-foot"><div class="order-total-value">' + o.itemCount + ' ' + o.unit + ' · ' + fmt(o.total) + '</div>' + actionHtml(o) + '</div></article>';
    }
    /* v2.4.4 — Tab Đổi/trả: mọi hồ sơ đổi/trả của đơn mỹ phẩm, mới nhất trước; bấm CHI TIẾT mở hồ sơ trong trang đơn. */
    function returnsList() {
      var S = window.shopState; if (!S || !S.orders || !S.returnsFor) return [];
      var out = [];
      S.orders().forEach(function (o) { S.returnsFor(o.id).forEach(function (r) { out.push(r); }); });
      return out.sort(function (a, b) { return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0); });
    }
    function rtCard(r) {
      var S = window.shopState, done = S.RT_FINAL && S.RT_FINAL.indexOf(r.status) !== -1;
      var d = r.createdAt ? new Date(r.createdAt) : null;
      var when = d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '';
      var lines = r.items.slice(0, 2).map(function (it) { return '<div class="order-line"><span>' + escapeHtml(it.name + (it.variantName && String(it.name).indexOf(it.variantName) === -1 ? ' · ' + it.variantName : '')) + ' × ' + it.qty + '</span></div>'; }).join('');
      if (r.items.length > 2) lines += '<div class="order-line-more">+' + (r.items.length - 2) + ' sản phẩm khác</div>';
      var n = r.items.reduce(function (a, it) { return a + it.qty; }, 0);
      var typeTxt = r.type === 'exchange' ? 'Đổi hàng' : 'Trả hàng · hoàn tiền';
      return '<article class="order-card is-return" data-rt="' + escapeHtml(r.id) + '">' +
        '<div class="order-card-head"><span class="order-icon retail"><svg viewBox="0 0 24 24"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg></span>' +
        '<div class="order-headings"><div class="order-code">#' + escapeHtml(r.id) + '</div><div class="order-sub">' + escapeHtml(['Mỹ phẩm', typeTxt, when].filter(Boolean).join(' · ')) + '</div></div>' +
        '<span class="badge ' + (done ? 'badge-neutral' : 'badge-warning') + '">' + escapeHtml(S.rtLabel ? S.rtLabel(r) : r.status) + '</span></div>' +
        '<div class="order-card-items">' + lines + '<div class="order-line-more">Đơn gốc #' + escapeHtml(r.orderId) + ' · ' + escapeHtml(r.reasonLabel || '') + '</div></div>' +
        '<div class="order-card-foot"><div class="order-total-value">' + n + ' sản phẩm</div><a class="btn btn-sm btn-secondary order-action" href="../shop/shop-order.html?order=' + encodeURIComponent(r.orderId) + '&rt=' + encodeURIComponent(r.id) + '">Chi tiết</a></div></article>';
    }
    function render() {
      ['active', 'completed'].forEach(function (tab) {
        var list = document.querySelector('[data-order-panel="' + tab + '"] .order-list');
        var shown = LIST.filter(function (o) { return tabOf(o) === tab && (activeFilter === 'all' || o.channel === activeFilter); });
        var empty = { active: 'Không có đơn đang xử lý', completed: 'Chưa có đơn hoàn tất' }[tab];
        list.innerHTML = shown.length ? shown.map(cardHtml).join('') : '<div class="order-empty">' + empty + '.</div>';
      });
      var rts = returnsList(), rl = document.querySelector('[data-order-panel="returns"] .order-list');
      if (rl) rl.innerHTML = rts.length ? rts.map(rtCard).join('') : '<div class="order-empty">Chưa có yêu cầu đổi/trả. Mở một đơn mỹ phẩm đã nhận và bấm Đổi/trả để tạo yêu cầu.</div>';
      modeButtons.forEach(function (b) {
        var m = b.dataset.orderMode;
        var n = m === 'active' ? LIST.filter(function (o) { return tabOf(o) === 'active'; }).length : 0;
        b.textContent = { active: 'Đang xử lý', completed: 'Hoàn tất', returns: 'Đổi/trả' }[m] + (n ? ' (' + n + ')' : '');
      });
      filterButtons.forEach(function (b) { var on = b.dataset.orderFilter === activeFilter; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
      wireCards();
    }
    function syncUrl() {
      if (!window.history || !window.history.replaceState) return;
      var url = new URL(window.location.href);
      url.searchParams.set('mode', activeMode);
      if (activeFilter === 'all') url.searchParams.delete('type'); else url.searchParams.set('type', activeFilter);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    function syncPanels() {
      modeButtons.forEach(function (button) {
        var on = button.dataset.orderMode === activeMode;
        button.classList.toggle('is-active', on);
        button.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (panel) { panel.classList.toggle('is-active', panel.dataset.orderPanel === activeMode); });
    }
    modeButtons.forEach(function (button) { button.addEventListener('click', function () { activeMode = button.dataset.orderMode; syncPanels(); syncUrl(); }); });
    filterButtons.forEach(function (button) { button.addEventListener('click', function () { activeFilter = button.dataset.orderFilter; render(); syncUrl(); }); });

    /* ── Order detail sheet ── */
    var detailSheet = document.getElementById('orderDetailSheet');
    var detailBackdrop = document.getElementById('orderDetailBackdrop');
    var detailClose = document.getElementById('orderDetailClose');
    var detailCode = document.getElementById('orderDetailCode');
    var detailSub = document.getElementById('orderDetailSub');
    var detailBadge = document.getElementById('orderDetailBadge');
    var detailTimeline = document.getElementById('orderDetailTimeline');
    var detailItems = document.getElementById('orderDetailItems');
    var detailTotal = document.getElementById('orderDetailTotal');
    var detailPickup = document.getElementById('orderDetailPickup');
    var pickupSheet = document.getElementById('pickupSheet');
    var pickupBackdrop = document.getElementById('pickupBackdrop');
    var pickupClose = document.getElementById('pickupClose');
    var pickupCode = document.getElementById('pickupCode');
    var modalBackground = Array.prototype.slice.call(document.querySelectorAll('.promotion-screen, .tab-bar'));
    var activeOverlay = null;
    var returnFocus = { detail: null, pickup: null };

    function overlayParts(name) {
      return name === 'pickup'
        ? { sheet: pickupSheet, backdrop: pickupBackdrop, close: pickupClose }
        : { sheet: detailSheet, backdrop: detailBackdrop, close: detailClose };
    }

    function setBackgroundInert(on) {
      modalBackground.forEach(function (element) {
        if (on) element.setAttribute('inert', '');
        else element.removeAttribute('inert');
      });
    }

    function hideOverlay(name, restoreFocus) {
      var parts = overlayParts(name);
      if (!parts.sheet || !parts.backdrop) return;
      var focusTarget = returnFocus[name];

      parts.sheet.classList.remove('is-open', 'is-full');
      parts.sheet.style.height = '';
      parts.sheet.setAttribute('aria-hidden', 'true');
      parts.sheet.setAttribute('inert', '');
      parts.backdrop.classList.remove('is-open');
      returnFocus[name] = null;

      if (activeOverlay === name) activeOverlay = null;
      if (!activeOverlay) setBackgroundInert(false);
      if (restoreFocus && focusTarget && focusTarget.isConnected && focusTarget.focus) {
        focusTarget.focus({ preventScroll: true });
      }
    }

    function closeAllOverlays(restoreFocus) {
      var active = activeOverlay;
      hideOverlay('detail', restoreFocus && active === 'detail');
      hideOverlay('pickup', restoreFocus && active === 'pickup');
    }

    function showOverlay(name, trigger) {
      var parts = overlayParts(name);
      if (!parts.sheet || !parts.backdrop || !parts.close) return;

      /* A page can only own one modal sheet at a time. Reset both surfaces so
         an old QR/backdrop can never survive into the next order detail. */
      closeAllOverlays(false);
      returnFocus[name] = trigger && trigger.focus ? trigger : null;
      activeOverlay = name;
      setBackgroundInert(true);
      parts.sheet.classList.remove('is-full');
      parts.sheet.style.height = '';
      parts.sheet.removeAttribute('inert');
      parts.sheet.setAttribute('aria-hidden', 'false');
      parts.sheet.classList.add('is-open');
      parts.backdrop.classList.add('is-open');
      parts.close.focus({ preventScroll: true });
    }

    function focusableElements(sheet) {
      return Array.prototype.slice.call(sheet.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(function (element) {
        return !element.hasAttribute('inert') && element.getClientRects().length > 0;
      });
    }

    function buildTimeline(order) {
      var detailTimeline = document.getElementById('orderDetailTimeline');
      if (order.status === 'purchased') { detailTimeline.hidden = true; detailTimeline.innerHTML = ''; return; }
      detailTimeline.hidden = false;
      var list = steps(order);
      var idx = list.map(function (x) { return x[0]; }).indexOf(order.status);
      var rows = order.status === 'cancelled'
        ? [{ label: 'Đã đặt', state: 'is-done' }, { label: 'Đã huỷ', state: 'is-current is-cancelled' }]
        : list.map(function (x, i) { return { label: x[1], state: i < idx ? 'is-done' : i === idx ? 'is-current' : '' }; });
      detailTimeline.innerHTML = rows.map(function (step) {
        return '<div class="order-timeline-step ' + step.state + '"><span class="order-timeline-dot" aria-hidden="true"></span><span class="order-timeline-label">' + step.label + '</span></div>';
      }).join('');
    }

    function openDetail(orderId) {
      var order = ORDERS[orderId];
      if (!order) return;
      detailCode.textContent = '#' + order.id;
      detailSub.textContent = order.sub;
      var st = statusInfo(order);
      detailBadge.textContent = st.label;
      detailBadge.className = 'badge ' + st.badge;
      document.getElementById('orderDetailMode').innerHTML = modeIcon(order) + '';
      document.getElementById('orderDetailItemsTitle').textContent = order.channel === 'cafe' ? 'Món đã đặt' : 'Hàng đã mua';
      buildTimeline(order);
      detailItems.innerHTML = order.items.map(function (item) {
        return '<div class="order-detail-line"><span class="order-detail-line-name">' + escapeHtml(item[0]) + '</span><span class="order-detail-line-qty">×' + item[1] + '</span><span class="order-detail-line-price">' + fmt(item[1] * item[2]) + '</span></div>';
      }).join('');
      detailTotal.textContent = fmt(order.total);
      /* v1.6.1: đơn đặt trong app có lối vào trang thông tin đơn (theo dõi, nhận hàng, đổi/trả). */
      var acts = document.getElementById('orderDetailActions');
      if (acts) {
        acts.innerHTML = (order.canReturn ? '<a class="btn btn-primary btn-lg btn-block" href="' + order.returnHref + '">Đổi/trả hàng</a>' : '') +
          (order.href ? '<a class="btn btn-secondary btn-lg btn-block" href="' + order.href + '">' + (order.hasReturns ? 'Xem đơn & hồ sơ đổi/trả' : 'Xem thông tin đơn hàng') + '</a>' : '');
        acts.hidden = !acts.innerHTML;
      }
      if (detailPickup) {
        detailPickup.hidden = !(order.status === 'ready' && order.mode !== 'delivery');
        detailPickup.textContent = order.channel === 'cafe' ? 'Xem mã nhận món' : 'Xem mã nhận hàng';
        detailPickup.dataset.orderId = orderId;
      }
      showOverlay('detail', document.activeElement);
    }

    function closeDetail() {
      hideOverlay('detail', true);
    }

    if (detailClose) detailClose.addEventListener('click', closeDetail);
    if (detailBackdrop) detailBackdrop.addEventListener('click', closeDetail);

    /* ── Pickup code sheet ── */
    function openPickup(orderId, trigger) {
      var order = ORDERS[orderId];
      pickupCode.textContent = order && order.pickupCode ? order.pickupCode : orderId;
      var pt = document.getElementById('pickupSheetTitle'); if (pt) pt.textContent = order && order.channel === 'retail' ? 'Mã nhận hàng' : 'Mã nhận món';
      showOverlay('pickup', trigger || document.activeElement);
    }

    function closePickup() {
      hideOverlay('pickup', true);
    }

    if (pickupClose) pickupClose.addEventListener('click', closePickup);
    if (pickupBackdrop) pickupBackdrop.addEventListener('click', closePickup);
    if (detailPickup) detailPickup.addEventListener('click', function () {
      var detailReturnTarget = returnFocus.detail;
      openPickup(detailPickup.dataset.orderId, detailReturnTarget);
    });

    /* Drag-to-resize / dismiss. user-app.js auto-attaches sheets present in the
       DOM on load; the guarded call covers whichever script runs first. */
    if (window.appSheet && window.appSheet.attachDrag) {
      window.appSheet.attachDrag(detailSheet);
      window.appSheet.attachDrag(pickupSheet);
    }

    /* ── Pickup QR — static simulated pattern (same as promotions voucher) ── */
    (function () {
      var canvas = document.getElementById('pickupQrCanvas');
      if (!canvas || !canvas.getContext) return;
      var ctx = canvas.getContext('2d');
      var css = getComputedStyle(document.documentElement);
      var dark = css.getPropertyValue('--noir').trim();
      var light = css.getPropertyValue('--surface').trim();

      var size = 280, cell = 8, cells = size / cell; /* 35 */
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = dark;

      for (var y = 0; y < cells; y++) {
        for (var x = 0; x < cells; x++) {
          if (x >= 14 && x <= 21 && y >= 14 && y <= 21) continue;   /* leave center for badge */

          var tl = x < 7 && y < 7;
          var tr = x >= cells - 7 && y < 7;
          var bl = x < 7 && y >= cells - 7;

          if (tl || tr || bl) {
            var lx = tl ? x : tr ? x - (cells - 7) : x;
            var ly = bl ? y - (cells - 7) : y;
            if (lx === 0 || lx === 6 || ly === 0 || ly === 6 ||
                (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4)) {
              ctx.fillRect(x * cell, y * cell, cell, cell);
            }
          } else if ((x * 7 + y * 13 + x * y) % 5 < 2) {
            ctx.fillRect(x * cell, y * cell, cell, cell);
          }
        }
      }
    })();

    /* ── Card + action wiring (gọi lại sau mỗi lần render) ── */
    function wireCards() {
      Array.prototype.slice.call(document.querySelectorAll('.order-card[data-order]')).forEach(function (card) {
        var trigger = document.createElement('button');
        trigger.className = 'order-card-detail-hit';
        trigger.type = 'button';
        trigger.setAttribute('aria-label', 'Xem chi tiết đơn ' + card.dataset.order);
        trigger.addEventListener('click', function () { openDetail(card.dataset.order); });
        card.insertBefore(trigger, card.firstChild);
      });
      Array.prototype.slice.call(document.querySelectorAll('[data-order-track]')).forEach(function (button) {
        button.addEventListener('click', function () { var card = button.closest('.order-card[data-order]'); if (card) openDetail(card.dataset.order); });
      });
      Array.prototype.slice.call(document.querySelectorAll('[data-order-code]')).forEach(function (button) {
        button.addEventListener('click', function () { var card = button.closest('.order-card[data-order]'); if (card) openPickup(card.dataset.order, button); });
      });
      Array.prototype.slice.call(document.querySelectorAll('[data-order-reorder]')).forEach(function (button) {
        button.addEventListener('click', function () {
          var card = button.closest('.order-card[data-order]'); var o = card && ORDERS[card.dataset.order];
          if (o && o.channel === 'cafe') { window.location.href = '../cafe/order-cafe.html'; return; }
          if (o && o.channel === 'retail') { window.location.href = '../products/products.html'; return; }
        });
      });
    }

    render();
    syncPanels();
    var requestedOrder = params.get('order');
    if (requestedOrder && ORDERS[requestedOrder]) { activeMode = tabOf(ORDERS[requestedOrder]); syncPanels(); openDetail(requestedOrder); }

    /* Shared drag-to-dismiss removes .is-open itself. Observe that change so
       ARIA, inert background state and focus restoration never drift behind. */
    if (window.MutationObserver) {
      [
        { name: 'detail', sheet: detailSheet },
        { name: 'pickup', sheet: pickupSheet }
      ].forEach(function (entry) {
        var observer = new MutationObserver(function () {
          if (!entry.sheet.classList.contains('is-open') && entry.sheet.getAttribute('aria-hidden') === 'false') {
            hideOverlay(entry.name, true);
          }
        });
        observer.observe(entry.sheet, { attributes: true, attributeFilter: ['class'] });
      });
    }

    document.addEventListener('keydown', function (event) {
      if (!activeOverlay) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        hideOverlay(activeOverlay, true);
        return;
      }
      if (event.key !== 'Tab') return;

      var sheet = overlayParts(activeOverlay).sheet;
      var focusable = focusableElements(sheet);
      if (!focusable.length) {
        event.preventDefault();
        sheet.focus();
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (!sheet.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

  })();
