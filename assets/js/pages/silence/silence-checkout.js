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
        '<span class="cafe-stepper so-line-qty"><button type="button" data-dec aria-label="Bớt">' + ICON.minus + '</button><output>' + l.qty + '</output><button type="button" data-inc aria-label="Thêm"' + (avail ? '' : ' disabled') + '>' + ICON.plus + '</button></span></div>';
    }).join('');
    var auto = totals.autoPromotion;
    var picked = [totals.voucher, totals.pointVoucher].filter(Boolean);
    var vTitle = picked.length ? picked.map(function (v) { return v.title; }).join(' + ') : (ck.voucher ? 'Ưu đãi đã chọn không dùng được' : 'Chọn voucher, mã hoặc voucher đổi điểm');
    var vSub = picked.length ? 'Giảm ' + fmt(picked.reduce(function (n, v) { return n + v.amount; }, 0)) + (totals.voucherError ? ' · ' + totals.voucherError : '') : (totals.voucherError || 'Voucher đổi điểm dùng kèm được 1 voucher/mã khác');
    /* v2.1.0 — Figma "Xác nhận đơn (tại quán)": 4 nhóm thanh toán, thẻ vị trí xám, ghi chú cho quầy. */
    var GRP = [
      { v: 'vietqr', ids: ['vietqr'], name: 'Chuyển khoản VietQR', note: 'Quét mã bằng app ngân hàng bất kỳ', ic: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h3v-3"/>' },
      { v: 'momo', ids: ['momo', 'zalopay', 'shopeepay', 'applepay'], name: 'Ví điện tử (MoMo, ZaloPay...)', note: '', ic: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>' },
      { v: 'card', ids: ['card', 'atm'], name: 'Thẻ quốc tế · Thẻ ATM nội địa', note: '', ic: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' },
      { v: 'cash', ids: ['cash'], name: 'Tiền mặt', note: loc && loc.type === 'TABLE' ? 'Nhân viên thu tiền tại bàn khi mang món' : 'Trả tại quầy tầng 1 sau khi gửi đơn', ic: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 7v10M15 9.5c0-1-1.3-1.5-3-1.5s-3 .7-3 2 1.3 1.6 3 2 3 .9 3 2-1.3 2-3 2-3-.6-3-1.6"/>' }
    ];
    var pay = GRP.map(function (g) {
      var dis = g.v === 'cash' && !presence, on = g.ids.indexOf(ck.method) >= 0;
      return '<label class="co-opt' + (on ? ' is-on' : '') + (dis ? ' is-disabled' : '') + '"><input type="radio" name="soPay" value="' + g.v + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span class="co-radio"></span><svg class="co-opt-ic" viewBox="0 0 24 24">' + g.ic + '</svg>' +
        '<span class="co-opt-copy"><strong>' + esc(g.name) + '</strong>' + ((dis || g.note) ? '<span>' + esc(dis ? 'Chưa xác minh bạn đang ở cửa hàng — dùng thanh toán online' : g.note) + '</span>' : '') + '</span></label>';
    }).join('');
    var isCash = ck.method === 'cash';
    var stn = loc ? (svc.station(loc.stationId) || {}) : {};
    var cnt = state.cartSummary({ lines: okLines }).count;
    var vPicked = picked.length ? picked.map(function (v) { return v.title; }).join(' + ') : '';
    root.innerHTML =
      '<section class="co-section c8-so-sec"><h2 class="co-title">Phục vụ tại</h2><div class="c8-table-bar is-light"><span class="c8-table-pill">' + esc(stn.tableLabel || (stn.floor ? 'Tầng ' + stn.floor : 'Quầy')) + '</span><span class="c8-table-copy"><strong>' + esc(svc.data.branch.short + (stn.floor ? ' · Tầng ' + stn.floor : '')) + '</strong><span>' + (loc && loc.type === 'TABLE' ? 'Nhân viên mang món ra bàn' : 'Nhận món tại quầy') + '</span></span></div></section>' +
      (svc.onsiteOpen() ? '' : '<div class="so-notice is-warn">Cửa hàng đang tạm ngừng nhận đơn tại quán — chưa thể đặt món.</div>') +
      (bad.length ? '<div class="so-notice is-warn">' + bad.length + ' món vừa tạm hết. Xóa món đó khỏi giỏ để đặt các món còn lại.</div>' : '') +
      '<section class="co-section c8-so-sec"><div class="co-head"><h2 class="co-title">Món đã chọn (' + cnt + ')</h2><a class="co-link c8-head-link" href="./silence-menu.html">Thêm món</a></div><div class="so-lines" id="soLines">' + lines + '</div>' +
      '<label class="c8-field-label" for="soNote">Ghi chú cho quầy</label><textarea class="c8-textarea" id="soNote" rows="2" maxlength="120" placeholder="VD: Mang ra cùng lúc giúp mình">' + esc(ck.note || '') + '</textarea></section>' +
      '<section class="co-section c8-so-sec"><h2 class="co-title">Ưu đãi tại cửa hàng</h2>' +
      (auto ? '<div class="co-auto-row"><span class="promo-auto-badge">Tự động</span><span>' + esc(auto.title) + '</span><strong>−' + fmt(auto.amount) + '</strong></div>' : (totals.autoHint ? '<p class="so-hint">' + esc(totals.autoHint) + '</p>' : '')) +
      '<button class="c8-row-btn" type="button" id="soVoucherBtn"><svg viewBox="0 0 24 24"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2ZM13 5v2M13 17v2M13 11v2"/></svg><span class="c8-row-label">Voucher</span><span class="c8-row-val">' + esc(vPicked || (totals.voucherError || 'Chọn voucher')) + '</span><svg class="c8-row-chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button></section>' +
      '<section class="co-section c8-so-sec"><h2 class="co-title">Phương thức thanh toán</h2>' + (totals.total <= 0 ? '<p class="so-hint">Đơn 0đ — không cần thanh toán, gửi thẳng tới quầy.</p>' : '<div class="co-opts">' + pay + '</div>') + '</section>' +
      '<section class="co-section c8-so-sec"><h2 class="co-title">Chi tiết thanh toán</h2><div class="co-bill">' +
        '<div class="co-bill-row"><span>Tạm tính (' + cnt + ' món)</span><strong>' + fmt(totals.subtotal) + '</strong></div>' +
        (auto ? '<div class="co-bill-row"><span>Ưu đãi tại quán' + (auto.percent ? ' −' + auto.percent + '%' : '') + '</span><strong>−' + fmt(auto.amount) + '</strong></div>' : '') +
        (totals.voucher ? '<div class="co-bill-row"><span>' + esc(totals.voucher.title) + '</span><strong>−' + fmt(totals.voucher.amount) + '</strong></div>' : '') +
        (totals.pointVoucher ? '<div class="co-bill-row"><span>' + esc(totals.pointVoucher.title) + '</span><strong>−' + fmt(totals.pointVoucher.amount) + '</strong></div>' : '') +
        '<div class="co-bill-row is-total"><span>Tổng thanh toán</span><strong>' + fmt(totals.total) + '</strong></div></div>' +
        '<p class="c8-bill-note">Dự kiến tích +' + totals.pointsEarned + ' điểm khi đơn hoàn thành' + (isCash ? ' · Nhân viên thu tiền ' + esc(svc.collectPoint({ serviceLocation: loc })) + ', quầy pha sau khi đã thu.' : '') + '</p></section>';
    var bt = document.getElementById('soBarTotal'); if (bt) bt.textContent = fmt(totals.total);
    var nt = document.getElementById('soNote'); if (nt) nt.addEventListener('input', function () { ck.note = nt.value; saveCk(); });
    var can = svc.onsiteOpen() && !bad.length;
    placeBtn.disabled = busy || !can;
    placeBtn.textContent = busy ? 'Đang gửi…' : 'Đặt món';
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
  /* v2.1.0: Figma để nút ĐẶT MÓN luôn bật — chưa chọn phương thức thì nhắc chọn. */
  placeBtn.addEventListener('click', function (e) { if (!busy && totals && totals.total > 0 && !ck.method) { e.stopImmediatePropagation(); if (window.appToast) window.appToast.flash('Chọn phương thức thanh toán', 'info'); var o = root.querySelector('.co-opts'); if (o) o.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, true);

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
