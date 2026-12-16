/* v1.9.0 — Menu nước tại quán: dùng lại thực đơn/bảng tuỳ chọn của luồng đặt nước (order-cafe.js),
   chi nhánh khoá theo QR, đầu trang là thanh vị trí. Chỉ mở khi đang trong phiên vừa quét QR (cùng tab). */
(function () {
  var svc = window.silenceService, ui = window.silenceUi;
  if (!svc.flowActive()) {
    window.COSMO8_SILENCE_MENU = { storeId: null };
    window.location.replace('./silence-order.html');
    return;
  }
  window.COSMO8_SILENCE_MENU = { storeId: svc.data.branch.id };
  var bar = document.getElementById('soLocBar'), notice = document.getElementById('soNotice');
  function render() {
    /* v2.1.0 — Figma "Đặt món tại quán — Thực đơn": nhãn bàn trắng + chi nhánh/tầng, dòng ưu đãi tại quán. */
    var loc = svc.currentLocation(), stn = loc ? (svc.station(loc.stationId) || {}) : {};
    bar.innerHTML = loc ? '<div class="c8-table-bar"><span class="c8-table-pill">' + ui.esc(stn.tableLabel || (stn.floor ? 'Quầy T' + stn.floor : 'Quầy')) + '</span><span class="c8-table-copy"><strong>' + ui.esc(svc.data.branch.short + (stn.floor ? ' · Tầng ' + stn.floor : '')) + '</strong><span>' + (loc.type === 'TABLE' ? 'Nhân viên mang món ra bàn' : 'Nhận món tại quầy tầng ' + (stn.floor || 1) + ' khi được gọi tên') + '</span></span></div>' : ui.locationHtml(loc);
    var html = '';
    var op = ((window.COSMO8_CAFE_DATA || {}).autoPromotions || []).filter(function (x) { return x.channels && x.channels.length === 1 && x.channels[0] === 'onsite'; })[0];
    if (op) html += '<div class="c8-promo-line"><svg viewBox="0 0 24 24"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m15 9-6 6M9 9h.01M15 15h.01"/></svg><span>Ưu đãi tại quán: giảm ' + op.percent + '% đơn từ ' + (op.minSubtotal || 0).toLocaleString('vi-VN') + 'đ (tối đa ' + (op.maxDiscount || 0).toLocaleString('vi-VN') + 'đ)</span></div>';
    if (!svc.onsiteOpen()) html += '<div class="so-notice is-warn">Cửa hàng đang tạm ngừng nhận đơn tại quán. Bạn vẫn xem được thực đơn; đặt món sẽ mở lại khi quầy nhận đơn.</div>';
    var mine = svc.myActiveOrders();
    if (mine.length) {
      var o = mine[0];
      html += '<a class="so-notice is-link" href="./silence-order-status.html?order=' + encodeURIComponent(o.id) + '"><span><strong>' + mine.length + ' đơn tại quán đang xử lý</strong><span>' + ui.esc(o.id + ' · ' + window.cafeOrderState.statusLabel(o.status) + ' · ' + svc.paymentBadge(o).label) + '</span></span><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></a>';
    }
    notice.innerHTML = html;
  }
  render();
  window.addEventListener('storage', render);
  /* v1.9.2: quay lại không kết thúc phiên — Trang chủ có thanh "Đặt tại quán" để vào lại giỏ. */
  document.getElementById('soLeave').addEventListener('click', function () { if (window.appToast) window.appToast.flash('Giỏ tại quán vẫn được giữ — chạm thanh "Đặt tại quán" ở Trang chủ để quay lại', 'info'); });
})();
