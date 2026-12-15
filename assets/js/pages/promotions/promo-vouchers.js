/* Trang Ưu đãi: voucher khách đang có (bấm để hiện QR quét tại quầy) + đánh dấu các chương trình khuyến mãi tự động. */
(function () {
  var list = document.getElementById('myVoucherList'); if (!list) return;
  var ui = window.cafeUi, esc = ui.escapeHtml;
  function read(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function fmt(n) { return Number(n).toLocaleString('vi-VN') + 'đ'; }

  function vouchers() {
    var out = [];
    var L = window.COSMO8_LOYALTY;
    if (L) L.getState().vouchers.filter(function (v) { return !v.used && !L.isExpired(v); }).forEach(function (v) {
      var amount = v.points ? L.vndForPoints(v.points) : (parseInt(String(v.value || 0), 10) || 0) * 1000;
      var dl = L.daysLeft(v), d = v.expiresAt ? new Date(v.expiresAt) : null;
      out.push({ id: v.id, scope: 'Mỹ phẩm & Cafe', title: 'Voucher ' + fmt(amount), desc: 'Đổi từ ' + (v.points || 0) + ' điểm · dùng kèm voucher khác' + (v.extendedOnce ? ' · đã gia hạn do cửa hàng hủy đơn' : ''), value: Math.round(amount / 1000) + 'K', unit: 'GIẢM', code: 'PT-' + String(v.id).slice(-6).toUpperCase(), expires: d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear() + (dl != null && dl <= 3 ? ' · còn ' + Math.max(0, dl) + ' ngày' : '') : '', soon: dl != null && dl <= 3 });
    });
    var usedCafe = read('cosmo8-cafe-used-vouchers-v1', []);
    ((window.COSMO8_CAFE_DATA || {}).personalVouchers || []).filter(function (v) { return usedCafe.indexOf(v.id) === -1; }).filter(function (v) { return !window.COSMO8_LOYALTY || window.COSMO8_LOYALTY.tierAllows(v); }).forEach(function (v) {
      out.push({ id: v.id, scope: 'Chỉ Cafe', title: v.title, desc: v.desc + ' · chọn 1, dùng kèm voucher đổi điểm', value: v.type === 'free-drink' ? '1' : v.percent ? v.percent + '%' : Math.round(v.amount / 1000) + 'K', unit: v.type === 'free-drink' ? 'LY' : 'GIẢM', code: v.id.replace('pv-', 'CF-').toUpperCase(), expires: v.expires });
    });
    var usedShop = read('cosmo8-shop-used-vouchers-v1', []);
    var SD = window.COSMO8_SHOP_DATA || {};
    (SD.shopVouchers || []).concat(SD.shipVouchers || []).filter(function (v) { return usedShop.indexOf(v.id) === -1; }).filter(function (v) { return !window.COSMO8_LOYALTY || window.COSMO8_LOYALTY.tierAllows(v); }).forEach(function (v) {
      var ship = !!(v.shipAmount || v.shipPercent);
      out.push({ id: v.id, scope: ship ? 'Vận chuyển mỹ phẩm' : 'Chỉ Mỹ phẩm', title: v.title, desc: v.desc + (ship ? ' · dùng kèm voucher khác' : ' · chọn 1, dùng kèm voucher đổi điểm'), value: ship ? 'SHIP' : v.percent ? v.percent + '%' : Math.round(v.amount / 1000) + 'K', unit: ship ? 'FREE' : 'GIẢM', code: v.code || v.id.toUpperCase(), expires: v.expires, onlineOnly: ship });
    });
    return out;
  }
  var QR_ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/></svg>';
  function render() {
    var vs = vouchers();
    document.getElementById('myVoucherCount').textContent = vs.length;
    list.innerHTML = vs.length ? vs.map(function (v, i) {
      return '<button type="button" class="promo-voucher" data-i="' + i + '"><span class="promo-voucher-stub"><strong>' + esc(v.value) + '</strong><small>' + esc(v.unit) + '</small></span>' +
        '<span class="promo-voucher-body"><span class="promo-kind-tag is-voucher">VOUCHER · ' + esc(v.scope) + '</span><strong>' + esc(v.title) + '</strong><span>' + esc(v.desc || '') + '</span>' + (v.expires ? '<em' + (v.soon ? ' class="co-warn"' : '') + '>HSD ' + esc(v.expires) + '</em>' : '') + '</span>' +
        '<span class="promo-voucher-cta">' + (v.onlineOnly ? '<span>Dùng<br>online</span>' : QR_ICON + '<span>Dùng</span>') + '</span></button>';
    }).join('') : '<p class="cafe-variant-hint">Bạn chưa có voucher. Chuyển sang tab Đổi điểm để đổi voucher.</p>';
    list._data = vs;
  }
  function qrSvg(seed) {
    var n = 25, cells = '', h = 0;
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    function rnd() { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }
    function finder(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#111"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#111"/>'; }
    for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) {
      var inF = (xx < 8 && yy < 8) || (xx > n - 9 && yy < 8) || (xx < 8 && yy > n - 9);
      if (!inF && rnd() > 0.52) cells += '<rect x="' + xx + '" y="' + yy + '" width="1" height="1"/>';
    }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Mã QR voucher"><g fill="#111">' + cells + '</g>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  }
  var sheet = document.createElement('section');
  sheet.className = 'sheet co-sheet promo-qr-sheet'; sheet.setAttribute('data-cafe-sheet', ''); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-hidden', 'true'); sheet.setAttribute('inert', '');
  document.querySelector('.device').appendChild(sheet);
  var timer = null;
  function openQr(v) {
    var left = 300;
    sheet.innerHTML = '<div class="sheet-handle"></div><div class="sheet-header"><div class="sheet-title">Dùng voucher</div><button class="sheet-close" type="button" data-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="m18 6-12 12M6 6l12 12"/></svg></button></div>' +
      '<div class="sheet-body promo-qr-body"><span class="promo-kind-tag is-voucher">VOUCHER · ' + esc(v.scope) + '</span><strong class="promo-qr-title">' + esc(v.title) + '</strong><span class="cafe-variant-hint">' + esc(v.desc || '') + '</span>' +
      (v.onlineOnly ? '<div class="promo-qr-online">Voucher này chỉ dùng khi đặt hàng online. Chọn voucher ở bước Thanh toán đơn mỹ phẩm.</div><a class="btn btn-lg btn-primary btn-block" href="../shop/shop-cart.html">Đến giỏ hàng</a>'
        : '<div class="promo-qr-box">' + qrSvg(v.code + Date.now()) + '</div><div class="promo-qr-code">' + esc(v.code) + '</div><div class="promo-qr-timer">Mã làm mới sau <b id="qrLeft">5:00</b> · ảnh chụp màn hình không dùng được</div><ol class="pay-steps"><li>Đưa mã này cho nhân viên thu ngân quét trước khi thanh toán.</li><li>Voucher được trừ trực tiếp vào hóa đơn nếu đủ điều kiện.</li>' + (v.scope !== 'Chỉ Mỹ phẩm' ? '<li>Đặt nước online: chọn voucher ở bước Xác nhận đơn.</li>' : '<li>Đặt online: chọn voucher ở bước Thanh toán.</li>') + '</ol>') +
      (v.expires ? '<p class="cafe-variant-hint">Hạn sử dụng: ' + esc(v.expires) + '</p>' : '') + '</div>';
    ui.openSheet(sheet);
    if (timer) clearInterval(timer);
    timer = setInterval(function () { left -= 1; var el = document.getElementById('qrLeft'); if (!el || left < 0) { clearInterval(timer); return; } el.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); }, 1000);
  }
  sheet.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) { ui.closeSheet(sheet); clearInterval(timer); } });
  list.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) openQr(list._data[+b.getAttribute('data-i')]); });

  /* Đánh dấu khuyến mãi tự động: thêm nhãn, bỏ cảm giác "bấm để dùng". */
  Array.prototype.slice.call(document.querySelectorAll('[data-promo-panel="offers"] .promotion-ticket')).forEach(function (t) {
    t.classList.add('is-auto-promo');
    var body = t.querySelector('.promotion-ticket-body');
    if (body && !body.querySelector('.promo-kind-tag')) body.insertAdjacentHTML('afterbegin', '<span class="promo-kind-tag is-auto">Tự động áp dụng</span>');
  });
  render();
})();
