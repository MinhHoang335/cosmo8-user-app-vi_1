/* v1.9.2 — Thanh trạng thái Trang chủ (nằm ngay trên thanh điều hướng).
   1) Đặt món tại quán: khách còn trong phiên và giỏ còn món chưa đặt (v1.9.7) mà lỡ bấm sang tab khác → hiện giỏ tại quán
      (vị trí, số món, tạm tính) để quay lại đặt tiếp, không phải quét lại. Có bubble gọi nhân viên → gộp nút Gọi NV vào cùng thanh.
   2) Có đơn nước đang xử lý (đặt trước qua app hoặc tại quán) → hiện đơn gần nhất / số đơn, chạm để theo dõi. */
(function () {
  var state = window.cafeOrderState, svc = window.silenceService, ui = window.silenceUi;
  var device = document.querySelector('.device');
  if (!state || !device || !document.querySelector('.tab-bar')) return;
  var esc = ui ? ui.esc : function (v) { return String(v); };
  var fmt = state.formatVnd;
  var ACTIVE = ['awaiting_payment', 'placed', 'making', 'ready'];
  var dock = document.createElement('div');
  dock.className = 'home-dock'; dock.hidden = true;
  dock.setAttribute('aria-label', 'Trạng thái đặt nước');
  device.appendChild(dock);
  var ICON = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    cup: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path d="m12 8 1-6h2"/></svg>',
    chev: '<svg class="home-dock-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
  };
  function silenceRow() {
    if (!svc || !svc.flowActive()) return '';
    var loc = svc.currentLocation(); if (!loc) return '';
    var draft = null;
    try { draft = JSON.parse(localStorage.getItem('cosmo8-silence-draft-' + svc.accountId())); } catch (e) {}
    var lines = (draft && Array.isArray(draft.lines) ? draft.lines : []).filter(function (l) { return state.itemById(l.productId); });
    var sum = state.cartSummary({ lines: lines });
    /* v1.9.7: chỉ hiện khi giỏ tại quán còn món chưa đặt. Đặt xong (giỏ trống) → chỉ còn dòng theo dõi đơn. */
    if (!sum.count) return '';
    var href = '../silence/silence-checkout.html';
    var sub = sum.count + ' món · ' + fmt(sum.total) + ' · Xem giỏ';
    return '<div class="home-dock-row is-onsite"><a class="home-dock-main" href="' + href + '"><span class="home-dock-icon">' + ICON.pin + '</span>' +
      '<span class="home-dock-copy"><strong>Đặt tại quán · ' + esc(loc.type === 'TABLE' ? loc.tableLabel : 'Tầng 1 · Quầy') + '</strong><span>' + esc(sub) + '</span></span>' + ICON.chev + '</a>' +
      (ui && ui.callBtnHtml ? ui.callBtnHtml() : '') + '</div>';
  }
  function ordersRow() {
    var me = state.currentCustomerId ? state.currentCustomerId() : null;
    var list = state.getOrders().filter(function (o) { return ACTIVE.indexOf(o.status) !== -1 && (!o.customerId || o.customerId === me); });
    if (!list.length) return '';
    list.sort(function (a, b) { return Date.parse(b.createdAt) - Date.parse(a.createdAt); });
    var o = list[0], onsite = o.orderChannel === 'SILENCE_QR';
    var st = state.statusLabel(o.status);
    if (onsite && svc && o.payment && o.payment.status === 'pending_collection') st += ' · ' + svc.paymentBadge(o).label;
    var store = state.storeById(o.storeId);
    var where = onsite ? 'Tại quán · ' + (o.serviceLocation ? o.serviceLocation.label : '') : 'Đặt qua app · ' + (store ? store.name.replace('COSMO8 ', '') : '');
    var href = list.length > 1 ? '../orders/order-history.html?type=cafe' : onsite ? '../silence/silence-order-status.html?order=' + encodeURIComponent(o.id) : '../cafe/cafe-order-status.html?order=' + encodeURIComponent(o.id);
    var title = list.length > 1 ? list.length + ' đơn nước đang xử lý' : 'Đơn ' + o.id + ' · ' + st;
    var sub = list.length > 1 ? 'Mới nhất: ' + o.id + ' · ' + st : where;
    return '<div class="home-dock-row is-order"><a class="home-dock-main" href="' + href + '"><span class="home-dock-icon">' + ICON.cup + '</span>' +
      '<span class="home-dock-copy"><strong>' + esc(title) + '</strong><span>' + esc(sub) + '</span></span><span class="home-dock-cta">Theo dõi</span>' + ICON.chev + '</a></div>';
  }
  var last = null;
  function render() {
    var html = silenceRow() + ordersRow();
    if (html !== last) {
      last = html;
      dock.innerHTML = html;
      dock.hidden = !html;
      device.classList.toggle('has-home-dock', !!html);
      device.classList.toggle('has-home-dock-2', dock.children.length > 1);
    }
    if (ui && ui.renderBubble) ui.renderBubble();
  }
  render();
  setInterval(render, 2000);
  window.addEventListener('storage', function () { last = null; render(); });
  window.addEventListener('pageshow', function () { last = null; render(); });
})();
