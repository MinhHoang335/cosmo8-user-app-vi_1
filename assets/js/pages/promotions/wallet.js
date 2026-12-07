/* v1.8.6 — Ví ưu đãi: voucher & coupon riêng của khách, 2 tab "Đang có" / "Đã dùng".
   Chi tiết voucher: wallet.html?v=<id>. Dữ liệu + hàm vẽ dùng chung lấy từ window.C8Promo (promotions.js). */
(function () {
  var P = window.C8Promo, screen = document.getElementById('pvScreen');
  if (!P || !screen) return;
  var esc = P.esc, q = new URLSearchParams(location.search), data = P.walletVouchers();

  var vid = q.get('v');
  if (vid) {
    var all = data.active.concat(data.used), v = all.filter(function (x) { return x.id === vid; })[0];
    if (v) {
      document.querySelector('.device').classList.add('pv-no-tabbar');
      var inWallet = data.active.indexOf(v) > -1;
      screen.innerHTML = P.header('Chi tiết voucher', '', './wallet.html?back') + '<div class="screen-content pv-content">' +
        P.detail(v, [['Nguồn', v.source], ['Hạn dùng', v.hsd + ' 23:59'], ['Trạng thái', inWallet ? 'Trong ví' : (v.state || 'Đã dùng').toLowerCase().replace(/^./, function (c) { return c.toUpperCase(); })]],
          ['Dùng cho 1 hoá đơn, không quy đổi thành tiền mặt hoặc chuyển nhượng.', 'Đưa mã QR tích điểm cho thu ngân — voucher tự áp dụng.', 'Không hoàn lại điểm sau khi đã đổi.']) + '</div>';
      if (!inWallet) screen.querySelector('.pv-detail-cta').remove();
      return;
    }
  }

  var tab = q.get('tab') === 'used' ? 'used' : 'active';
  function render() {
    var list = tab === 'active' ? data.active : data.used;
    screen.innerHTML = P.header('Ví ưu đãi', 'Voucher & coupon của bạn', './promotions.html?back') + '<div class="screen-content pv-content">' +
      '<div class="pv-tabs" role="tablist"><button type="button" role="tab" data-tab="active" class="' + (tab === 'active' ? 'is-active' : '') + '">Đang có (' + data.active.length + ')</button>' +
      '<button type="button" role="tab" data-tab="used" class="' + (tab === 'used' ? 'is-active' : '') + '">Đã dùng</button></div><div class="pv-panel">' +
      (list.length ? list.map(function (v) {
        return '<a class="pv-card' + (tab === 'used' ? ' is-used' : '') + '" href="./wallet.html?v=' + encodeURIComponent(v.id) + '">' + P.card(v, '<em>' + esc(tab === 'used' ? v.state : 'HSD ' + v.hsd) + '</em>') + '</a>';
      }).join('') : '<p class="pv-note pv-center">' + (tab === 'active' ? 'Bạn chưa có voucher. Đổi điểm ở tab Đổi điểm để nhận voucher.' : 'Chưa có voucher đã dùng.') + '</p>') +
      '<p class="pv-note pv-center">' + (tab === 'active' ? 'Voucher tự áp dụng khi bạn đưa mã QR tích điểm cho thu ngân.' : 'Voucher đã dùng hoặc hết hạn được lưu 90 ngày.') + '</p></div></div>';
  }
  screen.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (!t) return;
    tab = t.getAttribute('data-tab'); render();
    try { history.replaceState(null, '', tab === 'used' ? '?tab=used' : location.pathname); } catch (x) {}
  });
  render();
})();
