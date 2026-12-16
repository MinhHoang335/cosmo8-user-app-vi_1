/* Chi tiết & theo dõi đơn mỹ phẩm (kiểu Shopee): trạng thái, hành trình vận chuyển, địa chỉ, sản phẩm, thanh toán, hủy đơn, đã nhận hàng.
   v1.6: xác nhận nhận hàng (tự xác nhận sau 72 giờ, báo "Chưa nhận được hàng"), đổi/trả hàng (?rt=new tạo hồ sơ, ?rt=<mã> xem hồ sơ). */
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
  function dm(iso) { var d = new Date(iso); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' · ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function time(iso) { var d = new Date(iso); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
  function thumb(t, pid) { var pp = pid && S.product(pid); if (pp && pp.image) return '<span class="shop-thumb is-sm has-img"><img src="' + esc(pp.image) + '" alt=""></span>'; return '<span class="shop-thumb is-sm tint-' + esc(t || 'rose') + '"><span class="shop-thumb-shape is-bottle"></span></span>'; }

  function render() {
    o = S.getOrder(id);
    var pickup = o.shipping.mode === 'pickup';
    var flow = S.FLOW[o.shipping.mode];
    var head = document.getElementById('soHead');
    head.className = 'shop-status-head is-' + o.status;
    var tr = pickup && o.shipping.transfer;
    var detailText = function (st, h) {
      if (tr && st === 'preparing') return DETAIL.transfer;
      if (st === 'done' && !pickup) { var by = (h && h.by) || o.receivedBy; return by === 'auto' ? 'Tự động xác nhận đã nhận hàng (72 giờ sau khi giao)' : by === 'verified' ? 'CSKH đã xác minh giao hàng thành công' : 'Bạn đã xác nhận nhận được hàng'; }
      if (st === 'issue') return 'Bạn báo chưa nhận được hàng — tạm dừng tự xác nhận, CSKH đang xác minh';
      return DETAIL[st];
    };
    /* v2.1.0 — Figma "Chi tiết đơn hàng": tiêu đề trạng thái + mốc thời gian + mã đơn, nhãn ngành hàng. */
    var lastH = o.history[o.history.length - 1] || { at: o.createdAt };
    head.innerHTML = '<div class="c8-od-head-copy"><strong>' + esc(tr && o.status === 'preparing' ? 'Đang chuyển hàng' : S.LABEL[o.status]) + '</strong><span>' + esc((o.status === 'done' && !pickup ? 'Đã nhận ' : o.status === 'cancelled' ? 'Đã huỷ ' : 'Cập nhật ') + dm(lastH.at) + ' · #' + o.id) + '</span>' +
      (o.status === 'cancelled' ? '<span class="c8-od-head-note">Lý do: ' + esc(o.cancelReason || '') + '</span>' : o.status !== 'done' && o.shipping.eta ? '<span class="c8-od-head-note">' + esc(o.shipping.eta) + '</span>' : '') + '</div><span class="c8-od-cat">Mỹ phẩm</span>';
      (o.status !== 'cancelled' && o.status !== 'done' ? '<span class="shop-eta">' + esc(o.shipping.eta) + '</span>' : '') + '</div><span class="shop-status-icon">' + (o.status === 'cancelled' ? '✕' : o.status === 'done' || o.status === 'delivered' ? '✓' : pickup ? '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg>' : '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>') + '</span>';
    /* Thanh tiến trình kiểu Shopee */
    var idx = flow.indexOf(o.status);
    renderReceive();
    /* v2.1.0: tiến trình dọc (Figma) — mỗi bước: tên + "dd/mm · hh:mm · mô tả". */
    document.getElementById('soSteps').className = 'cafe-timeline c8-od-tl';
    document.getElementById('soSteps').innerHTML = flow.map(function (s, i) {
      if (o.status === 'cancelled') { var hh = o.history.filter(function (x) { return x.status === s; }).pop(); if (!hh) return ''; }
      var h = o.history.filter(function (x) { return x.status === s; }).pop();
      var cls = o.status === 'cancelled' ? ' is-done' : i < idx ? ' is-done' : i === idx ? ' is-current' : '';
      return '<div class="cafe-timeline-step' + cls + '"><span class="cafe-timeline-dot"></span><span class="cafe-timeline-label">' + esc(tr && s === 'preparing' ? 'Chuyển hàng' : S.LABEL[s]) + '<small>' + (h ? esc(dm(h.at)) + ' · ' : '') + esc(detailText(s, h) || '') + '</small></span></div>';
    }).join('') + (o.status === 'cancelled' ? '<div class="cafe-timeline-step is-current"><span class="cafe-timeline-dot"></span><span class="cafe-timeline-label">Đã huỷ<small>' + esc(dm((o.history.filter(function (x) { return x.status === 'cancelled'; }).pop() || lastH).at)) + ' · ' + esc(o.cancelReason || '') + '</small></span></div>' : '');
    /* Vận chuyển / nhận hàng */
    var ship = pickup
      ? '<div class="shop-info-row"><span>Nhận tại</span><strong>' + esc(o.shipping.storeName) + '</strong></div><div class="shop-info-row"><span>Địa chỉ</span><strong>' + esc(o.shipping.storeAddress) + '</strong></div>' + (o.status !== 'cancelled' ? '<div class="shop-pickup-code"><small>Mã nhận hàng</small><strong>' + esc(o.shipping.pickupCode) + '</strong><span>Đưa mã này tại quầy khi trạng thái là “Sẵn sàng nhận”.</span></div>' : '')
      : '<div class="c8-od-carrier"><svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg><span class="c8-od-carrier-copy"><strong>' + esc(({ 'Giao Hàng Nhanh': 'GHN', 'Giao Hàng Tiết Kiệm': 'GHTK' })[o.shipping.carrierName] || o.shipping.carrierName || 'Giao hàng') + ' · ' + (o.shipping.tracking ? 'Mã vận đơn ' + esc(o.shipping.tracking) : (o.status === 'cancelled' ? 'Chưa có mã vận đơn' : 'Chờ mã vận đơn')) + '</strong><span>' + esc(o.address.name + ' · ' + o.address.phone) + '</span></span>' + (o.shipping.tracking ? '<button type="button" class="c8-od-copy" data-copy="' + esc(o.shipping.tracking) + '">Sao chép</button>' : '') + '</div><p class="c8-od-addr">' + esc(o.address.line + ', ' + o.address.ward + ', ' + o.address.city) + '</p>';
    document.getElementById('soShip').innerHTML = ship;
    /* Hành trình (mới nhất trên cùng) */
    document.getElementById('soTimeline').innerHTML = o.history.slice().reverse().map(function (h, i) {
      return '<div class="shop-track' + (i === 0 ? ' is-latest' : '') + '"><span class="shop-track-time">' + time(h.at) + '</span><span class="shop-track-dot"></span><span class="shop-track-text">' + esc(h.status === 'cancelled' ? 'Đơn đã hủy — ' + (o.cancelReason || '') : detailText(h.status, h)) + '</span></div>';
    }).join('');
    /* Sản phẩm */
    document.getElementById('soItemsTitle').textContent = 'Sản phẩm (' + o.lines.reduce(function (n, l) { return n + l.qty; }, 0) + ')';
    document.getElementById('soTimeline').hidden = true;
    document.getElementById('soItems').innerHTML = o.lines.map(function (l) {
      return '<a class="shop-co-item" href="../products/product-detail.html?product=' + encodeURIComponent(l.productId) + '">' + thumb(l.tint, l.productId) + '<div class="shop-co-item-main"><strong>' + esc(l.name) + '</strong><span>' + (l.variantName ? esc(l.variantName) + ' · ' : '') + 'x' + l.qty + '</span></div><div class="shop-co-item-price"><span>' + fmt(l.unit) + '</span><span class="shop-muted">x' + l.qty + '</span></div></a>';
    }).join('');
    /* Thanh toán */
    var t = o.totals, ps = PAY[o.payment.status] || PAY.pending;
    /* v2.1.0 — Figma: Phương thức · trạng thái, Tạm tính, Giảm giá (gộp), Phí vận chuyển, Tổng. */
    var disc = (t.promos || []).reduce(function (n, p) { return n + p.amount; }, 0) + (t.shopVoucher ? t.shopVoucher.amount : 0) + (t.pointVoucher ? t.pointVoucher.amount : 0) + (t.pointsUsed ? t.pointsVnd : 0) + (t.shipVoucher ? t.shipVoucher.amount : 0);
    var bill = '<div class="co-bill-row"><span>Phương thức</span><strong>' + esc(String(o.payment.label || '').replace('Chuyển khoản ngân hàng (VietQR)', 'VietQR')) + ' · ' + ps[0] + '</strong></div>';
    bill += '<div class="co-bill-row"><span>Tạm tính</span><strong>' + fmt(t.subtotal) + '</strong></div>';
    if (disc) bill += '<div class="co-bill-row"><span>Giảm giá</span><strong>−' + fmt(disc) + '</strong></div>';
    bill += '<div class="co-bill-row"><span>Phí vận chuyển</span><strong>' + (pickup ? 'Miễn phí' : fmt(t.shippingFee)) + '</strong></div>';
    bill += '<div class="co-bill-row is-total"><span>Tổng</span><strong>' + fmt(t.total) + '</strong></div>';
    document.getElementById('soBill').innerHTML = bill;
    var extra = '';
    if (o.status === 'cancelled') extra = '<div class="st-cancel-note">' + (o.payment.status === 'refunding' ? 'Số tiền ' + fmt(t.total) + ' sẽ được hoàn về ' + esc(o.payment.label) + ' trong 1–3 ngày làm việc. ' : o.payment.status === 'failed' ? 'Đơn chưa thanh toán nên bạn không bị trừ tiền. ' : '') + esc(o.refundNote || '') + '</div>';
    else if (o.status === 'awaiting_payment') extra = '<div class="st-cancel-note">Đơn chưa gửi tới cửa hàng. Thanh toán trước ' + time(o.payment.expiresAt) + ', quá hạn đơn sẽ tự hủy và trả voucher.</div>';
    else if (o.status === 'done') { var claw = S.returnsFor(o.id).filter(function (r) { return r.status === 'refunded'; }).reduce(function (sum, r) { return sum + (r.settlement.pointsClaw || 0); }, 0); extra = '<div class="st-points">+' + t.pointsEarned + ' điểm đã được cộng vào tài khoản' + (claw ? ' · −' + claw + ' điểm trừ lại do hoàn tiền' : '') + '</div>'; }
    else extra = '<div class="co-points">Nhận ' + t.pointsEarned + ' điểm khi đơn hoàn thành</div>';
    document.getElementById('soExtra').innerHTML = extra;
    document.getElementById('soMeta').innerHTML = '<div class="co-bill-row"><span>Mã đơn hàng</span><strong>' + esc(o.id) + '</strong></div><div class="co-bill-row"><span>Thời gian đặt</span><strong>' + time(o.createdAt) + '</strong></div>' + (o.note ? '<div class="co-bill-row"><span>Lời nhắn</span><strong>' + esc(o.note) + '</strong></div>' : '') + (o.vatInvoice && window.vatInvoice ? window.vatInvoice.summaryHtml(o.vatInvoice) : '');
    document.getElementById('soMetaSec').hidden = !(o.note || o.vatInvoice);
    /* Hành động */
    var a = '';
    if (o.status === 'awaiting_payment') a += '<a class="btn btn-lg btn-primary" href="./shop-payment.html?order=' + encodeURIComponent(o.id) + '">Thanh toán tiếp · ' + fmt(t.total) + '</a>';
    if (o.status === 'placed' || o.status === 'awaiting_payment') a += '<button class="btn btn-lg btn-danger-soft" type="button" data-act="cancel">Hủy đơn</button>';
    var rs = S.receiveState(o), cr = S.canReturn(o);
    if (o.status === 'delivered') a += '<button class="btn btn-lg btn-primary" type="button" data-act="received">' + (rs && rs.issue ? 'Tôi đã nhận được hàng' : 'Đã nhận được hàng') + '</button>' + (rs && !rs.issue ? '<button class="btn btn-lg btn-secondary" type="button" data-act="notreceived">Chưa nhận được hàng</button>' : '<button class="btn btn-lg btn-secondary" type="button" data-act="contact">Liên hệ CSKH</button>');
    if (o.status === 'done' && !pickup) a += cr.ok ? '<a class="btn btn-lg btn-secondary" href="./shop-order.html?order=' + encodeURIComponent(o.id) + '&rt=new">' + (cr.qualityOnly ? 'Khiếu nại chất lượng' : 'Đổi/trả hàng') + '</a>' : cr.expired ? '<button class="btn btn-lg btn-secondary" type="button" data-act="contact">Khiếu nại CSKH</button>' : '';
    if (o.status === 'shipping' || o.status === 'confirmed') a += '<button class="btn btn-lg btn-secondary" type="button" data-act="contact">Liên hệ CSKH</button>';
    if (o.status === 'done' || o.status === 'cancelled') a += '<button class="btn btn-lg btn-primary" type="button" data-act="rebuy">Mua lại</button>';
    document.getElementById('soActions').innerHTML = a;
    var foot = document.getElementById('soFoot'); foot.hidden = !(o.status === 'done' && !pickup && cr.ok); foot.textContent = 'Đổi ý (còn seal, chưa dùng): gửi yêu cầu trong 15 ngày kể từ khi nhận hàng. Hàng lỗi, sai/thiếu, hết hạn hoặc kích ứng: vẫn tiếp nhận kể cả đã mở hoặc quá 15 ngày.';
    /* Mô phỏng: trạng thái đơn + mốc 72 giờ; thao tác đổi/trả chỉ hiện khi khách đã tạo hồ sơ. */
    var openRt = S.returnsFor(o.id).filter(function (r) { return S.RT_FINAL.indexOf(r.status) === -1; })[0];
    var extraDemo = '';
    if (o.status === 'delivered') extraDemo += '<button class="btn btn-sm btn-secondary" type="button" data-demo="shift">Tua nhanh 72 giờ</button>' + (rs && rs.issue ? '<button class="btn btn-sm btn-secondary" type="button" data-demo="verify">CSKH xác minh đã giao</button>' : '');
    if (o.status === 'done' && !pickup && rs && rs.open && cr.ok) extraDemo += '<button class="btn btn-sm btn-secondary" type="button" data-demo="shift15">Tua nhanh 15 ngày (hết hạn)</button>';
    if (openRt) extraDemo += '<span class="st-demo-label">Hồ sơ ' + esc(openRt.id) + ' · ' + esc(S.rtLabel(openRt)) + '</span>' + rtDemoOps(openRt);
    document.getElementById('soDemoExtra').innerHTML = extraDemo;
    document.getElementById('soDemoNext').hidden = document.getElementById('soDemoCancel').hidden = o.status === 'done';
    document.getElementById('soDemo').hidden = o.status === 'cancelled' || o.status === 'awaiting_payment' || (o.status === 'done' && !extraDemo);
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
    if (act === 'received') { svc.markReceived(o.id, 'customer'); if (window.appToast) window.appToast.success('Cảm ơn bạn! +' + o.totals.pointsEarned + ' điểm đã được cộng'); render(); }
    if (act === 'notreceived') {
      var rs0 = S.receiveState(o);
      ui.confirm({ title: 'Bạn chưa nhận được hàng?', text: 'Hãng vận chuyển báo đã giao lúc ' + S.vnTime(rs0.deliveredAt) + '. COSMO8 sẽ tạm dừng tự xác nhận và xác minh với đơn vị vận chuyển. Đổi/trả chỉ mở sau khi việc giao hàng được xác minh.', confirmLabel: 'Báo chưa nhận', cancelLabel: 'Không', danger: false })
        .then(function (y) { if (!y) return; try { svc.reportNotReceived(o.id); if (window.appToast) window.appToast.info('Đã ghi nhận, CSKH sẽ liên hệ bạn'); } catch (er) { if (window.appToast) window.appToast.error(er.message); } render(); });
    }
    if (act === 'contact') { if (window.appToast) window.appToast.info('Hotline CSKH: 1900 0888 (8:00–22:00)'); }
    if (act === 'rebuy') { svc.reorder(o); location.href = './shop-cart.html'; }
  });
  document.getElementById('soShip').addEventListener('click', function (e) { var c = e.target.closest('[data-copy]'); if (!c) return; try { navigator.clipboard.writeText(c.getAttribute('data-copy')); } catch (er) {} if (window.appToast) window.appToast.flash('Đã sao chép mã vận đơn', 'success'); });
  document.getElementById('soDemoNext').addEventListener('click', function () { svc.advance(o.id); render(); });
  document.getElementById('soDemoExtra').addEventListener('click', function (e) {
    var d = e.target.closest('[data-demo]'), r = e.target.closest('[data-rt-act]');
    if (d && d.getAttribute('data-demo') === 'shift') { svc.demoShift(o.id, 72); if (window.appToast) window.appToast.info('Đã tua nhanh 72 giờ'); }
    if (d && d.getAttribute('data-demo') === 'shift15') { svc.demoShift(o.id, 15 * 24); if (window.appToast) window.appToast.info('Đã tua nhanh 15 ngày'); }
    if (d && d.getAttribute('data-demo') === 'verify') svc.verifyDelivered(o.id);
    if (r) runRtAct(r.getAttribute('data-rt-act'), r.getAttribute('data-rt'));
    render();
  });
  /* Lý do hủy theo ngữ cảnh: chỉ đơn đã giao cho vận chuyển mới có "không liên lạc được người nhận". */
  function shopCancelReason(ord) {
    if (ord.shipping.mode === 'pickup') return 'Cửa hàng hết hàng';
    if (ord.status === 'shipping' || ord.status === 'delivered') return 'Không liên lạc được người nhận';
    if (ord.status === 'confirmed') return 'Cửa hàng không thể chuẩn bị hàng';
    return 'Cửa hàng hết hàng';
  }
  document.getElementById('soDemoCancel').addEventListener('click', function () { var cur = S.getOrder(o.id) || o; svc.cancelOrder(o.id, shopCancelReason(cur), 'shop'); render(); });
  /* Khung nhận hàng / hạn đổi/trả + danh sách hồ sơ. */
  function renderReceive() {
    var box = document.getElementById('soReceive'), rs = S.receiveState(o), h = '';
    if (rs && rs.pending && rs.issue) h = '<div class="rt-banner is-warn"><strong>Đang xác minh giao hàng</strong><span>Bạn báo chưa nhận được hàng lúc ' + esc(S.vnTime(rs.issue.at)) + ' (mã ' + esc(rs.issue.ticket) + '). Đã tạm dừng tự xác nhận; đổi/trả mở sau khi việc giao hàng được xác minh.</span></div>';
    else if (rs && rs.pending) h = '<div class="rt-banner"><strong>Kiểm tra hàng rồi bấm “Đã nhận được hàng”</strong><span>Nếu bạn không bấm, app tự xác nhận lúc ' + esc(S.vnTime(rs.autoAt)) + '. Đổi/trả mở sau khi đơn chuyển “Đã nhận hàng”.</span></div>';
    else if (rs && rs.received) {
      var cr = S.canReturn(o);
      h = rs.open ? '<div class="rt-banner c8-rt-open"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg><strong>Đổi/trả: gửi yêu cầu trước ' + esc(dm(rs.deadline)) + '</strong><span>' + (cr.ok ? 'Trả hàng/hoàn tiền (shipper lấy hoặc mang tới cửa hàng) hoặc đổi hàng tại cửa hàng.' : esc(cr.reason)) + '</span></div>'
        : '<div class="rt-banner is-muted"><strong>Đã hết hạn đổi/trả do đổi ý (' + esc(S.vnTime(rs.deadline)) + ')</strong><span>Sản phẩm lỗi, sai/thiếu, hết hạn tại thời điểm bán hoặc gây kích ứng: vẫn gửi được khiếu nại chất lượng trong app kể cả đã mở bao bì. Hỗ trợ thêm: CSKH ' + S.RT_POLICY.hotline + '.</span></div>';
    }
    box.innerHTML = h;
    var list = S.returnsFor(o.id);
    document.getElementById('soReturns').hidden = !list.length;
    document.getElementById('soReturnList').innerHTML = returnCards(list);
  }

  /* ══════════ v1.6 — Đổi / trả hàng (?rt=new: tạo hồ sơ · ?rt=<mã>: xem hồ sơ) ══════════ */
  var ICON_MINUS = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', ICON_PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  var IC_CAM = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  var IC_VIDEO = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg>';
  var RT_TONE = { refunded: 'is-ok', exchanged: 'is-ok', rejected: 'is-bad', cancelled: 'is-bad', refund_failed: 'is-bad' };
  var RT_TYPE = { refund: 'Trả hàng / Hoàn tiền', exchange: 'Đổi hàng tại cửa hàng' };
  var REJECT_REVIEW = 'Ảnh/video chưa thể hiện rõ tình trạng sản phẩm theo lý do đã chọn';
  var REJECT_INSPECT = 'Sản phẩm đã mở seal và có dấu hiệu sử dụng, không đúng mô tả "đổi ý — còn seal" trong yêu cầu';
  var rtView = document.getElementById('rtView');
  function rtTone(r) { return RT_TONE[r.status] || 'is-wait'; }
  function vt(iso) { return S.vnTime(iso); }
  function row(label, value, cls) { return '<div class="co-bill-row' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><strong>' + value + '</strong></div>'; }
  function qrSvg(seed) {
    var n = 25, cells = '', h = 0;
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }
    function finder(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#111"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#111"/>'; }
    for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) { var inF = (xx < 8 && yy < 8) || (xx > n - 9 && yy < 8) || (xx < 8 && yy > n - 9); if (!inF && rnd() > 0.52) cells += '<rect x="' + xx + '" y="' + yy + '" width="1" height="1"/>'; }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Mã QR hồ sơ"><g fill="#111">' + cells + '</g>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  }
  function itemsText(r) { return r.items.map(function (it) { return it.name + (it.variantName ? ' · ' + it.variantName : '') + ' ×' + it.qty; }).join(', '); }
  function returnCards(list) {
    return list.map(function (r) {
      return '<a class="rt-card" href="./shop-order.html?order=' + encodeURIComponent(o.id) + '&rt=' + encodeURIComponent(r.id) + '"><div class="rt-card-top"><strong>' + esc(r.id) + '</strong><span class="st-badge ' + rtTone(r) + '">' + esc(S.rtLabel(r)) + '</span></div><span>' + esc(RT_TYPE[r.type] + ' · ' + r.reasonLabel) + '</span><span class="shop-muted">' + esc(itemsText(r)) + '</span></a>';
    }).join('');
  }
  /* Bảng quyết toán: dùng cho màn tạo hồ sơ (dự kiến) và màn xem hồ sơ. */
  function settleHtml(s, refundTo, method, final) {
    if (!s) return '';
    var h = row('Tiền hàng trả (giá thực trả)', fmt(s.itemsValue));
    if (s.promoLoss) h += row('Khuyến mãi tự động không còn đủ điều kiện', '−' + fmt(s.promoLoss), 'is-discount');
    if (s.voucherClaw) h += row(s.voucherLost ? 'Voucher COSMO8 mất điều kiện' : 'Điều chỉnh voucher COSMO8', '−' + fmt(s.voucherClaw), 'is-discount');
    if (s.pointVoucherShare) h += row('Phần voucher đổi điểm đã dùng', '−' + fmt(s.pointVoucherShare), 'is-discount');
    if (s.pointsUsedShare) h += row('Phần điểm đã dùng (hoàn lại ' + s.pointsUsedBack + ' điểm)', '−' + fmt(s.pointsUsedShare), 'is-discount');
    if (s.originalShip) h += row('Hoàn phí giao ban đầu (lỗi từ COSMO8)', '+' + fmt(s.originalShip));
    h += row('Phí ship hoàn', s.returnShipFee ? '−' + fmt(s.returnShipFee) : method === 'courier' ? 'COSMO8 chịu' : 'Không có', s.returnShipFee ? 'is-discount' : '');
    h += row(final ? 'Tiền hoàn' : 'Tiền hoàn dự kiến', s.needsReview ? 'CSKH kiểm tra' : fmt(s.refund), 'is-total');
    if (refundTo) h += row('Nhận qua', esc(refundTo.label)) + row('Thời gian dự kiến', esc(refundTo.eta || S.refundEta(refundTo.kind)));
    if (s.pointsClaw) h += row('Điểm trừ lại', '−' + s.pointsClaw + ' điểm');
    var notes = [];
    if (s.voucherBack) notes.push('Phần hàng còn lại không đủ điều kiện voucher nên giá trị voucher được trừ khỏi tiền hoàn và voucher được trả về ví của bạn.');
    if (s.needsReview) notes.push('Khoản trừ voucher lớn hơn tiền hoàn, app không thu thêm tiền. Hồ sơ chuyển CSKH kiểm tra thủ công.');
    if (s.pointsClaw) notes.push('Điểm trừ theo tiền hàng thực hoàn (không tính phí ship), theo tỷ lệ tích của đơn gốc.' + (s.pointsOwed ? ' Bạn đã dùng một phần điểm nên ' + s.pointsOwed + ' điểm được ghi âm và cấn trừ vào lần tích sau.' : ''));
    return '<div class="co-bill">' + h + '</div>' + (notes.length ? '<div class="rt-note">' + notes.map(esc).join('<br>') + '</div>' : '');
  }

  /* ── Panel mô phỏng: chỉ có thao tác khi đã có hồ sơ ── */
  function rtDemoOps(r) {
    var b = function (act, label, danger) { return '<button class="btn btn-sm ' + (danger ? 'btn-danger-soft' : 'btn-secondary') + '" type="button" data-rt-act="' + act + '" data-rt="' + esc(r.id) + '">' + label + '</button>'; };
    switch (r.status) {
      case 'reviewing': return b('approve', 'Cửa hàng duyệt') + b('reject', 'Từ chối có lý do', 1);
      case 'approved_ship': return r.method === 'courier' ? b('pickedup', 'Shipper đã lấy hàng hoàn') : b('received', 'Cửa hàng đã nhận tại quầy');
      case 'in_transit': return b('received', 'Kho đã nhận hàng hoàn');
      case 'received': return b('pass', 'Kho kiểm tra đạt') + b('fail', 'Kiểm tra không đạt', 1);
      case 'inspecting': return r.inspection && r.inspection.ok ? b('refundsent', 'Đã gửi lệnh hoàn tiền') : b('pass', 'Kiểm tra đạt') + b('fail', 'Kiểm tra không đạt', 1);
      case 'refunding': return b('refundok', 'Hoàn tiền thành công') + b('refundfail', 'Hoàn tiền lỗi', 1);
      case 'refund_failed': return b('refundsent', 'Gửi lại lệnh hoàn tiền');
      case 'approved_visit': return (r.exchange && r.exchange.readyAt ? '' : b('ready', 'Hàng đổi đã sẵn sàng')) + b('arrived', 'Khách đã đến đổi');
      case 'exchanging': return b('exdone', 'Hoàn tất đổi tại quầy');
    }
    return '';
  }
  function runRtAct(act, rid) {
    var r = S.getReturn(rid); if (!r) return;
    var opened = r.reasonId !== 'change_mind';
    var acts = {
      approve: function () { svc.storeApprove(rid); },
      reject: function () { svc.storeReject(rid, REJECT_REVIEW); },
      pickedup: function () { svc.courierPickedUp(rid); },
      received: function () { svc.storeReceived(rid); },
      pass: function () { svc.inspect(rid, true, { seal: opened ? 'Đã mở để kiểm tra lỗi (có video mở hàng)' : 'Còn nguyên seal', qty: 'Đủ số lượng', accessories: 'Đủ hộp, phụ kiện, quà tặng', packaging: 'Đúng mô tả', summary: 'Đúng mô tả trong yêu cầu' }); },
      fail: function () { svc.inspect(rid, false, { seal: 'Đã mở, có dấu hiệu sử dụng', qty: 'Đủ số lượng', accessories: 'Thiếu quà tặng đi kèm', packaging: 'Hộp trầy xước', reason: REJECT_INSPECT, evidence: ['kiem-tra-1.jpg', 'kiem-tra-2.jpg'] }); },
      refundsent: function () { svc.refundSent(rid); },
      refundok: function () { svc.refundSucceeded(rid); },
      refundfail: function () { svc.refundFailed(rid); },
      ready: function () { svc.exchangeReady(rid); },
      arrived: function () { svc.customerArrived(rid); },
      exdone: function () { svc.exchangeDone(rid); }
    };
    try { acts[act](); } catch (er) { if (window.appToast) window.appToast.error(er.message); }
  }

  /* ── Xem hồ sơ ── */
  function statusSub(r) {
    switch (r.status) {
      case 'reviewing': return 'Cửa hàng đang kiểm tra lý do, điều kiện và ảnh/video bạn gửi.';
      case 'approved_ship': return r.method === 'courier' ? 'Shipper sẽ tới lấy hàng ' + r.pickup.date + ' · ' + r.pickup.slot + '. Đóng gói kèm phiếu ghi mã ' + r.id + '.' : 'Mang hàng tới ' + r.store.name + ' và đưa mã bên dưới cho nhân viên.';
      case 'in_transit': return 'Hàng hoàn đang trên đường về kho · ' + (r.tracking || '');
      case 'received': return 'Cửa hàng đã nhận hàng, chờ kiểm tra.';
      case 'inspecting': return r.inspection && r.inspection.ok ? 'Kiểm tra đạt. Đang chuẩn bị lệnh hoàn tiền.' : 'Đang kiểm tra seal, số lượng, phụ kiện và bao bì.';
      case 'refunding': return 'Đã gửi lệnh hoàn tiền tới ' + r.refundTo.label + ' · ' + r.refundTo.eta + '.';
      case 'refunded': return fmt(r.settlement.refund) + ' đã về ' + r.refundTo.label + '.';
      case 'refund_failed': return 'Cổng/ngân hàng báo lỗi. CSKH đang xử lý và sẽ liên hệ bạn, hồ sơ chưa được tính là hoàn tiền thành công.';
      case 'approved_visit': return (r.exchange.readyAt ? 'Hàng đổi đã sẵn sàng. ' : 'Hàng đổi đang được giữ. ') + 'Hẹn bạn ' + r.visit.date + ' · ' + r.visit.slot + ' tại ' + r.store.name + '.';
      case 'exchanging': return 'Đang đổi hàng tại quầy.';
      case 'exchanged': return 'Đã đổi sang ' + r.exchange.name + (r.exchange.variantName ? ' · ' + r.exchange.variantName : '') + '.';
      case 'rejected': return 'Lý do: ' + r.rejectReason;
      case 'cancelled': return 'Bạn đã hủy yêu cầu này.';
    }
    return '';
  }
  function renderRtRecord(r) {
    var showCode = (r.method === 'store' || r.type === 'exchange') && S.RT_FINAL.indexOf(r.status) === -1 && ['inspecting', 'exchanging', 'received', 'refunding', 'refund_failed'].indexOf(r.status) === -1;
    /* v2.1.0 — Figma "Hồ sơ đổi/trả": thẻ trạng thái xám + nhãn loại, tiến trình dọc theo kế hoạch xử lý. */
    var final = r.status === 'refunded' || r.status === 'exchanged';
    var h = (q.get('created') === '1' ? '<div class="c8-rt-sent"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>Đã gửi yêu cầu đổi/trả · COSMO8 xác nhận tiếp nhận trong tối đa ' + S.RT_POLICY.ackWorkDays + ' ngày làm việc</div>' : '') +
      '<section class="shop-status-head rt-head c8-rt-head ' + rtTone(r) + '"><div class="c8-od-head-copy"><strong>' + esc(S.rtLabel(r)) + '</strong><span>' + esc(r.status === 'refunded' ? fmt(r.settlement.refund) + ' đã về ' + r.refundTo.label + ' lúc ' + dm((r.history.filter(function (x) { return x.status === 'refunded'; }).pop() || {}).at || r.updatedAt || r.createdAt) + '.' : statusSub(r)) + '</span></div><span class="c8-od-cat">' + (r.type === 'exchange' ? 'Đổi hàng' : 'Trả hàng') + '</span></section>';
    if (showCode) h += '<div class="shop-pickup-code rt-code"><small>Mã hồ sơ</small><div class="pay-qr">' + qrSvg(r.id) + '</div><strong>' + esc(r.id) + '</strong><span>Nhân viên quét mã này tại ' + esc(r.store.name) + ' để đối chiếu.</span></div>';
    /* Thông tin yêu cầu */
    var secInfo = '<section class="co-section"><div class="co-head"><h2 class="co-title">Thông tin yêu cầu</h2></div><div class="co-bill">' +
      row('Mã hồ sơ', esc(r.id)) + row('Đơn gốc', '<a href="./shop-order.html?order=' + encodeURIComponent(r.orderId) + '">#' + esc(r.orderId) + '</a>') + row('Loại yêu cầu', esc(RT_TYPE[r.type])) + row('Lý do', esc(r.reasonLabel)) +
      row('Gửi lúc', esc(dm(r.createdAt))) + (r.qualityClaim ? row('Loại hồ sơ', 'Khiếu nại chất lượng/an toàn') : row('Hạn gửi yêu cầu', esc(dm(r.deadline)))) + (r.note ? row('Mô tả', esc(r.note)) : '') + '</div>' +
      '<div class="rt-evidence">' + r.evidence.map(function (f) { return '<figure class="rt-ev">' + (f.thumb ? '<img src="' + f.thumb + '" alt="">' : '<span class="rt-ev-ic">' + (/video/.test(f.type) ? IC_VIDEO : IC_CAM) + '</span>') + '<figcaption>' + esc(f.name) + '<br><small>' + esc(vt(f.uploadedAt)) + '</small></figcaption></figure>'; }).join('') + '</div></section>';
    /* Sản phẩm */
    var secItems = '<section class="co-section"><div class="co-head"><h2 class="co-title">Sản phẩm ' + (r.type === 'exchange' ? 'đổi' : 'trả') + '</h2></div>' + r.items.map(function (it) {
      return '<div class="shop-co-item">' + thumb(it.tint, it.productId) + '<div class="shop-co-item-main"><strong>' + esc(it.name) + '</strong><span>' + (it.variantName ? esc(it.variantName) + ' · ' : '') + 'x' + it.qty + '</span></div><div class="shop-co-item-price"><span>' + fmt(it.unit * it.qty) + '</span></div></div>';
    }).join('') + (r.exchange ? '<div class="rt-swap">Đổi sang <strong>' + esc(r.exchange.name + (r.exchange.variantName ? ' · ' + r.exchange.variantName : '')) + '</strong> · ' + fmt(r.exchange.unit) + '</div>' : '') + '</section>';
    /* Cách gửi / lịch hẹn */
    var how = '';
    if (r.type === 'exchange') how = row('Chi nhánh', esc(r.store.name)) + row('Địa chỉ', esc(r.store.address)) + row('Giờ mở cửa', esc(String(r.store.hours || '').replace(' daily', ' hằng ngày'))) + row('Lịch hẹn', esc(r.visit.date + ' · ' + r.visit.slot)) + (r.exchange.reservedAt ? row('Giữ hàng', 'Từ ' + esc(vt(r.exchange.reservedAt))) : '');
    else if (r.method === 'courier') how = row('Cách gửi', 'Shipper đến lấy tận nơi') + row('Địa chỉ lấy', esc(r.pickup.address.name + ' · ' + r.pickup.address.line + ', ' + r.pickup.address.ward)) + row('Lịch lấy', esc(r.pickup.date + ' · ' + r.pickup.slot)) + row('Mã vận đơn hoàn', r.tracking ? esc(r.tracking) : '<span class="shop-muted">Có khi shipper lấy hàng</span>');
    else how = row('Cách gửi', 'Mang đến cửa hàng') + row('Chi nhánh', esc(r.store.name)) + row('Địa chỉ', esc(r.store.address)) + row('Giờ mở cửa', esc(String(r.store.hours || '').replace(' daily', ' hằng ngày')));
    var secHow = '<section class="co-section"><div class="co-head"><h2 class="co-title">' + (r.type === 'exchange' ? 'Lịch đổi tại cửa hàng' : 'Gửi hàng hoàn') + '</h2></div><div class="co-bill">' + how + '</div></section>';
    /* Quyết toán */
    var secSettle = '';
    if (r.type === 'refund') secSettle = '<section class="co-section"><div class="co-head"><h2 class="co-title">Quyết toán hoàn tiền</h2></div>' + settleHtml(r.settlement, r.refundTo, r.method, r.status === 'refunded') + (r.refundTo && r.refundTo.bank ? '<div class="rt-note">Tài khoản ' + esc(r.refundTo.bank.holder) + ' · ' + esc(r.refundTo.bank.bankName) + ' ••' + esc(r.refundTo.bank.account.slice(-4)) + ' — đã xác minh ' + esc(vt(r.refundTo.bank.verifiedAt)) + '.</div>' : '') + '</section>';
    else secSettle = '<section class="co-section"><div class="co-head"><h2 class="co-title">Chênh lệch giá</h2></div><div class="co-bill">' + row('Giá đã trả', fmt(r.items[0].unit * r.items[0].qty)) + row('Giá hàng đổi', fmt(r.exchange.unit * r.items[0].qty)) +
      row(r.exchange.diff > 0 ? 'Bạn trả thêm tại quầy' : r.exchange.diff < 0 ? 'COSMO8 hoàn phần chênh' : 'Chênh lệch', r.exchange.diff ? fmt(Math.abs(r.exchange.diff)) : 'Đổi ngang giá', 'is-total') + (r.exchange.diff < 0 && r.refundTo ? row('Nhận qua', esc(r.refundTo.label)) : '') + '</div></section>';
    /* Kết quả kiểm tra */
    var secInsp = '';
    if (r.inspection) secInsp = '<section class="co-section"><div class="co-head"><h2 class="co-title">Kết quả kiểm tra</h2></div><div class="co-bill">' + row('Tình trạng seal', esc(r.inspection.seal || '')) + row('Số lượng', esc(r.inspection.qty || '')) + row('Phụ kiện / quà tặng', esc(r.inspection.accessories || '')) + row('Bao bì', esc(r.inspection.packaging || '')) +
      row('Kết luận', '<span class="st-badge ' + (r.inspection.ok ? 'is-ok">Đạt' : 'is-bad">Không đạt') + '</span>') + row('Thời điểm', esc(dm(r.inspection.at))) + (r.inspection.evidence ? row('Ảnh kiểm tra lưu hồ sơ', r.inspection.evidence.length + ' tệp') : '') + '</div></section>';
    /* Tiến trình (kế hoạch xử lý; bước đã qua có giờ) */
    function hAt(sts) { var x = r.history.filter(function (y) { return sts.indexOf(y.status) !== -1; }).pop(); return x ? x.at : null; }
    var rkTo = r.refundTo ? r.refundTo.label + ' · ' + (r.refundTo.eta || S.refundEta(r.refundTo.kind)) : '';
    var PLAN = r.type === 'exchange' ? [
      [['reviewing'], 'Đã gửi yêu cầu', 'Đã gửi yêu cầu', ''],
      [['approved_visit'], 'Cửa hàng duyệt', 'Cửa hàng đã duyệt', 'Đang kiểm tra ảnh/video và điều kiện đổi'],
      [['exchanging'], 'Đến cửa hàng đổi', 'Đã đến cửa hàng', r.visit ? r.visit.date + ' · ' + r.visit.slot + ' · ' + r.store.name : ''],
      [['exchanged'], 'Đổi hàng', 'Đã đổi hàng', r.exchange ? r.exchange.name : '']
    ] : [
      [['reviewing'], 'Đã gửi yêu cầu', 'Đã gửi yêu cầu', ''],
      [['approved_ship'], 'Cửa hàng duyệt', 'Cửa hàng đã duyệt', 'Đang kiểm tra ảnh/video và điều kiện đổi/trả'],
      r.method === 'courier' ? [['in_transit'], 'Shipper lấy hàng hoàn', 'Shipper đã lấy hàng hoàn', r.pickup ? r.pickup.date + ' · ' + r.pickup.slot : ''] : [['received'], 'Mang hàng tới cửa hàng', 'Cửa hàng đã nhận hàng', r.store ? r.store.name : ''],
      [['inspecting'], 'Kiểm tra hàng hoàn', r.inspection && !r.inspection.ok ? 'Kiểm tra không đạt' : 'Kiểm tra đạt', ''],
      [['refunded'], 'Hoàn tiền', 'Đã hoàn tiền', rkTo]
    ];
    var curI = PLAN.length; PLAN.forEach(function (st, k) { if (curI === PLAN.length && !hAt(st[0]) && k > 0) curI = k; });
    if (r.status === 'reviewing') curI = 1;
    var stopped = r.status === 'rejected' || r.status === 'cancelled';
    var tlSteps = PLAN.map(function (st, k) {
      var at = hAt(st[0]); if (k === 0) at = r.createdAt;
      if (k === 3 && r.type === 'refund' && r.inspection) at = r.inspection.at;
      var done = k < curI && (!!at || k === 0), cur = !stopped && k === curI;
      if (stopped && !done) return '';
      var sub = done ? dm(at) + (st[0][0] === 'in_transit' && r.tracking ? ' · Mã vận đơn hoàn ' + r.tracking : st[0][0] === 'refunded' && r.refundTo ? ' · ' + r.refundTo.label : '') : st[3];
      return '<div class="cafe-timeline-step' + (done ? ' is-done' : cur ? ' is-current' : '') + '"><span class="cafe-timeline-dot"></span><span class="cafe-timeline-label">' + esc(done ? st[2] : st[1]) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></div>';
    }).join('') + (stopped ? '<div class="cafe-timeline-step is-current"><span class="cafe-timeline-dot"></span><span class="cafe-timeline-label">' + esc(S.rtLabel(r)) + '<small>' + esc(dm(hAt([r.status]) || r.createdAt)) + '</small></span></div>' : '');
    var secTl = '<section class="co-section"><div class="co-head"><h2 class="co-title">Tiến trình hồ sơ</h2></div><div class="cafe-timeline c8-od-tl c8-rt-tl">' + tlSteps + '</div></section>';
    h += secTl + secInsp + (final ? secSettle + secItems : secInfo + secItems + secHow + secSettle);
    /* Ghi chú theo trạng thái */
    if (r.status === 'rejected' && r.rejectStage === 'inspection') h += '<div class="st-cancel-note">COSMO8 từ chối hoàn tiền vì hàng hoàn không đúng mô tả. Ảnh/video kiểm tra được lưu trong hồ sơ. ' + (r.failChoice ? (r.failChoice.choice === 'take_back' ? 'Bạn đã chọn nhận lại hàng, cửa hàng sẽ liên hệ giao trả.' : 'Khiếu nại đã chuyển CSKH (' + S.RT_POLICY.hotline + '), bạn sẽ được phản hồi trong tối đa ' + S.RT_POLICY.ackWorkDays + ' ngày làm việc.') : 'Bạn chọn nhận lại hàng hoặc gửi khiếu nại.') + '</div>';
    else if (r.status === 'rejected') h += '<div class="st-cancel-note">Nếu chưa đồng ý, bạn có thể khiếu nại qua CSKH ' + S.RT_POLICY.hotline + ' (8:00–22:00).</div>';
    var a = '';
    if (r.status === 'rejected' && r.rejectStage === 'inspection' && !r.failChoice) a += '<button class="btn btn-lg btn-secondary" type="button" data-rta="takeback">Nhận lại hàng</button><button class="btn btn-lg btn-primary" type="button" data-rta="complain">Khiếu nại CSKH</button>';
    var cc = S.canCancelReturn(r);
    if (cc.ok) a += '<button class="btn btn-lg btn-secondary" type="button" data-rta="cancel">Huỷ yêu cầu</button>';
    /* v2.0.4: nói rõ còn hủy tới khi nào / vì sao không hủy được nữa */
    if (cc.ok) h += '<p class="rt-hint rt-cancel-hint">Bạn có thể hủy yêu cầu ' + esc(cc.until) + '.</p>';
    else if (['in_transit', 'received', 'inspecting', 'exchanging'].indexOf(r.status) !== -1) h += '<p class="rt-hint rt-cancel-hint">' + esc(cc.reason) + '</p>';
    if (!a) a = '<button class="btn btn-lg btn-secondary" type="button" data-rta="contact">Liên hệ CSKH</button>';
    h += '<div class="shop-actions">' + a + '</div>';
    var ops = rtDemoOps(r);
    if (ops) h += '<details class="st-demo" open><summary>Mô phỏng cửa hàng / kho / vận chuyển (demo)</summary><div class="st-demo-grid">' + ops + '</div></details>';
    rtView.innerHTML = h;
    calm();
  }
  /* Hiệu ứng fx-rise chỉ chạy lần đầu; các lần vẽ lại sau thao tác không nhấp nháy. */
  function calm() { if (!rtView.classList.contains('rt-static')) setTimeout(function () { rtView.classList.add('rt-static'); }, 900); }
  rtView.addEventListener('click', function (e) {
    var d = e.target.closest('[data-rt-act]');
    if (d) { runRtAct(d.getAttribute('data-rt-act'), d.getAttribute('data-rt')); renderRt(); return; }
    var b = e.target.closest('[data-rta]'); if (!b) return;
    var act = b.getAttribute('data-rta'), r = S.getReturn(q.get('rt'));
    if (act === 'contact') { if (window.appToast) window.appToast.info('Hotline CSKH: ' + S.RT_POLICY.hotline + ' (8:00–22:00)'); return; }
    if (act === 'takeback' || act === 'complain') { svc.returnFailChoice(r.id, act === 'takeback' ? 'take_back' : 'complain'); if (window.appToast) window.appToast.info(act === 'takeback' ? 'Cửa hàng sẽ liên hệ giao trả hàng' : 'Đã gửi khiếu nại tới CSKH'); renderRt(); return; }
    if (act === 'cancel') ui.confirm({ title: 'Huỷ yêu cầu ' + r.id + '?', text: (r.type === 'exchange' && r.exchange && r.exchange.reservedAt ? 'Sản phẩm cửa hàng đang giữ để đổi sẽ được trả lại. ' : r.pickup ? 'Lịch shipper lấy hàng sẽ được huỷ. ' : '') + 'Bạn vẫn gửi được yêu cầu mới nếu còn trong hạn đổi/trả (' + dm(r.deadline) + ').', confirmLabel: 'Hủy yêu cầu', cancelLabel: 'Không' }).then(function (y) { if (!y) return; try { svc.cancelReturn(r.id); } catch (er) { if (window.appToast) window.appToast.error(er.message); } renderRt(); });
  });

  /* ── Tạo hồ sơ ── */
  var F = { items: {}, type: '', reasonId: '', evidence: [], ack: false, method: '', pickupDate: '', pickupSlot: '', storeId: '', visitDate: '', visitSlot: '', exVariant: null, refundKind: '', bank: { bankName: '', account: '', holder: '' }, note: '' };
  var BANKS = ['Vietcombank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'BIDV', 'VietinBank', 'TPBank'];
  function picks() { return Object.keys(F.items).map(function (k) { return { idx: +k, qty: F.items[k] }; }).filter(function (p) { return p.qty > 0; }); }
  function chip(attr, val, label, on, disabled) { return '<button type="button" class="chip' + (on ? ' active' : '') + '" ' + attr + '="' + esc(val) + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button>'; }
  /* v2.1.0 — Figma: tuỳ chọn có icon Lucide 24 cho cách gửi / nhận tiền hoàn. */
  var OPT_IC = { 'data-method:courier': '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>', 'data-method:store': '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4M2 7h20M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>', 'data-rkind:bank': '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>', 'data-rkind:original': '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>', 'data-rkind:credit': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>' };
  function opt(attr, val, title, sub, on, disabled) { var ic = OPT_IC[attr + ':' + val]; return '<button type="button" class="pm-option rt-opt' + (on ? ' is-selected' : '') + '" ' + attr + '="' + esc(val) + '"' + (disabled ? ' disabled' : '') + '><span class="co-radio"></span>' + (ic ? '<svg class="rt-opt-ic" viewBox="0 0 24 24">' + ic + '</svg>' : '') + '<span class="rt-opt-copy"><strong>' + title + '</strong>' + (sub ? '<span>' + sub + '</span>' : '') + '</span></button>'; }
  function exLine() { var p = picks(); return p.length === 1 ? o.lines[p[0].idx] : null; }
  function formErrors() {
    var e = [], reason = S.RT_REASONS.find(function (x) { return x.id === F.reasonId; });
    if (!picks().length) e.push('Chọn sản phẩm');
    if (!F.type) e.push('Chọn loại yêu cầu');
    if (!reason) e.push('Chọn lý do');
    if (reason && !reason.fault && S.canReturn(o).qualityOnly) e.push('Quá 15 ngày chỉ nhận lý do lỗi/chất lượng');
    if (reason && reason.id === 'change_mind' && !F.ack) e.push('Xác nhận điều kiện hàng đổi ý');
    if (!F.evidence.length) e.push('Thêm ít nhất 1 ảnh');
    else S.evidenceErrors(F.evidence, F.reasonId).forEach(function (m) { e.push(m.replace(/\.$/, '')); });
    if (F.type === 'refund') {
      if (!F.method) e.push('Chọn cách gửi hàng');
      if (F.method === 'courier' && (!F.pickupDate || !F.pickupSlot)) e.push('Chọn lịch shipper lấy hàng');
      if (F.method === 'store' && !F.storeId) e.push('Chọn chi nhánh');
      if (!F.refundKind) e.push('Chọn cách nhận tiền');
      if (F.refundKind === 'bank' && (!F.bank.bankName || !/^\d{6,19}$/.test(F.bank.account.replace(/\s/g, '')) || !F.bank.holder.trim())) e.push('Nhập tài khoản nhận tiền');
    }
    if (F.type === 'exchange') {
      if (picks().length !== 1) e.push('Đổi hàng: chọn đúng 1 sản phẩm');
      if (!F.storeId) e.push('Chọn chi nhánh còn hàng');
      if (!F.visitDate || !F.visitSlot) e.push('Chọn lịch tới cửa hàng');
    }
    return e;
  }
  /* v2.0.3 — Đọc tệp bằng chứng: ảnh JPG/PNG được nén về cạnh dài 1920px (JPEG 0,85) trước khi gửi;
     HEIC trình duyệt không giải mã được → giữ nguyên (production nén ở app). Video: đọc thời lượng để chặn quá 60 giây;
     nén 720p làm ở bước tải lên thật (bản demo chỉ kiểm tra). */
  function makeThumb(file) {
    return new Promise(function (resolve) {
      var kind = S.evKind(file);
      var meta = { name: file.name, type: file.type || '', size: file.size, originalSize: file.size, uploadedAt: new Date().toISOString(), thumb: null, duration: null };
      if (kind === 'video') {
        var v = document.createElement('video'), url = URL.createObjectURL(file), done = false;
        var fin = function () { if (done) return; done = true; URL.revokeObjectURL(url); resolve(meta); };
        v.preload = 'metadata'; v.onloadedmetadata = function () { if (isFinite(v.duration)) meta.duration = Math.round(v.duration); fin(); }; v.onerror = fin; setTimeout(fin, 4000);
        v.src = url; return;
      }
      if (kind !== 'image' || /\.hei[cf]$/i.test(file.name) || /hei[cf]/.test(file.type)) { resolve(meta); return; }
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var c = document.createElement('canvas'), k = 120 / Math.max(img.width, img.height);
            c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); meta.thumb = c.toDataURL('image/jpeg', 0.7);
            var z = Math.min(1, S.RT_EVIDENCE.imageMaxEdge / Math.max(img.width, img.height));
            var big = document.createElement('canvas'); big.width = Math.round(img.width * z); big.height = Math.round(img.height * z);
            big.getContext('2d').drawImage(img, 0, 0, big.width, big.height);
            var b64 = big.toDataURL('image/jpeg', 0.85), out = Math.round((b64.length - b64.indexOf(',') - 1) * 3 / 4);
            if (out < meta.size) { meta.size = out; meta.compressed = true; }
          } catch (e) {}
          resolve(meta);
        };
        img.onerror = function () { resolve(meta); };
        img.src = rd.result;
      };
      rd.onerror = function () { resolve(meta); };
      rd.readAsDataURL(file);
    });
  }
  function mb(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB'; }
  /* Nhận tệp mới: lọc từng tệp theo định dạng / dung lượng / số lượng / thời lượng / tổng; tệp bị loại có thông báo cụ thể. */
  function acceptFiles(raw) {
    var R = S.RT_EVIDENCE, msgs = [];
    Promise.all(raw.map(makeThumb)).then(function (list) {
      list.forEach(function (f) {
        var kind = S.evKind(f), imgs = evCount('image'), vids = evCount('video');
        var total = F.evidence.reduce(function (n, x) { return n + x.size; }, 0);
        if (/^bad/.test(kind)) { msgs.push(f.name + ': chỉ nhận ảnh JPG, PNG, HEIC hoặc video MP4, MOV'); return; }
        if (kind === 'image' && f.originalSize > R.maxImageBytes) { msgs.push(f.name + ': ảnh vượt 10 MB'); return; }
        if (kind === 'image' && imgs >= R.maxImages) { msgs.push('Tối đa ' + R.maxImages + ' ảnh'); return; }
        if (kind === 'video' && vids >= R.maxVideos) { msgs.push('Tối đa ' + R.maxVideos + ' video'); return; }
        if (kind === 'video' && f.size > R.maxVideoBytes) { msgs.push(f.name + ': video vượt 50 MB'); return; }
        if (kind === 'video' && f.duration > R.maxVideoSec) { msgs.push(f.name + ': video dài hơn 60 giây — vui lòng cắt ngắn'); return; }
        if (total + f.size > R.maxTotalBytes) { msgs.push('Tổng dung lượng vượt 100 MB'); return; }
        F.evidence.push(f);
      });
      if (msgs.length && window.appToast) window.appToast.error(msgs[0] + (msgs.length > 1 ? ' (và ' + (msgs.length - 1) + ' tệp khác)' : ''));
      renderForm();
    });
  }
  function evCount(k) { return F.evidence.filter(function (f) { return S.evKind(f) === k; }).length; }
  function summaryHtml() {
    var p = picks(), cr = S.canReturn(o);
    var h = '<div class="co-bill">' + row('Sản phẩm', p.length ? esc(p.map(function (x) { return o.lines[x.idx].name + ' ×' + x.qty; }).join(', ')) : '—') + row('Loại yêu cầu', F.type ? RT_TYPE[F.type] : '—') +
      row('Lý do', F.reasonId ? esc(S.RT_REASONS.find(function (x) { return x.id === F.reasonId; }).label) : '—') + row('Bằng chứng', F.evidence.length ? F.evidence.length + ' tệp' : '<span class="shop-bad">Chưa có</span>');
    if (F.type === 'exchange') {
      var l = exLine(), st = S.stores().find(function (s) { return s.id === F.storeId; });
      h += row('Chi nhánh', st ? esc(st.name) : '—') + row('Lịch hẹn', F.visitDate && F.visitSlot ? esc(F.visitDate + ' · ' + F.visitSlot) : '—');
      if (l && p.length === 1) { var pr = S.product(l.productId), vid = F.exVariant != null ? F.exVariant : l.variantId, nu = pr ? S.salePrice(pr, vid).sale : l.unit, diff = (nu - l.unit) * p[0].qty; h += row(diff > 0 ? 'Trả thêm tại quầy' : diff < 0 ? 'Hoàn phần chênh' : 'Chênh lệch', diff ? fmt(Math.abs(diff)) : 'Đổi ngang giá', 'is-total'); }
      h += (cr.qualityOnly ? row('Loại hồ sơ', 'Khiếu nại chất lượng/an toàn') : row('Hạn gửi yêu cầu', esc(vt(cr.deadline || '')))) + '</div>';
      return h;
    }
    h += row('Cách gửi', F.method === 'courier' ? 'Shipper lấy · ' + esc((F.pickupDate || '…') + ' ' + (F.pickupSlot || '')) : F.method === 'store' ? 'Mang tới cửa hàng' : '—') + (cr.qualityOnly ? row('Loại hồ sơ', 'Khiếu nại chất lượng/an toàn') : row('Hạn gửi yêu cầu', esc(cr.deadline ? vt(cr.deadline) : ''))) + '</div>';
    if (F.type === 'refund' && p.length) {
      var s = S.settle(o, p, { type: 'refund', reasonId: F.reasonId, method: F.method });
      var ro = S.refundOptions(o).find(function (x) { return x.kind === F.refundKind; });
      h += '<div class="co-sub">Tiền hoàn dự kiến</div>' + settleHtml(s, ro ? { kind: ro.kind, label: ro.label } : null, F.method, false);
    }
    return h;
  }
  /* v2.1.0 — Figma "Thêm ảnh / video": chụp ảnh · quay video lúc mở hộp · chọn từ thư viện. */
  var evSheet = null;
  function openEvSheet() {
    var leftI = S.RT_EVIDENCE.maxImages - evCount('image'), leftV = S.RT_EVIDENCE.maxVideos - evCount('video');
    if (!evSheet) {
      evSheet = document.createElement('div'); evSheet.className = 'sheet c8-ev-sheet'; evSheet.setAttribute('aria-hidden', 'true'); evSheet.setAttribute('inert', '');
      document.querySelector('.device').appendChild(evSheet);
      evSheet.addEventListener('click', function (e) {
        var b = e.target.closest('[data-evs]'); if (!b) return;
        var k = b.getAttribute('data-evs'); ui.closeSheet(evSheet); if (k === 'close' || b.disabled) return;
        var caps = rtView.querySelectorAll('[data-ev-cap]'), lib = rtView.querySelector('[data-ev-input]');
        var inp = k === 'photo' ? caps[0] : k === 'video' ? caps[1] : lib; if (inp) inp.click();
      });
    }
    var ICS = { photo: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>', video: '<path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.94a.5.5 0 0 0-.78-.42L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/>', lib: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>' };
    function it(k, t, sub, dis) { return '<button type="button" class="c8-ev-opt" data-evs="' + k + '"' + (dis ? ' disabled' : '') + '><span class="c8-ev-ic"><svg viewBox="0 0 24 24">' + ICS[k] + '</svg></span><span><strong>' + t + '</strong><span>' + sub + '</span></span></button>'; }
    evSheet.innerHTML = '<div class="sheet-handle"></div><h2 class="c8-ev-title">Thêm ảnh / video</h2><p class="c8-ev-sub">Còn thêm được ' + leftI + ' ảnh và ' + leftV + ' video</p>' +
      it('photo', 'Chụp ảnh', 'JPG, HEIC · tối đa 10 MB/ảnh', leftI <= 0) + it('video', 'Quay video lúc mở hộp', 'MP4, MOV · tối đa 60 giây, 50 MB', leftV <= 0) + it('lib', 'Chọn từ thư viện', 'Chọn nhiều ảnh cùng lúc', leftI <= 0 && leftV <= 0) +
      '<button type="button" class="c8-ev-cancel" data-evs="close">Huỷ</button>';
    ui.openSheet(evSheet);
  }
  function renderForm() {
    var cr = S.canReturn(o);
    if (!cr.ok) { rtView.innerHTML = '<div class="st-cancel-note">' + esc(cr.reason) + '</div><div class="shop-actions"><a class="btn btn-lg btn-secondary" href="./shop-order.html?order=' + encodeURIComponent(o.id) + '">Về đơn hàng</a></div>'; return; }
    var top = rtView.scrollTop;
    var lines = S.returnableLines(o), reason = S.RT_REASONS.find(function (x) { return x.id === F.reasonId; });
    var h = '<div class="rt-deadline"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>' + (cr.qualityOnly ? 'Đã quá 15 ngày kể từ khi nhận hàng: chỉ tiếp nhận <strong>khiếu nại chất lượng/an toàn</strong> (lỗi, sai/thiếu, hết hạn tại thời điểm bán, kích ứng).' : 'Gửi yêu cầu trước <strong>' + esc(dm(cr.deadline)) + '</strong>. Vận chuyển và kiểm tra có thể hoàn tất sau mốc này.') + '</span></div>';
    /* 1. Sản phẩm */
    h += '<section class="co-section"><div class="co-head"><h2 class="co-title">1. Sản phẩm muốn đổi/trả</h2></div>' + lines.map(function (x) {
      var q0 = F.items[x.idx] || 0, l = x.line;
      return '<div class="rt-pick' + (q0 ? ' is-on' : '') + (x.max ? '' : ' is-off') + '"><label class="shop-check"><input type="checkbox" data-pick="' + x.idx + '"' + (q0 ? ' checked' : '') + (x.max ? '' : ' disabled') + ' aria-label="Chọn ' + esc(l.name) + '"><span></span></label>' + thumb(l.tint, l.productId) +
        '<div class="shop-co-item-main"><strong>' + esc(l.name) + '</strong><span>' + (l.variantName ? esc(l.variantName) + ' · ' : '') + fmt(l.unit) + '</span><span class="shop-muted">' + (x.max ? 'Đã mua ' + l.qty + (x.max < l.qty ? ' · còn đổi/trả được ' + x.max : '') : 'Đã có yêu cầu đổi/trả') + '</span></div>' +
        (q0 && x.max > 1 ? '<div class="cafe-stepper shop-stepper"><button type="button" data-dec="' + x.idx + '" aria-label="Giảm"' + (q0 <= 1 ? ' disabled' : '') + '>' + ICON_MINUS + '</button><output>' + q0 + '</output><button type="button" data-inc="' + x.idx + '" aria-label="Tăng"' + (q0 >= x.max ? ' disabled' : '') + '>' + ICON_PLUS + '</button></div>' : '') + '</div>';
    }).join('') + '</section>';
    /* 2. Loại yêu cầu */
    h += '<section class="co-section"><div class="co-head"><h2 class="co-title">2. Bạn muốn</h2></div>' +
      opt('data-type', 'refund', 'Trả hàng / Hoàn tiền', 'Shipper đến lấy hoặc mang tới cửa hàng. Tiền hoàn theo cách bạn chọn.', F.type === 'refund') +
      opt('data-type', 'exchange', 'Đổi hàng', 'Chỉ đổi trực tiếp tại cửa hàng, mỗi hồ sơ 1 sản phẩm. Không có giao hàng đổi tận nhà.', F.type === 'exchange') + '</section>';
    /* 3. Lý do */
    h += '<section class="co-section"><div class="co-head"><h2 class="co-title">3. Lý do</h2></div><div class="rt-reasons" role="radiogroup" aria-label="Lý do">' + S.RT_REASONS.filter(function (x) { return !cr.qualityOnly || x.fault; }).map(function (x) { var on = F.reasonId === x.id; /* v2.4.4 — Figma: danh sách radio, 9 lý do cố định */ return '<button type="button" class="rt-radio' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + on + '" data-reason="' + esc(x.id) + '"><span class="rt-radio-dot" aria-hidden="true"></span><span>' + esc(x.label) + '</span></button>'; }).join('') + '</div>' +
      '';
    if (reason && reason.id === 'change_mind') h += '<label class="rt-ack"><input type="checkbox" data-ack' + (F.ack ? ' checked' : '') + '><span>Sản phẩm <b>chưa khui seal, chưa sử dụng</b>, đủ hộp/phụ kiện/quà tặng và không móp, bể, trầy, rách do tôi gây ra. Nếu hàng hoàn không đúng mô tả, COSMO8 có thể từ chối hoàn tiền kèm lý do và bằng chứng kiểm tra.</span></label>';
    else if (reason && reason.fault) h += '<div class="rt-note">Bạn vẫn được mở gói để phát hiện vấn đề. Nếu sản phẩm đã mở seal hoặc đã dùng để kiểm tra, hãy gửi video/ảnh lúc mở hàng hoặc ảnh thể hiện rõ lỗi. Lỗi từ COSMO8 thì COSMO8 chịu phí gửi hoàn.</div>';
    h += '<label class="c8-field-label rt-note-label">Mô tả thêm (không bắt buộc)</label><textarea class="field-input rt-textarea" data-note maxlength="300" placeholder="VD: Nắp chai bị nứt, serum rỉ ra hộp khi nhận.">' + esc(F.note) + '</textarea>' +
      '<p class="rt-hint">Chưa nhận được hàng? Dùng nút “Chưa nhận được hàng” trong đơn khi đơn đang “Đã giao”, không cần tạo yêu cầu trả.</p></section>';
    /* 4. Bằng chứng */
    h += '<section class="co-section"><div class="co-head"><h2 class="co-title">4. Ảnh / video <span class="rt-req">Bắt buộc</span></h2></div><ul class="rt-checklist"><li>Sản phẩm và tình trạng seal</li><li>Hộp/bao bì vận chuyển và tem vận đơn</li><li>Lỗi, hàng sai/thiếu hoặc móp méo (nếu có)</li><li>Đã mở để kiểm tra: video/ảnh lúc mở hàng</li></ul>' +
      '<div class="rt-evidence">' + F.evidence.map(function (f, i) { return '<figure class="rt-ev">' + (f.thumb ? '<img src="' + f.thumb + '" alt="">' : '<span class="rt-ev-ic">' + (/video/.test(f.type) ? IC_VIDEO : IC_CAM) + '</span>') + '<figcaption>' + esc(f.name) + '</figcaption><span class="rt-ev-size">' + mb(f.size) + (f.duration ? ' · ' + f.duration + ' giây' : '') + '</span><button type="button" class="rt-ev-x" data-ev-rm="' + i + '" aria-label="Xóa tệp">×</button></figure>'; }).join('') +
      (evCount('image') < S.RT_EVIDENCE.maxImages || evCount('video') < S.RT_EVIDENCE.maxVideos ? '<button type="button" class="rt-ev rt-ev-add" data-ev-open>' + IC_CAM + '<span>Thêm</span></button><input type="file" accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif,video/mp4,video/quicktime,.mov" multiple data-ev-input hidden><input type="file" accept="image/jpeg,image/png,image/heic,image/heif" capture="environment" data-ev-cap hidden><input type="file" accept="video/mp4,video/quicktime,.mov" capture="environment" data-ev-cap hidden>' : '') + '</div>' +
      '<p class="rt-ev-meta">Ảnh ' + evCount('image') + '/' + S.RT_EVIDENCE.maxImages + ' · Video ' + evCount('video') + '/' + S.RT_EVIDENCE.maxVideos + ' · ' + mb(F.evidence.reduce(function (n, f) { return n + f.size; }, 0)) + ' / 100 MB</p>' +
      '<p class="rt-hint">Tối đa 6 ảnh (JPG, PNG, HEIC; tối đa 10 MB/ảnh) và 1 video (MP4, MOV; tối đa 60 giây, 50 MB). Ảnh được nén tự động trước khi gửi.' + (S.RT_EVIDENCE.videoRequiredReasons.indexOf(F.reasonId) !== -1 ? ' <b>Lý do này cần 1 video quay lúc mở hộp.</b>' : '') + '</p></section>';
    /* 5. Cách xử lý */
    if (F.type === 'refund') {
      var anyFault = reason && reason.fault;
      h += '<section class="co-section"><div class="co-head"><h2 class="co-title">5. Gửi hàng hoàn</h2></div>' +
        opt('data-method', 'courier', 'Shipper đến lấy tận nơi', !reason ? 'Phí hoàn hiển thị sau khi chọn lý do' : anyFault ? 'COSMO8 chịu phí (lỗi từ COSMO8)' : 'Phí ship hoàn ' + fmt(S.RT_POLICY.returnShipFee) + ' trừ vào tiền hoàn', F.method === 'courier') +
        opt('data-method', 'store', 'Mang đến cửa hàng', 'Không mất phí ship hoàn. Nhận mã QR để nhân viên đối chiếu.', F.method === 'store');
      if (F.method === 'courier') {
        var a0 = o.address;
        h += '<div class="shop-addr-block c8-rt-addr"><svg viewBox="0 0 24 24"><path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg><span><strong>' + esc(a0.name) + ' · ' + esc(a0.phone) + '</strong><span>' + esc(a0.line + ', ' + a0.ward + ', ' + a0.city) + '</span></span><svg class="c8-row-chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></div><div class="co-sub">Ngày lấy hàng</div><div class="rt-chips">' + S.visitDays().slice(1).map(function (d) { return chip('data-pdate', d.label, esc(d.label), F.pickupDate === d.label); }).join('') + '</div><div class="co-sub">Khung giờ</div><div class="rt-chips">' + S.PICKUP_SLOTS.map(function (s) { return chip('data-pslot', s, s, F.pickupSlot === s); }).join('') + '</div>';
      }
      if (F.method === 'store') h += '<div class="co-sub">Chi nhánh</div>' + S.stores().map(function (s) { return opt('data-store', s.id, esc(s.name), esc(s.address + ' · ' + String(s.hours || '').replace(' daily', ' hằng ngày')), F.storeId === s.id); }).join('');
      h += '<div class="co-sub">Nhận tiền hoàn qua</div>' + S.refundOptions(o).map(function (x) { return opt('data-rkind', x.kind, esc(x.label), esc(x.note), F.refundKind === x.kind); }).join('');
      if (F.refundKind === 'bank') h += '<div class="rt-bank"><div class="rt-chips">' + BANKS.map(function (b) { return chip('data-bank', b, b, F.bank.bankName === b); }).join('') + '</div><input class="field-input" data-bank-acc inputmode="numeric" maxlength="19" placeholder="Số tài khoản" value="' + esc(F.bank.account) + '"><input class="field-input" data-bank-holder maxlength="50" placeholder="Tên chủ tài khoản (không dấu)" value="' + esc(F.bank.holder) + '"><small>App xác minh tên chủ tài khoản trùng với chủ đơn trước khi hoàn.</small></div>';
      h += '</section>';
    } else if (F.type === 'exchange') {
      var l = exLine();
      h += '<section class="co-section"><div class="co-head"><h2 class="co-title">5. Đổi tại cửa hàng</h2></div>';
      if (!l) h += '<div class="rt-note">Mỗi hồ sơ đổi hàng chọn đúng 1 sản phẩm. Muốn đổi nhiều sản phẩm, hãy tạo thêm hồ sơ.</div>';
      else {
        var pr = S.product(l.productId), vs = pr ? (pr.variants || []) : [], vid = F.exVariant != null ? F.exVariant : l.variantId;
        if (vs.length) h += '<div class="co-sub">Đổi sang phân loại</div><div class="rt-chips">' + vs.map(function (v) { return chip('data-exv', v.id, esc(v.name) + (v.id === l.variantId ? ' (như cũ)' : ''), vid === v.id); }).join('') + '</div>';
        var sts = S.exchangeStores(l.productId, vid), any = sts.some(function (x) { return x.ok; });
        h += '<div class="co-sub">Chi nhánh còn hàng</div>' + (any ? sts.map(function (x) { return opt('data-store', x.store.id, esc(x.store.name), x.ok ? esc(x.store.address + ' · ' + String(x.store.hours || '').replace(' daily', ' hằng ngày')) : 'Hết phân loại này', F.storeId === x.store.id && x.ok, !x.ok); }).join('')
          : '<div class="st-cancel-note">Phân loại này đã hết ở mọi chi nhánh.</div><div class="shop-actions"><button type="button" class="btn btn-md btn-secondary" data-type="refund">Chuyển sang trả hàng / hoàn tiền</button></div>');
        if (any) {
          h += '<div class="co-sub">Ngày tới cửa hàng</div><div class="rt-chips">' + S.visitDays().map(function (d) { return chip('data-vdate', d.label, esc(d.label), F.visitDate === d.label); }).join('') + '</div><div class="co-sub">Khung giờ</div><div class="rt-chips">' + S.VISIT_SLOTS.map(function (s) { return chip('data-vslot', s, s, F.visitSlot === s); }).join('') + '</div>';
          var nu = pr ? S.salePrice(pr, vid).sale : l.unit;
          if (nu < l.unit) { h += '<div class="co-sub">Nhận phần chênh lệch qua</div>' + S.refundOptions(o).filter(function (x) { return x.kind !== 'bank'; }).map(function (x) { return opt('data-rkind', x.kind, esc(x.label), esc(x.note), F.refundKind === x.kind); }).join(''); }
          h += '<p class="rt-hint">App giữ hàng sau khi cửa hàng duyệt. Hàng đổi giá cao hơn: trả chênh lệch tại quầy; thấp hơn: hoàn phần chênh.</p>';
        }
      }
      h += '</section>';
    }
    /* Xác nhận */
    var errs = formErrors();
    h += '<section class="co-section"><div class="co-head"><h2 class="co-title">Xác nhận</h2></div><div id="rtSummary">' + summaryHtml() + '</div></section>' +
      '<div class="shop-actions rt-submit"><button class="btn btn-lg btn-primary" type="button" data-submit' + (errs.length ? ' aria-disabled="true"' : '') + '>Gửi yêu cầu</button></div>' + (errs.length ? '<p class="rt-hint rt-missing">Còn thiếu: ' + esc(errs.join(' · ')) + '</p>' : '') +
      '<p class="rt-hint">Chính sách: đổi ý trong 15 ngày kể từ ngày nhận hàng; khiếu nại chất lượng/an toàn tiếp nhận kể cả đã mở hoặc quá 15 ngày. COSMO8 xác nhận tiếp nhận trong tối đa 3 ngày làm việc; lệnh hoàn tiền gửi trong 3 ngày làm việc sau khi kiểm tra và chấp thuận. Khiếu nại: CSKH ' + S.RT_POLICY.hotline + '. <a href="../support/terms.html#doi-tra">Xem chính sách đổi/trả</a></p>';
    rtView.innerHTML = h;
    rtView.scrollTop = top;
    calm();
  }
  function refreshSummary() { var el = document.getElementById('rtSummary'); if (el) el.innerHTML = summaryHtml(); }
  rtView.addEventListener('change', function (e) {
    if (q.get('rt') !== 'new') return;
    var t = e.target;
    if (t.matches('[data-pick]')) { var i = +t.getAttribute('data-pick'); if (t.checked) F.items[i] = 1; else delete F.items[i]; F.storeId = F.type === 'exchange' ? '' : F.storeId; F.exVariant = null; renderForm(); }
    if (t.matches('[data-ack]')) { F.ack = t.checked; renderForm(); }
    if (t.matches('[data-ev-input],[data-ev-cap]')) {
      acceptFiles(Array.prototype.slice.call(t.files || []));
      t.value = '';
    }
  });
  rtView.addEventListener('input', function (e) {
    if (q.get('rt') !== 'new') return;
    var t = e.target;
    if (t.matches('[data-note]')) F.note = t.value;
    if (t.matches('[data-bank-acc]')) { F.bank.account = t.value.replace(/[^\d]/g, ''); if (t.value !== F.bank.account) t.value = F.bank.account; }
    if (t.matches('[data-bank-holder]')) F.bank.holder = t.value;
    refreshSummary();
  });
  rtView.addEventListener('focusout', function (e) { if (q.get('rt') === 'new' && e.target.matches('[data-bank-acc],[data-bank-holder]')) renderForm(); });
  rtView.addEventListener('click', function (e) {
    if (q.get('rt') !== 'new') return;
    var t = e.target.closest('button'); if (!t || t.disabled) return;
    var g = function (a) { return t.getAttribute(a); };
    var lines = S.returnableLines(o);
    if (t.hasAttribute('data-inc')) { var i1 = +g('data-inc'), mx = lines[i1].max; F.items[i1] = Math.min(mx, (F.items[i1] || 1) + 1); }
    else if (t.hasAttribute('data-dec')) { var i2 = +g('data-dec'); F.items[i2] = Math.max(1, (F.items[i2] || 1) - 1); }
    else if (t.hasAttribute('data-type')) { F.type = g('data-type'); F.storeId = ''; F.refundKind = ''; F.method = ''; F.exVariant = null; }
    else if (t.hasAttribute('data-reason')) { F.reasonId = g('data-reason'); if (F.reasonId !== 'change_mind') F.ack = false; }
    else if (t.hasAttribute('data-ev-open')) { openEvSheet(); return; }
    else if (t.hasAttribute('data-ev-rm')) F.evidence.splice(+g('data-ev-rm'), 1);
    else if (t.hasAttribute('data-method')) { F.method = g('data-method'); F.storeId = ''; }
    else if (t.hasAttribute('data-pdate')) F.pickupDate = g('data-pdate');
    else if (t.hasAttribute('data-pslot')) F.pickupSlot = g('data-pslot');
    else if (t.hasAttribute('data-store')) F.storeId = g('data-store');
    else if (t.hasAttribute('data-vdate')) F.visitDate = g('data-vdate');
    else if (t.hasAttribute('data-vslot')) F.visitSlot = g('data-vslot');
    else if (t.hasAttribute('data-exv')) { F.exVariant = g('data-exv'); F.storeId = ''; }
    else if (t.hasAttribute('data-rkind')) F.refundKind = g('data-rkind');
    else if (t.hasAttribute('data-bank')) F.bank.bankName = g('data-bank');
    else if (t.hasAttribute('data-submit')) { submitForm(); return; }
    else return;
    renderForm();
  });
  function submitForm() {
    var errs = formErrors();
    if (errs.length) { if (window.appToast) window.appToast.error('Còn thiếu: ' + errs[0]); return; }
    var p = picks(), s = F.type === 'refund' ? S.settle(o, p, { type: 'refund', reasonId: F.reasonId, method: F.method }) : null;
    var text = F.type === 'refund'
      ? (s.needsReview ? 'Khoản trừ voucher lớn hơn tiền hoàn nên hồ sơ sẽ được CSKH kiểm tra thủ công. ' : 'Tiền hoàn dự kiến ' + fmt(s.refund) + (s.returnShipFee ? ' (đã trừ phí ship hoàn ' + fmt(s.returnShipFee) + ')' : '') + '. ') + 'Tiền chỉ được hoàn sau khi cửa hàng nhận và kiểm tra hàng.'
      : 'Đổi tại ' + (S.stores().find(function (x) { return x.id === F.storeId; }) || {}).name + ' · ' + F.visitDate + ' ' + F.visitSlot + '. Hàng đổi được giữ sau khi cửa hàng duyệt.';
    ui.confirm({ title: 'Gửi yêu cầu ' + RT_TYPE[F.type].toLowerCase() + '?', text: text, confirmLabel: 'Gửi yêu cầu', cancelLabel: 'Xem lại', danger: false }).then(function (y) {
      if (!y) return;
      try {
        var r = svc.createReturn(o.id, { items: p, type: F.type, reasonId: F.reasonId, note: F.note, evidence: F.evidence, conditionsAck: F.ack, method: F.method, pickupDate: F.pickupDate, pickupSlot: F.pickupSlot, storeId: F.storeId, visitDate: F.visitDate, visitSlot: F.visitSlot, exchangeVariantId: F.exVariant, refundKind: F.refundKind, bank: F.bank });
        location.replace('./shop-order.html?order=' + encodeURIComponent(o.id) + '&rt=' + encodeURIComponent(r.id) + '&created=1');
      } catch (er) { if (window.appToast) window.appToast.error(er.message); }
    });
  }
  function renderRt() {
    o = S.getOrder(id);
    var key = q.get('rt'), title = document.querySelector('.screen-title');
    if (key === 'new') { if (title) title.textContent = 'Yêu cầu đổi/trả'; document.title = 'COSMO8 · Yêu cầu đổi/trả'; renderForm(); return; }
    var r = S.getReturn(key);
    if (!r || r.orderId !== o.id) { location.replace('./shop-order.html?order=' + encodeURIComponent(o.id)); return; }
    if (title) title.textContent = 'Hồ sơ ' + r.id; document.title = 'COSMO8 · Hồ sơ ' + r.id;
    renderRtRecord(r);
  }

  if (q.get('placed') && window.appToast) window.appToast.success('Đặt hàng thành công');
  if (q.get('rt')) {
    document.getElementById('soDetail').hidden = true; rtView.hidden = false;
    renderRt();
    if (q.get('created') && window.appToast) window.appToast.success('Đã gửi yêu cầu đổi/trả');
  } else render();
})();
