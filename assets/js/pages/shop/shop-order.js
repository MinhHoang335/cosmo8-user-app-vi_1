/* Chi tiết & theo dõi đơn mỹ phẩm (kiểu Shopee): trạng thái, hành trình vận chuyển, địa chỉ, sản phẩm, thanh toán, hủy đơn, đã nhận hàng. */
(function () {
  var S = window.shopState, svc = window.shopService, ui = window.cafeUi, esc = ui.escapeHtml, fmt = S.fmt;
  var q = new URLSearchParams(location.search);
  var id = q.get('order');
  var o = S.getOrder(id);
  if (!o) { location.replace('./shop-orders.html'); return; }
  var PAY = { paid: ['Đã thanh toán', 'is-ok'], 'paid-on-delivery': ['Đã thanh toán khi nhận', 'is-ok'], cod: ['Thanh toán khi nhận hàng', 'is-wait'], refunding: ['Đang hoàn tiền (1–3 ngày)', 'is-wait'], failed: ['Chưa thanh toán', 'is-bad'], pending: ['Chờ thanh toán', 'is-bad'] };
  var DETAIL = {
    awaiting_payment: 'Đơn đã tạo, chờ bạn thanh toán (chưa gửi tới cửa hàng)',
    placed: 'Đơn đã đặt, chờ COSMO8 xác nhận',
    confirmed: 'COSMO8 đã xác nhận, đang đóng gói chờ đơn vị vận chuyển lấy hàng',
    shipping: 'Đơn vị vận chuyển đang giao hàng tới bạn',
    delivered: 'Giao hàng thành công',
    preparing: 'Cửa hàng đang chuẩn bị hàng',
    transfer: 'Đang chuyển hàng từ chi nhánh khác về (khoảng 1 ngày)',
    ready: 'Hàng đã sẵn sàng, mời bạn tới cửa hàng nhận',
    done: 'Đơn hàng đã hoàn thành',
    cancelled: 'Đơn đã bị hủy'
  };
  function time(iso) { var d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
  function thumb(t) { return '<span class="shop-thumb is-sm tint-' + esc(t || 'rose') + '"><span class="shop-thumb-shape is-bottle"></span></span>'; }

  function render() {
    o = S.getOrder(id);
    var pickup = o.shipping.mode === 'pickup';
    var flow = S.FLOW[o.shipping.mode];
    var head = document.getElementById('soHead');
    head.className = 'shop-status-head is-' + o.status;
    var tr = pickup && o.shipping.transfer;
    var detailText = function (st) { return tr && st === 'preparing' ? DETAIL.transfer : DETAIL[st]; };
    head.innerHTML = '<div><strong>' + esc(tr && o.status === 'preparing' ? 'Đang chuyển hàng' : S.LABEL[o.status]) + '</strong><span>' + esc(o.status === 'cancelled' ? 'Lý do: ' + (o.cancelReason || '') : detailText(o.status)) + '</span>' +
      (o.status !== 'cancelled' && o.status !== 'done' ? '<span class="shop-eta">' + esc(o.shipping.eta) + '</span>' : '') + '</div><span class="shop-status-icon">' + (o.status === 'cancelled' ? '✕' : o.status === 'done' || o.status === 'delivered' ? '✓' : pickup ? '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg>' : '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>') + '</span>';
    /* Thanh tiến trình kiểu Shopee */
    var idx = flow.indexOf(o.status);
    document.getElementById('soSteps').innerHTML = o.status === 'cancelled' ? '' : flow.map(function (s, i) {
      return '<div class="shop-step' + (i < idx ? ' is-done' : i === idx ? ' is-current' : '') + '"><span class="shop-step-dot"></span><span>' + esc(tr && s === 'preparing' ? 'Chuyển hàng' : S.LABEL[s]) + '</span></div>';
    }).join('');
    /* Vận chuyển / nhận hàng */
    var ship = pickup
      ? '<div class="shop-info-row"><span>Nhận tại</span><strong>' + esc(o.shipping.storeName) + '</strong></div><div class="shop-info-row"><span>Địa chỉ</span><strong>' + esc(o.shipping.storeAddress) + '</strong></div>' + (o.status !== 'cancelled' ? '<div class="shop-pickup-code"><small>Mã nhận hàng</small><strong>' + esc(o.shipping.pickupCode) + '</strong><span>Đưa mã này tại quầy khi trạng thái là “Sẵn sàng nhận”.</span></div>' : '')
      : '<div class="shop-info-row"><span>Đơn vị vận chuyển</span><strong>' + esc(o.shipping.tier + ' · ' + o.shipping.carrierName) + '</strong></div><div class="shop-info-row"><span>Mã vận đơn</span>' + (o.shipping.tracking ? '<strong>' + esc(o.shipping.tracking) + '</strong>' : '<strong class="shop-muted">' + (o.status === 'cancelled' ? '—' : 'Cập nhật khi cửa hàng đặt đơn vị vận chuyển') + '</strong>') + '</div><div class="shop-addr-block"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg> <strong>' + esc(o.address.name) + '</strong> | ' + esc(o.address.phone) + '<br>' + esc(o.address.line + ', ' + o.address.ward + ', ' + o.address.city) + '</div>';
    document.getElementById('soShip').innerHTML = ship;
    /* Hành trình (mới nhất trên cùng) */
    document.getElementById('soTimeline').innerHTML = o.history.slice().reverse().map(function (h, i) {
      return '<div class="shop-track' + (i === 0 ? ' is-latest' : '') + '"><span class="shop-track-time">' + time(h.at) + '</span><span class="shop-track-dot"></span><span class="shop-track-text">' + esc(h.status === 'cancelled' ? 'Đơn đã hủy — ' + (o.cancelReason || '') : detailText(h.status)) + '</span></div>';
    }).join('');
    /* Sản phẩm */
    document.getElementById('soItems').innerHTML = o.lines.map(function (l) {
      return '<a class="shop-co-item" href="../products/product-detail.html?product=' + encodeURIComponent(l.productId) + '">' + thumb(l.tint) + '<div class="shop-co-item-main"><strong>' + esc(l.name) + '</strong><span>' + esc(l.brand) + (l.variantName ? ' · ' + esc(l.variantName) : '') + '</span></div><div class="shop-co-item-price"><span>' + fmt(l.unit) + '</span><span class="shop-muted">x' + l.qty + '</span></div></a>';
    }).join('');
    /* Thanh toán */
    var t = o.totals, ps = PAY[o.payment.status] || PAY.pending;
    var bill = '<div class="co-bill-row"><span>Phương thức</span><strong>' + esc(o.payment.label) + '</strong></div><div class="co-bill-row"><span>Trạng thái</span><strong><span class="st-badge ' + ps[1] + '">' + ps[0] + '</span></strong></div>';
    bill += '<div class="co-bill-row"><span>Tổng tiền hàng</span><strong>' + fmt(t.subtotal) + '</strong></div>';
    t.promos.forEach(function (p) { bill += '<div class="co-bill-row is-discount"><span>' + esc(p.title) + '</span><strong>−' + fmt(p.amount) + '</strong></div>'; });
    if (t.shopVoucher) bill += '<div class="co-bill-row is-discount"><span>Voucher COSMO8</span><strong>−' + fmt(t.shopVoucher.amount) + '</strong></div>';
    if (t.pointVoucher) bill += '<div class="co-bill-row is-discount"><span>✦ Voucher đổi điểm</span><strong>−' + fmt(t.pointVoucher.amount) + '</strong></div>';
    if (t.pointsUsed) bill += '<div class="co-bill-row is-discount"><span>Dùng ' + t.pointsUsed + ' điểm</span><strong>−' + fmt(t.pointsVnd) + '</strong></div>';
    bill += '<div class="co-bill-row"><span>Phí vận chuyển</span><strong>' + (pickup ? 'Miễn phí' : fmt(t.shippingFee)) + '</strong></div>';
    if (t.shipVoucher) bill += '<div class="co-bill-row is-discount"><span>Giảm phí vận chuyển</span><strong>−' + fmt(t.shipVoucher.amount) + '</strong></div>';
    bill += '<div class="co-bill-row is-total"><span>Thành tiền</span><strong>' + fmt(t.total) + '</strong></div>';
    document.getElementById('soBill').innerHTML = bill;
    var extra = '';
    if (o.status === 'cancelled') extra = '<div class="st-cancel-note">' + (o.payment.status === 'refunding' ? 'Số tiền ' + fmt(t.total) + ' sẽ được hoàn về ' + esc(o.payment.label) + ' trong 1–3 ngày làm việc. ' : o.payment.status === 'failed' ? 'Đơn chưa thanh toán nên bạn không bị trừ tiền. ' : '') + esc(o.refundNote || '') + '</div>';
    else if (o.status === 'awaiting_payment') extra = '<div class="st-cancel-note">Đơn chưa gửi tới cửa hàng. Thanh toán trước ' + time(o.payment.expiresAt) + ', quá hạn đơn sẽ tự hủy và trả voucher.</div>';
    else if (o.status === 'done') extra = '<div class="st-points">✦ +' + t.pointsEarned + ' điểm đã được cộng vào tài khoản</div>';
    else extra = '<div class="co-points">✦ Nhận ' + t.pointsEarned + ' điểm khi đơn hoàn thành</div>';
    document.getElementById('soExtra').innerHTML = extra;
    document.getElementById('soMeta').innerHTML = '<div class="co-bill-row"><span>Mã đơn hàng</span><strong>' + esc(o.id) + '</strong></div><div class="co-bill-row"><span>Thời gian đặt</span><strong>' + time(o.createdAt) + '</strong></div>' + (o.note ? '<div class="co-bill-row"><span>Lời nhắn</span><strong>' + esc(o.note) + '</strong></div>' : '') + (o.vatInvoice && window.vatInvoice ? window.vatInvoice.summaryHtml(o.vatInvoice) : '');
    /* Hành động */
    var a = '';
    if (o.status === 'awaiting_payment') a += '<a class="btn btn-lg btn-primary" href="./shop-payment.html?order=' + encodeURIComponent(o.id) + '">Thanh toán tiếp · ' + fmt(t.total) + '</a>';
    if (o.status === 'placed' || o.status === 'awaiting_payment') a += '<button class="btn btn-lg btn-danger-soft" type="button" data-act="cancel">Hủy đơn</button>';
    if (o.status === 'delivered') a += '<button class="btn btn-lg btn-primary" type="button" data-act="received">Đã nhận được hàng</button>';
    if (o.status === 'shipping' || o.status === 'confirmed') a += '<button class="btn btn-lg btn-secondary" type="button" data-act="contact">Liên hệ CSKH</button>';
    if (o.status === 'done' || o.status === 'cancelled') a += '<button class="btn btn-lg btn-primary" type="button" data-act="rebuy">Mua lại</button>';
    document.getElementById('soActions').innerHTML = a;
    document.getElementById('soDemo').hidden = o.status === 'done' || o.status === 'cancelled' || o.status === 'awaiting_payment';
    document.getElementById('soDemoNext').textContent = 'Chuyển sang: ' + (S.LABEL[flow[Math.min(idx + 1, flow.length - 1)]] || '');
  }
  document.getElementById('soActions').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'cancel') {
      var ps0 = o.payment.status, tt = o.totals;
      var payText = ps0 === 'paid' && !o.payment.zeroTotal ? ' Số tiền ' + fmt(tt.total) + ' sẽ được hoàn về ' + o.payment.label + ' trong 1–3 ngày làm việc.' : ps0 === 'pending' ? ' Đơn chưa thanh toán nên bạn không bị trừ tiền.' : '';
      ui.confirm({ title: 'Hủy đơn ' + o.id + '?', text: (o.status === 'awaiting_payment' ? 'Đơn chưa gửi tới cửa hàng.' : 'Đơn chưa được xác nhận nên bạn có thể hủy miễn phí.') + payText + (tt.shopVoucher || tt.shipVoucher || tt.pointVoucher ? ' Voucher đã dùng sẽ được trả về ví.' : ''), confirmLabel: 'Hủy đơn', cancelLabel: 'Không' })
        .then(function (y) { if (!y) return; try { svc.cancelOrder(o.id, 'Khách hủy đơn', 'customer'); if (window.appToast) window.appToast.info('Đã hủy đơn'); } catch (er) { if (window.appToast) window.appToast.error(er.message); } render(); });
    }
    if (act === 'received') { svc.advance(o.id); if (window.appToast) window.appToast.success('Cảm ơn bạn! +' + o.totals.pointsEarned + ' điểm đã được cộng'); render(); }
    if (act === 'contact') { if (window.appToast) window.appToast.info('Hotline CSKH: 1900 0888 (8:00–22:00)'); }
    if (act === 'rebuy') { svc.reorder(o); location.href = './shop-cart.html'; }
  });
  document.getElementById('soDemoNext').addEventListener('click', function () { svc.advance(o.id); render(); });
  /* Lý do hủy theo ngữ cảnh: chỉ đơn đã giao cho vận chuyển mới có "không liên lạc được người nhận". */
  function shopCancelReason(ord) {
    if (ord.shipping.mode === 'pickup') return 'Cửa hàng hết hàng';
    if (ord.status === 'shipping' || ord.status === 'delivered') return 'Không liên lạc được người nhận';
    if (ord.status === 'confirmed') return 'Cửa hàng không thể chuẩn bị hàng';
    return 'Cửa hàng hết hàng';
  }
  document.getElementById('soDemoCancel').addEventListener('click', function () { var cur = S.getOrder(o.id) || o; svc.cancelOrder(o.id, shopCancelReason(cur), 'shop'); render(); });
  if (q.get('placed') && window.appToast) window.appToast.success('Đặt hàng thành công');
  render();
})();
