/* Thanh toán đơn mỹ phẩm: địa chỉ, giao hàng / nhận tại cửa hàng, voucher shop + voucher vận chuyển, dùng điểm, phương thức thanh toán. */
(function () {
  var S = window.shopState, svc = window.shopService, ui = window.cafeUi, esc = ui.escapeHtml, fmt = S.fmt;
  var PM = window.COSMO8_CAFE_DATA.paymentMethods;
  var TRUCK_IC = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>', STAR_IC = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>', PCT_IC = '<svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.2"/><circle cx="17" cy="17" r="2.2"/></svg>';
  var co = S.readCheckout();
  if (!co.shipping) co.shipping = { mode: 'delivery', carrier: 'ghn' };
  /* Mỹ phẩm chỉ giao tận nơi: chuyển trạng thái 'nhận tại cửa hàng' cũ (nếu còn lưu) sang giao hàng. */
  if (co.shipping.mode !== 'delivery') { co.shipping = { mode: 'delivery', carrier: co.shipping.carrier || 'ghn' }; S.writeCheckout(co); }
  if (!co.address) co.address = S.defaultAddress();
  if (!co.payment) co.payment = 'vietqr';
  function save() { S.writeCheckout(co); }
  var lines = S.checkoutLines(co);
  if (!lines.length) { if (co.buyNow) { co.buyNow = null; save(); } window.location.replace('./shop-cart.html'); return; }
  if (co.buyNow) document.getElementById('pageBack').setAttribute('href', '../products/product-detail.html?product=' + encodeURIComponent(co.buyNow.productId) + '&back');

  var PM_ICONS = { qr: 'QR', momo: 'MoMo', zalopay: 'Zalo', shopeepay: 'S', applepay: 'Pay', card: 'VISA', atm: 'ATM', cash: '₫' };
  function pmName(m) { return m.id === 'cod' ? 'Thanh toán khi nhận hàng (COD)' : m.name; }
  function pmNote(m) { return m.id === 'cod' ? 'Trả tiền mặt cho shipper hoặc tại quầy khi nhận' : m.note; }
  function pmIcon(m) { return '<span class="pm-icon pm-' + m.icon + '" aria-hidden="true">' + PM_ICONS[m.icon] + '</span>'; }
  function thumb(p) { return (p.image ? '<span class="shop-thumb is-sm has-img" aria-hidden="true"><img src="' + esc(p.image) + '" alt="" loading="lazy"></span>' : '<span class="shop-thumb is-sm tint-' + esc(p.tint || 'rose') + '" aria-hidden="true"><span class="shop-thumb-shape is-' + esc(p.shape || 'bottle') + '"></span></span>'); }
  var CHEV = '<svg class="co-row-chevron" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';

  /* Nếu chế độ nhận tại cửa hàng mà chưa chọn / cửa hàng không đủ hàng → chọn cửa hàng gần nhất đủ hàng. */
  function ensureStore() {
    if (co.shipping.mode !== 'pickup') return;
    var ps = S.pickupStores(lines);
    var cur = ps.find(function (x) { return x.store.id === co.shipping.storeId; });
    if (!cur || !cur.selectable) { var first = ps.find(function (x) { return x.ok; }) || ps.find(function (x) { return x.selectable; }); co.shipping.storeId = first ? first.store.id : null; }
  }
  function ensureCarrier() {
    if (co.shipping.mode !== 'delivery') return;
    var c = S.carrierById(co.shipping.carrier);
    if (!S.carrierStatus(c, co.address).ok) co.shipping.carrier = 'ghn';
  }

  /* v1.4 — voucher không còn đủ điều kiện → tự gỡ, báo lý do (toast + dòng nhắc dưới mục voucher). */
  var removedNote = { shop: '', ship: '' };
  function dropInvalid() {
    if (sheet.classList.contains('is-open')) return;
    var t = S.totals(lines, co), changed = false;
    if (co.shopVoucherId && !t.shopVoucher) { var v = S.shopVoucherList().find(function (x) { return x.id === co.shopVoucherId; }); removedNote.shop = 'Đã gỡ ' + (v ? v.title : 'voucher') + ': ' + (t.shopVoucherError ? t.shopVoucherError.charAt(0).toLowerCase() + t.shopVoucherError.slice(1) : 'không còn dùng được'); co.shopVoucherId = null; changed = true; }
    if (co.pointVoucherId && !t.pointVoucher) { removedNote.shop = (removedNote.shop ? removedNote.shop + ' · ' : '') + 'Đã gỡ voucher đổi điểm (đơn đã được giảm hết) — voucher vẫn còn trong ví'; co.pointVoucherId = null; changed = true; }
    if (co.shipVoucherId && !t.shipVoucher) { var sv = S.shipVoucherList().find(function (x) { return x.id === co.shipVoucherId; }); removedNote.ship = 'Đã gỡ ' + (sv ? sv.title : 'voucher vận chuyển') + ': ' + (t.shipVoucherError ? t.shipVoucherError.charAt(0).toLowerCase() + t.shipVoucherError.slice(1) : 'không còn dùng được'); co.shipVoucherId = null; changed = true; }
    if (changed) { save(); if (window.appToast) window.appToast.info([removedNote.shop, removedNote.ship].filter(Boolean).join(' · ')); }
  }
  function render() {
    ensureStore(); ensureCarrier(); dropInvalid();
    if (co.payment === 'cod' && codBlocked()) { co.payment = 'vietqr'; if (window.appToast) window.appToast.info('Đơn cần chuyển hàng: khách mới chưa dùng được tiền mặt — đã chuyển sang VietQR.'); }
    save();
    var t = S.totals(lines, co);
    var ship = co.shipping;
    /* Địa chỉ */
    var addr = document.getElementById('coAddress');
    addr.hidden = ship.mode !== 'delivery';
    addr.innerHTML = '<span class="shop-addr-pin"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span><span class="co-row-copy"><strong>' + esc(co.address.name) + ' <span class="shop-muted">· ' + esc(co.address.phone) + '</span></strong><span>' + esc(co.address.line + ', ' + co.address.ward + ', ' + co.address.city) + '</span></span>' + CHEV;
    /* Sản phẩm */
    /* v2.4.0 — Figma Thanh toán (53:30328): ảnh 52 nền #F3F2F0 · tên Medium 12 (không kèm dung tích) · "THƯƠNG HIỆU · phân loại · xN" Regular 11 xám · giá Bold 13 */
    document.getElementById('coItems').innerHTML = lines.map(function (l) {
      var nm = l.variantName ? String(l.product.name).replace(/\s+\d+(?:[.,]\d+)?\s?(ml|g)$/i, '') : l.product.name;
      return '<div class="shop-co-item c8-co-item">' + thumb(l.product) + '<div class="shop-co-item-main"><strong>' + esc(nm) + '</strong><span>' + esc(String(l.product.brand || '').toUpperCase()) + (l.variantName ? ' · ' + esc(l.variantName) : '') + ' · x' + l.qty + '</span></div><div class="shop-co-item-price"><strong>' + fmt(l.unit * l.qty) + '</strong></div></div>';
    }).join('');
    document.getElementById('coItemsTitle').textContent = 'Sản phẩm (' + t.itemCount + ')';
    /* Hình thức nhận */
    Array.prototype.slice.call(document.querySelectorAll('[data-ship-mode]')).forEach(function (b) { var on = b.getAttribute('data-ship-mode') === ship.mode; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    var row = document.getElementById('coShipRow');
    /* v2.1.0 — Figma: địa chỉ nằm trong mục Giao hàng; đơn vị vận chuyển hiện sẵn dạng danh sách chọn (radio). */
    var shipSec = row.closest('.co-section'), addrBox = document.getElementById('coAddress');
    if (addrBox && addrBox.parentNode !== shipSec) shipSec.insertBefore(addrBox, row);
    var carBox = document.getElementById('coCarriers');
    if (!carBox) { row.insertAdjacentHTML('afterend', '<div class="co-sub-label" id="coCarrierLabel">Đơn vị vận chuyển</div><div class="co-opts" id="coCarriers"></div>'); carBox = document.getElementById('coCarriers'); }
    var TRUCK = '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';
    var isDel = ship.mode === 'delivery';
    carBox.hidden = true; document.getElementById('coCarrierLabel').hidden = !isDel; row.hidden = false;   /* v2.4.0 — Figma: 1 dòng đơn vị vận chuyển đã chọn → mở sheet */
    if (document.getElementById('coCarrierLabel').nextElementSibling !== row) row.parentNode.insertBefore(document.getElementById('coCarrierLabel'), row);
    if (isDel) carBox.innerHTML = S.carriers().map(function (cc) {
      var ee = S.eta(cc), on = cc.id === ship.carrier;
      var when = cc.express ? 'Giao trong ' + cc.hours[0] + (cc.hours[1] > cc.hours[0] + 1 ? '–' + cc.hours[1] : '') + ' giờ (nội thành)' : 'Giao dự kiến ' + ee.long.replace(/^Nhận từ \S+ /, '').replace(/ đến \S+ /, ' – ');
      return '<button type="button" class="co-opt' + (on ? ' is-on' : '') + '" data-carrier="' + esc(cc.id) + '"><span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic">' + TRUCK + '</span><span class="co-opt-copy"><strong>' + esc(cc.name === 'Giao Hàng Tiết Kiệm' ? 'GHTK' : cc.name === 'Giao Hàng Nhanh' ? 'GHN' : cc.name) + '</strong><span>' + esc(when) + '</span></span><span class="co-opt-price">' + fmt(cc.fee) + '</span></button>';
    }).join('') + (t.freeShipGap > 0 ? '<span class="co-freeship-hint">Mua thêm ' + fmt(t.freeShipGap) + ' để được miễn phí vận chuyển</span>' : t.freeShip ? '<span class="co-freeship-hint is-ok">✓ Miễn phí vận chuyển cho đơn từ ' + fmt(t.freeShipThreshold) + '</span>' : '');
    if (ship.mode === 'delivery') {
      var c = S.carrierById(ship.carrier), e = S.eta(c);
      var cShort = c.name === 'Giao Hàng Nhanh' ? 'GHN' : c.name === 'Giao Hàng Tiết Kiệm' ? 'GHTK' : c.name;
      var cWhen = c.express ? 'Giao trong ' + c.hours[0] + (c.hours[1] > c.hours[0] + 1 ? '–' + c.hours[1] : '') + ' giờ (nội thành)' : 'Giao dự kiến ' + e.long.replace(/^Nhận từ \S+ /, '').replace(/ đến \S+ /, ' – ');
      row.innerHTML = '<span class="c8-co-ic">' + TRUCK + '</span><span class="co-row-copy"><strong>' + esc(cShort) + '</strong><span>' + esc(cWhen) + '</span></span><span class="co-amount">' + (t.freeShip ? 'Miễn phí' : fmt(c.fee)) + '</span>' + CHEV;
    } else {
      var ps = S.pickupStores(lines).find(function (x) { return x.store.id === ship.storeId; });
      var pe = ps ? S.pickupEta(ps.transfer) : null;
      row.innerHTML = ps ? '<span class="carrier-logo" style="--c:var(--rose-pearl)"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg></span><span class="co-row-copy"><strong>' + esc(ps.store.name) + '</strong><span>' + esc(ps.store.address) + '</span>' +
        (ps.transfer ? '<span class="shop-warn">⏳ Thiếu ' + ps.missing.length + ' sản phẩm tại chi nhánh này (' + esc(ps.missing.map(function (l) { return l.product.name; }).join(', ')) + ') — COSMO8 sẽ chuyển từ chi nhánh khác. ' + esc(pe.long) + '</span>' : '<span class="shop-ok">✓ Đủ hàng · ' + esc(pe.long) + '</span>') + '</span><span class="co-amount">Miễn phí</span>' + CHEV
        : '<span class="co-row-copy"><strong>Không có cửa hàng nào đủ hàng</strong><span>Hãy chọn giao tận nơi hoặc bớt sản phẩm.</span></span>' + CHEV;
    }
    /* v2.2.1 — Voucher COSMO8 + voucher ship + đổi điểm gom chung 1 dòng "Voucher & đổi điểm" → 1 bảng chọn. */
    var vparts = [t.shopVoucher, t.shipVoucher, t.pointVoucher].filter(Boolean);
    var Lr = window.COSMO8_LOYALTY, balR = Lr ? (Lr.getState().balance || 0) : 0;
    var nAvail = S.shopVoucherList().length + S.pointVoucherList().length + (ship.mode === 'delivery' ? S.shipVoucherList().length : 0);
    var rmNote = [removedNote.shop, removedNote.ship].filter(Boolean).join(' · ');
    setRow('coShopVoucher', vparts.length ? vparts.map(function (v) { return v.title; }).join(' + ') : 'Chọn voucher, voucher ship hoặc đổi điểm',
      vparts.length ? '−' + fmt(vparts.reduce(function (a, v) { return a + v.amount; }, 0)) : (rmNote || nAvail + ' voucher khả dụng · ' + balR.toLocaleString('vi-VN') + ' điểm'),
      vparts.length > 0, !vparts.length && !!rmNote);
    /* v2.4.0 — Figma "Mục / Ưu đãi": khối #F3F2F0 bo 12 liệt kê ưu đãi đang áp dụng (Tự động · Voucher COSMO8 · Voucher ship · voucher đổi điểm / số điểm hiện có),
       kẻ mảnh, rồi dòng "Chọn voucher, đổi điểm" mở bảng chọn. */
    var ap = document.getElementById('coAutoPromo');
    var IC_T = '<svg viewBox="0 0 24 24"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg>';
    var IC_W = '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>';
    var IC_P = '<svg viewBox="0 0 24 24"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m15 9-6 6M9 9h.01M15 15h.01"/></svg>';
    var rowsP = t.promos.map(function (p) { return '<div class="c8-off-row"><span class="promo-auto-badge">Tự động</span><span>' + esc(p.title) + '</span><strong>−' + fmt(p.amount) + '</strong></div>'; });
    if (t.shopVoucher) rowsP.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_T + '</span><span>Voucher COSMO8' + (t.shopVoucher.code ? ' · ' + esc(t.shopVoucher.code) : '') + '</span><strong>−' + fmt(t.shopVoucher.amount) + '</strong></div>');
    if (t.shipVoucher) rowsP.push('<div class="c8-off-row"><span class="c8-off-ic">' + TRUCK + '</span><span>Voucher ship' + (t.shipVoucher.code ? ' · ' + esc(t.shipVoucher.code) : '') + '</span><strong>−' + fmt(t.shipVoucher.amount) + '</strong></div>');
    if (t.pointVoucher) rowsP.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_W + '</span><span>' + esc(t.pointVoucher.title || 'Voucher đổi điểm') + '</span><strong>−' + fmt(t.pointVoucher.amount) + '</strong></div>');
    else rowsP.push('<div class="c8-off-row"><span class="c8-off-ic">' + IC_W + '</span><span>' + balR.toLocaleString('vi-VN') + ' điểm · đổi lấy voucher</span></div>');
    if (rmNote) rowsP.push('<div class="c8-off-row is-warn"><span>' + esc(rmNote) + '</span></div>');
    if (ap) {
      ap.className = 'c8-off-box';
      ap.innerHTML = '<div class="c8-off-list">' + rowsP.join('') + '</div><button type="button" class="c8-off-open" id="coOffOpen"><span class="c8-off-pic">' + IC_P + '</span><span>Chọn voucher, đổi điểm</span>' + CHEV + '</button>';
      document.getElementById('coOffOpen').onclick = function () { voucherSheet('shop'); };
    }
    var oldV = document.getElementById('coShopVoucher'); if (oldV) oldV.hidden = true;
    co.usePoints = false; /* v1.3.2: điểm chỉ dùng qua "Đổi điểm lấy voucher" trong mục voucher (giống đặt nước). */
    /* Thanh toán */
    var m = PM.find(function (x) { return x.id === co.payment; }) || PM[0];
    /* v2.1.0 — Figma: phương thức thanh toán hiện sẵn dạng danh sách chọn (radio). */
    var PMIC = { qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/></svg>',
      wallet: '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
      card: '<svg viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg>',
      cash: '<svg viewBox="0 0 24 24"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 6v12M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1-3 2.5 1.3 2 3 2.5 3 1 3 2.5-1.3 2.5-3 2.5-3-1.1-3-2.5"/></svg>' };
    /* v2.4.0 — Figma: 1 dòng phương thức đã chọn (icon · tên · mô tả · chevron) → mở sheet Phương thức thanh toán */
    (function () {
      var x = m, ic = x.icon === 'qr' ? PMIC.qr : (x.icon === 'card' || x.icon === 'atm') ? PMIC.card : x.icon === 'cash' ? PMIC.cash : PMIC.wallet;
      var nm = x.id === 'vietqr' ? 'Chuyển khoản VietQR' : x.id === 'card' ? 'Thẻ Visa / Mastercard / JCB' : x.id === 'atm' ? 'Thẻ ATM nội địa (NAPAS)' : x.id === 'cod' ? 'Tiền mặt khi nhận hàng (COD)' : x.name;
      var nt = x.id === 'vietqr' ? 'Quét mã bằng app ngân hàng' : x.id === 'cod' ? 'Trả tiền mặt cho shipper' : (x.note || '');
      document.getElementById('coPay').innerHTML = '<button type="button" class="co-row-btn c8-pay-row" data-pay-open><span class="c8-co-ic">' + ic + '</span><span class="co-row-copy"><strong>' + esc(nm) + '</strong><span>' + esc(nt) + '</span></span>' + CHEV + '</button>';
    })();
    var paySec = document.getElementById('coPay').closest('.co-section');
    var zeroNote = document.getElementById('coPayZero');
    if (!zeroNote) { paySec.insertAdjacentHTML('afterend', '<section class="co-section" id="coPayZero" hidden><div class="co-head"><h2 class="co-title">Thanh toán</h2></div><div class="co-zero-pay">✓ Đơn 0đ — không cần thanh toán</div></section>'); zeroNote = document.getElementById('coPayZero'); }
    paySec.hidden = !t.total; zeroNote.hidden = !!t.total;
    document.getElementById('coNote').value = co.note || '';
    /* Chi tiết */
    var bill = '<div class="co-bill-row"><span>Tạm tính (' + t.itemCount + ' sản phẩm)</span><strong>' + fmt(t.subtotal) + '</strong></div>';
    var promoSum = t.promos.reduce(function (a, p) { return a + p.amount; }, 0);
    if (promoSum) bill += '<div class="co-bill-row is-discount"><span>Khuyến mãi tự động</span><strong>−' + fmt(promoSum) + '</strong></div>';
    if (t.shopVoucher) bill += '<div class="co-bill-row is-discount"><span>Voucher COSMO8</span><strong>−' + fmt(t.shopVoucher.amount) + '</strong></div>';
    if (t.pointVoucher) bill += '<div class="co-bill-row is-discount"><span>✦ Voucher đổi điểm</span><strong>−' + fmt(t.pointVoucher.amount) + '</strong></div>';
    if (t.pointsUsed) bill += '<div class="co-bill-row is-discount"><span>Dùng ' + t.pointsUsed + ' điểm</span><strong>−' + fmt(t.pointsVnd) + '</strong></div>';
    bill += '<div class="co-bill-row"><span>Phí vận chuyển' + (ship.mode === 'delivery' && S.carrierById(ship.carrier) ? ' (' + (S.carrierById(ship.carrier).name === 'Giao Hàng Nhanh' ? 'GHN' : S.carrierById(ship.carrier).name === 'Giao Hàng Tiết Kiệm' ? 'GHTK' : S.carrierById(ship.carrier).name) + ')' : '') + '</span><strong>' + (ship.mode === 'pickup' ? 'Miễn phí' : t.freeShip ? '<s class="shop-muted">' + fmt(t.carrierFee) + '</s> Miễn phí' : fmt(t.shippingFee)) + '</strong></div>';
    if (t.shipVoucher) bill += '<div class="co-bill-row is-discount"><span>Giảm phí vận chuyển</span><strong>−' + fmt(t.shipVoucher.amount) + '</strong></div>';
    bill += '<div class="co-bill-row is-total"><span>Tổng thanh toán</span><strong>' + fmt(t.total) + '</strong></div>';
    if (t.saved) bill += '<div class="co-bill-row is-saved"><span>Bạn tiết kiệm</span><strong>' + fmt(t.saved) + '</strong></div>';
    document.getElementById('coBill').innerHTML = bill;
    document.getElementById('coPointsEarn').textContent = 'Dự kiến tích +' + t.pointsEarned + ' điểm khi đơn hoàn thành';
    document.getElementById('coBarTotal').textContent = fmt(t.total);
    document.getElementById('coBarSaved').textContent = t.saved ? 'Tiết kiệm ' + fmt(t.saved) : '';
    var place = document.getElementById('coPlace');
    place.disabled = ship.mode === 'pickup' && !ship.storeId;
    place.textContent = !t.total ? 'Đặt hàng · 0đ' : 'Đặt hàng';
  }
  function setRow(id, title, sub, applied, warn) {
    var el = document.getElementById(id);
    el.classList.toggle('is-applied', applied);
    el.querySelector('strong').textContent = title;
    el.querySelector('.co-row-sub').textContent = sub;
    el.querySelector('.co-row-sub').classList.toggle('co-warn', !!warn);
  }

  /* ── Sheet chọn ── */
  var sheet = document.getElementById('coSheet');
  function openSheet(title, html, onClick, footer, sub) {
    var ttl = document.getElementById('coSheetTitle'); ttl.textContent = title;
    var sb = document.getElementById('coSheetSub');
    if (!sb) { sb = document.createElement('p'); sb.id = 'coSheetSub'; sb.className = 'sheet-sub c8-sheet-sub'; ttl.insertAdjacentElement('afterend', sb); }
    sb.textContent = sub || ''; sb.hidden = !sub;
    var body = document.getElementById('coSheetBody'); body.innerHTML = html;
    body.onclick = onClick;
    document.getElementById('coSheetFoot').innerHTML = footer || '';
    document.getElementById('coSheetFoot').hidden = !footer;
    ui.openSheet(sheet);
  }
  document.getElementById('coSheetClose').addEventListener('click', function () { ui.closeSheet(sheet); });

  /* v2.4.0 — Figma "Chọn đơn vị vận chuyển (sheet)": thẻ viền bo 8 · radio 20 · ô icon 28 #F3F2F0 · tên SemiBold 14 · ngày giao 12 xám · phí SemiBold 14; đang chọn viền 1.5 đen */
  var OPT_TRUCK = '<svg viewBox="0 0 24 24"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';
  function optHtml(attr, on, off, ic, name, sub, price) {
    return '<button type="button" class="co-opt c8-opt' + (on ? ' is-on' : '') + '" ' + attr + (off ? ' disabled' : '') + '><span class="co-radio" aria-hidden="true"></span><span class="co-opt-ic">' + ic + '</span><span class="co-opt-copy"><strong>' + esc(name) + '</strong>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</span>' + (price ? '<span class="co-opt-price">' + price + '</span>' : '') + '</button>';
  }
  function carriersSheet() {
    var html = '<div class="c8-opt-list">' + S.carriers().map(function (c) {
      var st = S.carrierStatus(c, co.address), e = S.eta(c);
      var nm = c.name === 'Giao Hàng Tiết Kiệm' ? 'GHTK' : c.name === 'Giao Hàng Nhanh' ? 'GHN' : c.name;
      var when = !st.ok ? (st.reason || 'Không hỗ trợ địa chỉ này') : c.express ? 'Giao trong ' + c.hours[0] + (c.hours[1] > c.hours[0] + 1 ? '–' + c.hours[1] : '') + ' giờ (nội thành)' : 'Giao dự kiến ' + e.long.replace(/^Nhận từ \S+ /, '').replace(/ đến \S+ /, ' – ');
      return optHtml('data-carrier="' + c.id + '"', co.shipping.carrier === c.id, !st.ok, OPT_TRUCK, nm, when, fmt(c.fee));
    }).join('') + '</div>';
    openSheet('Chọn đơn vị vận chuyển', html, function (ev) {
      var b = ev.target.closest('[data-carrier]'); if (!b || b.disabled) return;
      co.shipping.carrier = b.getAttribute('data-carrier'); render(); ui.closeSheet(sheet);
    });
  }
  function storesSheet() {
    var html = '<p class="cafe-variant-hint">Tồn kho kiểm tra theo từng chi nhánh, đúng phân loại bạn chọn. Chi nhánh còn thiếu hàng vẫn chọn được — COSMO8 sẽ chuyển hàng từ chi nhánh khác về, thời gian chờ khoảng 1 ngày.</p>' + S.pickupStores(lines).map(function (x) {
      return '<button type="button" class="pm-option' + (co.shipping.storeId === x.store.id ? ' is-selected' : '') + '" data-store="' + x.store.id + '"' + (x.selectable ? '' : ' disabled') + '><span class="carrier-logo" style="--c:var(--rose-pearl)"><svg class="ui-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 5.5 4h13L20 9.5M5 9.5V20h14V9.5M4 9.5h16M10 20v-5h4v5"/></svg></span><span class="pm-copy"><strong>' + esc(x.store.name) + ' <span class="shop-muted">· ' + esc(x.store.distance) + '</span></strong><span>' + esc(x.store.address) + '</span>' +
        (x.ok ? '<span class="shop-ok">✓ Đủ hàng · ' + esc(S.pickupEta(false).short) + '</span>' : x.transfer ? '<span class="shop-warn">⏳ Chờ chuyển hàng ~1 ngày · thiếu ' + esc(x.missing.map(function (l) { return l.product.name + (l.variantName ? ' ' + l.variantName : ''); }).join(', ')) + '</span>' : '<span class="pm-block">Hết hàng ở mọi chi nhánh</span>') + '</span><span class="co-radio" aria-hidden="true"></span></button>';
    }).join('');
    openSheet('Chọn cửa hàng nhận', html, function (ev) {
      var b = ev.target.closest('[data-store]'); if (!b || b.disabled) return;
      co.shipping.storeId = b.getAttribute('data-store'); render(); ui.closeSheet(sheet);
      if (S.needsTransfer(lines, co.shipping) && window.appToast) window.appToast.info('Chi nhánh này cần chờ chuyển hàng khoảng 1 ngày');
    });
  }
  /* v1.3.2 — Chọn voucher theo kiểu nháp: chạm để chọn, chỉ áp vào đơn khi bấm "Áp dụng".
     Voucher shop chọn 1 + voucher đổi điểm dùng kèm; đổi điểm ngay trong sheet (giống đặt nước). */
  var vDraft = null;
  /* v2.2.1 — 1 bảng chung: mã · Voucher COSMO8 (chọn 1) · Voucher vận chuyển (chọn 1) · Voucher đổi điểm trong ví (dùng kèm) · Đổi điểm lấy voucher.
     Đổi điểm chạy tuần tự: chọn mức điểm → xác nhận → voucher vào ví (hiện trong mục "Voucher đổi điểm", gắn nhãn Mới, KHÔNG tự chọn)
     → khách chọn voucher → bấm Áp dụng. Chọn trong bảng là nháp, chỉ lưu khi bấm Áp dụng. */
  function voucherSheet(kind, keepDraft) {
    if (!keepDraft || !vDraft) vDraft = { shop: co.shopVoucherId || null, ship: co.shipVoucherId || null, point: co.pointVoucherId || null, msg: '', newId: null };
    var listV = S.shopVoucherList(), listShip = S.shipVoucherList(), pts = S.pointVoucherList();
    var preview = Object.assign({}, co, { shopVoucherId: vDraft.shop, shipVoucherId: vDraft.ship, pointVoucherId: vDraft.point });
    var t = S.totals(lines, preview);
    var base = t.subtotal - t.promoTotal;
    var isDel = co.shipping.mode === 'delivery';
    function tagHtml(v) {
      var tg = [];
      if (v.scopeLabel) tg.push(esc(v.scopeLabel));
      if (v.daysLeft != null) tg.push(v.daysLeft <= 3 ? '<b class="co-exp">Còn ' + Math.max(0, v.daysLeft) + ' ngày</b>' : 'HSD còn ' + v.daysLeft + ' ngày');
      return tg.length ? '<small class="co-scope">' + tg.join(' · ') + '</small>' : '';
    }
    function rowsHtml(list, calc, curId, kind2) {
      var scored = list.map(function (v) { return { v: v, r: calc(v) }; });
      var best = scored.filter(function (x) { return x.r.ok; }).sort(function (a, b) { return b.r.amount - a.r.amount; })[0];
      return scored.map(function (x) {
        var v = x.v, r = x.r, isBest = kind2 !== 'point' && best && best.v.id === v.id, isNew = kind2 === 'point' && vDraft.newId === v.id;
        var ic = kind2 === 'ship' ? TRUCK_IC : (v.source === 'wallet' ? STAR_IC : PCT_IC);
        return '<button type="button" class="co-voucher' + (curId === v.id ? ' is-selected' : '') + (isBest ? ' is-best' : '') + (isNew ? ' is-new' : '') + '" data-vid="' + esc(v.id) + '" data-kind="' + kind2 + '"' + (r.ok ? '' : ' disabled') + '>' + (isBest ? '<span class="co-best">★ Lựa chọn tốt nhất</span>' : '') + (isNew ? '<span class="co-best co-new">Mới · vừa đổi điểm</span>' : '') + '<span class="co-voucher-stub' + (kind2 === 'ship' ? ' is-ship' : '') + '">' + ic + '</span><span class="co-voucher-copy"><strong>' + esc(v.title) + '</strong><span>' + esc(v.desc || '') + (v.expires ? ' · HSD ' + esc(v.expires) : '') + '</span>' + tagHtml(v) + (r.ok ? '<em style="color:var(--success)">Giảm ' + fmt(r.amount) + '</em>' + (r.loss ? '<em class="co-warn">Phần dư ' + fmt(r.loss) + ' sẽ không được hoàn</em>' : '') : '<em>' + esc(r.reason) + '</em>') + '</span><span class="co-radio" aria-hidden="true"></span></button>';
      }).join('');
    }
    var L = window.COSMO8_LOYALTY, bal = L ? L.getState().balance : 0;
    /* v2.4.0 — Figma "Ưu đãi — chọn voucher & đổi điểm (sheet, dùng chung)": Mã khuyến mãi · Tự động áp dụng · VOUCHER CỦA BẠN · CHỌN 1
       (voucher cửa hàng tặng + voucher đổi điểm, chỉ chọn 1 — SRS BR-VOU-01) · VOUCHER VẬN CHUYỂN · CHỌN 1 · ĐỔI ĐIỂM LẤY VOUCHER; đáy: Tổng tiết kiệm + ÁP DỤNG. */
    var rem = Math.max(0, base);
    var opt = L ? L.redeemOptions(rem, bal) : { fit: [], over: null, rateText: '' };
    function hsd(v) { var d = v.expiresAt ? new Date(v.expiresAt) : null; return d && !isNaN(d) ? 'HSD ' + d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : (v.expires ? 'HSD ' + v.expires : ''); }
    var mainList = listV.map(function (v) { return { v: v, k: 'main', r: S.voucherDiscount(v, base) }; })
      .concat(pts.map(function (v) { return { v: v, k: 'point', r: { ok: rem > 0, amount: Math.min(v.amount, rem), reason: 'Đơn đã được giảm hết' } }; }));
    var bestMain = mainList.filter(function (x) { return x.r.ok; }).sort(function (a, b) { return b.r.amount - a.r.amount; })[0];
    function pick(x, curOn, unit) {
      var v = x.v, on = curOn, nw = x.k === 'point' && vDraft.newId === v.id;
      var meta = !x.r.ok ? (x.r.reason || 'Chưa đủ điều kiện') : [hsd(v), on ? 'Đã chọn' : ''].filter(Boolean).join(' · ');
      return '<button type="button" class="c8-vs-pick' + (on ? ' is-on' : '') + '" data-vid="' + esc(v.id) + '" data-kind="' + x.k + '"' + (x.r.ok ? '' : ' disabled') + '><span class="c8-vs-radio" aria-hidden="true"></span>' +
        window.c8Coupon({ value: window.c8CouponValue(v), unit: unit, title: v.title, desc: v.desc || '', meta: meta, muted: !x.r.ok, badge: nw ? 'Mới · vừa đổi điểm' : (bestMain && bestMain.v.id === v.id && x.k !== 'ship' ? 'Lựa chọn tốt nhất' : '') }) + '</button>';
    }
    var selMain = vDraft.point || vDraft.shop;
    var autoRows = t.promos.map(function (p) { return '<div class="c8-vs-auto"><span class="promo-auto-badge">Tự động</span><span>' + esc(p.title) + '</span><strong>−' + fmt(p.amount) + '</strong></div>'; }).join('');
    var html = '<div class="c8-vs">' +
      '<div class="c8-vs-sec"><div class="c8-vs-label">Mã khuyến mãi</div><div class="c8-vs-code"><input class="field-input" id="coCode" placeholder="Nhập mã (VD: SKIN50)" autocomplete="off"><button type="button" id="coCodeApply">Áp dụng</button></div><p class="co-code-msg' + (vDraft.msg ? ' is-error' : '') + '" id="coCodeMsg"' + (vDraft.msg ? '' : ' hidden') + '>' + esc(vDraft.msg || '') + '</p></div>' +
      (autoRows ? '<div class="c8-vs-sec"><div class="c8-vs-label">Tự động áp dụng</div>' + autoRows + '</div>' : '') +
      '<div class="c8-vs-sec"><div class="c8-vs-label">Voucher của bạn · chọn 1</div>' +
        (mainList.length ? mainList.map(function (x) { return pick(x, selMain === x.v.id, 'Giảm'); }).join('') : '<p class="c8-vs-note">Bạn chưa có voucher. Đổi điểm bên dưới để nhận voucher.</p>') + '</div>' +
      (isDel ? '<div class="c8-vs-sec"><div class="c8-vs-label">Voucher vận chuyển · chọn 1</div>' +
        (t.freeShip && !vDraft.ship ? '<p class="c8-vs-note">Đơn đã được miễn phí vận chuyển.</p>'
          : listShip.length ? listShip.map(function (v) { return pick({ v: v, k: 'ship', r: S.shipVoucherDiscount(v, co.shipping, t.goodsAfterPromo, t.goodsAfterPromo) }, vDraft.ship === v.id, 'Ship'); }).join('') : '<p class="c8-vs-note">Bạn chưa có voucher vận chuyển.</p>') + '</div>' : '') +
      '<div class="c8-vs-sec"><div class="c8-vs-label">Đổi điểm lấy voucher</div>' +
        '<div class="c8-vs-pts"><span><b>Điểm khả dụng</b><small>' + esc((opt.rateText || '100 điểm = 10.000đ') + ' · bội số 100') + '</small></span><strong>' + bal.toLocaleString('vi-VN') + '</strong></div>' +
        ((L ? L.levels ? L.levels() : [] : []).length ? '' : '') +
        (opt.fit.length ? opt.fit.slice(0, 3).map(function (lv) { return window.c8Coupon({ value: window.c8CouponValue({ amount: lv.vnd }), unit: 'VND', title: 'Voucher ' + fmt(lv.vnd), meta: lv.points + ' điểm', action: 'Đổi', actionAttr: 'data-redeem="' + lv.points + '"' }); }).join('')
          : opt.over ? '<p class="c8-vs-note is-warn">' + esc(L.lossText(opt.over.vnd, rem)) + '</p>' + window.c8Coupon({ value: window.c8CouponValue({ amount: opt.over.vnd }), unit: 'VND', title: 'Voucher ' + fmt(opt.over.vnd), meta: opt.over.points + ' điểm', action: 'Đổi', actionAttr: 'data-redeem="' + opt.over.points + '"' })
          : '<p class="c8-vs-note">' + (rem <= 0 ? 'Đơn đã được giảm hết.' : 'Chưa đủ điểm để đổi.') + '</p>') +
        '<p class="c8-vs-note">Đổi xong, voucher vào Ví ưu đãi và hiện ở "Voucher của bạn" để chọn áp dụng.</p></div></div>';
    var sumParts = [t.shopVoucher || t.pointVoucher, t.shipVoucher].filter(Boolean);
    var sum = sumParts.reduce(function (a, v) { return a + v.amount; }, 0) + t.promoTotal;
    var sumLabel = sumParts.map(function (v) { return v.title; }).concat(t.promoTotal ? ['KM tự động'] : []).join(' + ');
    var footer = '<div class="c8-vs-foot"><span><small>Tổng tiết kiệm</small><b>' + fmt(sum) + '</b><em>' + esc(sumLabel || 'Chưa chọn ưu đãi') + '</em></span><button class="btn btn-lg btn-primary" type="button" id="coVoucherApply">Áp dụng</button><button type="button" id="coVoucherNone" hidden></button></div>';
    var body0 = document.getElementById('coSheetBody'), keepTop = keepDraft && sheet.classList.contains('is-open') ? body0.scrollTop : 0;
    openSheet('Ưu đãi', html, function (ev) {
      var b = ev.target.closest('[data-vid]');
      if (ev.target.closest('[data-redeem]')) b = null;
      if (b && !b.disabled) {
        var id = b.getAttribute('data-vid'), k = b.getAttribute('data-kind');
        if (k === 'point') { vDraft.point = vDraft.point === id ? null : id; if (vDraft.point) vDraft.shop = null; }
        else if (k === 'ship') vDraft.ship = vDraft.ship === id ? null : id;
        else { vDraft.shop = vDraft.shop === id ? null : id; if (vDraft.shop) vDraft.point = null; }
        vDraft.msg = ''; voucherSheet(kind, true); return;
      }
      var rb = ev.target.closest('[data-redeem]');
      if (rb && !rb.disabled && window.COSMO8_LOYALTY) {
        var points = Number(rb.getAttribute('data-redeem')), L2 = window.COSMO8_LOYALTY;
        var tNow = S.totals(lines, Object.assign({}, co, { shopVoucherId: vDraft.shop, pointVoucherId: vDraft.point, shipVoucherId: vDraft.ship }));
        var lossT = L2.lossText(L2.vndForPoints(points), tNow.total - tNow.shippingFee + (tNow.shipVoucher ? tNow.shipVoucher.amount : 0));
        ui.confirm({ title: 'Đổi ' + points + ' điểm?', text: 'Nhận voucher ' + fmt(L2.vndForPoints(points)) + ' vào ví (dùng cho Café và Mỹ phẩm). Sau khi đổi, chọn voucher trong mục "Voucher của bạn" rồi bấm Áp dụng. ' + (lossT ? lossT + ' ' : '') + L2.confirmNote, confirmLabel: 'Đổi điểm', cancelLabel: 'Để sau', danger: false }).then(function (yes) {
          if (!yes) return;
          var res = L2.redeemCustom(points);
          if (!res.ok) { if (window.appToast) window.appToast.error('Không đủ điểm để đổi.'); return; }
          vDraft.newId = 'wallet:' + res.voucher.id;   /* vào ví, chưa chọn */
          if (window.appToast) window.appToast.success('Voucher ' + fmt(L2.vndForPoints(points)) + ' đã vào ví · chọn voucher để áp dụng');
          voucherSheet(kind, true);
          var nv = document.querySelector('#coSheetBody .co-voucher.is-new'); if (nv && nv.scrollIntoView) nv.scrollIntoView({ block: 'center', behavior: 'smooth' });
        });
        return;
      }
      if (ev.target.id === 'coCodeApply') {
        var code = document.getElementById('coCode').value.trim().toUpperCase();
        var v = listV.find(function (x) { return x.code === code; }) || listShip.find(function (x) { return x.code === code; });
        if (!v) { vDraft.msg = 'Mã không tồn tại, đã dùng hoặc hết hạn.'; voucherSheet(kind, true); return; }
        var isShipCode = listShip.indexOf(v) !== -1;
        var r = isShipCode ? (isDel ? S.shipVoucherDiscount(v, co.shipping, t.goodsAfterPromo, t.goodsAfterPromo) : { ok: false, reason: 'Mã vận chuyển chỉ dùng khi giao tận nơi' }) : S.voucherDiscount(v, base);
        if (!r.ok) { vDraft.msg = 'Chưa áp dụng được: ' + r.reason.toLowerCase(); voucherSheet(kind, true); return; }
        if (isShipCode) vDraft.ship = v.id; else { vDraft.shop = v.id; vDraft.point = null; }
        vDraft.msg = ''; voucherSheet(kind, true);
      }
    }, footer, 'Bạn có ' + bal.toLocaleString('vi-VN') + ' điểm · chọn voucher, voucher vận chuyển hoặc đổi điểm ngay tại đây');
    if (keepTop) document.getElementById('coSheetBody').scrollTop = keepTop;
    document.getElementById('coVoucherNone').onclick = function () { vDraft.shop = null; vDraft.ship = null; vDraft.point = null; vDraft.msg = ''; voucherSheet(kind, true); };
    document.getElementById('coVoucherApply').onclick = function () {
      co.shopVoucherId = vDraft.shop; co.shipVoucherId = vDraft.ship; co.pointVoucherId = vDraft.point; removedNote = { shop: '', ship: '' };
      vDraft = null; render(); ui.closeSheet(sheet);
      if (window.appToast) window.appToast.success('Đã áp dụng voucher');
    };
  }
  /* v2.4.0 — Figma "Phương thức thanh toán (sheet)": danh sách thẻ chọn (radio · icon · tên · mô tả). Theo SRS BR-PAY-01/02 chỉ có VietQR, MoMo, thẻ và COD (đơn mỹ phẩm). */
  function paySheet() {
    var PIC = { qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/></svg>',
      wallet: '<svg viewBox="0 0 24 24"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
      card: '<svg viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/></svg>',
      cash: '<svg viewBox="0 0 24 24"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>' };
    var list = PM.filter(function (m) { return m.id !== 'atm'; });
    var html = '<div class="c8-opt-list">' + list.map(function (m) {
      var block = m.id === 'cod' && codBlocked();
      var ic = m.icon === 'qr' ? PIC.qr : m.icon === 'card' ? PIC.card : m.icon === 'cash' ? PIC.cash : PIC.wallet;
      var nm = m.id === 'vietqr' ? 'Chuyển khoản VietQR' : m.id === 'card' ? 'Thẻ ATM / Visa / Mastercard' : m.id === 'cod' ? 'Tiền mặt khi nhận hàng (COD)' : m.name;
      var sub = block ? S.codEligibility().reason : m.id === 'vietqr' ? 'Quét mã bằng app ngân hàng' : m.id === 'cod' ? 'Trả tiền mặt cho shipper' : '';
      return optHtml('data-pm="' + m.id + '"', co.payment === m.id || (co.payment === 'atm' && m.id === 'card'), block, ic, nm, sub, '');
    }).join('') + '</div>' + (S.needsTransfer(lines, co.shipping) ? '<label class="co-demo-toggle"><input type="checkbox" id="demoNewCust"' + (isDemoNew() ? ' checked' : '') + '> <span>Giả lập khách mới (chưa có đơn online thành công, chưa tích điểm) — demo</span></label>' : '');
    openSheet('Phương thức thanh toán', html, function (ev) {
      if (ev.target.id === 'demoNewCust') { try { if (ev.target.checked) localStorage.setItem('cosmo8-demo-newcustomer', '1'); else localStorage.removeItem('cosmo8-demo-newcustomer'); } catch (e) {} render(); paySheet(); return; }
      var b = ev.target.closest('[data-pm]'); if (!b || b.disabled) return; co.payment = b.getAttribute('data-pm'); render(); ui.closeSheet(sheet);
    });
  }
  function isDemoNew() { try { return localStorage.getItem('cosmo8-demo-newcustomer') === '1'; } catch (e) { return false; } }
  /* Rule tiền mặt chỉ áp khi nhận tại chi nhánh phải chờ chuyển hàng. */
  function codBlocked() { return S.needsTransfer(lines, co.shipping) && !S.codEligibility().ok; }
  function addressSheet() {
    var a = co.address;
    /* v2.4.0 — Figma "Địa chỉ nhận hàng (sheet)": Họ tên * | Số điện thoại * (2 cột) · Tỉnh / Thành phố * · Phường / Xã * (ô chọn) · Địa chỉ cụ thể * · Đặt làm địa chỉ mặc định */
    var WARDS = ['Phường Sài Gòn', 'Phường Bến Thành', 'Phường Tân Định', 'Phường Bàn Cờ', 'Phường Xuân Hòa', 'Phường Thảo Điền', 'Phường An Khánh'];
    if (a.ward && WARDS.indexOf(a.ward) === -1) WARDS.unshift(a.ward);
    var CHD = '<svg class="c8-sel-chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
    var html = '<form class="pay-form c8-addr-form" id="addrForm" novalidate><div class="c8-addr-2"><div class="field"><label class="field-label" for="aName">Họ tên *</label><input class="field-input" id="aName" value="' + esc(a.name) + '"></div>' +
      '<div class="field"><label class="field-label" for="aPhone">Số điện thoại *</label><input class="field-input" id="aPhone" inputmode="tel" value="' + esc(a.phone) + '"></div></div>' +
      '<div class="field c8-sel"><label class="field-label" for="aCity">Tỉnh / Thành phố *</label><select class="field-input" id="aCity">' + ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng', 'Cần Thơ', 'Bình Dương'].map(function (c) { return '<option' + (c === a.city ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' + CHD + '</div>' +
      '<div class="field c8-sel"><label class="field-label" for="aWard">Phường / Xã *</label><select class="field-input" id="aWard">' + WARDS.map(function (w) { return '<option' + (w === a.ward ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '</select>' + CHD + '</div>' +
      '<div class="field"><label class="field-label" for="aLine">Địa chỉ cụ thể *</label><input class="field-input" id="aLine" value="' + esc(a.line) + '"></div>' +
      '<label class="c8-addr-default"><span>Đặt làm địa chỉ mặc định</span><input type="checkbox" id="aDefault"' + (a.isDefault !== false ? ' checked' : '') + ' hidden><button type="button" class="switch" role="switch" aria-checked="' + (a.isDefault !== false) + '" id="aDefaultSw"><span class="switch-thumb"></span></button></label>' +
      '<p class="pay-error" id="aErr" hidden></p></form>';
    openSheet('Địa chỉ nhận hàng', html, function (ev) { var sw = ev.target.closest('#aDefaultSw'); if (sw) sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true')); }, '<button class="btn btn-lg btn-primary btn-block" type="button" id="addrSave">Lưu địa chỉ</button>');
    document.getElementById('addrSave').onclick = function () {
      var v = function (id) { return document.getElementById(id).value.trim(); };
      var err = document.getElementById('aErr');
      if (v('aName').length < 2 || !/^0\d[\d ]{7,11}$/.test(v('aPhone')) || v('aLine').length < 4 || v('aWard').length < 2) { err.hidden = false; err.textContent = 'Vui lòng nhập đủ họ tên, số điện thoại hợp lệ và địa chỉ.'; return; }
      co.address = { name: v('aName'), phone: v('aPhone'), city: v('aCity'), ward: v('aWard'), line: v('aLine'), inHcm: v('aCity') === 'TP. Hồ Chí Minh', isDefault: document.getElementById('aDefaultSw').getAttribute('aria-checked') === 'true' };
      render(); ui.closeSheet(sheet);
      if (!co.address.inHcm && window.appToast) window.appToast.info('Ngoài TP.HCM chưa hỗ trợ giao hỏa tốc.');
    };
  }

  document.getElementById('coAddress').addEventListener('click', addressSheet);
  document.getElementById('coShipRow').addEventListener('click', function () { if (co.shipping.mode === 'delivery') carriersSheet(); else storesSheet(); });
  Array.prototype.slice.call(document.querySelectorAll('[data-ship-mode]')).forEach(function (b) {
    b.addEventListener('click', function () { co.shipping.mode = b.getAttribute('data-ship-mode'); if (co.shipping.mode === 'pickup') co.shipVoucherId = null; if (!co.shipping.carrier) co.shipping.carrier = 'ghn'; render(); });
  });
  document.getElementById('coShopVoucher').addEventListener('click', function () { voucherSheet('shop'); });
  document.getElementById('coPay').addEventListener('click', function (e) {
    if (e.target.closest('[data-pay-open]')) { paySheet(); return; }
    var o = e.target.closest('[data-pm]'); if (!o) return;
    if (o.classList.contains('is-off')) { if (window.appToast) window.appToast.info('Đơn cần chuyển hàng: khách mới chưa dùng được tiền mặt.'); return; }
    co.payment = o.getAttribute('data-pm'); render();
  });
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-carrier]'); if (!c) return;
    co.shipping.carrier = c.getAttribute('data-carrier'); render();
  });
  document.getElementById('coNote').addEventListener('input', function () { co.note = this.value; save(); });
  var vat = window.vatInvoice ? window.vatInvoice.mount(document.getElementById('vatSection')) : null;
  document.getElementById('coPlace').addEventListener('click', function () {
    var vatCheck = vat ? vat.validate() : { ok: true, value: null };
    if (!vatCheck.ok) { if (window.appToast) window.appToast.error(vatCheck.message); return; }
    co.vatInvoice = vatCheck.value;
    var btn = this; btn.disabled = true;
    if (window.appLoading) window.appLoading.show('Đang đặt hàng…');
    svc.placeOrder(co).then(function (order) {
      co.shopVoucherId = null; co.shipVoucherId = null; co.pointVoucherId = null; co.usePoints = false; co.note = ''; co.vatInvoice = null; co.buyNow = null; save();
      if (window.appLoading) window.appLoading.hide();
      /* v1.4: đơn 0đ đã được ghi nhận "Không cần thanh toán" — đi thẳng tới màn đơn. */
      window.location.href = order.status === 'awaiting_payment' ? './shop-payment.html?order=' + encodeURIComponent(order.id) : './shop-order.html?order=' + encodeURIComponent(order.id) + '&placed=1';
    }).catch(function (e) { if (window.appLoading) window.appLoading.hide(); btn.disabled = false; if (window.appToast) window.appToast.error(e.message); });
  });
  /* v1.4.1 — Mua ngay: "Sửa" chỉ sửa món đang mua (phân loại + số lượng) bằng sheet, KHÔNG đi sang giỏ hàng và không đụng giỏ. */
  (function () {
    var link = document.getElementById('coEditItems'), note = document.getElementById('coBuyNowNote');
    if (!co.buyNow || !link) return;
    note.innerHTML = '<p class="shop-buynow-note">Mua ngay · chỉ thanh toán sản phẩm này. Giỏ hàng của bạn được giữ nguyên.</p>';
    var bs = document.createElement('section');
    bs.className = 'sheet co-sheet shop-buy-sheet'; bs.id = 'coBuyNowSheet'; bs.setAttribute('data-cafe-sheet', ''); bs.setAttribute('role', 'dialog'); bs.setAttribute('aria-hidden', 'true'); bs.setAttribute('inert', '');
    document.querySelector('.device').appendChild(bs);
    var dv = '', dq = 1;
    function paint() {
      var p = S.product(co.buyNow.productId), vs = p.variants || [], avail = S.onlineAvail(p, dv), cov = S.coverage(p, dv), unit = S.salePrice(p, dv).sale;
      bs.innerHTML = '<div class="sheet-handle"></div>' +
        '<div class="shop-buy-head">' + thumb(p) + '<div><strong class="shop-price-lg has-sale-price">' + S.priceHtml(p, dv) + '</strong><span class="' + (avail ? 'shop-ok' : 'pm-block') + '">' + (avail ? 'Còn hàng · ' + cov.available + '/' + cov.total + ' cửa hàng có sẵn' : 'Hết hàng phân loại này') + '</span></div><button class="sheet-close" type="button" data-close aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="m18 6-12 12M6 6l12 12"/></svg></button></div>' +
        '<div class="sheet-body">' + (vs.length ? '<div class="co-sub">Phân loại</div><div class="shop-variant-grid">' + vs.map(function (v) { var ok = S.onlineAvail(p, v.id); return '<button type="button" class="chip' + (v.id === dv ? ' active' : '') + '" data-v="' + esc(v.id) + '"' + (ok ? '' : ' disabled') + '>' + esc(v.name) + (ok ? '' : ' · hết') + '</button>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="sheet-footer shop-buy-foot"><div class="shop-qty-row"><span>Số lượng</span><div class="cafe-stepper"><button type="button" data-q="-1"' + (dq <= 1 ? ' disabled' : '') + ' aria-label="Giảm"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><output>' + dq + '</output><button type="button" data-q="1"' + (dq >= 99 ? ' disabled' : '') + ' aria-label="Tăng"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></div></div>' +
        '<button class="btn btn-lg btn-primary btn-block" type="button" data-go' + (avail ? '' : ' disabled') + '>Cập nhật · ' + fmt(unit * dq) + '</button></div>';
    }
    link.addEventListener('click', function (e) { e.preventDefault(); dv = co.buyNow.variantId || ''; dq = co.buyNow.qty || 1; paint(); ui.openSheet(bs); });
    bs.addEventListener('click', function (e) {
      var v = e.target.closest('[data-v]'); if (v && !v.disabled) { dv = v.getAttribute('data-v'); paint(); return; }
      var q = e.target.closest('[data-q]'); if (q && !q.disabled) { dq = Math.max(1, Math.min(99, dq + Number(q.getAttribute('data-q')))); paint(); return; }
      if (e.target.closest('[data-close]')) { ui.closeSheet(bs); return; }
      if (e.target.closest('[data-go]')) {
        co.buyNow.variantId = dv; co.buyNow.qty = dq; save();
        lines = S.checkoutLines(co); ui.closeSheet(bs); render();
      }
    });
  })();
  render();
})();
