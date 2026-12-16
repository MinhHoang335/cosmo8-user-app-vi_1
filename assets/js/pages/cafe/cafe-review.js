/* Xác nhận đơn hàng: món, khuyến mãi chung + voucher riêng + đổi điểm, phương thức thanh toán, tổng tiền. */
(function () {
  var state = window.cafeOrderState;
  var ui = window.cafeUi;
  var data = window.COSMO8_CAFE_DATA;
  var loyalty = window.COSMO8_LOYALTY;
  var draft = state.getDraft();
  if (!draft.storeId || !state.storeById(draft.storeId)) { window.location.replace('./cafe-stores.html'); return; }
  var store = state.storeById(draft.storeId);
  var esc = ui.escapeHtml;
  var fmt = state.formatVnd;
  var CHECKOUT_KEY = 'cosmo8-cafe-checkout-v1';
  var list = document.getElementById('reviewList');
  var empty = document.getElementById('reviewEmpty');
  var placeButton = document.getElementById('placeOrderButton');
  var voucherSheet = document.getElementById('voucherSheet');
  var paySheet = document.getElementById('paySheet');
  var idempotencyKey = 'cafe-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

  var ICON_PLUS = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_MINUS = '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';
  var ICON_TRASH = '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  var PM_ICONS = {
    qr: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2"/></svg>',
    momo: 'MoMo', zalopay: 'Zalo', shopeepay: 'S', applepay: 'Pay',
    card: 'VISA', atm: 'ATM',
    cash: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>'
  };
  function pmIcon(method) { return '<span class="pm-icon pm-' + method.icon + '" aria-hidden="true">' + (PM_ICONS[method.icon] || '') + '</span>'; }

  function readCheckout() {
    try { return JSON.parse(localStorage.getItem(CHECKOUT_KEY)) || {}; } catch (e) { return {}; }
  }
  function writeCheckout(c) { try { localStorage.setItem(CHECKOUT_KEY, JSON.stringify(c)); } catch (e) {} }
  var checkout = readCheckout();
  if (!checkout.paymentMethod || !state.paymentMethodById(checkout.paymentMethod)) checkout.paymentMethod = 'vietqr';

  /* ── Món ─────────────────────────────────────────────────── */
  function lineMarkup(line) {
    var item = state.itemById(line.productId); if (!item) return '';
    var detail = state.modifierSummary(line);
    if (line.note) detail += (detail ? ' · ' : '') + 'Ghi chú: ' + line.note;
    return '<article class="cafe-review-line" data-line-id="' + esc(line.lineId) + '"><div class="cafe-review-line-head"><span class="cafe-item-img ' + esc(item.tint) + (item.image ? ' has-img' : '') + '" aria-hidden="true">' + (item.image ? '<img src="' + esc(item.image) + '" alt="" loading="lazy">' : esc(item.emoji)) + '</span><span class="cafe-review-line-copy"><strong>' + esc(item.name) + '</strong><span>' + esc(detail || 'Tiêu chuẩn') + '</span><span>' + fmt(state.lineUnitPrice(line)) + '</span></span><span class="cafe-review-line-price">' + fmt(state.lineUnitPrice(line) * line.qty) + '</span></div>' +
      '<div class="cafe-review-line-controls"><button class="btn btn-sm btn-danger-soft cafe-remove-line" type="button" data-remove-line>Xoá</button>' +
      '<div class="cafe-stepper c8-ring-step" role="group" aria-label="Số lượng ' + esc(item.name) + '"><button type="button" data-qty-change="-1" aria-label="' + (line.qty <= 1 ? 'Xoá ' : 'Bớt một ') + esc(item.name) + '">' + ICON_MINUS + '</button><output aria-live="polite">' + line.qty + '</output><button type="button" data-qty-change="1" aria-label="Thêm một ' + esc(item.name) + '">' + ICON_PLUS + '</button></div></div></article>';
  }
  function askRemove(line) {
    var item = state.itemById(line.productId);
    var detail = state.modifierSummary(line);
    return ui.confirm({
      title: 'Xoá món khỏi giỏ hàng?',
      text: 'Bạn có chắc muốn xoá "' + item.name + (detail ? ' (' + detail + ')' : '') + '" khỏi giỏ hàng không?',
      confirmLabel: 'Xoá món', cancelLabel: 'Giữ lại'
    }).then(function (yes) { if (yes) { state.removeLine(line.lineId); if (window.appToast) window.appToast.info('Đã xoá ' + item.name); } render(); });
  }
  list.addEventListener('click', function (event) {
    var card = event.target.closest('[data-line-id]');
    if (!card) return;
    var line = state.getDraft().lines.find(function (l) { return l.lineId === card.getAttribute('data-line-id'); });
    if (!line) return;
    if (event.target.closest('[data-remove-line]')) { askRemove(line); return; }
    var btn = event.target.closest('[data-qty-change]');
    if (!btn) return;
    var delta = Number(btn.getAttribute('data-qty-change'));
    if (delta < 0 && line.qty <= 1) { askRemove(line); return; }
    state.updateLineQty(line.lineId, line.qty + delta);
    render();
  });

  /* ── Khuyến mãi ──────────────────────────────────────────── */
  /* Đơn cũ lưu voucher đổi điểm trong voucherSelection → tách sang pointSelection. */
  if (checkout.voucherSelection && checkout.voucherSelection.kind === 'voucher' && String(checkout.voucherSelection.id).indexOf('wallet:') === 0) { checkout.pointSelection = { id: checkout.voucherSelection.id }; checkout.voucherSelection = null; writeCheckout(checkout); }
  function currentTotals() { return state.computeTotals(state.getDraft().lines, checkout.voucherSelection || null, checkout.pointSelection || null); }
  var BEST = '<span class="co-best">★ Lựa chọn tốt nhất</span>';
  /* v2.4.0 — Figma 53:31016: khối Ưu đãi nền #F3F2F0 — các dòng đang áp dụng (Tự động · voucher · điểm) + "Chọn voucher, đổi điểm". */
  var IC_T = '<svg viewBox="0 0 24 24"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg>';
  var IC_W = '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>';
  var IC_P = '<svg viewBox="0 0 24 24"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m15 9-6 6M9 9h.01M15 15h.01"/></svg>';
  function renderPromo(totals) {
    var auto = document.getElementById('autoPromo');
    var rows = [];
    if (totals.autoPromotion) rows.push('<div class="c8-off-row"><span class="promo-auto-badge">Tự động</span><span>' + esc(totals.autoPromotion.title) + '</span><strong>−' + fmt(totals.autoPromotion.amount) + '</strong></div>');
    else if (totals.autoHint) rows.push('<div class="c8-off-row is-hint"><span>' + esc(totals.autoHint) + '</span></div>');
    if (totals.voucher) rows.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_T + '</span><span>' + esc(totals.voucher.source === 'code' ? 'Mã ' + totals.voucher.code : totals.voucher.title) + '</span><strong>−' + fmt(totals.voucher.amount) + '</strong></div>');
    else rows.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_T + '</span><span>Chưa chọn voucher</span></div>'); /* v2.5.0 — Figma 53:39653 */
    if (totals.pointVoucher) rows.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_W + '</span><span>' + esc(totals.pointVoucher.title) + '</span><strong>−' + fmt(totals.pointVoucher.amount) + '</strong></div>');
    else { var bal0 = loyalty ? (loyalty.getState().balance || 0) : 0; rows.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_W + '</span><span>' + bal0.toLocaleString('vi-VN') + ' điểm · đổi lấy voucher</span></div>'); }
    if (removedNote) rows.push('<div class="c8-off-row is-warn"><span>' + esc(removedNote) + '</span></div>');
    auto.className = 'c8-off-box';
    auto.innerHTML = '<div class="c8-off-list">' + rows.join('') + '</div><button type="button" class="c8-off-open" id="cafeOffOpen"><span class="c8-off-pic">' + IC_P + '</span><span>Chọn voucher, đổi điểm</span><svg class="co-row-chevron" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>';
    document.getElementById('cafeOffOpen').onclick = function () { document.getElementById('voucherBtn').click(); };
    document.getElementById('voucherBtn').hidden = true;
  }
  /* v2.4.0 — Figma 53:35383 "Ưu đãi — chọn voucher & đổi điểm (sheet, dùng chung)" + SRS BR-VOU-01 (1 voucher/đơn). */
  function hsd(v) { var d = v.expiresAt ? new Date(v.expiresAt) : null; if (d && !isNaN(d)) return 'HSD ' + d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); if (v.expires) return 'HSD ' + v.expires; return v.daysLeft != null ? 'Còn ' + Math.max(0, v.daysLeft) + ' ngày' : ''; }
  function renderVoucherSheet() {
    var draftNow = state.getDraft();
    var subtotal = state.cartSummary(draftNow).total;
    var totals = currentTotals();
    var autos = (data.autoPromotions || []).map(function (p) { var r = state.offerDiscount(p, subtotal, draftNow.lines); return { p: p, r: r, on: totals.autoPromotion && totals.autoPromotion.id === p.id }; }).filter(function (x) { return x.on; });
    document.getElementById('autoPromoSec').hidden = !autos.length;
    document.getElementById('autoPromoList').innerHTML = autos.map(function (x) { return '<div class="c8-vs-auto"><span class="promo-auto-badge">Tự động</span><span>' + esc(x.p.title) + '</span><strong>−' + fmt(totals.autoPromotion.amount) + '</strong></div>'; }).join('');
    var selectedId = checkout.voucherSelection && checkout.voucherSelection.kind === 'voucher' ? checkout.voucherSelection.id : null;
    var pointId = checkout.pointSelection ? checkout.pointSelection.id : null;
    var afterAuto = Math.max(0, totals.subtotal - (totals.autoPromotion ? totals.autoPromotion.amount : 0));
    var scored = state.availableVouchers().map(function (v) {
      if (v.source === 'wallet') return { v: v, k: 'point', r: { ok: afterAuto > 0, amount: Math.min(v.amount, afterAuto), reason: 'Đơn đã được giảm hết' } };
      return { v: v, k: 'main', r: state.offerDiscount(v, subtotal, draftNow.lines) };
    });
    var best = scored.filter(function (x) { return x.r.ok; }).sort(function (a, b) { return b.r.amount - a.r.amount; })[0];
    document.getElementById('voucherList').innerHTML = scored.length ? scored.map(function (x) {
      var v = x.v, on = x.k === 'point' ? pointId === v.id && !selectedId : selectedId === v.id;
      var meta = !x.r.ok ? (x.r.reason || 'Chưa đủ điều kiện') : [hsd(v), on ? 'Đã chọn' : ''].filter(Boolean).join(' · ');
      var badge = newPointId === v.id ? 'Mới · vừa đổi điểm' : best && best.v.id === v.id ? 'Lựa chọn tốt nhất' : '';
      return '<button type="button" class="c8-vs-pick' + (on ? ' is-on' : '') + '" data-voucher-id="' + esc(v.id) + '" data-kind="' + x.k + '"' + (x.r.ok ? '' : ' disabled') + '><span class="c8-vs-radio" aria-hidden="true"></span>' +
        window.c8Coupon({ value: v.type === 'free-drink' ? '1' : window.c8CouponValue(v), unit: v.type === 'free-drink' ? 'Đồ uống' : 'Giảm', title: v.title, desc: v.desc || v.scopeLabel || '', meta: meta, muted: !x.r.ok, badge: badge }) + '</button>';
    }).join('') : '<p class="c8-vs-note">Bạn chưa có voucher. Đổi điểm bên dưới để nhận voucher.</p>';
    var balance = loyalty ? loyalty.getState().balance : 0;
    var remRedeem = Math.max(0, totals.total);
    var opt = loyalty ? loyalty.redeemOptions(remRedeem, balance) : { fit: [], over: null, rateText: '' };
    function card(lv) { return window.c8Coupon({ value: window.c8CouponValue({ amount: lv.vnd }), unit: 'VND', title: 'Voucher ' + fmt(lv.vnd), meta: lv.points + ' điểm', action: 'Đổi', actionAttr: 'data-redeem="' + lv.points + '"' }); }
    document.getElementById('redeemBox').innerHTML = '<div class="c8-vs-pts"><span><b>Điểm khả dụng</b><small>' + esc((opt.rateText || '100 điểm = 10.000đ') + ' · bội số 100') + '</small></span><strong>' + balance.toLocaleString('vi-VN') + '</strong></div>' +
      (opt.fit.length ? opt.fit.slice(0, 3).map(card).join('')
        : opt.over ? '<p class="c8-vs-note is-warn">' + esc(loyalty.lossText(opt.over.vnd, remRedeem)) + '</p>' + card(opt.over)
        : '<p class="c8-vs-note">' + (remRedeem <= 0 ? 'Đơn đã được giảm hết.' : 'Chưa đủ điểm để đổi.') + '</p>');
    document.getElementById('voucherSheetSub').textContent = 'Bạn có ' + balance.toLocaleString('vi-VN') + ' điểm · chọn voucher hoặc đổi điểm ngay tại đây';
    var parts = [totals.voucher, totals.pointVoucher].filter(Boolean);
    var sum = (totals.autoPromotion ? totals.autoPromotion.amount : 0) + parts.reduce(function (a, v) { return a + v.amount; }, 0);
    document.getElementById('vsSumAmt').textContent = fmt(sum);
    document.getElementById('vsSumLabel').textContent = parts.length ? parts.map(function (v) { return v.title; }).concat(totals.autoPromotion ? ['KM tự động'] : []).join(' + ') : (totals.autoPromotion ? 'Chỉ KM tự động · chưa chọn voucher' : 'Chưa chọn voucher'); /* Figma 53:39814 */
    if (checkout.voucherSelection && checkout.voucherSelection.kind === 'code') document.getElementById('promoCodeInput').value = checkout.voucherSelection.code;
  }
  /* v1.3.2: chọn trong sheet là nháp — chỉ giữ khi bấm "Áp dụng"; đóng sheet cách khác thì trả lại như cũ. */
  var vSnap = null, vApplied = false, newPointId = null;
  document.getElementById('voucherBtn').addEventListener('click', function () {
    vSnap = JSON.stringify({ v: checkout.voucherSelection || null, p: checkout.pointSelection || null }); vApplied = false;
    newPointId = null; renderVoucherSheet(); ui.openSheet(voucherSheet);
  });
  document.getElementById('voucherApply').addEventListener('click', function () {
    vApplied = true; removedNote = ''; ui.closeSheet(voucherSheet); render();
    if ((checkout.voucherSelection || checkout.pointSelection) && window.appToast) window.appToast.success('Đã áp dụng voucher');
  });
  if (window.MutationObserver) new MutationObserver(function () {
    if (voucherSheet.classList.contains('is-open') || !vSnap) return;
    if (!vApplied) { var s0 = JSON.parse(vSnap); checkout.voucherSelection = s0.v; checkout.pointSelection = s0.p; writeCheckout(checkout); render(); }
    vSnap = null;
  }).observe(voucherSheet, { attributes: true, attributeFilter: ['class'] });
  document.getElementById('voucherList').addEventListener('click', function (event) {
    var b = event.target.closest('[data-voucher-id]');
    if (!b || b.disabled) return;
    var id = b.getAttribute('data-voucher-id');
    if (b.getAttribute('data-kind') === 'point') { checkout.pointSelection = (checkout.pointSelection && checkout.pointSelection.id === id) ? null : { id: id }; if (checkout.pointSelection) checkout.voucherSelection = null; writeCheckout(checkout); renderVoucherSheet(); render(); return; }
    checkout.voucherSelection = (checkout.voucherSelection && checkout.voucherSelection.id === id) ? null : { kind: 'voucher', id: id };
    if (checkout.voucherSelection) checkout.pointSelection = null;
    document.getElementById('promoCodeInput').value = '';
    writeCheckout(checkout); renderVoucherSheet(); render();
  });
  document.getElementById('promoCodeApply').addEventListener('click', function () {
    var input = document.getElementById('promoCodeInput');
    var msg = document.getElementById('promoCodeMsg');
    var code = input.value.trim().toUpperCase();
    if (!code) { msg.className = 'co-code-msg is-error'; msg.textContent = 'Vui lòng nhập mã khuyến mãi.'; return; }
    var offer = state.resolveSelectedOffer({ kind: 'code', code: code });
    if (!offer) { msg.className = 'co-code-msg is-error'; msg.textContent = 'Mã không tồn tại hoặc đã hết hạn.'; return; }
    var d = state.getDraft();
    var r = state.offerDiscount(offer, state.cartSummary(d).total, d.lines);
    if (!r.ok) { msg.className = 'co-code-msg is-error'; msg.textContent = 'Chưa áp dụng được: ' + r.reason.toLowerCase() + '.'; return; }
    checkout.voucherSelection = { kind: 'code', code: code }; checkout.pointSelection = null;
    writeCheckout(checkout);
    msg.className = 'co-code-msg is-ok'; msg.textContent = 'Đã áp dụng · giảm ' + fmt(r.amount);
    renderVoucherSheet(); render();
  });
  document.getElementById('redeemBox').addEventListener('click', function (event) {
    var b = event.target.closest('[data-redeem]');
    if (!b || b.disabled || !loyalty) return;
    var points = Number(b.getAttribute('data-redeem'));
    var remNow = currentTotals().total, loss = loyalty.lossText(loyalty.vndForPoints(points), remNow);
    /* v2.5.0 — Figma 53:39653 "Xác nhận đổi điểm": điểm hiện có → sau khi đổi, tỉ lệ, hạn voucher 30 ngày (SRS BR-LOY-07/08). */
    var bal = (loyalty.getState().balance || 0), val = loyalty.vndForPoints(points), exp = new Date(Date.now() + 30 * 864e5);
    var expTxt = String(exp.getDate()).padStart(2, '0') + '/' + String(exp.getMonth() + 1).padStart(2, '0') + '/' + exp.getFullYear();
    var rhtml = '<div class="c8-rd-box"><div><small>Điểm hiện có</small><b class="is-old">' + bal.toLocaleString('vi-VN') + '</b></div><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg><div><small>Sau khi đổi</small><b>' + (bal - points).toLocaleString('vi-VN') + '</b></div></div>' +
      '<div class="c8-rd-kv"><div><span>Tỉ lệ quy đổi</span><strong>100 điểm = ' + fmt(loyalty.vndForPoints(100)) + '</strong></div><div><span>Điểm sử dụng</span><strong>−' + points.toLocaleString('vi-VN') + ' điểm</strong></div><div><span>Hạn dùng voucher</span><strong>' + expTxt + '</strong></div><div><span>Giá trị voucher</span><strong class="is-big">' + fmt(val) + '</strong></div></div>' +
      '<p class="c8-rd-note">' + (loss ? esc(loss) + ' ' : '') + 'Điểm đã đổi không hoàn lại. Voucher dùng cho 1 hoá đơn, áp dụng cả mỹ phẩm và café.</p>';
    ui.confirm({ title: 'Đổi ' + points.toLocaleString('vi-VN') + ' điểm lấy voucher ' + fmt(val) + '?', text: 'Voucher vào Ví ưu đãi ngay, rồi hiện trong mục “Voucher của bạn” để chọn.', html: rhtml, confirmLabel: 'Xác nhận đổi', cancelLabel: 'Huỷ', danger: false }).then(function (yes) {
      if (!yes) return;
      var result = loyalty.redeemCustom(points);
      if (!result.ok) { if (window.appToast) window.appToast.error('Không đủ điểm để đổi.'); return; }
      /* v2.2.1: voucher vào ví, KHÔNG tự chọn — khách chọn rồi bấm Áp dụng. */
      newPointId = 'wallet:' + result.voucher.id;
      if (window.appToast) window.appToast.success('Đã thêm voucher ' + fmt(loyalty.vndForPoints(points)) + ' vào ví'); /* Figma 53:39814 */
      renderVoucherSheet(); render();
      var nv = document.querySelector('#voucherList [data-voucher-id="' + newPointId + '"]'); if (nv && nv.scrollIntoView) nv.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  });
  document.getElementById('voucherClear').addEventListener('click', function () {
    checkout.voucherSelection = null; checkout.pointSelection = null; writeCheckout(checkout);
    document.getElementById('promoCodeInput').value = '';
    var msg = document.getElementById('promoCodeMsg'); msg.className = 'co-code-msg'; msg.textContent = '';
    renderVoucherSheet(); render();
  });

  /* ── Thanh toán ──────────────────────────────────────────── */
  function renderPayment() {
    var m = state.paymentMethodById(checkout.paymentMethod);
    /* v2.1.0 — Figma: 4 lựa chọn dạng radio (VietQR · Ví điện tử · Thẻ · Tiền mặt) */
    var box = document.getElementById('payList2');
    if (box) {
      var IC = { qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/></svg>', wallet: '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>', card: '<svg viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg>', cash: '<svg viewBox="0 0 24 24"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 6v12M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1-3 2.5 1.3 2 3 2.5 3 1 3 2.5-1.3 2.5-3 2.5-3-1.1-3-2.5"/></svg>' };
      /* v2.4.0 — Figma 53:31016/40659: trang chỉ hiện 1 dòng phương thức đang chọn (bấm mở sheet); sheet có 3 lựa chọn.
         SRS BR-PAY-01: café chỉ VietQR · MoMo · thẻ (Visa/MC/JCB + ATM NAPAS), không tiền mặt; không có ZaloPay. */
      var cardIds = ['card', 'atm'];
      var cur = m.id, grp = cur === 'vietqr' ? 'qr' : cur === 'momo' ? 'wallet' : 'card';
      var OPTS = [['qr', 'vietqr', 'Chuyển khoản VietQR', 'Quét mã bằng app ngân hàng bất kỳ'], ['wallet', 'momo', 'Ví điện tử MoMo', 'Chuyển sang ứng dụng MoMo để xác nhận'], ['card', cardIds.indexOf(cur) !== -1 ? cur : 'card', 'Thẻ quốc tế · Thẻ ATM nội địa', 'Visa, Mastercard, JCB hoặc thẻ ATM NAPAS']];
      var sel = OPTS.filter(function (o) { return o[0] === grp; })[0];
      box.innerHTML = '<button type="button" class="co-row-btn c8-pay-row" data-pay-open><span class="c8-co-ic">' + IC[sel[0]] + '</span><span class="co-row-copy"><strong>' + esc(sel[2]) + '</strong><span>' + esc(sel[3]) + '</span></span><svg class="co-row-chevron" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></button>';
      window.__c8CafePayOpts = OPTS.map(function (o) { return '<span role="button" tabindex="0" class="co-opt' + (o[0] === grp ? ' is-on' : '') + '" data-pm2="' + o[1] + '" data-grp="' + o[0] + '"><span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic is-plain">' + IC[o[0]] + '</span><span class="co-opt-copy"><strong>' + esc(o[2]) + '</strong></span></span>'; }).join('');
      window.__c8CafePaySub = OPTS.reduce(function (a, o) { a[o[0]] = o[3]; return a; }, {});
    }
    document.getElementById('payBtnIcon').outerHTML = pmIcon(m).replace('class="pm-icon', 'id="payBtnIcon" class="pm-icon');
    document.getElementById('payBtnName').textContent = m.name;
    document.getElementById('payBtnNote').textContent = m.note;
  }
  function renderPaySheet() {
    renderPayment();
    var cur = state.paymentMethodById(checkout.paymentMethod).id, grp = cur === 'vietqr' ? 'qr' : cur === 'momo' ? 'wallet' : 'card';
    document.getElementById('payList').innerHTML = '<span class="co-opts c8-pay-opts">' + (window.__c8CafePayOpts || '').replace(/<\/strong><\/span><\/span>/g, '</strong></span></span>') + '</span>';
    Array.prototype.forEach.call(document.querySelectorAll('#payList .co-opt'), function (o) { if (o.dataset.grp === grp) { var c = o.querySelector('.co-opt-copy'); c.insertAdjacentHTML('beforeend', '<span>' + esc(window.__c8CafePaySub[grp]) + '</span>'); } });
  }
  document.getElementById('payList').addEventListener('click', function (e) {
    var o = e.target.closest('[data-pm2]'); if (!o) return;
    checkout.paymentMethod = o.dataset.pm2; writeCheckout(checkout); render(); renderPaySheet();
    setTimeout(function () { ui.closeSheet(paySheet); }, 180);
  });
  var pl2 = document.getElementById('payList2');
  if (pl2) pl2.addEventListener('click', function (e) {
    if (e.target.closest('[data-pay-open]')) document.getElementById('payBtn').click();
  });
  document.getElementById('payBtn').addEventListener('click', function () { document.getElementById('demoNewCustomer').checked = state.isDemoNewCustomer(); renderPaySheet(); ui.openSheet(paySheet); });
  document.getElementById('demoNewCustomer').addEventListener('change', function () {
    state.setDemoNewCustomer(this.checked);
    if (this.checked && !state.codEligibility().ok && checkout.paymentMethod === 'cod') { checkout.paymentMethod = 'vietqr'; writeCheckout(checkout); if (window.appToast) window.appToast.info('Khách mới chưa dùng được tiền mặt — đã chuyển sang VietQR.'); }
    renderPaySheet(); render();
  });
  document.getElementById('payList').addEventListener('click', function (event) {
    var b = event.target.closest('[data-pm]');
    if (!b || b.disabled) return;
    checkout.paymentMethod = b.getAttribute('data-pm');
    writeCheckout(checkout);
    renderPaySheet(); render();
    window.setTimeout(function () { ui.closeSheet(paySheet); }, 200);
  });
  Array.prototype.slice.call(document.querySelectorAll('[data-close-sheet]')).forEach(function (b) {
    b.addEventListener('click', function () { ui.closeSheet(b.closest('.sheet')); });
  });
  /* ── Giờ nhận món: lấy sớm nhất / hẹn giờ (theo giờ mở cửa từng chi nhánh) ── */
  /* Ô chọn giờ 24h (thay input type=time vốn hiển thị AM/PM theo máy). */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fillSelect(el, from, to, step, blank) {
    var html = blank ? '<option value="">--</option>' : '';
    for (var v = from; v <= to; v += step) html += '<option value="' + pad2(v) + '">' + pad2(v) + '</option>';
    el.innerHTML = html;
  }
  fillSelect(document.getElementById('demoH'), 0, 23, 1, true);
  fillSelect(document.getElementById('demoM'), 0, 59, 5, true);
  function getHM(hId, mId) { var h = document.getElementById(hId).value, m = document.getElementById(mId).value; return h && m ? h + ':' + m : (h ? h + ':00' : ''); }
  function setHM(hId, mId, v) {
    var p = /^(\d{1,2}):(\d{2})$/.exec(v || '');
    var hEl = document.getElementById(hId), mEl = document.getElementById(mId);
    hEl.value = p ? pad2(+p[1]) : '';
    if (p && !Array.prototype.some.call(mEl.options, function (o) { return o.value === p[2]; })) mEl.insertAdjacentHTML('beforeend', '<option value="' + p[2] + '">' + p[2] + '</option>');
    mEl.value = p ? p[2] : '';
  }
  /* ── Bộ cuộn Giờ : Phút kiểu iOS, bước 15 phút.
     v2.2.1: KHÔNG cuộn vòng nữa — mỗi cột chỉ có đúng các giá trị (phút 00 · 15 · 30 · 45; giờ = các giờ còn khung trống hôm nay),
     cuộn tới đầu/cuối là dừng. Phút không hợp lệ với giờ đang chọn bị mờ và tự bật về mốc hợp lệ gần nhất. ── */
  var ITEM_H = 40, REPS = 1, MID = 0, wheelH = document.getElementById('wheelH'), wheelM = document.getElementById('wheelM');
  var MINS = ['00', '15', '30', '45'];
  var wheel = { slots: [], hours: [], h: null, m: null };
  function validMins(h) { return wheel.slots.filter(function (t) { return t.slice(0, 2) === h; }).map(function (t) { return t.slice(3); }); }
  function valuesOf(col) { return col === wheelH ? wheel.hours : MINS; }
  function colHtml(values) {
    var html = '<div class="co-wheel-pad"></div>';
    for (var r = 0; r < REPS; r++) values.forEach(function (v, i) { html += '<div class="co-wheel-item" data-v="' + v + '" data-i="' + (r * values.length + i) + '" role="option">' + v + '</div>'; });
    return html + '<div class="co-wheel-pad"></div>';
  }
  function midIndex(col, v) { var vals = valuesOf(col); return MID * vals.length + Math.max(0, vals.indexOf(v)); }
  function scrollCol(col, idx, smooth) {
    col._cur = idx; col._lock = true;
    col.scrollTo({ top: idx * ITEM_H, behavior: smooth ? 'smooth' : 'auto' });
    clearTimeout(col._unlock);
    col._unlock = setTimeout(function () { col._lock = false; recenter(col); }, smooth ? 380 : 60);
  }
  /* Về bản sao ở giữa (cùng giá trị) — không thấy chuyển động. */
  function recenter(col) {
    var len = valuesOf(col).length; if (!len) return;
    var i = col._cur, target = MID * len + (((i % len) + len) % len);
    if (target !== i) { col._cur = target; col._lock = true; col.scrollTop = target * ITEM_H; setTimeout(function () { col._lock = false; }, 40); paintWheel(); }
  }
  function paintWheel() {
    var ok = validMins(wheel.h);
    wheelM.querySelectorAll('.co-wheel-item').forEach(function (el) { var on = +el.dataset.i === wheelM._cur; el.classList.toggle('is-disabled', ok.indexOf(el.dataset.v) === -1); el.classList.toggle('is-selected', on); el.setAttribute('aria-selected', String(on)); });
    wheelH.querySelectorAll('.co-wheel-item').forEach(function (el) { var on = +el.dataset.i === wheelH._cur; el.classList.toggle('is-selected', on); el.setAttribute('aria-selected', String(on)); });
  }
  /* Phút hợp lệ gần nhất theo vòng (đi tiếp theo chiều vừa kéo trước). */
  function nearestMin(h, want, dir) {
    var ok = validMins(h); if (!ok.length) return null;
    if (ok.indexOf(want) !== -1) return want;
    var w = Math.max(0, MINS.indexOf(want)), step = dir < 0 ? -1 : 1;
    /* Không vòng: tìm theo chiều vừa kéo trước, hết thì tìm chiều ngược lại. */
    for (var k = 1; k < MINS.length; k++) { var c = MINS[w + step * k]; if (c && ok.indexOf(c) !== -1) return c; }
    for (k = 1; k < MINS.length; k++) { c = MINS[w - step * k]; if (c && ok.indexOf(c) !== -1) return c; }
    return ok[0];
  }
  function commitWheel(smooth, dir) {
    var m = nearestMin(wheel.h, wheel.m, dir);
    if (m !== wheel.m) {
      wheel.m = m; scrollCol(wheelM, MINS.indexOf(m), smooth);
    }
    paintWheel();
    if (wheel.h && wheel.m) checkTime(wheel.h + ':' + wheel.m, true);
  }
  function onColScroll(col, isHour) {
    if (col._lock) return;
    clearTimeout(col._t);
    col._t = setTimeout(function () {
      var items = col.querySelectorAll('.co-wheel-item');
      var i = Math.max(0, Math.min(items.length - 1, Math.round(col.scrollTop / ITEM_H)));
      var dir = i - (col._cur || 0);
      var v = items[i].dataset.v;
      if (isHour) wheel.h = v; else wheel.m = v;
      scrollCol(col, i, Math.abs(col.scrollTop - i * ITEM_H) > 1);
      commitWheel(true, isHour ? 1 : dir);
    }, 110);
  }
  wheelH.addEventListener('scroll', function () { onColScroll(wheelH, true); });
  wheelM.addEventListener('scroll', function () { onColScroll(wheelM, false); });
  [wheelH, wheelM].forEach(function (col) {
    col.addEventListener('click', function (e) {
      var it = e.target.closest('.co-wheel-item'); if (!it || it.classList.contains('is-disabled')) return;
      if (col === wheelH) wheel.h = it.dataset.v; else wheel.m = it.dataset.v;
      scrollCol(col, +it.dataset.i, true); commitWheel(true, 1);
    });
    col.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault();
      var items = col.querySelectorAll('.co-wheel-item');
      var d = e.key === 'ArrowDown' ? 1 : -1, n = (col._cur || 0) + d, guard = 0;
      while (items[n] && items[n].classList.contains('is-disabled') && guard++ < 8) n += d;
      if (!items[n]) return;
      if (col === wheelH) wheel.h = items[n].dataset.v; else wheel.m = items[n].dataset.v;
      scrollCol(col, n, true); commitWheel(true, d);
    });
  });
  /* v2.2.0: chỉ hẹn trong hôm nay → ẩn hàng chọn ngày. */
  var pickDate = state.todayIso();
  function renderDays() {
    var days = state.pickupDays(store);
    document.getElementById('dateRow').hidden = days.length < 2;
    if (!days.some(function (d) { return d.date === pickDate && d.slots.length; })) { var first = days.find(function (d) { return d.slots.length; }); pickDate = first ? first.date : days[0].date; }
    document.getElementById('dateRow').innerHTML = days.map(function (d) {
      return '<button type="button" class="co-date' + (d.date === pickDate ? ' is-active' : '') + '" data-date="' + d.date + '" title="' + d.label + '"' + (d.slots.length ? '' : ' disabled') + '><span>' + d.short + '</span><strong>' + d.day.slice(0, 2) + '</strong></button>';
    }).join('');
  }
  document.getElementById('dateRow').addEventListener('click', function (e) {
    var b = e.target.closest('[data-date]'); if (!b || b.disabled) return;
    var keep = wheel.h && wheel.m ? wheel.h + ':' + wheel.m : null;
    pickDate = b.getAttribute('data-date'); renderDays(); buildWheel(keep);
  });
  /* Kéo chuột để xoay (mô phỏng vuốt trên điện thoại). */
  [wheelH, wheelM].forEach(function (col) {
    var drag = null;
    col.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { y: e.clientY, top: col.scrollTop, moved: false };
      col.classList.add('is-dragging');
      try { col.setPointerCapture(e.pointerId); } catch (err) {}
    });
    col.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dy = e.clientY - drag.y;
      if (Math.abs(dy) > 3) drag.moved = true;
      col.scrollTop = drag.top - dy;
    });
    function end() {
      if (!drag) return;
      var moved = drag.moved; drag = null;
      col.classList.remove('is-dragging');
      if (moved) { col._suppressClick = true; setTimeout(function () { col._suppressClick = false; }, 0); col.dispatchEvent(new Event('scroll')); }
    }
    col.addEventListener('pointerup', end);
    col.addEventListener('pointercancel', end);
    col.addEventListener('click', function (e) { if (col._suppressClick) { e.stopImmediatePropagation(); } }, true);
  });
  function buildWheel(initial) {
    wheel.slots = state.pickupSlots(store, pickDate);
    var empty = document.getElementById('wheelEmpty'), box = document.getElementById('timeWheel');
    box.hidden = !wheel.slots.length; empty.hidden = !!wheel.slots.length;
    if (!wheel.slots.length) { empty.textContent = 'Không còn khung giờ trống trong giờ mở cửa hôm nay.'; wheel.h = wheel.m = null; checkTime(null); return; }
    wheel.hours = wheel.slots.map(function (t) { return t.slice(0, 2); }).filter(function (h, i, a) { return a.indexOf(h) === i; });
    var pick = initial && wheel.slots.indexOf(initial) !== -1 ? initial : (initial && wheel.slots.find(function (t) { return t >= initial; })) || wheel.slots[0];
    wheel.h = pick.slice(0, 2); wheel.m = pick.slice(3);
    wheelH.innerHTML = colHtml(wheel.hours); wheelM.innerHTML = colHtml(MINS);
    wheelH._cur = midIndex(wheelH, wheel.h); wheelM._cur = midIndex(wheelM, wheel.m);
    requestAnimationFrame(function () { scrollCol(wheelH, wheelH._cur); scrollCol(wheelM, wheelM._cur); });
    paintWheel();
    checkTime(pick, true);
  }

  var timeSheet = document.getElementById('timeSheet');
  var pendingTime = null;
  if (!checkout.pickup) checkout.pickup = { mode: 'asap' };
  function renderPickup() {
    var st = state.orderingStatus(store);
    if (checkout.pickup.mode === 'scheduled') {
      var v = state.validatePickupTime(store, checkout.pickup.time, checkout.pickup.date);
      if (!v.ok) { checkout.pickup = { mode: 'asap' }; writeCheckout(checkout); if (window.appToast) window.appToast.info('Giờ hẹn cũ không còn hợp lệ, vui lòng chọn lại.'); }
    }
    /* v2.2.0: giờ đặt và giờ lấy đều phải trong giờ mở cửa hôm nay — áp dụng cho cả Lấy ngay và Hẹn giờ. */
    if (!st.ok && checkout.pickup.mode === 'scheduled') { checkout.pickup = { mode: 'asap' }; writeCheckout(checkout); }
    var warn = document.getElementById('hoursWarn');
    warn.hidden = st.ok;
    if (!warn.hidden) warn.textContent = st.reason;
    document.getElementById('pickupAsap').disabled = !st.ok;
    document.getElementById('pickupLater').disabled = !st.ok || !st.canSchedule;
    var demo = state.getDemoNow();
    document.getElementById('demoNowBar').hidden = !demo;
    if (demo) document.getElementById('demoNowText').textContent = '⏱ Đang dùng giờ mô phỏng ' + demo;
    var sched = checkout.pickup.mode === 'scheduled';
    document.getElementById('pickupAsap').classList.toggle('active', !sched);
    document.getElementById('pickupAsap').setAttribute('aria-pressed', String(!sched));
    document.getElementById('pickupLater').classList.toggle('active', sched);
    document.getElementById('pickupLater').setAttribute('aria-pressed', String(sched));
    /* v2.1.0 — Figma: 2 lựa chọn dạng thẻ radio có icon + dòng phụ */
    var CLK = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
    var w0 = st.window || { start: 570, end: 1290 };
    document.getElementById('pickupAsap').innerHTML = '<span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic is-plain">' + CLK + '</span><span class="co-opt-copy"><strong>' + (st.ok ? 'Lấy sớm nhất · khoảng ' + state.fromMin(st.earliest) : 'Lấy sớm nhất') + '</strong><span>Sẵn sàng sau ' + esc(store.eta) + ' kể từ khi quầy xác nhận</span></span>';
    document.getElementById('pickupLater').innerHTML = '<span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic is-plain">' + CAL + '</span><span class="co-opt-copy"><strong>' + (sched ? 'Hẹn lấy ' + checkout.pickup.time + ' · ' + state.dayLabel(checkout.pickup.date) : 'Hẹn giờ lấy') + '</strong><span>Chọn giờ lấy hôm nay, ' + state.fromMin(w0.start) + ' – ' + state.fromMin(w0.end) + '</span></span>';
    ['pickupAsap', 'pickupLater'].forEach(function (id) { var b = document.getElementById(id); b.classList.add('co-opt'); b.classList.toggle('is-on', b.classList.contains('active')); });
    /* v2.4.0 — Figma không hiện dòng ghi chú giờ mở cửa dưới 2 lựa chọn (giờ mở cửa đã ghi trong thẻ "Hẹn giờ lấy"). */
    document.getElementById('pickupNote').textContent = '';
    return { ok: st.ok, window: st.window, earliest: st.earliest };
  }
  function setTimeMsg(text, ok) { var m = document.getElementById('timeMsg'); m.textContent = text || ''; m.className = 'co-code-msg' + (text ? (ok ? ' is-ok' : ' is-error') : ''); }
  function renderTimeSheet() {
    var st = state.orderingStatus(store);
    var w = st.window || { start: 450, end: 1290 };
    document.getElementById('timeRule').textContent = 'Mở cửa ' + state.fromMin(w.start) + ' – ' + state.fromMin(w.end) + ' · hẹn trong hôm nay, bước 15 phút';
    var td = new Date(); document.getElementById('timeDay').textContent = 'Hôm nay · ' + String(td.getDate()).padStart(2, '0') + '/' + String(td.getMonth() + 1).padStart(2, '0');
    renderDays();
    document.getElementById('timeConfirm').disabled = !pendingTime;
    setHM('demoH', 'demoM', state.getDemoNow());
  }
  function checkTime(t, quiet) {
    if (!t) { pendingTime = null; setTimeMsg(''); document.getElementById('timeConfirm').disabled = true; document.getElementById('timeConfirm').textContent = 'Chọn giờ này'; return; }
    var v = state.validatePickupTime(store, t, pickDate);
    pendingTime = v.ok ? v.time : null;
    setTimeMsg(v.ok ? '' : v.reason, v.ok); /* chỉ báo khi vượt giới hạn */
    document.getElementById('timeConfirm').disabled = !pendingTime;
    document.getElementById('timeConfirm').textContent = pendingTime ? 'Xác nhận · ' + pendingTime + ' ' + state.dayLabel(pickDate).toLowerCase() : 'Chọn giờ này';
  }
  document.getElementById('pickupAsap').addEventListener('click', function () { checkout.pickup = { mode: 'asap' }; writeCheckout(checkout); render(); });
  document.getElementById('pickupLater').addEventListener('click', function () {
    pendingTime = checkout.pickup.mode === 'scheduled' ? checkout.pickup.time : null;
    pickDate = checkout.pickup.mode === 'scheduled' && checkout.pickup.date ? checkout.pickup.date : state.todayIso();
    setTimeMsg('');
    renderTimeSheet(); ui.openSheet(timeSheet);
    buildWheel(pendingTime);
  });
  document.getElementById('timeConfirm').addEventListener('click', function () {
    if (!pendingTime) return;
    checkout.pickup = { mode: 'scheduled', time: pendingTime, date: pickDate }; writeCheckout(checkout);
    ui.closeSheet(timeSheet); render();
    if (window.appToast) window.appToast.success('Đã hẹn ' + pendingTime + ' · ' + state.dayLabel(pickDate));
  });
  document.getElementById('timeAsap').addEventListener('click', function () { checkout.pickup = { mode: 'asap' }; writeCheckout(checkout); ui.closeSheet(timeSheet); render(); });
  /* Giờ mô phỏng: áp dụng khi bấm "Áp dụng", hoặc ngay khi xoá trống ô; luôn có nút "Về giờ thật" ngoài sheet. */
  function applyDemoNow(value) {
    var prev = state.getDemoNow();
    state.setDemoNow(value || '');
    pendingTime = null;
    setTimeMsg('');
    /* Giờ hẹn đã chọn theo giờ cũ không còn giá trị khi đổi giờ mô phỏng → về "lấy sớm nhất". */
    if (checkout.pickup && checkout.pickup.mode === 'scheduled') { checkout.pickup = { mode: 'asap' }; writeCheckout(checkout); }
    renderTimeSheet(); buildWheel(null); render();
    if (window.appToast && prev !== state.getDemoNow()) window.appToast.info(state.getDemoNow() ? 'Giờ mô phỏng: ' + state.getDemoNow() : 'Đã về giờ thật (' + state.fromMin(state.nowMinutes()) + ')');
  }
  document.getElementById('demoNowSet').addEventListener('click', function () { applyDemoNow(getHM('demoH', 'demoM')); });
  document.getElementById('demoH').addEventListener('change', function () { if (!this.value) applyDemoNow(''); });
  document.getElementById('demoNowReset').addEventListener('click', function () { applyDemoNow(''); });
  document.getElementById('demoNowReset2').addEventListener('click', function () { applyDemoNow(''); });

  /* ── Tổng hợp ────────────────────────────────────────────── */
  /* v1.4 — voucher không còn đủ điều kiện (VD bớt món, đơn dưới mức tối thiểu) → tự gỡ và báo rõ lý do, kiểu Shopee. */
  var removedNote = '';
  function dropInvalidVouchers() {
    if (voucherSheet.classList.contains('is-open')) return;
    var t = currentTotals(), msgs = [];
    if (checkout.voucherSelection && !t.voucher) {
      var off = state.resolveSelectedOffer(checkout.voucherSelection);
      msgs.push('Đã gỡ ' + (off ? off.title : 'voucher') + (t.voucherError ? ': ' + t.voucherError.charAt(0).toLowerCase() + t.voucherError.slice(1) : ': voucher không còn dùng được'));
      checkout.voucherSelection = null;
    }
    if (checkout.pointSelection && !t.pointVoucher) { msgs.push('Đã gỡ voucher đổi điểm (' + (t.total > 0 ? 'không còn trong ví' : 'đơn đã được giảm hết') + ') — voucher vẫn còn trong ví'); checkout.pointSelection = null; }
    if (msgs.length) { writeCheckout(checkout); removedNote = msgs.join(' · '); if (window.appToast) window.appToast.info(removedNote); }
  }
  function render() {
    dropInvalidVouchers();
    draft = state.getDraft();
    list.innerHTML = draft.lines.map(lineMarkup).join('');
    var hasItems = draft.lines.length > 0;
    empty.hidden = hasItems;
    ['promoSection', 'reviewSummary'].forEach(function (id) { document.getElementById(id).hidden = !hasItems; });
    placeButton.disabled = !hasItems;
    var totals = currentTotals();
    var summary = state.cartSummary(draft);
    document.getElementById('billCountLabel').textContent = 'Tạm tính (' + summary.count + ' món)';
    document.getElementById('billSubtotal').textContent = fmt(totals.subtotal);
    document.getElementById('billAutoRow').hidden = !totals.autoPromotion;
    if (totals.autoPromotion) { document.getElementById('billAutoLabel').textContent = totals.autoPromotion.title; document.getElementById('billAuto').textContent = '−' + fmt(totals.autoPromotion.amount); }
    var pvRow = document.getElementById('billPointRow');
    if (!pvRow) { document.getElementById('billVoucherRow').insertAdjacentHTML('afterend', '<div class="co-bill-row is-discount" id="billPointRow" hidden><span>✦ Voucher đổi điểm</span><strong id="billPoint"></strong></div>'); pvRow = document.getElementById('billPointRow'); }
    pvRow.hidden = !totals.pointVoucher;
    if (totals.pointVoucher) { document.getElementById('billPoint').textContent = '−' + fmt(totals.pointVoucher.amount); pvRow.querySelector('span').textContent = totals.pointVoucher.title; }
    document.getElementById('billVoucherRow').hidden = !totals.voucher;
    if (totals.voucher) { document.getElementById('billVoucherLabel').textContent = totals.voucher.source === 'code' ? 'Mã ' + totals.voucher.code : totals.voucher.title; document.getElementById('billVoucher').textContent = '−' + fmt(totals.voucher.amount); }
    document.getElementById('reviewTotal').textContent = fmt(totals.total);
    var svd = totals.subtotal - totals.total; document.getElementById('billSavedRow').hidden = !(svd > 0); document.getElementById('billSaved').textContent = fmt(svd);
    var it = document.querySelector('#reviewList'); var ttl = it && it.closest('.co-section').querySelector('.co-title'); if (ttl) ttl.textContent = 'Món đã chọn (' + summary.count + ')';
    document.getElementById('billPoints').textContent = 'Dự kiến tích +' + totals.pointsEarned + ' điểm khi nhận món';
    var bt = document.getElementById('barTotal'); if (bt) bt.textContent = fmt(totals.total);
    var bs = document.getElementById('barSaved'); if (bs) { var sv = totals.subtotal - totals.total; bs.textContent = sv > 0 ? 'Tiết kiệm ' + fmt(sv) : ''; }
    var pv2 = document.getElementById('pointsBtnVal'); if (pv2 && window.COSMO8_LOYALTY) pv2.textContent = (window.COSMO8_LOYALTY.getState().balance || 0).toLocaleString('vi-VN') + ' điểm';
    renderPromo(totals);
    if (checkout.paymentMethod === 'cod' && !state.codEligibility().ok) { checkout.paymentMethod = 'vietqr'; writeCheckout(checkout); }
    renderPayment();
    var paySec = document.getElementById('payBtn').closest('.co-section');
    var zeroNote = document.getElementById('payZeroNote');
    if (!zeroNote) { paySec.insertAdjacentHTML('afterend', '<section class="co-section" id="payZeroNote" hidden><div class="co-head"><h2 class="co-title">Thanh toán</h2></div><div class="co-zero-pay">✓ Đơn 0đ — không cần thanh toán</div></section>'); zeroNote = document.getElementById('payZeroNote'); }
    paySec.hidden = hasItems && !totals.total; zeroNote.hidden = !(hasItems && !totals.total);
    var st = renderPickup();
    var m = state.paymentMethodById(checkout.paymentMethod);
    placeButton.disabled = !hasItems || !st.ok;
    placeButton.textContent = !st.ok ? 'Ngoài giờ mở cửa' : 'Đặt món';
  }

  document.getElementById('reviewStoreName').textContent = store.name;
  document.getElementById('reviewStoreMeta').textContent = store.address.replace(/, (TP\.|Thành phố) ?Hồ Chí Minh$/, '');
  document.getElementById('reviewBack').href = './order-cafe.html?back&store=' + encodeURIComponent(store.id);
  document.getElementById('reviewMenuLink').href = './order-cafe.html?store=' + encodeURIComponent(store.id);
  document.getElementById('reviewMenuLink2').href = './order-cafe.html?store=' + encodeURIComponent(store.id);
  /* Tên gọi khi nhận món: không bắt buộc; để trống thì quầy gọi theo tên tài khoản của khách. */
  var callInput = document.getElementById('callName');
  function accountName() {
    try {
      var p = JSON.parse(localStorage.getItem('cosmo8-profile')) || {};
      var full = [p.lastName, p.firstName].filter(Boolean).join(' ').trim();
      return full || (p.name ? String(p.name).trim() : '');
    } catch (e) { return ''; }
  }
  var acctName = accountName();
  /* v2.4.0 — Figma: điền sẵn tên tài khoản (vẫn sửa/xoá được; để trống thì quầy gọi theo tên tài khoản — SRS BR-CAF-10). */
  callInput.value = checkout.callName != null ? checkout.callName : acctName;
  callInput.placeholder = acctName || 'Ví dụ: Hoa';
  callInput.addEventListener('input', function () { checkout.callName = callInput.value; writeCheckout(checkout); });
  var vat = window.vatInvoice ? window.vatInvoice.mount(document.getElementById('vatSection')) : null;
  placeButton.addEventListener('click', function () {
    if (placeButton.disabled) return;
    var callName = callInput.value.replace(/\s+/g, ' ').trim() || acctName;
    var vatCheck = vat ? vat.validate() : { ok: true, value: null };
    if (!vatCheck.ok) { if (window.appToast) window.appToast.error(vatCheck.message); return; }
    var m = state.paymentMethodById(checkout.paymentMethod);
    var totals = currentTotals();
    var selection = totals.voucher ? checkout.voucherSelection : null;
    placeButton.disabled = true;
    if (window.appLoading) window.appLoading.show('Đang tạo đơn…');
    window.cafeOrderService.placeOrder(idempotencyKey, { paymentMethod: m.id, voucherSelection: selection, pointSelection: totals.pointVoucher ? checkout.pointSelection : null, pickup: checkout.pickup, callName: callName, vatInvoice: vatCheck.value }).then(function (order) {
      checkout.voucherSelection = null; checkout.pointSelection = null; checkout.pickup = { mode: 'asap' }; writeCheckout(checkout);
      if (window.appLoading) window.appLoading.hide();
      /* v1.3.2: đơn 0đ (voucher trừ hết) — không cần qua trang thanh toán. */
      window.location.href = order.status === 'awaiting_payment'
        ? './cafe-payment.html?order=' + encodeURIComponent(order.id)
        : './cafe-order-status.html?order=' + encodeURIComponent(order.id) + '&placed=1';
    }).catch(function (error) {
      if (window.appLoading) window.appLoading.hide();
      placeButton.disabled = false;
      if (window.appToast) window.appToast.error(error.message);
    });
  });
  render();
  /* v1.2: khách chọn "Hẹn giờ lấy" ở màn mở đầu → tự mở bộ chọn giờ một lần. */
  try {
    var intent = localStorage.getItem('cosmo8-cafe-intent');
    localStorage.removeItem('cosmo8-cafe-intent');
    if (intent === 'scheduled' && checkout.pickup.mode !== 'scheduled') setTimeout(function () { document.getElementById('pickupLater').click(); }, 350);
  } catch (e) {}
})();
