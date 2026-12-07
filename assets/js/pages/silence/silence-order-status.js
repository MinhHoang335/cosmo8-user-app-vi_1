/* v1.9.0 — Theo dõi đơn tại quán. Vòng đời cafe giữ nguyên (không có bước giao món):
   Chờ thanh toán (chỉ online) → Đã đặt → Thực hiện món → Sẵn sàng → Hoàn thành.
   Trạng thái đơn và trạng thái thanh toán là 2 nhãn riêng. Vị trí là trường hiện tại, đổi theo lần quét QR mới nhất. */
(function () {
  var svc = window.silenceService, ui = window.silenceUi, cui = window.cafeUi;
  var state = window.cafeOrderState, service = window.cafeOrderService;
  var esc = ui.esc, fmt = state.formatVnd;
  var p = new URLSearchParams(window.location.search);
  var id = p.get('order');
  var placed = p.get('placed') === '1';
  var root = document.getElementById('soStatus');
  var last = '';
  function hhmm(iso) { var d = new Date(iso); return isNaN(d) ? '' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function at(order, st) { var h = (order.history || []).filter(function (x) { return x.status === st; }).pop(); return h ? hhmm(h.at) : ''; }
  var ICON_OK = '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>';
  var ICON_WAIT = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  function hero(o) {
    if (!placed || o.status === 'cancelled') return '';
    var pay = o.payment || {};
    if (pay.status === 'pending_collection') return '<section class="so-hero is-wait"><span class="so-hero-icon">' + ICON_WAIT + '</span><h2>Đã gửi đơn · Chờ nhân viên thu tiền ' + svc.collectPoint(o) + '</h2><p>Đây chưa phải xác nhận của cửa hàng. Quầy xác nhận và bắt đầu pha sau khi nhân viên thu tiền.</p></section>';
    if (o.status === 'awaiting_payment') return '';
    return '<section class="so-hero"><span class="so-hero-icon">' + ICON_OK + '</span><h2>Đặt món thành công</h2><p>' + (pay.zeroTotal ? 'Đơn 0 ₫ đã gửi tới quầy.' : 'Đã thanh toán qua ' + esc(pay.label) + '. Đơn đã gửi tới quầy.') + '</p></section>';
  }
  function readyNote(o) {
    var l = o.serviceLocation || {};
    if (o.status === 'ready') return l.type === 'TABLE' ? 'Món đã sẵn sàng — nhân viên đang mang tới ' + l.tableLabel + '.' : 'Món đã sẵn sàng — mời bạn nhận tại quầy tầng 1. Mã nhận món: ' + o.pickupCode + '.';
    if (o.status === 'making') return 'Quầy đang pha món của bạn.';
    if (o.status === 'placed' && o.payment.status === 'pending_collection') return 'Nhân viên sẽ tới ' + (l.type === 'TABLE' ? l.tableLabel : 'quầy tầng 1') + ' thu ' + fmt(o.total) + ' tiền mặt.';
    if (o.status === 'placed') return 'Đơn đã tới quầy, chờ cửa hàng xác nhận.';
    if (o.status === 'awaiting_payment') return 'Đơn chưa gửi tới quầy — hoàn tất thanh toán trong 10 phút để giữ đơn.';
    return '';
  }
  function timeline(o) {
    var steps = (o.payment && o.payment.online ? [['awaiting_payment', 'Chờ thanh toán']] : []).concat([['placed', 'Đã đặt'], ['making', 'Thực hiện món'], ['ready', 'Sẵn sàng'], ['done', 'Hoàn thành']]);
    var order = steps.map(function (s) { return s[0]; });
    var cur = order.indexOf(o.status);
    if (o.status === 'cancelled') cur = -1;
    return '<ol class="so-timeline">' + steps.map(function (s, i) {
      var cls = o.status === 'cancelled' ? (at(o, s[0]) ? ' is-done' : '') : i < cur ? ' is-done' : i === cur ? ' is-current' : '';
      var sub = s[0] === 'placed' && o.payment.status === 'pending_collection' && o.status === 'placed' ? 'Chờ thu tiền ' + svc.collectPoint(o) : '';
      return '<li class="so-step' + cls + '"><span class="so-dot"></span><span class="so-step-copy"><strong>' + s[1] + '</strong>' + (sub ? '<em>' + esc(sub) + '</em>' : '') + '</span><time>' + at(o, s[0]) + '</time></li>';
    }).join('') + (o.status === 'cancelled' ? '<li class="so-step is-cancel"><span class="so-dot"></span><span class="so-step-copy"><strong>Đã hủy</strong><em>' + esc(o.cancelReason || '') + '</em></span><time>' + hhmm(o.cancelledAt) + '</time></li>' : '') + '</ol>';
  }
  function render() {
    var o = state.getOrder(id);
    if (!o || o.orderChannel !== 'SILENCE_QR') { root.innerHTML = '<div class="empty-state cafe-empty"><div class="empty-state-title">Không tìm thấy đơn</div><a class="btn btn-secondary btn-md" href="../orders/order-history.html">Lịch sử đơn hàng</a></div>'; return; }
    var key = JSON.stringify(o) + svc.flowActive();
    if (key === last) return; last = key;
    if (o.customerId !== svc.accountId()) {
      root.innerHTML = '<div class="empty-state cafe-empty"><div class="empty-state-title">Đơn thuộc tài khoản khác</div><div class="empty-state-desc">Mỗi đơn tại quán gắn với tài khoản đã đặt. Đăng nhập đúng tài khoản để xem.</div><a class="btn btn-secondary btn-md" href="../orders/order-history.html">Lịch sử đơn hàng</a></div>';
      return;
    }
    var pb = svc.paymentBadge(o);
    var l = o.serviceLocation;
    var lines = o.lines.map(function (line) {
      var it = state.itemById(line.productId), mod = state.modifierSummary(line);
      return '<div class="so-oline"><span>' + line.qty + ' × ' + esc(it ? it.name : 'Món') + (mod ? '<small>' + esc(mod) + '</small>' : '') + '</span><b>' + fmt(state.lineUnitPrice(line) * line.qty) + '</b></div>';
    }).join('');
    var canCancel = o.status === 'placed' || o.status === 'awaiting_payment';
    var actions = '';
    if (o.status === 'awaiting_payment') actions += '<a class="btn btn-lg btn-primary btn-block" href="./silence-payment.html?order=' + encodeURIComponent(o.id) + '">Thanh toán tiếp</a>';
    if (svc.flowActive()) actions += '<a class="btn btn-lg btn-secondary btn-block" href="./silence-menu.html">Đặt thêm món</a>';
    else if (o.status !== 'done' && o.status !== 'cancelled') actions += '<a class="btn btn-lg btn-secondary btn-block" href="../qr/member-card.html?mode=scan">Quét QR để đặt thêm / đổi vị trí</a>';
    if (canCancel) actions += '<button class="btn btn-lg btn-block so-cancel" type="button" id="soCancel">Hủy đơn</button>';
    var refundNote = o.payment.status === 'refund_cash_pending' ? '<div class="so-notice is-warn">Nhân viên sẽ hoàn ' + fmt(o.total) + ' tiền mặt ' + svc.collectPoint(o) + '.</div>' : o.payment.status === 'refunding' ? '<div class="so-notice">Tiền sẽ được hoàn về ' + esc(o.payment.label) + ' theo thời gian xử lý của ngân hàng/ví.</div>' : '';
    root.innerHTML = hero(o) +
      '<section class="co-section so-head"><div class="so-head-row"><span><small>Mã đơn</small><strong>' + esc(o.id) + '</strong></span><span><small>Tạo lúc</small><strong>' + hhmm(o.createdAt) + '</strong></span></div>' +
      '<div class="so-badges"><span class="so-badge is-status">' + esc(state.statusLabel(o.status)) + '</span><span class="so-badge is-' + pb.tone + '">' + esc(pb.label) + '</span></div>' +
      (readyNote(o) ? '<p class="so-ready">' + esc(readyNote(o)) + '</p>' : '') + '</section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Vị trí phục vụ hiện tại</h2></div>' + ui.locationHtml(l, { sub: 'Cập nhật lúc ' + hhmm(o.locationUpdatedAt) + ' · từ lần quét QR gần nhất' }) +
      (o.status !== 'done' && o.status !== 'cancelled' ? '<p class="so-hint">Đổi bàn? Quét QR tại bàn mới — vị trí trên đơn cập nhật ngay, không cần chờ nhân viên duyệt.</p>' : '') + '</section>' +
      refundNote +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Tiến trình</h2></div>' + timeline(o) + '</section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Món đã đặt</h2></div>' + lines +
      '<div class="co-bill">' + (o.discount ? '<div class="co-bill-row"><span>Tạm tính</span><strong>' + fmt(o.subtotal) + '</strong></div><div class="co-bill-row is-discount"><span>Ưu đãi</span><strong>−' + fmt(o.discount) + '</strong></div>' : '') +
      '<div class="co-bill-row is-total"><span>Tổng</span><strong>' + fmt(o.total) + '</strong></div></div>' +
      '<div class="so-payrow"><span>Thanh toán</span><strong>' + esc(o.payment.label) + '</strong></div></section>' +
      (actions ? '<div class="so-actions">' + actions + '</div>' : '');
    var c = document.getElementById('soCancel');
    if (c) c.addEventListener('click', function () {
      var paidCash = o.payment.status === 'paid_cash';
      cui.confirm({ title: 'Hủy đơn ' + o.id + '?', text: paidCash ? 'Bạn đã trả tiền mặt — nhân viên sẽ hoàn tiền ' + svc.collectPoint(o) + ' sau khi hủy.' : 'Đơn chưa được cửa hàng xác nhận nên được hủy miễn phí. Voucher đã dùng (nếu có) được hoàn lại.', confirmLabel: 'Hủy đơn', cancelLabel: 'Giữ đơn', danger: true })
        .then(function (yes) {
          if (!yes) return;
          try { service.cancelOrder(o.id, 'Khách hủy đơn', 'customer'); svc.logEvent('ORDER_CANCELLED', o.id, svc.accountId(), 'app'); if (window.appToast) window.appToast.success('Đã hủy đơn'); }
          catch (err) { if (window.appToast) window.appToast.error(err.message); }
          last = ''; render();
        });
    });
  }
  render();
  window.addEventListener('storage', function () { last = ''; render(); });
  setInterval(render, 2000);
})();
