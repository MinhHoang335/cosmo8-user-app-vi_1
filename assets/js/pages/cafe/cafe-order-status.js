/* Theo dõi đơn: Đã đặt → Thực hiện món → Sẵn sàng → Hoàn thành / Đã hủy.
   Khách tự hủy được khi đơn còn "Đã đặt" (cửa hàng chưa xác nhận). Hoàn thành → cộng điểm. */
(function () {
  var state = window.cafeOrderState;
  var service = window.cafeOrderService;
  var ui = window.cafeUi;
  var esc = ui.escapeHtml;
  var fmt = state.formatVnd;
  var query = new URLSearchParams(window.location.search);
  var orderId = query.get('order');
  var order = state.getOrder(orderId);
  if (!order) { window.location.replace('../orders/order-history.html'); return; }
  var store = state.storeById(order.storeId);
  var STEPS = [
    { id: 'awaiting_payment', label: 'Chờ thanh toán', detail: 'Đơn chưa gửi tới quầy — hoàn tất thanh toán để đặt' },
    { id: 'placed', label: 'Đã đặt', detail: 'Cửa hàng đã nhận đơn, chờ xác nhận' },
    { id: 'making', label: 'Thực hiện món', detail: 'Cửa hàng đã xác nhận và đang pha chế' },
    { id: 'ready', label: 'Sẵn sàng', detail: 'Món đã xong, mời bạn nhận tại quầy' },
    { id: 'done', label: 'Hoàn thành', detail: 'Đã giao món cho bạn' }
  ];
  var PAY_STATUS = {
    paid: ['Đã thanh toán', 'is-ok'],
    'paid-at-counter': ['Đã thanh toán tại quầy', 'is-ok'],
    cod: ['Thanh toán khi nhận món', 'is-wait'],
    refunding: ['Đang hoàn tiền (1–3 ngày làm việc)', 'is-wait'],
    failed: ['Chưa thanh toán', 'is-bad'],
    pending: ['Chờ thanh toán', 'is-bad']
  };
  var ICONS = {
    clock: '<svg viewBox="0 0 24 24"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M17 8h1.2a3.3 3.3 0 0 1 0 6.6H17"/><path d="M3.5 8H17v7.2a4.3 4.3 0 0 1-4.3 4.3H7.8a4.3 4.3 0 0 1-4.3-4.3z"/><path d="M7 2.8v2.4M10.2 2.8v2.4M13.4 2.8v2.4"/></svg>',
    check: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/><circle cx="12" cy="12" r="9"/></svg>'
  };
  var toastShown = {};

  function badgeClass(status) { return status === 'cancelled' || status === 'awaiting_payment' ? 'is-bad' : status === 'ready' || status === 'done' ? 'is-ok' : 'is-wait'; }
  function message(o) {
    if (o.status === 'awaiting_payment') return 'Đơn chưa được gửi tới quầy. Thanh toán trước ' + new Date(o.payment.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ', quá hạn đơn sẽ tự hủy.';
    if (o.status === 'placed' && o.pickup && o.pickup.mode === 'scheduled') return 'Đã ghi nhận đơn hẹn nhận lúc ' + o.pickup.time + (o.pickup.dateLabel && o.pickup.dateLabel !== 'Hôm nay' ? ' ' + o.pickup.dateLabel.toLowerCase() : '') + '. Cửa hàng sẽ xác nhận đơn khi gần tới giờ hẹn, tới lúc đó bạn vẫn hủy được miễn phí.';
    if (o.status === 'placed' && o.payment.zeroTotal) return 'Đơn 0đ — không cần thanh toán. Đơn đang chờ cửa hàng xác nhận.';
    if (o.status === 'placed') return o.payment.status === 'cod' ? 'Đơn đã gửi tới quầy. Bạn thanh toán tiền mặt khi nhận món.' : 'Thanh toán thành công. Đơn đang chờ cửa hàng xác nhận.';
    if (o.status === 'making') return 'Cửa hàng đã xác nhận và đang thực hiện món của bạn.';
    if (o.status === 'ready') return 'Món đã sẵn sàng! Đưa mã nhận món này tại quầy cafe' + (o.payment.status === 'cod' ? ' và thanh toán ' + fmt(o.total) + '.' : '.');
    if (o.status === 'done') return 'Đơn đã hoàn thành. Cảm ơn bạn đã chọn COSMO8!';
    return 'Đơn đã bị hủy.';
  }
  function render() {
    order = state.getOrder(orderId); if (!order) return;
    var status = order.status;
    document.getElementById('pickupCode').textContent = order.pickupCode;
    document.getElementById('statusOrderId').textContent = '#' + order.id;
    var badge = document.getElementById('statusBadge');
    badge.textContent = state.statusLabel(status);
    badge.className = 'st-badge ' + badgeClass(status);
    document.getElementById('statusStore').textContent = store ? store.name : 'COSMO8 Cafe';
    document.getElementById('statusCallRow').hidden = !order.callName;
    document.getElementById('statusCallName').textContent = order.callName || '';
    var sched = order.pickup && order.pickup.mode === 'scheduled';
    document.getElementById('statusEta').textContent = status === 'awaiting_payment' ? 'Chờ thanh toán' : status === 'ready' ? 'Sẵn sàng ngay' : status === 'done' ? 'Hoàn thành' : status === 'cancelled' ? '—' : sched ? 'Hẹn ' + order.pickup.time + (order.pickup.date && state.dayOffset && state.dayOffset(order.pickup.date) !== 0 ? ' · ' + state.dayLabel(order.pickup.date) : '') : 'Khoảng ' + ((order.pickup && order.pickup.time) || (store ? store.eta : '10–15 phút'));
    document.getElementById('statusTotal').textContent = fmt(order.total);
    var vatBox = document.getElementById('statusVat');
    if (!vatBox && order.vatInvoice && window.vatInvoice) { vatBox = document.createElement('div'); vatBox.id = 'statusVat'; document.getElementById('statusTotal').closest('section, .cafe-review-card, .cafe-status-meta').insertAdjacentElement('afterend', vatBox); }
    if (vatBox) vatBox.innerHTML = window.vatInvoice.summaryHtml(order.vatInvoice);
    var icon = document.getElementById('statusIcon');
    icon.className = 'cafe-status-icon is-' + status;
    icon.innerHTML = status === 'cancelled' ? ICONS.x : status === 'ready' || status === 'done' ? ICONS.check : status === 'making' ? ICONS.cup : ICONS.clock;
    document.getElementById('statusMessage').textContent = message(order);

    /* Thông tin thêm: lý do hủy / hoàn tiền / điểm */
    var extra = '';
    if (status === 'cancelled') {
      var refund = order.payment.status === 'refunding' ? ' Số tiền ' + fmt(order.total) + ' sẽ được hoàn về ' + order.payment.label + ' trong 1–3 ngày làm việc.' : order.payment.status === 'failed' ? ' Đơn chưa thanh toán nên bạn không bị trừ tiền.' : '';
      extra += '<div class="st-cancel-note"><strong>Lý do hủy:</strong> ' + esc(order.cancelReason || 'Không rõ') + '.' + refund + (order.voucherReturned ? ' Voucher đã được trả lại vào ví của bạn.' : '') + '</div>';
    }
    if (status === 'done' && order.pointsEarned) extra += '<div class="st-points">✦ +' + order.pointsEarned + ' điểm đã được cộng vào tài khoản</div>';
    else if (status !== 'cancelled' && order.pointsEarned) extra += '<div class="co-points" style="justify-content:center">✦ Nhận ' + order.pointsEarned + ' điểm khi đơn hoàn thành</div>';
    document.getElementById('statusExtra').innerHTML = extra;

    /* Hành động */
    var actions = '';
    if (status === 'awaiting_payment') actions += '<a class="btn btn-md btn-primary btn-block" href="./cafe-payment.html?order=' + encodeURIComponent(order.id) + '">Thanh toán tiếp · ' + fmt(order.total) + '</a>';
    if (status === 'placed' || status === 'awaiting_payment') actions += '<button class="btn btn-md btn-danger-soft btn-block" type="button" id="cancelOrderBtn">Hủy đơn</button>';
    if (status === 'making' || status === 'ready') actions += '<a class="btn btn-md btn-secondary btn-block" href="tel:02838270888">Gọi cửa hàng</a>';
    if (status === 'cancelled' || status === 'done') actions += '<button class="btn btn-md btn-secondary btn-block" type="button" id="reorderBtn">Đặt lại đơn này</button>';
    if (status === 'done') {
      /* v2.2.0: chỉ đánh giá trong 72 giờ kể từ khi nhận đơn (mốc Hoàn thành). */
      var doneH = (order.history || []).filter(function (h) { return h.status === 'done'; }).pop();
      var rated = (function () { try { return (JSON.parse(localStorage.getItem('cosmo8-order-ratings')) || {})[order.id]; } catch (e) { return null; } })();
      var rateOpen = doneH && Date.now() < Date.parse(doneH.at) + 72 * 3600e3;
      if (rateOpen) actions += '<a class="btn btn-md btn-neutral btn-block" href="../orders/order-rating.html?order=' + encodeURIComponent(order.id) + '">' + (rated && rated.stars ? 'Sửa đánh giá' : 'Đánh giá đơn') + '</a>';
      else actions += '<p class="order-rate-expired is-block">Đã hết hạn đánh giá (72 giờ kể từ khi nhận đơn)</p>';
    }
    /* v2.1.0 — Figma "Theo dõi đơn": nút Chỉ đường (Secondary L) + Gọi cửa hàng (Text); thông tin đơn & nút nằm dưới tiến trình. */
    actions = actions.replace(/<a class="btn btn-md btn-secondary btn-block" href="tel:02838270888">Gọi cửa hàng<\/a>/, '<a class="btn btn-lg btn-secondary btn-block" href="https://maps.google.com/?q=' + encodeURIComponent(store ? store.address : 'COSMO8') + '" target="_blank" rel="noopener">Chỉ đường tới quầy</a><a class="btn btn-md btn-ghost btn-block" href="tel:02838270888">Gọi cửa hàng</a>');
    document.getElementById('statusActions').innerHTML = actions;
    (function () {
      var tl = document.getElementById('statusTimeline'), meta = document.querySelector('.cafe-status-meta'), act = document.getElementById('statusActions');
      /* v2.1.1: chỉ tạo thẻ thông tin 1 lần (trước đây mỗi lần vẽ lại sinh thêm 1 thẻ rỗng). */
      var box = document.querySelector('.c8-status-meta');
      if (tl && meta && !box) { box = document.createElement('section'); box.className = 'c8-status-meta'; box.appendChild(meta); tl.insertAdjacentElement('afterend', box); box.insertAdjacentElement('afterend', act); }
      Array.prototype.forEach.call(document.querySelectorAll('.c8-status-meta'), function (b) { if (b !== box) b.remove(); });
      /* Figma: món, giảm giá và tổng tiền nằm chung thẻ thông tin đơn. */
      if (box) {
        var bl = box.querySelector('.c8-status-bill'); if (!bl) { bl = document.createElement('div'); bl.className = 'c8-status-bill'; box.appendChild(bl); }
        var disc = (order.autoPromotion ? order.autoPromotion.amount : 0) + (order.voucher ? order.voucher.amount : 0) + (order.pointVoucher ? order.pointVoucher.amount : 0);
        var paid = /paid/.test(order.payment.status || '');
        bl.innerHTML = order.lines.map(function (line) { return '<div><span>' + esc(state.lineName ? state.lineName(line) : 'Món') + ' x' + line.qty + '</span><strong>' + fmt(state.lineUnitPrice(line) * line.qty) + '</strong></div>'; }).join('') +
          (disc ? '<div><span>Giảm giá</span><strong>−' + fmt(disc) + '</strong></div>' : '') +
          '<div class="is-total"><span>' + (paid ? 'Đã thanh toán' : 'Tổng thanh toán') + ' (' + esc(String(order.payment.label || '').replace('Chuyển khoản ngân hàng (VietQR)', 'VietQR')) + ')</span><strong>' + fmt(order.total) + '</strong></div>';
      }
    })();
    var cancelBtn = document.getElementById('cancelOrderBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', askCancel);
    var reorderBtn = document.getElementById('reorderBtn');
    if (reorderBtn) reorderBtn.addEventListener('click', reorder);

    /* Tiến trình */
    /* Ẩn bước "Chờ thanh toán" với đơn tiền mặt / 0đ; chỉ hiện bước "Đã hẹn" với đơn hẹn giờ. */
    var steps = STEPS.filter(function (s) {
      if (s.id === 'awaiting_payment') return !!(order.payment && order.payment.online && !order.payment.zeroTotal);
      return true;
    });
    var currentIndex = steps.findIndex(function (s) { return s.id === status; });
    if (status === 'cancelled') {
      var reached = (order.history || []).filter(function (h) { return h.status !== 'cancelled'; }).length;
      steps = steps.slice(0, Math.max(1, reached)).concat([{ id: 'cancelled', label: 'Đã hủy', detail: order.cancelReason || 'Đơn đã bị hủy' }]);
      currentIndex = steps.length - 1;
    }
    var times = {};
    (order.history || []).forEach(function (h) { times[h.status] = new Date(h.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); });
    document.getElementById('statusTimeline').innerHTML = steps.map(function (s, i) {
      var cls = i < currentIndex ? 'is-done' : i === currentIndex ? 'is-current' : '';
      return '<div class="cafe-timeline-step ' + cls + '"><span class="cafe-timeline-dot" aria-hidden="true"></span><span class="cafe-timeline-label">' + esc(s.label) + '<small>' + (times[s.id] && i <= currentIndex ? times[s.id] + ' · ' : '') + esc(s.detail) + '</small></span></div>';
    }).join('');

    /* Thanh toán */
    var ps = PAY_STATUS[order.payment.status] || PAY_STATUS.pending;
    var payBadge = document.getElementById('payBadge');
    payBadge.textContent = ps[0]; payBadge.className = 'st-badge ' + ps[1];
    var bill = '<div class="co-bill-row"><span>Phương thức</span><strong>' + esc(order.payment.label) + '</strong></div>';
    if (order.payment.detail && order.payment.detail.card) bill += '<div class="co-bill-row"><span>Thẻ</span><strong>' + esc(order.payment.detail.card) + '</strong></div>';
    bill += '<div class="co-bill-row"><span>Tạm tính (' + order.itemCount + ' món)</span><strong>' + fmt(order.subtotal) + '</strong></div>';
    if (order.autoPromotion) bill += '<div class="co-bill-row is-discount"><span>' + esc(order.autoPromotion.title) + '</span><strong>−' + fmt(order.autoPromotion.amount) + '</strong></div>';
    if (order.voucher) bill += '<div class="co-bill-row is-discount"><span>' + esc(order.voucher.title) + '</span><strong>−' + fmt(order.voucher.amount) + '</strong></div>';
    if (order.pointVoucher) bill += '<div class="co-bill-row is-discount"><span>✦ ' + esc(order.pointVoucher.title) + '</span><strong>−' + fmt(order.pointVoucher.amount) + '</strong></div>';
    bill += '<div class="co-bill-row is-total"><span>Tổng thanh toán</span><strong>' + fmt(order.total) + '</strong></div>';
    document.getElementById('statusBill').innerHTML = bill;

    document.getElementById('statusItems').innerHTML = order.lines.map(function (line) {
      /* v1.9.3: món đã rời thực đơn vẫn hiện (tên lưu lúc đặt; đơn cũ chưa lưu tên → "Món không còn trong thực đơn"). */
      var item = state.itemById(line.productId);
      var detail = state.modifierSummary(line) || 'Tiêu chuẩn';
      if (line.note) detail += ' · Ghi chú: ' + line.note;
      var price = item || line.unitPrice != null ? fmt(state.lineUnitPrice(line) * line.qty) : (order.lines.length === 1 ? fmt(order.subtotal) : '—');
      return '<article class="cafe-status-order-line"><div class="cafe-status-order-main"><strong>' + esc(state.lineName ? state.lineName(line) : (item ? item.name : 'Món')) + '</strong><span>' + esc(detail) + '</span></div><div class="cafe-status-order-price"><span>×' + line.qty + '</span><strong>' + price + '</strong></div></article>';
    }).join('');

    /* v2.0.0: bỏ bảng mô phỏng phía cửa hàng — đơn tự chạy trạng thái (5 giây / bước, xem cafe-order-state.js). */
    /* Quán chỉ hủy được khi chưa xác nhận: ẩn nút hủy của cửa hàng từ lúc đã xác nhận trở đi. */
    var soldBtn = document.querySelector('[data-demo="soldout"]');
    if (soldBtn) soldBtn.hidden = !(status === 'placed');
    document.getElementById('statusHistoryLink').href = status === 'done' ? '../orders/order-history.html?mode=completed' : status === 'cancelled' ? '../orders/order-history.html?mode=cancelled' : '../orders/order-history.html';

    /* Thông báo đẩy (mô phỏng bằng toast) khi trạng thái đổi */
    if (!toastShown[status] && window.appToast) {
      toastShown[status] = true;
      if (status === 'making' && Object.keys(toastShown).length > 1) window.appToast.info('Cửa hàng đã xác nhận đơn #' + order.id);
      if (status === 'ready') window.appToast.success('Đơn #' + order.id + ' đã sẵn sàng — mời bạn nhận món');
      if (status === 'done' && order.pointsEarned) window.appToast.success('+' + order.pointsEarned + ' điểm đã được cộng');
    }
  }
  function askCancel() {
    var ps0 = order.payment.status;
    var payText = ps0 === 'paid' && !order.payment.zeroTotal ? ' Số tiền ' + fmt(order.total) + ' sẽ được hoàn về ' + order.payment.label + ' trong 1–3 ngày làm việc.' : ps0 === 'pending' ? ' Đơn chưa thanh toán nên bạn không bị trừ tiền.' : '';
    ui.confirm({
      title: 'Hủy đơn #' + order.id + '?',
      text: (order.status === 'awaiting_payment' ? 'Đơn chưa gửi tới quầy.' : 'Cửa hàng chưa xác nhận nên bạn có thể hủy miễn phí.') + payText + (order.voucher || order.pointVoucher ? ' Voucher đã dùng sẽ được trả lại ví.' : ''),
      confirmLabel: 'Hủy đơn', cancelLabel: 'Giữ đơn'
    }).then(function (yes) {
      if (!yes) return;
      try { service.cancelOrder(order.id, 'Khách hủy đơn', 'customer'); if (window.appToast) window.appToast.info('Đã hủy đơn #' + order.id); }
      catch (error) { if (window.appToast) window.appToast.error(error.message); }
      render();
    });
  }
  function reorder() {
    try {
      var n = state.restoreDraftFromOrder(order);
      if (!n) { if (window.appToast) window.appToast.error('Các món trong đơn hiện đã tạm hết.'); return; }
      window.location.href = './cafe-review.html';
    } catch (error) { if (window.appToast) window.appToast.error(error.message); }
  }
  Array.prototype.slice.call(document.querySelectorAll('[data-demo]')).forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-demo');
      try {
        if (v === 'soldout') service.cancelOrder(order.id, 'Cửa hàng hết món', 'store');
        else service.setStatus(order.id, v);
      } catch (err) { if (window.appToast) window.appToast.error(err.message); }
      render();
    });
  });

  document.getElementById('statusBack').href = query.get('from') === 'history' ? '../orders/order-history.html?back' : '../home/home.html?back';
  if (query.get('placed') && window.appToast) window.appToast.success('Đặt đơn thành công');
  toastShown[order.status] = true;
  render();
  /* v2.0.0: trạng thái tự chạy 5 giây / bước; màn kiểm tra mỗi giây và chỉ vẽ lại khi trạng thái đổi. */
  var lastSeen = order.status;
  window.setInterval(function () {
    var o = state.getOrder(orderId);
    if (o && o.status !== lastSeen) { lastSeen = o.status; order = o; render(); }
  }, 1000);
})();
