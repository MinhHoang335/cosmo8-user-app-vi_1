/* v1.9.0 — Menu nước tại quán: dùng lại thực đơn/bảng tùy chọn của luồng đặt nước (order-cafe.js),
   chi nhánh khóa theo QR, đầu trang là thanh vị trí. Chỉ mở khi đang trong phiên vừa quét QR (cùng tab). */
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
    bar.innerHTML = ui.locationHtml(svc.currentLocation());
    var html = '';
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
  document.getElementById('soLeave').addEventListener('click', function (e) {
    e.preventDefault();
    var href = this.getAttribute('href');
    window.cafeUi.confirm({ title: 'Rời Đặt món tại quán?', text: 'Giỏ hàng vẫn được giữ. Muốn quay lại đặt món, bạn cần quét lại mã QR tại bàn hoặc quầy.', confirmLabel: 'Rời đi', cancelLabel: 'Ở lại' })
      .then(function (yes) { if (yes) { svc.endFlow(); window.location.href = href; } });
  });
})();
