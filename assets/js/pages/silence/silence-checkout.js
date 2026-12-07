/* v1.9.0 — Giỏ & thanh toán đơn tại quán. (v1.9.1: thêm voucher đổi điểm)
   Hiển thị: vị trí phục vụ hiện tại, món/tùy chọn, ưu đãi kênh "Tại cửa hàng", voucher/điểm, tổng tiền, phương thức trả.
   Không có hẹn giờ / "đến lấy sau". Giá, ưu đãi, tổng được tính lại khi gửi (adapter = backend). */
(function () {
  var svc = window.silenceService, ui = window.silenceUi, cui = window.cafeUi;
  var state = window.cafeOrderState, service = window.cafeOrderService;
  var esc = ui.esc, fmt = state.formatVnd;
  if (!svc.flowActive()) { window.location.replace('./silence-order.html'); return; }
  var root = document.getElementById('soCheckout');
  var placeBtn = document.getElementById('soPlace');
  var sheet = document.getElementById('soVoucherSheet');
  var CK = 'cosmo8-silence-checkout-' + svc.accountId();
  var ck = {};
  try { ck = JSON.parse(sessionStorage.getItem(CK)) || {}; } catch (e) { ck = {}; }
  function saveCk() { try { sessionStorage.setItem(CK, JSON.stringify(ck)); } catch (e) {} }
  var draft, totals, busy = false, pendingSel = null, pendingPoint = null;
  var storeId = svc.data.branch.id;
  try { state.selectStore(storeId); } catch (e) {}

  var ICON = {
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M4 7.5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.1a2.4 2.4 0 0 0 0 4.8v2.1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.1a2.4 2.4 0 0 0 0-4.8z"/><path d="M12 6v12" stroke-dasharray="2 2"/></svg>',
    chev: '<svg class="co-row-chevron" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>'
  };
  function methods() {
    var loc = svc.currentLocation();
    var online = (window.COSMO8_CAFE_DATA.paymentMethods || []).filter(function (m) { return m.online; });
    return online.concat([{ id: 'cash', group: 'Tiền mặt', name: 'Tiền mặt ' + (loc && loc.type === 'TABLE' ? 'tại bàn' : 'tại quầy'), note: loc && loc.type === 'TABLE' ? 'Nhân viên tới ' + loc.tableLabel + ' thu tiền sau khi bạn gửi đơn' : 'Trả tại quầy tầng 1 sau khi gửi đơn', online: false }]);
  }
  function badLines() { return draft.lines.filter(function (l) { return !state.isAvailable(storeId, l.productId); }); }

  function render() {
    draft = state.getDraft();
    var loc = svc.currentLocation();
    if (!draft.lines.length) {
      root.innerHTML = '<section class="co-section">' + ui.locationHtml(loc) + '</section><div class="empty-state cafe-empty"><div class="empty-state-title">Giỏ hàng đang trống</div><div class="empty-state-desc">Chọn đồ uống từ thực đơn tại quán.</div><a class="btn btn-secondary btn-md" href="./silence-menu.html">Xem thực đơn</a></div>';
      placeBtn.disabled = true; placeBtn.textContent = 'Đặt món';
      return;
    }
    var okLines = draft.lines.filter(function (l) { return state.isAvailable(storeId, l.productId); });
    totals = state.computeTotals(okLines, ck.voucher || null, ck.point ? { id: ck.point } : null);
    var bad = badLines();
    var presence = svc.presence();
    if (ck.method === 'cash' && !presence) ck.method = null;
    var list = methods();
    var lines = draft.lines.map(function (l) {
      var it = state.itemById(l.productId), avail = state.isAvailable(storeId, l.productId), mod = state.modifierSummary(l);
      return '<div class="so-line' + (avail ? '' : ' is-out') + '" data-line="' + esc(l.lineId) + '">' +
        '<span class="cafe-item-img has-img so-line-img" aria-hidden="true">' + (it.image ? '<img src="' + esc(it.image) + '" alt="">' : esc(it.emoji)) + '</span>' +
        '<span class="so-line-copy"><strong>' + esc(it.name) + '</strong>' + (mod ? '<span>' + esc(mod) + '</span>' : '') + (l.note ? '<span>Ghi chú: ' + esc(l.note) + '</span>' : '') +
        (avail ? '<b>' + fmt(state.lineUnitPrice(l) * l.qty) + '</b>' : '<em>Món vừa tạm hết — xóa để tiếp tục</em>') + '</span>' +
        '<span class="cafe-stepper so-line-qty"><button type="button" data-dec aria-label="Bớt">' + (l.qty === 1 ? ICON.trash : ICON.minus) + '</button><output>' + l.qty + '</output><button type="button" data-inc aria-label="Thêm"' + (avail ? '' : ' disabled') + '>' + ICON.plus + '</button></span></div>';
    }).join('');
    var auto = totals.autoPromotion;
    var picked = [totals.voucher, totals.pointVoucher].filter(Boolean);
    var vTitle = picked.length ? picked.map(function (v) { return v.title; }).join(' + ') : (ck.voucher ? 'Ưu đãi đã chọn không dùng được' : 'Chọn voucher, mã hoặc voucher đổi điểm');
    var vSub = picked.length ? 'Giảm ' + fmt(picked.reduce(function (n, v) { return n + v.amount; }, 0)) + (totals.voucherError ? ' · ' + totals.voucherError : '') : (totals.voucherError || 'Voucher đổi điểm dùng kèm được 1 voucher/mã khác');
    var pay = list.map(function (m) {
      var dis = m.id === 'cash' && !presence;
      return '<label class="so-pay' + (dis ? ' is-disabled' : '') + '"><input type="radio" name="soPay" value="' + m.id + '"' + (ck.method === m.id ? ' checked' : '') + (dis ? ' disabled' : '') + '>' +
        '<span class="so-pay-copy"><strong>' + esc(m.name) + '</strong><span>' + esc(dis ? 'Chưa xác minh được bạn đang ở cửa hàng — dùng thanh toán online' : m.note) + '</span></span></label>';
    }).join('');
    var isCash = ck.method === 'cash';
    root.innerHTML =
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Vị trí phục vụ</h2></div>' + ui.locationHtml(loc) +
      '<p class="so-hint">Đặt tại quán · ' + esc(loc.type === 'TABLE' ? loc.tableLabel : 'Tầng 1 — Nhận tại quầy') + '. Vị trí chỉ đổi khi bạn quét mã QR mới; không có hẹn giờ.</p></section>' +
      (svc.onsiteOpen() ? '' : '<div class="so-notice is-warn">Cửa hàng đang tạm ngừng nhận đơn tại quán — chưa thể đặt món.</div>') +
      (bad.length ? '<div class="so-notice is-warn">' + bad.length + ' món vừa tạm hết. Xóa món đó khỏi giỏ để đặt các món còn lại.</div>' : '') +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Món đã chọn</h2><a class="co-link" href="./silence-menu.html">+ Thêm món</a></div><div class="so-lines" id="soLines">' + lines + '</div></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Ưu đãi tại cửa hàng</h2></div>' +
      (auto ? '<div class="so-auto"><span>' + esc(auto.title) + '<small>Tự động áp dụng</small></span><b>−' + fmt(auto.amount) + '</b></div>' : (totals.autoHint ? '<p class="so-hint">' + esc(totals.autoHint) + '</p>' : '')) +
      '<button class="co-row-btn" type="button" id="soVoucherBtn">' + ICON.tag + '<span class="co-row-copy"><strong>' + esc(vTitle) + '</strong><span>' + esc(vSub) + '</span></span>' + ICON.chev + '</button>' +
      '<p class="so-hint">Ưu đãi đặt trước qua app và ưu đãi giao hàng không áp dụng cho đơn tại quán.</p></section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Phương thức thanh toán</h2></div>' + (totals.total <= 0 ? '<p class="so-hint">Đơn 0 ₫ — không cần thanh toán, gửi thẳng tới quầy.</p>' : '<div class="so-pays">' + pay + '</div>') + '</section>' +
      '<section class="co-section"><div class="co-head"><h2 class="co-title">Chi tiết thanh toán</h2></div><div class="co-bill">' +
        '<div class="co-bill-row"><span>Tạm tính (' + state.cartSummary({ lines: okLines }).count + ' món)</span><strong>' + fmt(totals.subtotal) + '</strong></div>' +
        (auto ? '<div class="co-bill-row is-discount"><span>' + esc(auto.title) + '</span><strong>−' + fmt(auto.amount) + '</strong></div>' : '') +
        (totals.voucher ? '<div class="co-bill-row is-discount"><span>' + esc(totals.voucher.title) + '</span><strong>−' + fmt(totals.voucher.amount) + '</strong></div>' : '') +
        (totals.pointVoucher ? '<div class="co-bill-row is-discount"><span>' + esc(totals.pointVoucher.title) + '</span><strong>−' + fmt(totals.pointVoucher.amount) + '</strong></div>' : '') +
        '<div class="co-bill-row is-total"><span>Tổng thanh toán</span><strong>' + fmt(totals.total) + '</strong></div></div>' +
        '<div class="co-points">✦ Nhận thêm ' + totals.pointsEarned + ' điểm khi đơn hoàn thành</div>' +
        '<p class="cafe-order-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM8 9h8M8 13h5"/></svg><span>' +
        (totals.total <= 0 ? 'Đơn 0 ₫ được gửi thẳng tới quầy.' : isCash ? 'Tiền mặt: gửi đơn trước, nhân viên thu tiền ' + svc.collectPoint({ serviceLocation: loc }) + '. Quầy chỉ xác nhận và bắt đầu pha sau khi đã thu tiền.' : 'Thanh toán online: đơn chỉ gửi tới quầy sau khi cổng thanh toán xác nhận thành công (giữ đơn tối đa 10 phút).') +
        ' Bạn có thể hủy miễn phí trước khi cửa hàng xác nhận.</span></p></section>';
    var can = svc.onsiteOpen() && !bad.length && (totals.total <= 0 || !!ck.method);
    placeBtn.disabled = busy || !can;
    placeBtn.textContent = busy ? 'Đang gửi đơn…' : (totals.total <= 0 ? 'Đặt món · 0 ₫' : !ck.method ? 'Chọn phương thức thanh toán' : (isCash ? 'Gửi đơn · ' : 'Thanh toán · ') + fmt(totals.total));
    document.getElementById('soVoucherBtn').addEventListener('click', openVoucher);
  }

  root.addEventListener('click', function (e) {
    var row = e.target.closest('[data-line]'); if (!row) return;
    var id = row.getAttribute('data-line'), l = state.getDraft().lines.find(function (x) { return x.lineId === id; }); if (!l) return;
    if (e.target.closest('[data-inc]')) { state.updateLineQty(id, l.qty + 1); render(); }
    else if (e.target.closest('[data-dec]')) {
      if (l.qty > 1) { state.updateLineQty(id, l.qty - 1); render(); return; }
      cui.confirm({ title: 'Xóa món khỏi giỏ?', text: 'Xóa "' + state.itemById(l.productId).name + '" khỏi giỏ hàng?', confirmLabel: 'Xóa món', cancelLabel: 'Giữ lại' }).then(function (y) { if (y) { state.removeLine(id); render(); } });
    }
  });
  root.addEventListener('change', function (e) { if (e.target.name === 'soPay') { ck.method = e.target.value; saveCk(); render(); } });

  /* ── Sheet ưu đãi ─────────────────────────────────────── */
  function openVoucher() {
    pendingSel = ck.voucher || null;
    pendingPoint = ck.point || null;
    renderVoucher();
    cui.openSheet(sheet);
  }
  function renderVoucher(msg) {
    var lines = draft.lines.filter(function (l) { return state.isAvailable(storeId, l.productId); });
    var list = state.availableVouchers().filter(function (v) { return v.source !== 'wallet'; });
    var rows = list.map(function (v) {
      var t = state.computeTotals(lines, { kind: 'voucher', id: v.id }, null), ok = !!t.voucher;
      var on = pendingSel && pendingSel.kind === 'voucher' && pendingSel.id === v.id;
      return '<label class="so-pay' + (ok ? '' : ' is-disabled') + '"><input type="radio" name="soV" value="' + esc(v.id) + '"' + (on ? ' checked' : '') + (ok ? '' : ' disabled') + '><span class="so-pay-copy"><strong>' + esc(v.title) + '</strong><span>' + esc(ok ? 'Giảm ' + fmt(t.voucher.amount) + (v.expires ? ' · HSD ' + v.expires : '') : t.voucherError || 'Không áp dụng được') + '</span></span></label>';
    }).join('') || '<p class="so-hint">Bạn chưa có voucher dùng được tại cửa hàng.</p>';
    /* v1.9.1: voucher đổi điểm trong Ví dùng được tại quán, kèm 1 voucher/mã khác (giống luồng đặt nước thường). */
    var wallet = state.availableVouchers().filter(function (v) { return v.source === 'wallet'; });
    var prow = wallet.map(function (v) {
      return '<label class="so-pay"><input type="radio" name="soP" value="' + esc(v.id) + '"' + (pendingPoint === v.id ? ' checked' : '') + '><span class="so-pay-copy"><strong>' + esc(v.title) + '</strong><span>' + esc(v.desc + (v.daysLeft != null ? ' · còn ' + v.daysLeft + ' ngày' : '')) + '</span></span></label>';
    }).join('');
    prow = wallet.length ? '<label class="so-pay"><input type="radio" name="soP" value=""' + (!pendingPoint ? ' checked' : '') + '><span class="so-pay-copy"><strong>Không dùng voucher đổi điểm</strong></span></label>' + prow : '<p class="so-hint">Ví chưa có voucher đổi điểm. Đổi điểm ở mục Ưu đãi → Đổi điểm.</p>';
    var code = pendingSel && pendingSel.kind === 'code' ? pendingSel.code : '';
    document.getElementById('soVoucherBody').innerHTML =
      '<div class="co-code-row"><input class="field-input" id="soCode" type="text" maxlength="20" placeholder="Nhập mã (VD: CAFE20)" autocomplete="off" aria-label="Mã khuyến mãi" value="' + esc(code) + '"><button class="btn btn-md btn-secondary" type="button" id="soCodeApply">Áp dụng</button></div>' +
      '<p class="co-code-msg" id="soCodeMsg">' + esc(msg || '') + '</p><div class="co-sub">Voucher của bạn dùng được tại cửa hàng · chọn 1</div><div class="so-pays">' + rows + '</div>' +
      '<div class="co-sub">Voucher đổi điểm · dùng kèm voucher/mã ở trên</div><div class="so-pays">' + prow + '</div>' +
      '<p class="so-hint">Chỉ hiện ưu đãi có kênh "Tại cửa hàng". Ưu đãi đặt trước qua app (VD: giảm 10% đặt trước) không áp cho đơn tại quán.</p>';
    document.getElementById('soCodeApply').addEventListener('click', function () {
      var c = document.getElementById('soCode').value.trim().toUpperCase();
      if (!c) return;
      var t = state.computeTotals(lines, { kind: 'code', code: c }, null);
      if (t.voucher) { pendingSel = { kind: 'code', code: c }; renderVoucher('Đã áp dụng ' + c + ': giảm ' + fmt(t.voucher.amount)); }
      else renderVoucher(t.voucherError || 'Mã không hợp lệ hoặc đã hết hạn.');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[name="soP"]'), function (r) { r.addEventListener('change', function () { pendingPoint = r.value || null; }); });
    Array.prototype.forEach.call(document.querySelectorAll('[name="soV"]'), function (r) { r.addEventListener('change', function () { pendingSel = { kind: 'voucher', id: r.value }; }); });
  }
  sheet.querySelector('[data-close-sheet]').addEventListener('click', function () { cui.closeSheet(sheet); });
  document.getElementById('soVoucherClear').addEventListener('click', function () { ck.voucher = null; ck.point = null; saveCk(); cui.closeSheet(sheet); render(); });
  document.getElementById('soVoucherApply').addEventListener('click', function () { ck.voucher = pendingSel; ck.point = pendingPoint; saveCk(); cui.closeSheet(sheet); render(); });

  /* ── Gửi đơn ──────────────────────────────────────────── */
  var idemKey = null;
  placeBtn.addEventListener('click', function () {
    if (busy) return;
    var acc = svc.account(), ses = svc.session();
    if (!idemKey) idemKey = 'onsite-' + acc.id + '-' + Date.now();
    busy = true; render();
    service.placeOnsiteOrder(idemKey, {
      customerId: acc.id, customerName: acc.name, sessionId: ses && ses.sessionId, location: svc.currentLocation(),
      paymentMethod: totals.total <= 0 ? null : ck.method, voucherSelection: ck.voucher || null, pointSelection: ck.point ? { id: ck.point } : null,
      presenceVerified: svc.presence(), onsiteOpen: svc.onsiteOpen(), expectedTotal: totals.total
    }).then(function (order) {
      svc.logEvent('ORDER_CREATED', order.id, acc.id, 'app');
      ck.voucher = null; ck.point = null; saveCk();
      if (order.status === 'awaiting_payment') window.location.replace('./silence-payment.html?order=' + encodeURIComponent(order.id));
      else window.location.replace('./silence-order-status.html?order=' + encodeURIComponent(order.id) + '&placed=1');
    }).catch(function (err) {
      busy = false; idemKey = null; render();
      if (err.code === 'TOTAL_CHANGED') cui.confirm({ title: 'Tổng tiền đã thay đổi', text: err.message, confirmLabel: 'Đã hiểu', cancelLabel: 'Đóng' });
      else if (window.appToast) window.appToast.error(err.message);
    });
  });
  render();
  window.addEventListener('storage', function () { if (!busy) render(); });
})();
