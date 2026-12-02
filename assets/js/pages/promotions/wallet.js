(function () {
  /* v5 — Lịch sử dùng voucher: CHỈ hiển thị voucher đã dùng (đổi điểm, cafe, mỹ phẩm, vận chuyển),
     gom theo tháng, mới nhất trước. Nhấn vào dòng để xem chi tiết / mở đơn hàng liên quan. */
  function read(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(v) { return Number(Math.round(v || 0)).toLocaleString('vi-VN') + ' ₫'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dt(iso) { var d = new Date(iso); return isNaN(d) ? '' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function monthKey(iso) { var d = new Date(iso); return isNaN(d) ? 'Khác' : 'Tháng ' + (d.getMonth() + 1) + '/' + d.getFullYear(); }

  var stores = window.COSMO8_STORES && window.COSMO8_STORES.all ? window.COSMO8_STORES.all() : [];
  function storeName(id) { var s = Array.isArray(stores) ? stores.find(function (x) { return x.id === id; }) : null; return s ? s.name : ''; }

  var ICON = {
    cafe: '<svg viewBox="0 0 24 24"><path d="M5 8h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 9h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M9 3v2M13 3v2"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><path d="M10.4 2.8h3.2v2.5h-3.2z"/><path d="M8.4 8.8a3.6 3.6 0 0 1 2-3.2v-.3h3.2v.3a3.6 3.6 0 0 1 2 3.2V19a2 2 0 0 1-2 2h-3.2a2 2 0 0 1-2-2z"/></svg>',
    ship: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    store: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2z"/></svg>'
  };

  function collect() {
    var out = [], seen = {};
    function push(e) { var k = e.key; if (k && seen[k]) return; if (k) seen[k] = 1; out.push(e); }
    /* 1. Đơn cafe đặt online (không tính đơn đã hủy — voucher đã được hoàn). */
    read('cosmo8-cafe-orders-v2', []).forEach(function (o) {
      if (!o || o.status === 'cancelled') return;
      if (o.pointVoucher) { var pv = o.pointVoucher; push({ key: 'w:' + pv.walletId, kind: 'cafe', tag: 'Đổi điểm · cafe online', title: pv.title, amount: pv.amount, at: o.createdAt, where: 'Đơn ' + o.id + (storeName(o.storeId) ? ' · ' + storeName(o.storeId) : ''), href: '../cafe/cafe-order-status.html?order=' + encodeURIComponent(o.id) }); }
      if (!o.voucher) return;
      var v = o.voucher;
      push({ key: v.source === 'wallet' ? 'w:' + v.walletId : 'c:' + v.id, kind: 'cafe', tag: 'Cafe · online', title: v.title || 'Voucher cafe', amount: v.amount, at: o.createdAt,
        where: 'Đơn ' + o.id + (storeName(o.storeId) ? ' · ' + storeName(o.storeId) : ''), href: '../cafe/cafe-order-status.html?order=' + encodeURIComponent(o.id) });
    });
    /* 2. Đơn mỹ phẩm (voucher shop + voucher vận chuyển). */
    read('cosmo8-shop-orders-v1', []).forEach(function (o) {
      if (!o || !o.totals || o.status === 'cancelled') return;
      var href = '../shop/shop-order.html?order=' + encodeURIComponent(o.id);
      var sv = o.totals.shopVoucher, fv = o.totals.shipVoucher, pv = o.totals.pointVoucher;
      if (pv) push({ key: 'w:' + pv.walletId, kind: 'shop', tag: 'Đổi điểm · mỹ phẩm', title: pv.title, amount: pv.amount, at: o.createdAt, where: 'Đơn ' + o.id, href: href });
      if (sv) push({ key: sv.source === 'wallet' ? 'w:' + sv.walletId : 's:' + sv.id, kind: 'shop', tag: 'Mỹ phẩm · online', title: sv.title, amount: sv.amount, at: o.createdAt, where: 'Đơn ' + o.id, href: href });
      if (fv) push({ key: 's:' + fv.id, kind: 'ship', tag: 'Vận chuyển', title: fv.title, amount: fv.amount, at: o.createdAt, where: 'Đơn ' + o.id, href: href });
    });
    /* 3. Voucher đổi điểm đã dùng tại quầy (không gắn đơn online). */
    var L = window.COSMO8_LOYALTY;
    if (L) L.getState().vouchers.filter(function (v) { return v.used; }).forEach(function (v) {
      var amount = v.points && L.vndForPoints ? L.vndForPoints(v.points) : (parseInt(String(v.value || 0), 10) || 0) * 1000;
      push({ key: 'w:' + v.id, kind: 'store', tag: 'Đổi điểm · tại quầy', title: v.title || ('Voucher ' + fmt(amount)), amount: amount, at: v.usedAt, where: 'Quét mã thành viên tại quầy' + (v.points ? ' · đổi từ ' + v.points + ' điểm' : '') });
    });
    /* 4. Voucher cafe / shop đã đánh dấu dùng nhưng không tìm thấy đơn (dữ liệu cũ). */
    var cafeV = ((window.COSMO8_CAFE_DATA || {}).personalVouchers) || [];
    read('cosmo8-cafe-used-vouchers-v1', []).forEach(function (id) {
      var v = cafeV.find(function (x) { return x.id === id; });
      if (v) push({ key: 'c:' + id, kind: 'cafe', tag: 'Cafe', title: v.title, amount: v.amount || v.maxDiscount || 0, at: '', where: 'Đã dùng' });
    });
    var SD = window.COSMO8_SHOP_DATA || {};
    var shopV = (SD.shopVouchers || []).concat(SD.shipVouchers || []);
    read('cosmo8-shop-used-vouchers-v1', []).forEach(function (id) {
      var v = shopV.find(function (x) { return x.id === id; });
      if (v) push({ key: 's:' + id, kind: (v.shipAmount || v.shipPercent) ? 'ship' : 'shop', tag: 'Mỹ phẩm', title: v.title, amount: v.amount || v.shipAmount || 0, at: '', where: 'Đã dùng' });
    });
    /* 5. Lịch sử mẫu (demo) để trang không trống ở lần mở đầu. */
    var now = Date.now(), day = 864e5;
    push({ key: 'demo1', kind: 'store', tag: 'Đổi điểm · tại quầy', title: 'Voucher 50.000 ₫', amount: 50000, at: new Date(now - 9 * day).toISOString(), where: 'COSMO8 Nguyễn Huệ · hóa đơn #POS-20418 · đổi từ 100 điểm' });
    push({ key: 'demo2', kind: 'cafe', tag: 'Cafe · tại quầy', title: 'Quà chào mừng: giảm 20%', amount: 18000, at: new Date(now - 34 * day).toISOString(), where: 'COSMO8 Thảo Điền · hóa đơn #POS-19877' });
    out.sort(function (a, b) { return (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0); });
    return out;
  }

  var items = collect();
  var listEl = document.getElementById('walletList');
  var emptyEl = document.getElementById('walletEmpty');
  var summary = document.getElementById('walletSummary');

  function render() {
    emptyEl.hidden = items.length > 0;
    var saved = items.reduce(function (s, x) { return s + (x.amount || 0); }, 0);
    summary.innerHTML = items.length ? '<div class="wallet-stat"><small>Đã dùng</small><strong>' + items.length + ' voucher</strong></div><div class="wallet-stat"><small>Tổng tiết kiệm</small><strong>' + fmt(saved) + '</strong></div>' : '';
    var html = '', last = '';
    items.forEach(function (x, i) {
      var m = monthKey(x.at);
      if (m !== last) { html += '<div class="wallet-month">' + esc(m) + '</div>'; last = m; }
      html += '<button type="button" class="wallet-item" data-i="' + i + '"><span class="wallet-item-icon">' + ICON[x.kind] + '</span>' +
        '<span class="wallet-item-body"><strong>' + esc(x.title) + '</strong><span><span class="wallet-tag">' + esc(x.tag) + '</span>' + esc(dt(x.at) || 'Đã dùng') + '</span></span>' +
        '<span class="wallet-item-amount">' + (x.amount ? '−' + fmt(x.amount) : '') + '</span></button>';
    });
    listEl.innerHTML = html;
  }

  var detail = document.getElementById('voucherDetail');
  var backdrop = document.getElementById('voucherDetailBackdrop');
  var cta = document.getElementById('voucherDetailCta');
  var current = null;
  function set(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; }
  function openDetail(x) {
    current = x;
    set('voucherDetailTitle', x.title);
    set('voucherDetailDesc', x.amount ? 'Đã giảm ' + fmt(x.amount) : 'Đã sử dụng');
    set('voucherDetailExpiry', dt(x.at) || '—');
    var row = document.getElementById('voucherDetailExpiry'); if (row && row.previousElementSibling) row.previousElementSibling.textContent = 'Thời gian dùng:';
    set('voucherDetailProgram', 'ĐÃ SỬ DỤNG · ' + x.tag.toUpperCase());
    set('voucherDetailMeta', x.where);
    var terms = document.getElementById('voucherDetailTerms');
    if (terms) terms.innerHTML = '<li>Voucher chỉ dùng một lần và đã được trừ.</li><li>Nếu đơn online bị hủy, voucher sẽ được hoàn lại vào ví.</li>';
    cta.hidden = !x.href; cta.disabled = false; cta.textContent = 'Xem đơn hàng';
    detail.classList.add('is-open'); backdrop.classList.add('is-open');
  }
  function closeDetail() { detail.classList.remove('is-open'); backdrop.classList.remove('is-open'); }
  listEl.addEventListener('click', function (e) { var b = e.target.closest('.wallet-item'); if (b) openDetail(items[+b.dataset.i]); });
  var close = document.getElementById('voucherDetailClose');
  if (close) close.addEventListener('click', closeDetail);
  backdrop.addEventListener('click', closeDetail);
  cta.addEventListener('click', function () { if (current && current.href) location.href = current.href; });
  render();
})();
