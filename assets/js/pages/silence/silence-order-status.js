/* v1.9.0 — Theo dõi đơn tại quán. Vòng đời cafe giữ nguyên (không có bước giao món):
   Chờ thanh toán (chỉ online) → Đã đặt → Thực hiện món → Sẵn sàng → Hoàn thành.
   Trạng thái đơn và trạng thái thanh toán là 2 nhãn riêng. Vị trí là trường hiện tại, đổi theo lần quét QR mới nhất. */
(function () {
  /* v2.5.0 — Figma 53:31643: tên phương thức ngắn "VietQR" / "Ví MoMo" / "Thẻ" (SRS BR-PAY-01, BR-SIL-17 "Đã đặt"). */
  function payShort(p) { p = p || {}; var m = p.method || ''; return m === 'vietqr' ? 'VietQR' : m === 'momo' ? 'Ví MoMo' : (m === 'card' || m === 'atm') ? 'Thẻ' : (p.label || ''); }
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
    return '<section class="so-hero"><span class="so-hero-icon">' + ICON_OK + '</span><h2>Đặt món thành công</h2><p>' + (pay.zeroTotal ? 'Đơn 0đ đã gửi tới quầy.' : 'Đã thanh toán qua ' + esc(pay.label) + '. Đơn đã gửi tới quầy.') + '</p></section>';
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
    }).join('') + (o.status === 'cancelled' ? '<li class="so-step is-cancel"><span class="so-dot"></span><span class="so-step-copy"><strong>Đã huỷ</strong><em>' + esc(o.cancelReason || '') + '</em></span><time>' + hhmm(o.cancelledAt) + '</time></li>' : '') + '</ol>';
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
      return '<div class="so-oline"><span>' + line.qty + ' × ' + esc(state.lineName(line)) + (mod ? '<small>' + esc(mod) + '</small>' : '') + '</span><b>' + fmt(state.lineUnitPrice(line) * line.qty) + '</b></div>';
    }).join('');
    var canCancel = o.status === 'placed' || o.status === 'awaiting_payment';
    var actions = '';
    if (o.status === 'awaiting_payment') actions += '<a class="btn btn-lg btn-primary btn-block" href="./silence-payment.html?order=' + encodeURIComponent(o.id) + '">Thanh toán tiếp</a>';
    if (svc.flowActive()) actions += '<a class="btn btn-lg btn-secondary btn-block" href="./silence-menu.html">Đặt thêm món</a>';
    else if (o.status !== 'done' && o.status !== 'cancelled') actions += '<a class="btn btn-lg btn-secondary btn-block" href="../qr/member-card.html?mode=scan">Quét QR để đặt thêm / đổi vị trí</a>';
    if (canCancel) actions += '<button class="btn btn-lg btn-block so-cancel" type="button" id="soCancel">Huỷ đơn</button>';
    var refundNote = o.payment.status === 'refund_cash_pending' ? '<div class="so-notice is-warn">Nhân viên sẽ hoàn ' + fmt(o.total) + ' tiền mặt ' + svc.collectPoint(o) + '.</div>' : o.payment.status === 'refunding' ? '<div class="so-notice">Tiền sẽ được hoàn về ' + esc(o.payment.label) + ' theo thời gian xử lý của ngân hàng/ví.</div>' : '';
    /* v2.1.0 — Figma "Đơn tại quán": thẻ trạng thái xám (nhãn trạng thái, vị trí lớn, chi nhánh, lời nhắn), tiến trình dọc, thẻ món + tổng, nút Gọi thêm món / Gọi nhân viên. */
    var stn = svc.station(l && l.stationId) || {};
    var big = l ? (l.type === 'TABLE' ? (l.tableLabel || stn.tableLabel || l.label) : 'Mã ' + o.pickupCode) : o.id;
    var msg = o.status === 'cancelled' ? 'Đơn đã huỷ' + (o.cancelReason ? ' · ' + o.cancelReason : '') : o.status === 'done' ? 'Cảm ơn bạn — điểm thưởng đã được cộng' : (l && l.type === 'TABLE' ? (o.status === 'ready' ? 'Nhân viên đang mang món tới ' + (l.tableLabel || '') : o.status === 'making' ? 'Nhân viên sẽ mang món ra bàn khi xong' : readyNote(o)) : readyNote(o));
    var DET = { awaiting_payment: 'Hoàn tất thanh toán để gửi đơn', placed: o.payment.online ? 'Đã thanh toán ' + payShort(o.payment) : (o.payment.status === 'pending_collection' ? 'Chờ thu tiền ' + svc.collectPoint(o) : 'Đơn đã gửi tới quầy'), making: 'Quầy tầng 2 đã nhận đơn', ready: l && l.type === 'TABLE' ? 'Nhân viên mang ra ' + (l.tableLabel || 'bàn') : 'Mời nhận tại quầy', done: 'Cộng điểm sau khi phục vụ' };
    var steps = (o.payment && o.payment.online && o.status === 'awaiting_payment' ? [['awaiting_payment', 'Chờ thanh toán']] : []).concat([['placed', 'Đã đặt'], ['making', 'Thực hiện món'], ['ready', 'Sẵn sàng'], ['done', 'Hoàn thành']]);
    var ord = steps.map(function (x) { return x[0]; }), cur = o.status === 'cancelled' ? -1 : ord.indexOf(o.status);
    var tl = '<section class="cafe-timeline c8-so-tl">' + steps.map(function (x, k) {
      var t = at(o, x[0]), cls = o.status === 'cancelled' ? (t ? ' is-done' : '') : k < cur ? ' is-done' : k === cur ? ' is-current' : '';
      return '<div class="cafe-timeline-step' + cls + '"><span class="cafe-timeline-dot"></span><span class="cafe-timeline-label">' + x[1] + '<small>' + (t && cls ? t + ' · ' : '') + esc(DET[x[0]] || '') + '</small></span></div>';
    }).join('') + (o.status === 'cancelled' ? '<div class="cafe-timeline-step is-current"><span class="cafe-timeline-dot"></span><span class="cafe-timeline-label">Đã huỷ<small>' + hhmm(o.cancelledAt) + (o.cancelReason ? ' · ' + esc(o.cancelReason) : '') + '</small></span></div>' : '') + '</section>';
    var bill = o.lines.map(function (line) { return '<div class="c8-kv-row"><span>' + esc(state.lineName(line)) + ' x' + line.qty + '</span><b>' + fmt(state.lineUnitPrice(line) * line.qty) + '</b></div>'; }).join('') +
      (o.discount ? '<div class="c8-kv-row"><span>' + esc(o.autoPromotion && o.autoPromotion.percent ? 'Ưu đãi tại quán −' + o.autoPromotion.percent + '%' : (o.autoPromotion && o.autoPromotion.title) || 'Ưu đãi') + '</span><b>−' + fmt(o.discount) + '</b></div>' : '') +
      '<div class="c8-kv-row is-total"><span>' + (o.payment.status && /paid/.test(o.payment.status) ? 'Đã thanh toán' : 'Tổng thanh toán') + ' (' + esc(payShort(o.payment)) + ')</span><b>' + fmt(o.total) + '</b></div>';
    var acts = '';
    if (o.status === 'awaiting_payment') acts += '<a class="btn btn-lg btn-primary btn-block" href="./silence-payment.html?order=' + encodeURIComponent(o.id) + '">Thanh toán tiếp</a>';
    if (o.status !== 'done' && o.status !== 'cancelled') {
      acts += '<a class="btn btn-lg ' + (o.status === 'awaiting_payment' ? 'btn-secondary' : 'btn-primary') + ' btn-block" href="' + (svc.flowActive() ? './silence-menu.html' : '../qr/member-card.html?mode=scan') + '">Gọi thêm món</a>';
      acts += '<button class="btn btn-lg btn-secondary btn-block c8-so-callbtn" type="button" data-so-call><svg viewBox="0 0 24 24"><path d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33M22 8c0-2.3-.8-4.3-2-6M4 2C2.8 3.7 2 5.7 2 8"/></svg><span>Gọi nhân viên</span></button>';
    }
    if (canCancel) acts += '<button class="btn btn-md btn-ghost btn-block so-cancel" type="button" id="soCancel">Huỷ đơn</button>';
    root.innerHTML = '<section class="c8-so-hero"><span class="c8-so-badge">' + esc(o.status === 'placed' && o.payment.status === 'pending_collection' ? 'Chờ thu tiền' : state.statusLabel(o.status)) + '</span><strong class="c8-so-big">' + esc(big) + '</strong><span class="c8-so-branch">' + esc(svc.data.branch.short + (stn.floor ? ' · Tầng ' + stn.floor : '')) + '</span>' + (msg ? '<span class="c8-so-msg">' + esc(msg) + '</span>' : '') + '</section>' +
      refundNote + tl + '<section class="c8-so-bill">' + bill + '</section>' + (acts ? '<div class="so-actions">' + acts + '</div>' : '');
    var c = document.getElementById('soCancel');
    if (c) c.addEventListener('click', function () {
      var paidCash = o.payment.status === 'paid_cash';
      cui.confirm({ title: 'Huỷ đơn ' + o.id + '?', text: paidCash ? 'Bạn đã trả tiền mặt — nhân viên sẽ hoàn tiền ' + svc.collectPoint(o) + ' sau khi huỷ.' : 'Đơn chưa được cửa hàng xác nhận nên được huỷ miễn phí. Voucher đã dùng (nếu có) được hoàn lại.', confirmLabel: 'Huỷ đơn', cancelLabel: 'Giữ đơn', danger: true })
        .then(function (yes) {
          if (!yes) return;
          try { service.cancelOrder(o.id, 'Khách huỷ đơn', 'customer'); svc.logEvent('ORDER_CANCELLED', o.id, svc.accountId(), 'app'); if (window.appToast) window.appToast.success('Đã huỷ đơn'); }
          catch (err) { if (window.appToast) window.appToast.error(err.message); }
          last = ''; render();
        });
    });
  }
  render();
  window.addEventListener('storage', function () { last = ''; render(); });
  setInterval(render, 2000);
})();
